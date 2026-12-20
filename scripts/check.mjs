// Run on Node 24. Use only an isolated test database with fresh accounts.
import assert from "node:assert/strict";
import { makeApi } from "../src/lib/gigs.ts";
const base = process.env.TEST_API || "http://127.0.0.1:4310/api/v1";
const realFetch = globalThis.fetch;
let who = "";
const jars = new Map();
globalThis.fetch = async (url, init) => {
  const jar = jars.get(who) || new Map();
  const cookie = [...jar].map(([k, v]) => k + "=" + v).join("; ");
  const r = await realFetch(url, {
    ...init,
    headers: { ...init.headers, cookie, origin: new URL(base).origin },
  });
  for (const s of r.headers.getSetCookie()) {
    const pair = s.split(";")[0],
      i = pair.indexOf("=");
    jar.set(pair.slice(0, i), pair.slice(i + 1));
  }
  jars.set(who, jar);
  return r;
};
const api = makeApi(base);
const login = async (id) => {
  who = id;
  return api.login(
    process.env[id.toUpperCase() + "_EMAIL"] || id + "@demo.test",
    process.env.TEST_PASSWORD || "demo",
  );
};
const bad = (p, status) => assert.rejects(p, (e) => e.status === status);
await bad(api.me(), 401);
await login("employer");
const input = {
  title: "Fix a mobile landing page",
  description: "Make the signup button visible at 360px.",
  skills: ["html", "css"],
  amountInr: 500,
  firstOnly: true,
};
await bad(api.postGig({ ...input, amountInr: -1 }), 400);
const g = await api.postGig(input);
const pending = await api.postGig({ ...input, title: "Second first-only gig" });
const regular = await api.postGig({
  ...input,
  title: "Open to everyone",
  firstOnly: false,
});
await login("student");
assert.equal((await api.profile(["html", "css"])).firstEligible, true);
assert.ok((await api.gigs()).some((x) => x.id === g.id));
await bad(api.postGig(input), 403);
const mock =
  !process.env.TEST_API || process.env.TEST_API.includes("127.0.0.1:4310");
const quizBank = await api.questions(true);
assert.equal(quizBank.length, mock ? 175 : 3);
const { extra } = await import("./more-checks.mjs");
async function quiz(skill, score) {
  const batch = quizBank.filter((q) => q.skill === skill);
  assert.equal(batch.length, 5);
  const keys = [
    { html: 0, css: 1, javascript: 1, figma: 2 }[skill],
    ...extra[skill].map((row) => row[2]),
  ];
  return api.assess(
    Object.fromEntries(
      batch.map((q, i) => [q.id, (keys[i] + Number(i >= score)) % 3]),
    ),
    skill,
  );
}
async function web(q1, q2, q3) {
  if (!mock) return api.assess({ q1, q2, q3 });
  await quiz("html", q1 === 0 ? 5 : 1);
  await quiz("css", q2 === 1 ? 5 : 0);
  await quiz("javascript", q3 === 1 ? 4 : 2);
}
await web(0, 0, 0);
assert.equal((await api.matches()).find((x) => x.gigId === g.id).percent, 50);
await bad(api.apply(g.id), 409);
await web(0, 1, 0);
assert.deepEqual((await api.proof()).passed.sort(), ["css", "html"]);
const match = async (gig) =>
  (await api.matches()).find((x) => x.gigId === gig.id);
assert.equal((await match(g)).percent, 100);
assert.equal((await match(g)).eligible, true);
const e = await api.apply(g.id);
const waiting = await api.apply(pending.id);
const declined = await api.apply(regular.id);
await web(0, 1, 1);
await bad(api.hire(e.id), 403);
await bad(api.submit(e.id, "https://example.org/early"), 409);
await bad(api.apply(g.id), 409);
await login("peer");
await web(0, 1, 1);
const peer = await api.apply(g.id);
await login("other");
await bad(api.applicants(g.id), 403);
await bad(api.hire(e.id), 403);
await bad(api.reject(e.id), 403);
who = "employer";
const rejected = await api.reject(declined.id);
assert.equal(rejected.stage, "rejected");
assert.equal(rejected.studentName, null);
await bad(api.hire(declined.id), 409);
who = "student";
await assert.rejects(api.apply(regular.id), { status: 409, code: "DUPLICATE" });
who = "employer";
const list = await api.applicants(g.id);
assert.equal(list.length, 2);
assert.equal(new Set(list.map((x) => x.alias)).size, 2);
assert.deepEqual(list.find((x) => x.id === e.id).proof.sort(), ["css", "html"]);
for (const x of list) {
  assert.equal(x.studentName, null);
  assert.equal(x.workUrl, null);
  assert.equal(x.receipt, null);
  assert.deepEqual(
    Object.keys(x).sort(),
    [
      ...(mock ? ["scores"] : []),
      "alias",
      "gigId",
      "id",
      "proof",
      "receipt",
      "stage",
      "studentName",
      "workUrl",
    ].sort(),
  );
}
await bad(api.approve(e.id), 409);
const hired = await api.hire(e.id);
assert.equal(hired.stage, "hired");
assert.ok(hired.studentName);
assert.equal(hired.receipt, null);
await bad(api.hire(peer.id), 409);
await bad(api.approve(e.id), 409);
assert.equal(
  (await api.applicants(g.id)).find((x) => x.id === peer.id).studentName,
  null,
);
who = "peer";
assert.equal(
  (await api.mine()).find((x) => x.id === peer.id).stage,
  "rejected",
);
await bad(api.submit(e.id, "https://example.org/"), 403);
who = "student";
assert.equal((await match(g)).eligible, false);
assert.equal((await api.me()).firstEligible, true);
for (const url of [
  "http://example.org/",
  "https:example.org",
  "https://",
  "https://example.org/bad path",
])
  await bad(api.submit(e.id, url), 400);
const submitted = await api.submit(e.id, "https://example.org/work");
assert.equal(submitted.stage, "submitted");
assert.equal(submitted.workUrl, "https://example.org/work");
await bad(api.approve(e.id), 403);
await bad(api.submit(e.id, "https://example.org/again"), 409);
who = "other";
await bad(api.approve(e.id), 403);
who = "employer";
const [paid, retry] = await Promise.all([api.approve(e.id), api.approve(e.id)]);
assert.deepEqual(paid.receipt, retry.receipt);
assert.equal(paid.stage, "paid");
assert.equal((await api.gigs()).find((x) => x.id === g.id).status, "completed");
await assert.rejects(api.hire(waiting.id), { status: 409, code: "INELIGIBLE" });
assert.equal(paid.receipt.amountInr, 500);
assert.equal(paid.receipt.simulated, true);
assert.equal((await api.approve(e.id)).receipt.id, paid.receipt.id);
who = "student";
assert.equal((await api.me()).firstEligible, false);
const history = await api.mine();
assert.deepEqual(
  history.filter((x) => x.receipt).map((x) => x.receipt),
  [paid.receipt],
);
assert.equal(history.find((x) => x.id === e.id).stage, "paid");
assert.equal((await match(pending)).eligible, false);
assert.equal((await match(regular)).eligible, true);
await api.logout();
await bad(api.me(), 401);
console.log(
  "PASS • four sessions, blind review, role checks, skill gap, ₹500 flow and repeat approval",
);

if (
  !process.env.TEST_API ||
  process.env.TEST_API === "http://127.0.0.1:4310/api/v1"
) {
  // Open submissions require no assessment. Only the owner can close the contest.
  who = "employer";
  const challenge = await api.postGig({
    ...input,
    title: "Poster",
    mode: "challenge",
    firstOnly: false,
    skills: [],
    deadline: new Date(Date.now() + 3600000).toISOString(),
  });
  const direct = await api.postGig({
    ...input,
    mode: "direct",
    firstOnly: false,
  });
  await login("student");
  await bad(api.apply(direct.id), 400);
  await bad(
    api.apply(direct.id, { days: 2, approach: "email@example.org" }),
    400,
  );
  const proposal = await api.apply(direct.id, {
    days: 2,
    approach: "Test the layout on mobile",
  });
  await bad(api.enter(challenge.id, { text: "" }), 400);
  const one = await api.enter(challenge.id, { text: "First poster" });
  await bad(api.enter(challenge.id, { text: "Duplicate" }), 409);
  await bad(api.award(one.id), 403);
  who = "peer";
  await web(2, 2, 2);
  const two = await api.enter(challenge.id, { text: "Second poster" });
  who = "other";
  await bad(api.award(two.id), 403);
  who = "employer";
  assert.equal((await api.applicants(direct.id))[0].pitch.days, 2);
  await bad(api.award(proposal.id), 409);
  await bad(api.approve(one.id), 409);
  await bad(api.hire(two.id), 409);
  for (const candidate of await api.applicants(challenge.id)) {
    assert.equal(candidate.studentName, null);
    assert.ok(candidate.solution.text);
    assert.ok(!("owner" in candidate));
  }
  const winner = await api.award(two.id);
  assert.equal(winner.receipt.amountInr, 500);
  assert.deepEqual((await api.award(two.id)).receipt, winner.receipt);
  await bad(api.award(one.id), 409);
  who = "student";
  assert.equal(
    (await api.mine()).find((e) => e.id === one.id).stage,
    "rejected",
  );
  who = "peer";
  assert.equal((await api.me()).firstEligible, false);
  console.log(
    "PASS • direct pitches, open entries, blind review, one winner and repeat payout protection",
  );
  who = "employer";
  const custom = await api.postGig({
    ...input,
    mode: "direct",
    skills: ["Drone photography"],
    firstOnly: false,
  });
  who = "student";
  await api.profile(["DRONE photography"]);
  assert.equal((await match(custom)).eligible, true);
  await bad(api.profile(["Canva", "canva"]), 400);
  await api.profile([]);
  assert.equal((await match(custom)).eligible, false);
  assert.equal((await api.me()).profileReady, true);
  console.log("PASS • custom skill matching, duplicates and profile edits");

  const bank = await api.questions(true);
  assert.equal(new Set(bank.map((q) => q.skill)).size, 35);
  assert.ok(
    bank.every(
      (q) => Object.keys(q).sort().join(",") === "id,options,prompt,skill",
    ),
  );
  const listing = (await api.gigs()).find((g) => g.skills.includes("Figma"));
  await api.profile(["Figma"]);
  assert.equal((await match(listing)).eligible, false);
  await bad(api.assess({ q1: 0 }, "figma"), 400);
  await quiz("figma", 2);
  assert.equal((await match(listing)).eligible, false);
  await quiz("figma", 3);
  assert.equal((await match(listing)).eligible, true);
  await web(0, 0, 0);
  assert.ok((await api.proof()).passed.includes("figma"));
  console.log("PASS • 35 skill checks, independent retries and matching");
  who = "employer";
  const audioGig = await api.postGig({
    ...input,
    mode: "challenge",
    title: "Record a voiceover",
    skills: ["Voiceover"],
    firstOnly: false,
    deadline: new Date(Date.now() + 3600000).toISOString(),
  });
  assert.equal(audioGig.format, "audio");
  who = "student";
  await bad(api.enter(audioGig.id, { text: "No clip" }), 400);
  await bad(
    api.enter(audioGig.id, { text: "", clip: "data:video/mp4;base64,AAAA" }),
    400,
  );
  const sound =
    "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
  const recording = await api.enter(audioGig.id, { text: "", clip: sound });
  assert.equal(recording.clipKind, "audio");
  assert.match(await api.clip(recording.id), /^data:audio/);
  who = "peer";
  await bad(api.clip(recording.id), 403);
  who = "other";
  await bad(api.clip(recording.id), 403);
  who = "employer";
  assert.match(await api.clip(recording.id), /^data:audio/);
  assert.ok(!JSON.stringify(await api.applicants(audioGig.id)).includes(sound));
  console.log(
    "PASS • required audio, media validation, private playback and lightweight listings",
  );

  const spec = {
    ...input,
    skills: ["html"],
    firstOnly: false,
    mode: "direct",
    deliveryDays: 3,
    requestId: crypto.randomUUID(),
  };
  const job = await api.postGig(spec);
  assert.equal((await api.postGig(spec)).id, job.id);
  who = "student";
  const app = await api.apply(job.id, {
    approach: "I will improve mobile layout",
    days: 2,
  });
  who = "employer";
  await api.mark(app.id, "shortlisted");
  assert.equal((await api.applicants(job.id))[0].mark, "shortlisted");
  await api.hire(app.id);
  who = "student";
  await api.deliver(app.id, "https://example.org/first");
  who = "employer";
  await api.revision(app.id, "Increase the font size");
  await bad(api.approve(app.id, 1), 409);
  who = "student";
  await api.deliver(app.id, "https://example.org/final");
  who = "employer";
  await bad(api.approve(app.id, 1), 409);
  const paidAgain = await api.approve(app.id, 2);
  assert.equal(paidAgain.receipt.amountInr, 500);
  assert.equal((await api.approve(app.id, 2)).receipt.id, paidAgain.receipt.id);
  await api.offer(app.id, "Another landing page", 600);
  who = "student";
  await api.respond(app.id, "accepted");
  assert.equal(
    (await api.mine()).find((x) => x.id === app.id).offer.status,
    "accepted",
  );
  console.log(
    "PASS • duplicate post, shortlist, revisions, stale approval, payment and follow-up offer",
  );
}
