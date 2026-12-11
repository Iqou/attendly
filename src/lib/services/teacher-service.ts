import { z } from "zod";

import { classRepository } from "@/lib/repositories/class-repository";
import { attendanceRepository } from "@/lib/repositories/attendance-repository";
import { profileRepository } from "@/lib/repositories/profile-repository";
import { scheduleRepository } from "@/lib/repositories/schedule-repository";
import { requireEditableClassSetup } from "@/lib/demo";
import { AppError } from "@/lib/http";
import { logEvent } from "@/lib/logging";
import { generateQrToken } from "@/lib/security";
import type { AuthContext } from "@/lib/types";

const createClassSchema = z.object({
  courseCode: z.string().trim().min(3).max(30),
  title: z.string().trim().min(3).max(150),
});

const createScheduleSchema = z.object({
  classId: z.string().uuid(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  location: z.string().trim().max(120).optional(),
});

const createSessionSchema = z.object({
  classId: z.string().uuid(),
  sessionDurationMinutes: z.number().int().min(5).max(240).default(90),
  tokenTtlSeconds: z.number().int().min(15).max(180).optional(),
});

const enrollStudentSchema = z.object({
  classId: z.string().uuid(),
  studentEmail: z.string().email().trim().toLowerCase(),
});

const rotateSchema = z.object({
  sessionId: z.string().uuid(),
  tokenTtlSeconds: z.number().int().min(15).max(180).optional(),
});

function defaultTokenTtl() {
  const seconds = Number(process.env.QR_TOKEN_TTL_SECONDS ?? 45);
  if (!Number.isInteger(seconds) || seconds < 15 || seconds > 180) {
    throw new AppError(500, "INVALID_QR_TTL", "QR_TOKEN_TTL_SECONDS must be an integer from 15 to 180.");
  }
  return seconds;
}

const sessionLogsSchema = z.object({
  sessionId: z.string().uuid(),
});

function ensureTeacher(actor: AuthContext) {
  if (actor.role !== "teacher") {
    throw new AppError(403, "FORBIDDEN", "Only teacher accounts can perform this action.");
  }
}

async function ensureTeacherOwnsClass(actor: AuthContext, classId: string) {
  const classRecord = await classRepository.findById(classId);

  if (!classRecord || classRecord.teacher_id !== actor.userId) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Class not found for this teacher.");
  }

  return classRecord;
}

export async function createClass(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  requireEditableClassSetup();
  const parsed = createClassSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid class payload.", parsed.error.format());
  }

  return classRepository.create({
    teacherId: actor.userId,
    courseCode: parsed.data.courseCode,
    title: parsed.data.title,
  });
}

export async function listClasses(actor: AuthContext) {
  ensureTeacher(actor);
  return classRepository.listByTeacher(actor.userId);
}

export async function createSchedule(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  requireEditableClassSetup();
  const parsed = createScheduleSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid schedule payload.", parsed.error.format());
  }

  const classRecord = await ensureTeacherOwnsClass(actor, parsed.data.classId);

  if (new Date(parsed.data.endsAt).getTime() <= new Date(parsed.data.startsAt).getTime()) {
    throw new AppError(400, "INVALID_SCHEDULE", "Schedule end time must be later than start time.");
  }

  return scheduleRepository.create({
    ...parsed.data,
    classId: classRecord.id,
  });
}

export async function listSchedules(actor: AuthContext, classId: string) {
  ensureTeacher(actor);
  await ensureTeacherOwnsClass(actor, classId);

  return scheduleRepository.listByClass(classId);
}

export async function listAttendanceSessionLogs(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  const parsed = sessionLogsSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid session logs payload.", parsed.error.format());
  }

  const session = await attendanceRepository.findSessionById(parsed.data.sessionId);

  if (!session) {
    throw new AppError(404, "SESSION_NOT_FOUND", "Attendance session not found.");
  }

  await ensureTeacherOwnsClass(actor, session.class_id);

  const logs = await attendanceRepository.listAttendanceLogsBySession(session.id);

  return {
    session,
    logs,
  };
}

export async function listClassAttendanceLogs(actor: AuthContext, classId: string) {
  ensureTeacher(actor);
  await ensureTeacherOwnsClass(actor, classId);

  const sessions = await attendanceRepository.listSessionsByClass(classId);
  const groupedLogs = await Promise.all(
    sessions.map(async (session) => ({
      session,
      logs: await attendanceRepository.listAttendanceLogsBySession(session.id),
    })),
  );

  return {
    classId,
    sessions: groupedLogs,
  };
}

export async function createAttendanceSession(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  const parsed = createSessionSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid session payload.", parsed.error.format());
  }

  const classRecord = await classRepository.findById(parsed.data.classId);

  if (!classRecord || classRecord.teacher_id !== actor.userId) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Class not found for this teacher.");
  }

  const now = Date.now();
  const tokenTtlSeconds = parsed.data.tokenTtlSeconds ?? defaultTokenTtl();
  const qrToken = generateQrToken(tokenTtlSeconds);

  const session = await attendanceRepository.createSession({
    classId: parsed.data.classId,
    openedBy: actor.userId,
    opensAt: new Date(now).toISOString(),
    closesAt: new Date(now + parsed.data.sessionDurationMinutes * 60 * 1000).toISOString(),
    activeTokenHash: qrToken.tokenHash,
    tokenExpiresAt: qrToken.expiresAt,
    qrVersion: 1,
  });

  await logEvent("attendance.session_created", {
    sessionId: session.id,
    classId: session.class_id,
    teacherId: actor.userId,
  });

  return {
    session,
    qrPayload: {
      sessionId: session.id,
      token: qrToken.token,
      expiresAt: qrToken.expiresAt,
      qrVersion: session.qr_version,
    },
  };
}

export async function rotateAttendanceSessionToken(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  const parsed = rotateSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid rotate payload.", parsed.error.format());
  }

  const session = await attendanceRepository.findSessionById(parsed.data.sessionId);

  if (!session) {
    throw new AppError(404, "SESSION_NOT_FOUND", "Attendance session not found.");
  }

  const classRecord = await classRepository.findById(session.class_id);

  if (!classRecord || classRecord.teacher_id !== actor.userId) {
    throw new AppError(403, "FORBIDDEN", "You cannot rotate sessions for this class.");
  }

  const tokenTtlSeconds = parsed.data.tokenTtlSeconds ?? defaultTokenTtl();
  const qrToken = generateQrToken(tokenTtlSeconds);
  const updated = await attendanceRepository.rotateSessionToken({
    sessionId: parsed.data.sessionId,
    expectedVersion: session.qr_version,
    activeTokenHash: qrToken.tokenHash,
    tokenExpiresAt: qrToken.expiresAt,
  });

  await logEvent("attendance.session_rotated", {
    sessionId: updated.id,
    classId: updated.class_id,
    teacherId: actor.userId,
  });

  return {
    session: updated,
    qrPayload: {
      sessionId: updated.id,
      token: qrToken.token,
      expiresAt: qrToken.expiresAt,
      qrVersion: updated.qr_version,
    },
  };
}

export async function enrollStudent(actor: AuthContext, payload: unknown) {
  ensureTeacher(actor);
  requireEditableClassSetup();
  const parsed = enrollStudentSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid enrollment payload.", parsed.error.format());
  }

  const classRecord = await classRepository.findById(parsed.data.classId);

  if (!classRecord || classRecord.teacher_id !== actor.userId) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Class not found for this teacher.");
  }

  const studentProfile = await profileRepository.getStudentByEmail(parsed.data.studentEmail);

  if (!studentProfile) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Student account could not be found.");
  }

  await classRepository.enrollStudent(parsed.data.classId, studentProfile.id);

  await logEvent("class.enrolled", {
    classId: parsed.data.classId,
    teacherId: actor.userId,
    studentId: studentProfile.id,
  });

  return {
    classId: parsed.data.classId,
    studentId: studentProfile.id,
    studentEmail: parsed.data.studentEmail,
  };
}
