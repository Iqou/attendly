import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createAttendanceSession } from "@/lib/services/teacher-service";

export async function POST(request: Request) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 20, windowMs: 60_000, prefix: "teacher:sessions:create" });
    const payload = await readJsonBody(request);
    const data = await createAttendanceSession(actor, payload);
    return apiSuccess(data, 201);
  } catch (error) {
    return apiError(error);
  }
}
