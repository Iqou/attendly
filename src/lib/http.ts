import { NextResponse } from "next/server";
import { logEvent } from "@/lib/logging";

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(error: unknown) {
  const appError = error instanceof AppError ? error : null;
  const status = appError?.status ?? 500;
  const code = appError?.code ?? "INTERNAL_SERVER_ERROR";
  logEvent("api.error", { status, code });
  return NextResponse.json({
    ok: false,
    error: {
      code,
      message: status < 500 && appError ? appError.message : "The server could not complete this request.",
    },
  }, { status });
}

const JSON_LIMIT = 16_384;

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const mediaType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Use application/json.");
  if (Number(request.headers.get("content-length")) > JSON_LIMIT) {
    throw new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size.");
  }

  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "INVALID_JSON", "A JSON body is required.");
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > JSON_LIMIT) {
        await reader.cancel();
        throw new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size.");
      }
      text += decoder.decode(value, { stream: true });
    }
    const payload: unknown = JSON.parse(text + decoder.decode());
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new AppError(400, "INVALID_JSON", "A JSON object is required.");
    }
    return payload as Record<string, unknown>;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, "INVALID_JSON", "Invalid JSON body.");
  } finally {
    reader.releaseLock();
  }
}
