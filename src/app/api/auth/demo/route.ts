import { z } from "zod";

import { getDemoCredentials, isDemoMode } from "@/lib/demo";
import { AppError, apiError, apiSuccess, readJsonBody } from "@/lib/http";
import { limitAuthAttempts } from "@/lib/rate-limit";
import { loginUser } from "@/lib/services/auth-service";

const demoSchema = z.strictObject({ role: z.enum(["teacher", "student"]) });

export async function POST(request: Request) {
  try {
    if (!isDemoMode()) throw new AppError(404, "DEMO_DISABLED", "Demo sign-in is unavailable.");
    const result = demoSchema.safeParse(await readJsonBody(request));
    if (!result.success) throw new AppError(400, "VALIDATION_ERROR", "Choose Teacher or Student.");
    const credentials = getDemoCredentials(result.data.role);
    await limitAuthAttempts(credentials, "login");
    const { user } = await loginUser(credentials);
    return apiSuccess({ role: user.role });
  } catch (error) {
    return apiError(error);
  }
}
