import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { applicationOrigin } from "@/lib/request-policy";
import type { Database } from "@/lib/supabase-types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function requireEnv(value: string | undefined, name: string) {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

let adminClient: SupabaseClient<Database> | null = null;

export async function createSupabaseRouteClient() {
  const cookieStore = await cookies();
  const url = requireEnv(supabaseUrl, "NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = requireEnv(supabaseAnonKey, "NEXT_PUBLIC_SUPABASE_ANON_KEY");

  return createServerClient<Database>(url, anonKey, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: applicationOrigin().startsWith("https:") },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Route handlers support writing cookies. Ignore in unsupported contexts.
        }
      },
    },
  });
}

export function createSupabaseAdminClient() {
  if (!adminClient) {
    const url = requireEnv(supabaseUrl, "NEXT_PUBLIC_SUPABASE_URL");
    adminClient = createClient<Database>(
      url,
      requireEnv(supabaseServiceRoleKey, "SUPABASE_SERVICE_ROLE_KEY"),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      },
    );
  }

  return adminClient;
}
