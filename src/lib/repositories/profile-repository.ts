import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseAdminClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { Database } from "@/lib/supabase-types";

const PROFILE_COLUMNS = "id, email, full_name, role, created_at";

async function getById(db: SupabaseClient<Database>, id: string) {
  const { data, error } = await db.from("profiles").select(PROFILE_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new AppError(500, "PROFILE_FETCH_FAILED", "Unable to read the account profile.");
  return data;
}

// Enrollment resolves a verified student email after the teacher's class ownership check.
async function getStudentByEmail(email: string) {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.from("profiles").select("id").eq("email", email).eq("role", "student").maybeSingle();
  if (error) throw new AppError(500, "STUDENT_FETCH_FAILED", "Unable to look up the student.");
  return data;
}

export const profileRepository = { getById, getStudentByEmail };
