import { NextResponse } from "next/server";

import { createSupabaseRouteClient } from "@/lib/db";
import { applicationOrigin } from "@/lib/request-policy";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token_hash");
  const redirect = new URL("/login", applicationOrigin());
  if (token && token.length <= 512) {
    const supabase = await createSupabaseRouteClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: token, type: "email" });
    if (!error) {
      await supabase.auth.signOut({ scope: "local" });
      redirect.searchParams.set("confirmation", "success");
      return NextResponse.redirect(redirect);
    }
  }
  redirect.searchParams.set("confirmation", "failed");
  return NextResponse.redirect(redirect);
}
