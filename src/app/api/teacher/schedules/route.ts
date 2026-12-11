import { requireRole } from "@/lib/auth";
import { AppError, apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createSchedule, listSchedules } from "@/lib/services/teacher-service";

export async function GET(request: Request) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 60, windowMs: 60_000, prefix: "teacher:schedules:get" });
    const url = new URL(request.url);
    const classId = url.searchParams.get("classId");

    if (!classId) {
      throw new AppError(400, "VALIDATION_ERROR", "classId query parameter is required.");
    }

    const data = await listSchedules(actor, classId);
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 20, windowMs: 60_000, prefix: "teacher:schedules:post" });
    const payload = await readJsonBody(request);
    const data = await createSchedule(actor, payload);
    return apiSuccess(data, 201);
  } catch (error) {
    return apiError(error);
  }
}
