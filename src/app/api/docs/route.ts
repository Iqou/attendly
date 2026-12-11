import { NextResponse } from "next/server";
import { buildOpenApiSpec } from "@/lib/swagger/openapi";

export function GET() {
  return NextResponse.json(buildOpenApiSpec());
}
