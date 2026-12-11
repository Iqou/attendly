import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { PGlite } from "@electric-sql/pglite";

test("verified profiles and attendance obey role, enrollment, and token rules", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    grant usage on schema auth to authenticated;
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table auth.users (
      id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb
    );
  `);
  await db.exec(await readFile(new URL("../docs/supabase-schema.sql", import.meta.url), "utf8"));

  const teacher = randomUUID();
  const student = randomUUID();
  const outsider = randomUUID();
  const classroom = randomUUID();
  const anotherClassroom = randomUUID();
  const session = randomUUID();
  const tokenHash = createHash("sha256").update(randomUUID()).digest("hex");
  const newHash = createHash("sha256").update(randomUUID()).digest("hex");

  await db.query("insert into auth.users values ($1, 'learner@example.com', null, '{}'::jsonb)", [student]);
  assert.equal((await db.query("select id from public.profiles where id = $1", [student])).rows.length, 0);
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [student]);
  await db.query("insert into auth.users values ($1, 'teacher@example.com', now(), $2), ($3, 'other@example.com', now(), '{}'::jsonb)", [
    teacher, { role: "teacher" }, outsider,
  ]);
  assert.equal((await db.query("select role from public.profiles where id = $1", [teacher])).rows[0].role, "student");
  await db.query("update public.profiles set role = 'teacher' where id = $1", [teacher]);
  await db.query("insert into public.classes (id, teacher_id, course_code, title) values ($1,$2,'ENG100','Example class'),($3,$2,'ENG101','Other class')",
    [classroom, teacher, anotherClassroom]);
  await db.query("insert into public.class_members (class_id, student_id) values ($1,$2)", [classroom, student]);
  await db.query("insert into public.attendance_sessions (id, class_id, opened_by, opens_at, closes_at, active_token_hash, token_expires_at) values ($1,$2,$3,now()-interval '1 min',now()+interval '1 hour',$4,now()+interval '10 min')",
    [session, classroom, teacher, tokenHash]);

  async function asStudent(callback) {
    return db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [student]);
      return callback(tx);
    });
  }

  const classRows = await asStudent(tx => tx.query("select id from public.classes"));
  assert.deepEqual(classRows.rows, [{ id: classroom }]);
  const ownProfile = await asStudent(tx => tx.query("select id from public.profiles"));
  assert.deepEqual(ownProfile.rows, [{ id: student }]);
  await assert.rejects(asStudent(tx => tx.query("update public.profiles set role = 'teacher'")), { code: "42501" });
  await assert.rejects(asStudent(tx => tx.query("insert into public.attendance_logs (session_id, student_id) values ($1,$2)", [session, student])), { code: "42501" });
  const record = (tx, userId, hash) => tx.query("select id from public.record_attendance($1,$2,$3)", [session, userId, hash]);
  await assert.rejects(asStudent(tx => record(tx, student, tokenHash)), { code: "42501" });

  async function asServer(userId, hash) {
    return db.transaction(async (tx) => {
      await tx.exec("set local role service_role");
      return record(tx, userId, hash);
    });
  }

  await assert.rejects(db.transaction(async (tx) => {
    await tx.exec("set local role service_role");
    await tx.query("insert into public.attendance_logs (session_id, student_id) values ($1,$2)", [session, student]);
  }), { code: "42501" });
  await assert.rejects(asServer(outsider, tokenHash), { code: "PT403" });
  await db.query("update public.attendance_sessions set active_token_hash=$1 where id=$2", [newHash, session]);
  await assert.rejects(asServer(student, tokenHash), { code: "PT401" });
  assert.equal((await asServer(student, newHash)).rows.length, 1);
  await assert.rejects(asServer(student, newHash), { code: "23505" });
  await db.query("update public.attendance_sessions set status='closed' where id=$1", [session]);
  await assert.rejects(asServer(student, newHash), { code: "PT410" });
});
