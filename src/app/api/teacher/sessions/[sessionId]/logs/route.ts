import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { listAttendanceSessionLogs } from "@/lib/services/teacher-service";

interface RouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 60, windowMs: 60_000, prefix: "teacher:sessions:logs" });
    const { sessionId } = await context.params;
    const data = await listAttendanceSessionLogs(actor, { sessionId });
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
