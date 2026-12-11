import { z } from "zod";

import { requireAuth } from "@/lib/auth";
import { createSupabaseRouteClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import { logEvent } from "@/lib/logging";
import { profileRepository } from "@/lib/repositories/profile-repository";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const registerSchema = z.strictObject({
  email,
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value) <= 72),
  fullName: z.string().trim().min(2).max(100),
});
const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(72),
  role: z.enum(["student", "teacher"]).optional(),
});

export async function registerUser(payload: unknown) {
  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Enter a name, a valid email, and a password of at least 12 characters.");
  }

  const supabase = await createSupabaseRouteClient();
  const { email, password, fullName } = parsed.data;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (data.session) {
    await supabase.auth.signOut({ scope: "local" });
    throw new AppError(503, "EMAIL_VERIFICATION_REQUIRED", "Email confirmation must be enabled before registration can be used.");
  }
  if (error && error.code !== "user_already_exists") {
    const throttled = error.status === 429;
    throw new AppError(throttled ? 429 : 400, "REGISTRATION_FAILED",
      throttled ? "Wait before requesting another confirmation email." : "Registration could not be completed.");
  }

  return { message: "If registration can proceed, check your inbox for a confirmation email." };
}

export async function loginUser(payload: unknown) {
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Invalid sign-in details.");

  const supabase = await createSupabaseRouteClient();
  const { email, password, role } = parsed.data;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user?.email_confirmed_at) {
    if (data.session) await supabase.auth.signOut({ scope: "local" });
    throw new AppError(401, "INVALID_CREDENTIALS", "Use a verified email address and the matching password.");
  }

  const profile = await profileRepository.getById(supabase, data.user.id);
  if (!profile || (role && role !== profile.role)) {
    await supabase.auth.signOut({ scope: "local" });
    throw new AppError(403, "ROLE_MISMATCH", "This account cannot sign in to the selected workspace.");
  }

  logEvent("auth.login", { role: profile.role });
  return { user: { userId: profile.id, email: profile.email, fullName: profile.full_name, role: profile.role } };
}

export async function logoutUser() {
  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw new AppError(400, "LOGOUT_FAILED", "Unable to sign out.");
}

export async function getCurrentUser() {
  return requireAuth();
}
