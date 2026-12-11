import { z } from "zod";

import { attendanceRepository } from "@/lib/repositories/attendance-repository";
import { classRepository } from "@/lib/repositories/class-repository";
import { AppError } from "@/lib/http";
import { logEvent } from "@/lib/logging";
import { hashToken, verifySignedQrToken } from "@/lib/security";
import type { AuthContext } from "@/lib/types";

const checkInSchema = z.strictObject({
  sessionId: z.string().uuid(),
  token: z.string().min(20).max(512),
});

function ensureStudent(actor: AuthContext) {
  if (actor.role !== "student") {
    throw new AppError(403, "FORBIDDEN", "Only student accounts can perform this action.");
  }
}

export async function checkInAttendance(actor: AuthContext, payload: unknown) {
  ensureStudent(actor);
  const parsed = checkInSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid attendance payload.", parsed.error.format());
  }

  const signedPayload = verifySignedQrToken(parsed.data.token);

  if (!signedPayload) {
    throw new AppError(401, "INVALID_TOKEN", "Invalid QR token.");
  }

  if (Date.now() >= Date.parse(signedPayload.expiresAt)) {
    throw new AppError(401, "TOKEN_EXPIRED", "QR token has expired. Please re-scan.");
  }

  const attendance = await attendanceRepository.createAttendanceLog({
    sessionId: parsed.data.sessionId,
    studentId: actor.userId,
    tokenHash: hashToken(parsed.data.token),
  });

  await logEvent("attendance.checkin", {
    sessionId: parsed.data.sessionId,
    studentId: actor.userId,
  });

  return {
    attendance,
    sessionId: parsed.data.sessionId,
    studentId: actor.userId,
  };
}

export async function listClasses(actor: AuthContext) {
  ensureStudent(actor);
  return await classRepository.listByStudent(actor.userId);
}

export async function listSchedules(actor: AuthContext) {
  ensureStudent(actor);
  const { scheduleRepository } = await import("@/lib/repositories/schedule-repository");
  return await scheduleRepository.listByStudent(actor.userId);
}

export async function listAttendanceHistory(actor: AuthContext) {
  ensureStudent(actor);
  return await attendanceRepository.listLogsByStudent(actor.userId);
}
