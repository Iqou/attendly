import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { listClassAttendanceLogs } from "@/lib/services/teacher-service";

interface RouteContext {
  params: Promise<{ classId: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 60, windowMs: 60_000, prefix: "teacher:classes:logs" });
    const { classId } = await context.params;
    const data = await listClassAttendanceLogs(actor, classId);
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
