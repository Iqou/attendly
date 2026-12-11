import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createClass, listClasses } from "@/lib/services/teacher-service";

export async function GET() {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 60, windowMs: 60_000, prefix: "teacher:classes:get" });
    const data = await listClasses(actor);
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireRole("teacher");
    await enforceRateLimit(actor.userId, { limit: 20, windowMs: 60_000, prefix: "teacher:classes:post" });
    const payload = await readJsonBody(request);
    const data = await createClass(actor, payload);
    return apiSuccess(data, 201);
  } catch (error) {
    return apiError(error);
  }
}
