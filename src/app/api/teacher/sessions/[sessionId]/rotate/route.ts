import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { rotateAttendanceSessionToken } from "@/lib/services/teacher-service";

interface RouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 30, windowMs: 60_000, prefix: "teacher:sessions:rotate" });
    const { sessionId } = await context.params;
    const payload = await readJsonBody(request);

    const data = await rotateAttendanceSessionToken(actor, {
      ...payload,
      sessionId,
    });

    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
