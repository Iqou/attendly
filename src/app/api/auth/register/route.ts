import { apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { limitAuthAttempts } from "@/lib/rate-limit";
import { registerUser } from "@/lib/services/auth-service";

export async function POST(request: Request) {
  try {
    const payload = await readJsonBody(request);
    await limitAuthAttempts(payload, "register");
    return apiSuccess(await registerUser(payload), 202);
  } catch (error) {
    return apiError(error);
  }
}
