import { NextResponse } from "next/server";

import { isDemoMode } from "@/lib/demo";

export async function GET() {
  return NextResponse.json({
    ok: true,
    data: {
      message: "Auth API root",
      endpoints: [
        isDemoMode() ? "POST /api/auth/demo" : "POST /api/auth/register",
        "POST /api/auth/login",
        "POST /api/auth/logout",
        "GET /api/auth/me",
      ],
    },
  });
}
