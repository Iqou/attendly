
import { listClasses } from "@/lib/services/student-service";
import { requireRole } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/http";

export async function GET() {
  try {
    const actor = await requireRole("student");
    const classes = await listClasses(actor);

    return apiSuccess(classes);
  } catch (error) {
    return apiError(error);
  }
}
