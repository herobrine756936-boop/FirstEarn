// Real Next handlers, fake configuration, no external service or credentials.
// Covers HTTP boundaries only, not authenticated Supabase flows or SQL policies.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const base = "http://127.0.0.1:3510";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3510"], {
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, SUPABASE_URL: "http://127.0.0.1:1", SUPABASE_ANON_KEY: "test-placeholder", SUPABASE_SERVICE_ROLE_KEY: "test-placeholder" },
});
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Next startup timed out")), 30000);
    server.once("error", reject);
    server.once("exit", code => { clearTimeout(timer); reject(new Error(`Next exited: ${code}`)); });
    server.stdout.on("data", chunk => { if (String(chunk).includes("Ready")) { clearTimeout(timer); resolve(); } });
    server.stderr.on("data", chunk => process.stderr.write(chunk));
  });
  async function check(path, status, code, init) {
    const response = await fetch(base + "/api/v1" + path, init);
    assert.equal(response.status, status, path);
    assert.match(response.headers.get("content-type"), /application\/json/);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal((await response.json()).error.code, code);
  }
  for (const path of ["/me", "/gigs"]) await check(path, 401, "AUTH");
  for (const path of ["/profile", "/gigs", "/logout"]) {
    await check(path, 401, "AUTH", { method: "POST", headers: { origin: base, "content-type": "application/json" }, body: "{}" });
  }
  for (const origin of [null, "https://evil.example"]) {
    const headers = { "content-type": "application/json", "x-firstearn-method": "GET", "x-firstearn-origin": "https://evil.example" };
    if (origin) headers.origin = origin;
    await check("/login", 403, "FORBIDDEN", { method: "POST", headers, body: "{}" });
  }
  for (const body of ["{}", "not-json", '{"email":"x@demo.test","password":"x","role":"employer"}']) {
    await check("/login", 400, "INVALID", { method: "POST", headers: { origin: base, "content-type": "application/json" }, body });
  }
  console.log("PASS: real Next HTTP handlers reject anonymous access, invalid JSON, forbidden fields and missing/cross-site origins; all errors are uncached JSON.");
} finally { server.kill(); }
