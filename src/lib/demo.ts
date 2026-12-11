import { AppError } from "@/lib/http";
import type { Role } from "@/lib/types";

export function isDemoMode() {
  return process.env.ATTENDLY_DEMO_MODE === "true";
}

export function getDemoCredentials(role: Role) {
  const password = role === "teacher" ? process.env.DEMO_TEACHER_PASSWORD : process.env.DEMO_STUDENT_PASSWORD;
  if (!password) throw new AppError(503, "DEMO_UNAVAILABLE", "The demo is temporarily unavailable.");
  const email = role === "teacher" ? "teacher-demo@example.com" : "student-demo@example.com";
  return { role, email, password };
}

export function requireEditableClassSetup() {
  if (isDemoMode()) {
    throw new AppError(403, "DEMO_CLASS_SETUP", "The demo uses a preset class, schedule, and enrollment.");
  }
}
