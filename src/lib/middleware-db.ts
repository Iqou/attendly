import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest } from "next/server";

import { applicationOrigin } from "@/lib/request-policy";
import type { Database } from "@/lib/supabase-types";

type CookieUpdate = { name: string; value: string; options: CookieOptions };

export function createSupabaseProxyClient(
  request: NextRequest,
  setAll: (cookies: CookieUpdate[]) => void,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase URL and client key are required.");

  return createServerClient<Database>(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: applicationOrigin().startsWith("https:") },
    cookies: { getAll: () => request.cookies.getAll(), setAll },
  });
}
