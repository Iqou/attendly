import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { limitAuthAttempts } from "@/lib/rate-limit";
import { loginUser } from "@/lib/services/auth-service";

export async function POST(request: Request) {
  try {
    const payload = await readJsonBody(request);
    await limitAuthAttempts(payload, "login");
    return apiSuccess(await loginUser(payload));
  } catch (error) {
    return apiError(error);
  }
}
