import { apiError, apiSuccess } from "@/lib/http";
import { getCurrentUser } from "@/lib/services/auth-service";

export async function GET() {
  try {
    const data = await getCurrentUser();
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
