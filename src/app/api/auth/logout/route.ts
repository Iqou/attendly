import { apiError, apiSuccess } from "@/lib/http";
import { logoutUser } from "@/lib/services/auth-service";

export async function POST() {
  try {
    await logoutUser();
    return apiSuccess({ message: "Logged out" });
  } catch (error) {
    return apiError(error);
  }
}
