import { createSupabaseAdminClient, createSupabaseRouteClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { ClassRecord } from "@/lib/types";

interface CreateClassInput {
  teacherId: string;
  courseCode: string;
  title: string;
}

async function create(input: CreateClassInput): Promise<ClassRecord> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("classes")
    .insert({
      teacher_id: input.teacherId,
      course_code: input.courseCode,
      title: input.title,
    })
    .select("id, teacher_id, course_code, title, created_at")
    .single();

  if (error) {
    throw new AppError(500, "CLASS_CREATE_FAILED", error.message);
  }

  return data as ClassRecord;
}

async function findById(classId: string): Promise<ClassRecord | null> {
  const db = await createSupabaseRouteClient();
  const { data, error } = await db
    .from("classes")
    .select("id, teacher_id, course_code, title, created_at")
    .eq("id", classId)
    .maybeSingle();

  if (error) {
    throw new AppError(500, "CLASS_FETCH_FAILED", error.message);
  }

  return data as ClassRecord | null;
}

async function listByTeacher(teacherId: string): Promise<ClassRecord[]> {
  const db = await createSupabaseRouteClient();
  const { data, error } = await db
    .from("classes")
    .select("id, teacher_id, course_code, title, created_at")
    .eq("teacher_id", teacherId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError(500, "CLASS_LIST_FAILED", error.message);
  }

  return (data ?? []) as ClassRecord[];
}

async function listByStudent(studentId: string): Promise<ClassRecord[]> {
  const db = await createSupabaseRouteClient();
  const { data, error } = await db
    .from("class_members")
    .select("classes(id, teacher_id, course_code, title, created_at)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError(500, "CLASS_LIST_BY_STUDENT_FAILED", error.message);
  }

  return (data ?? []).flatMap((row) => row.classes ? [row.classes] : []);
}

async function enrollStudent(classId: string, studentId: string) {
  const db = createSupabaseAdminClient();
  const { error } = await db.from("class_members").insert({
    class_id: classId,
    student_id: studentId,
  });

  if (error && error.code !== "23505") {
    throw new AppError(500, "CLASS_ENROLL_FAILED", error.message);
  }
}

export const classRepository = {
  create,
  findById,
  listByTeacher,
  listByStudent,
  enrollStudent,
};
