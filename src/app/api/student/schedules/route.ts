
import { listSchedules } from "@/lib/services/student-service";
import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/http";

export async function GET() {
  try {
    const actor = await requireRole("student");
    const schedules = await listSchedules(actor);

    return apiSuccess(schedules);
  } catch (error) {
    return apiError(error);
  }
}
