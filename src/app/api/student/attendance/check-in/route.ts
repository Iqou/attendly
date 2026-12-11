import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { checkInAttendance } from "@/lib/services/student-service";

export async function POST(request: Request) {
  try {
    const actor = await requireRole("student");
    await enforceRateLimit(actor.userId, { limit: 10, windowMs: 60_000, prefix: "attendance:checkin" });
    const payload = await readJsonBody(request);
    const data = await checkInAttendance(actor, payload);
    return apiSuccess(data, 201);
  } catch (error) {
    return apiError(error);
  }
}
