import { createSupabaseRouteClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import { profileRepository } from "@/lib/repositories/profile-repository";
import type { AuthContext, Role } from "@/lib/types";

export async function requireAuth(): Promise<AuthContext> {
  const supabase = await createSupabaseRouteClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user?.email_confirmed_at) {
    throw new AppError(401, "UNAUTHENTICATED", "Sign in with a verified email address.");
  }

  const profile = await profileRepository.getById(supabase, user.id);
  if (!profile) {
    throw new AppError(403, "PROFILE_NOT_FOUND", "Your account profile is unavailable.");
  }

  return {
    userId: user.id,
    email: profile.email,
    role: profile.role,
    fullName: profile.full_name,
  };
}

export async function requireRole(role: Role) {
  const auth = await requireAuth();
  if (auth.role !== role) {
    throw new AppError(403, "FORBIDDEN", "Insufficient role privileges.");
  }
  return auth;
}
