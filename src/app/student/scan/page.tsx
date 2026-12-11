"use client";

import { Sora } from "next/font/google";
import { BrowserCodeReader, BrowserQRCodeReader } from "@zxing/browser";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const sora = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

type ScanState = "idle" | "scanning" | "found" | "error";

function isValidSessionId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function parseQrPayload(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const sessionId = typeof parsed.sessionId === "string" ? parsed.sessionId.trim() : "";
    const token = typeof parsed.token === "string" ? parsed.token.trim() : "";

    if (!isValidSessionId(sessionId) || token.length < 8 || token.length > 512) {
      return null;
    }

    return { sessionId, token };
  } catch {
    return null;
  }
}

export default function StudentScanPage() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [token, setToken] = useState("");
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [scanError, setScanError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanLockRef = useRef(false);
  const scanAbortRef = useRef(false);

  useEffect(() => {
    async function bootstrap() {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      const result = await response.json();

      if (!response.ok || !result?.ok || result?.data?.role !== "student") {
        router.push("/student/dashboard");
      }
    }

    void bootstrap();
  }, [router]);

  useEffect(() => {
    const videoEl = videoRef.current;
    return () => {
      scanAbortRef.current = true;
      if (videoEl) {
        BrowserCodeReader.cleanVideoSource(videoEl);
      }
      if (videoEl) {
        BrowserCodeReader.cleanVideoSource(videoEl);
      }
      BrowserCodeReader.releaseAllStreams();
    };
  }, []);

  function stopScanner(nextState: ScanState) {
    scanAbortRef.current = true;
    if (videoRef.current) {
      BrowserCodeReader.cleanVideoSource(videoRef.current);
    }
    BrowserCodeReader.releaseAllStreams();
    setScanState(nextState);
  }

  async function startScanner() {
    setScanError(null);
    setError(null);

    if (scanState === "scanning") {
      return;
    }

    if (!videoRef.current) {
      setScanError("Camera element not ready.");
      setScanState("error");
      return;
    }

    scanLockRef.current = false;
    scanAbortRef.current = false;
    const reader = new BrowserQRCodeReader();
    setScanState("scanning");

    try {
      const result = await reader.decodeOnceFromVideoDevice(undefined, videoRef.current);

      if (scanAbortRef.current) {
        if (videoRef.current) {
          BrowserCodeReader.cleanVideoSource(videoRef.current);
        }
        BrowserCodeReader.releaseAllStreams();
        return;
      }

      if (!result || scanLockRef.current) {
        return;
      }

      const payload = parseQrPayload(result.getText());
      if (!payload) {
        scanLockRef.current = true;
        setScanError("Invalid QR payload. Ask your teacher to regenerate the QR code.");
        stopScanner("error");
        return;
      }

      scanLockRef.current = true;
      setSessionId(payload.sessionId);
      setToken(payload.token);
      if (videoRef.current) {
        BrowserCodeReader.cleanVideoSource(videoRef.current);
      }
      BrowserCodeReader.releaseAllStreams();
      setScanState("found");
      void submitCheckIn(payload.sessionId, payload.token);
    } catch {
      if (scanAbortRef.current) {
        if (videoRef.current) {
          BrowserCodeReader.cleanVideoSource(videoRef.current);
        }
        BrowserCodeReader.releaseAllStreams();
        return;
      }

      setScanError("Unable to access the camera. Allow permission or use HTTPS.");
      stopScanner("error");
    }
  }

  async function submitCheckIn(nextSessionId: string, nextToken: string) {
    setMessage(null);
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/student/attendance/check-in", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          sessionId: nextSessionId,
          token: nextToken,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result?.ok) {
        setError(result?.error?.message ?? "Unable to check in.");
        return;
      }

      setMessage("Attendance recorded successfully.");
      setSessionId("");
      setToken("");
      setScanState("idle");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sessionId || !token) {
      setError("Session ID and token are required.");
      return;
    }

    await submitCheckIn(sessionId, token);
  }

  return (
    <main className={`min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.08),_transparent_25%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] text-slate-900 ${sora.className}`}>
      <div className="mx-auto max-w-6xl p-8">
          <section className="space-y-6">
            <header className="rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-sm backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-700">Student Check-in</p>
              <h2 className="mt-3 text-3xl font-semibold text-slate-900 md:text-4xl">Scan the QR and confirm attendance</h2>
              <p className="mt-3 max-w-3xl text-sm text-slate-600">
                Use your camera to scan the QR code from your teacher. The payload fills automatically and submits securely.
              </p>
            </header>

            {message ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p> : null}
            {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

            <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
              <section id="camera" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Scan QR code</h3>
                    <p className="mt-1 text-sm text-slate-600">Allow camera access and point at the QR.</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${scanState === "scanning" ? "bg-emerald-100 text-emerald-700" : scanState === "found" ? "bg-sky-100 text-sky-700" : scanState === "error" ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500"}`}>
                    {scanState === "scanning" ? "Scanning" : scanState === "found" ? "Captured" : scanState === "error" ? "Error" : "Idle"}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <video ref={videoRef} className="aspect-[4/3] w-full object-cover" autoPlay muted playsInline />
                    {scanState !== "scanning" ? (
                      <div className="pointer-events-none absolute inset-0 grid place-items-center bg-white/75 text-sm text-slate-500">
                        Camera paused
                      </div>
                    ) : null}
                  </div>

                  {scanError ? <p className="text-xs text-rose-600">{scanError}</p> : null}

                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={startScanner} disabled={scanState === "scanning"} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
                      Start camera
                    </button>
                    <button type="button" onClick={() => stopScanner("idle")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900">
                      Stop camera
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">Camera access works on HTTPS or localhost only.</p>
                </div>
              </section>

              <div className="space-y-6">
                <section id="manual" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-slate-900">Manual check-in</h3>
                  <p className="mt-2 text-sm text-slate-600">If the camera is unavailable, paste the QR payload values here.</p>
                  <form onSubmit={handleCheckIn} className="mt-4 space-y-3">
                    <input value={sessionId} onChange={(event) => setSessionId(event.target.value)} placeholder="Session UUID" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                    <input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Token" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                    <button disabled={isSubmitting} className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
                      {isSubmitting ? "Submitting..." : "Submit check-in"}
                    </button>
                  </form>
                </section>

                <section id="status" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-slate-900">Status panel</h3>
                  <div className="mt-4 grid gap-3 text-sm text-slate-700">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Session ID</p>
                      <p className="mt-2 break-all text-slate-900">{sessionId || "Waiting for scan"}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Token</p>
                      <p className="mt-2 break-all text-slate-900">{token || "Waiting for scan"}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Scan state</p>
                      <p className="mt-2 text-slate-900">{scanState}</p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </section>
      </div>
    </main>
  );
}
