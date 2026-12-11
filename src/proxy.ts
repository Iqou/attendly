import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseProxyClient } from "@/lib/middleware-db";
import { allowsApiRequest, applicationOrigin, contentSecurityPolicy } from "@/lib/request-policy";

function protectedRole(path: string) {
  if (path === "/teacher" || path.startsWith("/teacher/")) return "teacher";
  if (path === "/student" || path.startsWith("/student/")) return "student";
  return null;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const nonce = randomBytes(16).toString("base64");
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const headers = new Headers(request.headers);
  headers.set("content-security-policy", policy);
  let response = NextResponse.next({ request: { headers } });

  if (path.startsWith("/api/") && !allowsApiRequest(request.method, request.headers.get("origin"))) {
    response = NextResponse.json({ ok: false, error: {
      code: "ORIGIN_NOT_ALLOWED", message: "Use this application's origin.",
    } }, { status: 403 });
  } else {
    const role = protectedRole(path);
    if (role) {
      const supabase = createSupabaseProxyClient(request, (cookies) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        headers.set("cookie", request.cookies.toString());
        response = NextResponse.next({ request: { headers } });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      });
      const { data: { user } } = await supabase.auth.getUser();
      const profile = user?.email_confirmed_at
        ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
        : null;
      if (profile?.data?.role !== role) {
        const target = profile?.data?.role === "teacher" ? "/teacher/dashboard"
          : profile?.data?.role === "student" ? "/student/dashboard" : "/login";
        const redirect = NextResponse.redirect(new URL(target, applicationOrigin()));
        response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
        response = redirect;
      }
    }
  }

  response.headers.set("content-security-policy", policy);
  response.headers.set("cache-control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
