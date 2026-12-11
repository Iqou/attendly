import { isDemoMode } from "@/lib/demo";
import { AppError, apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { limitAuthAttempts } from "@/lib/rate-limit";
import { registerUser } from "@/lib/services/auth-service";

export async function POST(request: Request) {
  try {
    if (isDemoMode()) throw new AppError(403, "REGISTRATION_DISABLED", "Use the Teacher or Student demo to explore Attendly.");
    const payload = await readJsonBody(request);
    await limitAuthAttempts(payload, "register");
    return apiSuccess(await registerUser(payload), 202);
  } catch (error) {
    return apiError(error);
  }
}
