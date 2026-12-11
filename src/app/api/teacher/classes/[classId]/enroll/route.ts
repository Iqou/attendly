import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { enrollStudent } from "@/lib/services/teacher-service";

interface RouteContext {
  params: Promise<{ classId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 20, windowMs: 60_000, prefix: "teacher:classes:enroll" });
    const { classId } = await context.params;
    const payload = await readJsonBody(request);

    const data = await enrollStudent(actor, {
      ...payload,
      classId,
    });

    return apiSuccess(data, 201);
  } catch (error) {
    return apiError(error);
  }
}
