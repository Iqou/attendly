import { createSupabaseAdminClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { AttendanceLogDetail, AttendanceLogRecord, AttendanceSessionRecord } from "@/lib/types";

interface CreateSessionInput {
  classId: string;
  openedBy: string;
  opensAt: string;
  closesAt: string;
  activeTokenHash: string;
  tokenExpiresAt: string;
  qrVersion: number;
}

interface RotateSessionTokenInput {
  sessionId: string;
  expectedVersion: number;
  activeTokenHash: string;
  tokenExpiresAt: string;
}

interface CreateAttendanceLogInput {
  sessionId: string;
  studentId: string;
  tokenHash: string;
}

async function createSession(
  input: CreateSessionInput,
): Promise<AttendanceSessionRecord> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_sessions")
    .insert({
      class_id: input.classId,
      opened_by: input.openedBy,
      opens_at: input.opensAt,
      closes_at: input.closesAt,
      active_token_hash: input.activeTokenHash,
      token_expires_at: input.tokenExpiresAt,
      qr_version: input.qrVersion,
      status: "active",
    })
    .select(
      "id, class_id, opened_by, opens_at, closes_at, qr_version, token_expires_at, status, created_at",
    )
    .single();

  if (error) {
    throw new AppError(500, "SESSION_CREATE_FAILED", error.message);
  }

  return data as AttendanceSessionRecord;
}

async function findSessionById(
  sessionId: string,
): Promise<AttendanceSessionRecord | null> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_sessions")
    .select(
      "id, class_id, opened_by, opens_at, closes_at, qr_version, token_expires_at, status, created_at",
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (error) {
    throw new AppError(500, "SESSION_FETCH_FAILED", error.message);
  }

  return data as AttendanceSessionRecord | null;
}

async function rotateSessionToken(input: RotateSessionTokenInput) {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_sessions")
    .update({
      active_token_hash: input.activeTokenHash,
      token_expires_at: input.tokenExpiresAt,
      qr_version: input.expectedVersion + 1,
    })
    .eq("id", input.sessionId)
    .eq("qr_version", input.expectedVersion)
    .eq("status", "active")
    .gt("closes_at", new Date().toISOString())
    .select(
      "id, class_id, opened_by, opens_at, closes_at, qr_version, token_expires_at, status, created_at",
    )
    .maybeSingle();

  if (error) {
    throw new AppError(500, "SESSION_ROTATE_FAILED", error.message);
  }
  if (!data) throw new AppError(409, "SESSION_CHANGED", "The session changed or expired. Reload before trying again.");

  return data as AttendanceSessionRecord;
}

async function listSessionsByClass(classId: string): Promise<AttendanceSessionRecord[]> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_sessions")
    .select(
      "id, class_id, opened_by, opens_at, closes_at, qr_version, token_expires_at, status, created_at",
    )
    .eq("class_id", classId)
    .order("opens_at", { ascending: false });

  if (error) {
    throw new AppError(500, "SESSION_LIST_FAILED", error.message);
  }

  return (data ?? []) as AttendanceSessionRecord[];
}

async function createAttendanceLog(input: CreateAttendanceLogInput) {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.rpc("record_attendance", {
    checked_session: input.sessionId,
    checked_student: input.studentId,
    token_hash: input.tokenHash,
  }).single();

  if (error?.code === "23505") {
    throw new AppError(
      409,
      "DUPLICATE_ATTENDANCE",
      "Attendance for this session has already been recorded.",
    );
  }

  switch (error?.code) {
    case "PT401": throw new AppError(401, "INVALID_TOKEN", "This QR code is no longer valid.");
    case "PT403": throw new AppError(403, "NOT_ENROLLED", "Student is not enrolled in this class.");
    case "PT404": throw new AppError(404, "SESSION_NOT_FOUND", "Attendance session was not found.");
    case "PT410": throw new AppError(410, "SESSION_UNAVAILABLE", "Attendance session is unavailable.");
  }
  if (error) throw new AppError(500, "ATTENDANCE_CREATE_FAILED", "Unable to record attendance.");

  return data as AttendanceLogRecord;
}

async function listAttendanceLogsBySession(sessionId: string): Promise<AttendanceLogDetail[]> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_logs")
    .select(
      "id, session_id, student_id, checked_in_at, student:profiles (id, full_name, email)",
    )
    .eq("session_id", sessionId)
    .order("checked_in_at", { ascending: false });

  if (error) {
    throw new AppError(500, "ATTENDANCE_LIST_FAILED", error.message);
  }

  return data ?? [];
}

async function listLogsByStudent(studentId: string): Promise<Record<string, unknown>[]> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("attendance_logs")
    .select(
      "id, session_id, student_id, checked_in_at, attendance_sessions (class_id, opens_at, closes_at, classes (course_code, title))",
    )
    .eq("student_id", studentId)
    .order("checked_in_at", { ascending: false });

  if (error) {
    throw new AppError(500, "ATTENDANCE_HISTORY_LIST_FAILED", error.message);
  }

  return data ?? [];
}

export const attendanceRepository = {
  createSession,
  findSessionById,
  rotateSessionToken,
  listSessionsByClass,
  createAttendanceLog,
  listAttendanceLogsBySession,
  listLogsByStudent,
};
