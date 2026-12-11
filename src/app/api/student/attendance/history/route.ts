
import { listAttendanceHistory } from "@/lib/services/student-service";
import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/http";

export async function GET() {
  try {
    const actor = await requireRole("student");
    const history = await listAttendanceHistory(actor);

    return apiSuccess(history);
  } catch (error) {
    return apiError(error);
  }
}
