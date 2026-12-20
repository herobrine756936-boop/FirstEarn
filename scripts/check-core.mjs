// B1 integration gate. Writes one gig; use only an isolated Supabase test project.
import assert from "node:assert/strict";
import { makeApi } from "../src/lib/gigs.ts";
if (process.env.TEST_ISOLATED_CONFIRM !== "isolated-demo-only" || !process.env.TEST_API) {
  throw new Error("Set TEST_ISOLATED_CONFIRM=isolated-demo-only and TEST_API to your isolated API /api/v1.");
}
const base = process.env.TEST_API;
const origin = new URL(base).origin;
const realFetch = globalThis.fetch;
const jars = new Map();
let who = "anonymous";
globalThis.fetch = async (url, init = {}) => {
  const jar = jars.get(who) ?? new Map();
  const headers = new Headers(init.headers);
  headers.set("origin", origin);
  headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  const response = await realFetch(url, { ...init, headers });
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(";")[0], split = pair.indexOf("=");
    const name = pair.slice(0, split), value = pair.slice(split + 1);
    if (!value || /max-age=0/i.test(cookie)) jar.delete(name); else jar.set(name, value);
  }
  jars.set(who, jar);
  return response;
};
const api = makeApi(base);
const bad = (promise, status) => assert.rejects(promise, e => e.status === status);
async function login(id) {
  who = id;
  const email = process.env[id.toUpperCase() + "_EMAIL"], password = process.env.TEST_PASSWORD;
  if (!email || !password) throw new Error("Supply all four demo emails and TEST_PASSWORD privately.");
  return api.login(email, password);
}
await bad(api.me(), 401);
await bad(api.login("invalid@demo.test", "invalid-password"), 401);
const employer = await login("employer");
assert.equal(employer.role, "employer");
assert.equal(employer.firstEligible, false);
await bad(api.profile(["html"]), 403);
const input = { title: "B1 integration gig", description: "Isolated integration check", amountInr: 500, skills: ["html", "css"], firstOnly: true };
for (const amountInr of [-1, 0, 1.5, 2147483648]) await bad(api.postGig({ ...input, amountInr }), 400);
await bad(api.postGig({ ...input, skills: ["html", "html"] }), 400);
await bad(api.postGig({ ...input, company: "Forged company" }), 400);
const gig = await api.postGig(input);
assert.equal(gig.company, employer.name);
assert.equal(gig.status, "open");
assert.ok((await api.gigs()).some(g => g.id === gig.id));
await login("other");
assert.ok(!(await api.gigs()).some(g => g.id === gig.id));
const student = await login("student");
assert.ok((await api.gigs()).some(g => g.id === gig.id));
const updated = await api.profile(["html", "css"]);
assert.equal(updated.id, student.id);
assert.equal(updated.firstEligible, student.firstEligible);
assert.deepEqual(updated.skills, ["html", "css"]);
await bad(api.postGig(input), 403);
const forged = await globalThis.fetch(base + "/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ skills: ["html"], role: "employer", firstEligible: true }) });
assert.equal(forged.status, 400);
for (const requestOrigin of [null, "https://wrong-origin.example"]) {
  const headers = { "content-type": "application/json" };
  if (requestOrigin) headers.origin = requestOrigin;
  const result = await realFetch(base + "/login", { method: "POST", headers, body: "{}" });
  assert.equal(result.status, 403);
}
await api.logout();
assert.equal(jars.get(who).size, 0);
await bad(api.me(), 401);
who = "employer";
assert.equal((await api.me()).id, employer.id);
console.log("PASS: B1 login/logout, separate sessions, profile, price validation, ownership and origin checks.");
