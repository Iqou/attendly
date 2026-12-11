import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const socket = createServer().listen(0, "127.0.0.1");
await once(socket, "listening");
const port = socket.address().port;
await new Promise(resolve => socket.close(resolve));
const origin = "http://127.0.0.1:" + port;
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  env: {
    ...process.env,
    APP_ORIGIN: origin,
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-smoke-placeholder",
    NEXT_TELEMETRY_DISABLED: "1",
  },
  stdio: "inherit",
});
try {
  let response;
  for (let attempt = 0; attempt < 60; attempt++) {
    response = await fetch(origin, { signal: AbortSignal.timeout(1_000) }).catch(() => undefined);
    if (response) break;
    assert.equal(app.exitCode, null, "Next.js exited before becoming ready");
    await delay(250);
  }
  assert.equal(response?.status, 200);
  const html = await response.text();
  assert.match(html, /QR attendance for the classroom/);
  const csp = response.headers.get("content-security-policy");
  const nonce = csp?.match(/'nonce-([^']+)'/)?.[1];
  assert(nonce, "the proxy must send a script nonce");
  assert(html.includes('nonce="' + nonce + '"'), "the proxy nonce must reach the rendered scripts");
  const docs = await fetch(origin + "/docs");
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /Attendance API/);
  assert.notEqual(docs.headers.get("content-security-policy"), csp);
  const api = await fetch(origin + "/api/docs");
  assert.equal((await api.json()).openapi, "3.0.3");
  const protectedPage = await fetch(origin + "/teacher/dashboard", { redirect: "manual" });
  assert.equal(protectedPage.status, 307);
  assert.equal(new URL(protectedPage.headers.get("location"), origin).href, origin + "/login");
  const protectedApi = await fetch(origin + "/api/teacher/classes");
  assert.equal(protectedApi.status, 401);
  const mutation = await fetch(origin + "/api/auth/login", {
    method: "POST", headers: { origin: "https://other.example.com", "content-type": "application/json" }, body: "{}",
  });
  assert.equal(mutation.status, 403);
  const badBody = await fetch(origin + "/api/auth/login", {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: "[",
  });
  assert.equal(badBody.status, 400);
  console.log("Production smoke checks passed.");
} finally {
  app.kill();
  if (app.exitCode === null && app.signalCode === null) await once(app, "exit");
}
