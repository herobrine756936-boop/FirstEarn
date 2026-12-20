import { extra } from "./more-checks.mjs";
import {
  attachClip,
  preview,
  blindText,
  invalid,
  validateFile,
} from "./uploads.mjs";
import { formats, suggestFormat } from "../src/lib/formats.ts";
// Local fixtures only. Never deploy this server or use real credentials.
import { createServer } from "node:http";
import { randomUUID as uid } from "node:crypto";
import { checks } from "./skill-checks.mjs";
const questions = [
  {
    id: "q1",
    skill: "html",
    prompt: "Which element creates a hyperlink?",
    options: ["<a>", "<p>", "<div>"],
  },
  {
    id: "q2",
    skill: "css",
    prompt: "Which layout uses flex items?",
    options: ["display:block", "display:flex", "display:none"],
  },
  {
    id: "q3",
    skill: "javascript",
    prompt: "Which method creates a transformed array?",
    options: ["push", "map", "pop"],
  },
];
const answerKey = new Map([
  ["q1", 0],
  ["q2", 1],
  ["q3", 1],
]);
for (const [label, prompt, options, correct] of checks) {
  const skill = label.toLowerCase();
  const id = "check-" + skill.replaceAll(" ", "-");
  questions.push({ skill, id, prompt, options });
  answerKey.set(id, correct);
}
const skills = questions.map((q) => q.skill);
for (const [skill, items] of Object.entries(extra)) {
  items.forEach(([prompt, options, key], index) => {
    const id = skill.replaceAll(" ", "-") + "-" + (index + 2);
    questions.push({ skill, id, prompt, options });
    answerKey.set(id, key);
  });
}
const reviewDate = (deadline) =>
  new Date(Date.parse(deadline) + 48 * 3600000).toISOString();
const https = (s) =>
  typeof s === "string" &&
  /^https:\/\/[^/\s\\][^\s\\]*$/i.test(s) &&
  URL.canParse(s) &&
  !new URL(s).username &&
  !new URL(s).password;
function solutionFields(payload, g) {
  const { text = "", image, clip, file } = payload ?? {};
  const e = {};
  if (file) e.original = validateFile(file, g.format);
  attachClip(e, clip, g.format, ["audio", "video"].includes(g.format));
  if (g.format === "image" && !image) invalid("Attach an image preview.");
  if (
    ["code", "writing", "data", "slides"].includes(g.format) &&
    !text.trim() &&
    !image
  )
    invalid("Provide an anonymous excerpt or preview.");
  if (!text.trim() && !image && !clip)
    invalid("Add a preview of your solution.");
  e.solution = { text: blindText(text), image: preview(image) };
  if (image && !e.original) e.original = { ext: "jpg", data: e.solution.image };
  return e;
}

const people = ["student", "peer", "employer", "other"].map((id, i) => ({
  id,
  name: ["Riya", "Dev", "Campus Club", "Design Club"][i],
  role: i < 2 ? "student" : "employer",
  skills: [],
}));
const examples = [
  [
    "challenge",
    "Design a festival poster",
    "Create a square poster for our student music night. Include the title ‘After Hours’ and a 6 pm start.",
    500,
    ["Poster design", "Canva"],
  ],
  [
    "direct",
    "Fix a mobile landing page",
    "Make the signup button visible on small screens and tidy up the header.",
    500,
    ["HTML", "CSS"],
  ],
  [
    "challenge",
    "Name our student newsletter",
    "Send a short name and a one-sentence pitch for a weekly campus events guide.",
    250,
    ["Copywriting", "Content writing"],
  ],
  [
    "direct",
    "Edit a 30-second campus reel",
    "Cut our event clips into a vertical highlight reel with captions and share a preview link.",
    750,
    ["Video editing"],
  ],
  [
    "challenge",
    "Capture campus at sunset",
    "Submit one original photograph of campus at golden hour, without faces or identifying details.",
    400,
    ["Photography"],
  ],
  [
    "direct",
    "Clean up the club budget",
    "Organize expenses by category and add a monthly totals sheet. Submit a read-only spreadsheet link.",
    450,
    ["Excel"],
  ],
  [
    "challenge",
    "Plan our launch campaign",
    "Write three short social posts inviting new students to the design club.",
    350,
    ["Social media", "Digital marketing"],
  ],
  [
    "direct",
    "Design a mobile checkout",
    "Create a two-screen checkout prototype for a campus cafe and share the design link.",
    900,
    ["Figma"],
  ],
  [
    "direct",
    "Build an event registration form",
    "Create a registration form with input validation and a confirmation screen.",
    800,
    ["HTML", "JavaScript"],
  ],
  [
    "challenge",
    "Sketch a mascot",
    "Share an original sketch of a friendly mascot for our animation club.",
    300,
    ["Drawing", "Illustration"],
  ],
];
const gigs = examples.map(
    ([mode, title, description, amountInr, skills], i) => ({
      id: uid(),
      mode,
      format: suggestFormat(skills, title),
      title,
      description,
      amountInr,
      skills,
      company: people[2 + (Math.floor(i / 2) % 2)].name,
      firstOnly: i === 1,
      reviewBy:
        mode === "challenge"
          ? reviewDate(new Date(Date.now() + (i + 2) * 86400000).toISOString())
          : undefined,
      status: "open",
      deadline:
        mode === "challenge"
          ? new Date(Date.now() + (i + 2) * 86400000).toISOString()
          : undefined,
    }),
  ),
  entries = [],
  proofs = new Map(),
  sessions = new Map();
const requests = new Map();
const fail = (status, code, message) => {
  throw { status, code, message };
};
const skillKey = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
const validSkills = (x) =>
  Array.isArray(x) &&
  x.length &&
  x.every((s) => typeof s === "string" && s.length <= 60 && skillKey(s)) &&
  new Set(x.map(skillKey)).size === x.length;
const first = (id) =>
  !entries.some((e) => e.owner === id && e.stage === "paid");
const view = (u) => ({
  ...u,
  firstEligible: u.role === "student" && first(u.id),
});
// Only expose the shared Entry fields, even if internal state grows.
function show(
  {
    mark,
    feedback,
    offer,
    reported,
    original,
    delivery,
    due,
    version,
    scores,
    clipKind,
    pitch,
    solution,
    id,
    gigId,
    alias,
    stage,
    proof,
    studentName,
    workUrl,
    receipt,
  },
  employer = false,
) {
  const selected = ["revision", "hired", "submitted", "paid"].includes(stage);
  return {
    ...(employer && mark ? { mark } : {}),
    feedback,
    offer,
    reported,
    due,
    version,
    scores,
    attachment: delivery?.ext ?? original?.ext,
    ...(clipKind ? { clipKind } : {}),
    pitch,
    solution,
    id,
    gigId,
    alias,
    stage,
    proof,
    studentName: selected ? studentName : null,
    workUrl: selected ? workUrl : null,
    receipt: stage === "paid" ? receipt : null,
  };
}
function handle(req, b, set) {
  const p = req.url.split("?")[0].slice("/api/v1".length);
  const post = req.method === "POST";
  const route = req.method + " " + p;
  const sid = req.headers.cookie?.match(/(?:^|; *)gigmock=([^;]+)/)?.[1];
  if (route === "POST /login") {
    const u = people.find((x) => b.email === x.id + "@demo.test");
    if (!u || b.password !== "demo") fail(401, "AUTH");
    const token = uid();
    sessions.set(token, u);
    set("gigmock=" + token + "; Path=/; HttpOnly; SameSite=Lax");
    return view(u);
  }
  const u = sessions.get(sid);
  if (!u) fail(401, "AUTH");
  const student = u.role === "student";
  const guard = (ok) => {
    if (!ok) fail(403, "FORBIDDEN");
  };
  const own = (g) => guard(!student && g.company === u.name);
  const getGig = (id) =>
    gigs.find((g) => g.id === id) ?? fail(404, "NOT_FOUND");
  const media = p.match(/^\/applications\/([^/]+)\/clip$/);
  if (media && req.method === "GET") {
    const e = entries.find((x) => x.id === media[1]) ?? fail(404, "NOT_FOUND");
    if (student) guard(u.id === e.owner);
    else own(getGig(e.gigId));
    return e.clip ?? fail(404, "NOT_FOUND");
  }
  const proof = () => proofs.get(u.id) ?? null;
  const match = (g) => {
    const missing = g.skills.filter((s) =>
      skills.includes(skillKey(s))
        ? !proof()?.passed.includes(skillKey(s))
        : !u.skills.some((x) => skillKey(x) === skillKey(s)),
    );
    const checks = missing.filter((s) => skills.includes(skillKey(s)));
    const declared = missing.filter((s) => !skills.includes(skillKey(s)));
    if (g.mode === "challenge") {
      const eligible =
        g.status === "open" && Date.parse(g.deadline) > Date.now();
      return {
        gigId: g.id,
        missing,
        percent: g.skills.length
          ? Math.round(100 * (1 - missing.length / g.skills.length))
          : 0,
        eligible,
        reason: eligible
          ? "Open to everyone. One winning entry receives the reward."
          : "Entries closed",
      };
    }
    const reason =
      g.status !== "open"
        ? "Gig closed"
        : g.firstOnly && !first(u.id)
          ? "First earners only"
          : missing.length
            ? [
                checks.length && "Pass the check for " + checks.join(", "),
                declared.length && "Add to My Skills: " + declared.join(", "),
              ]
                .filter(Boolean)
                .join(". ")
            : "All skill requirements met";
    return {
      gigId: g.id,
      percent: Math.round(100 * (1 - missing.length / g.skills.length)),
      missing,
      eligible:
        !missing.length && g.status === "open" && (!g.firstOnly || first(u.id)),
      reason,
    };
  };
  const management = p.match(/^\/gigs\/([^/]+)\/(edit|cancel|extend)$/);
  if (post && management) {
    const [, id, op] = management,
      g = getGig(id);
    own(g);
    if (g.status !== "open")
      fail(409, "BAD_STAGE", "Only open listings can change.");
    if (op === "extend") {
      if (
        !g.deadline ||
        !(Date.parse(b.deadline) > Math.max(Date.now(), Date.parse(g.deadline)))
      )
        invalid("Choose a later, future deadline.");
      g.deadline = new Date(b.deadline).toISOString();
      g.reviewBy = reviewDate(g.deadline);
      return g;
    }
    if (entries.some((e) => e.gigId === id))
      fail(
        409,
        "BAD_STAGE",
        "This listing already has entries. Only deadline extensions are allowed.",
      );
    if (op === "cancel") {
      gigs.splice(gigs.indexOf(g), 1);
      return { ok: true };
    }
    const updated = handle(
      { ...req, method: "POST", url: "/api/v1/gigs", headers: req.headers },
      { ...b, requestId: undefined },
      set,
    );
    gigs.splice(gigs.indexOf(updated), 1);
    Object.assign(g, updated, { id });
    return g;
  }
  const operation = p.match(
    /^\/applications\/([^/]+)\/(mark|revision|deliver|offer|respond|report|download|replace)$/,
  );
  if (operation) {
    const [, id, op] = operation,
      e = entries.find((x) => x.id === id) ?? fail(404, "NOT_FOUND"),
      g = getGig(e.gigId);
    const mine = student && e.owner === u.id;
    if (op === "download" && !post) {
      if (!mine) own(g);
      if (b === null) fail(400, "INVALID");
      const delivery = g.mode !== "challenge";
      if (!delivery && !mine && e.stage !== "paid") fail(403, "FORBIDDEN");
      return (delivery ? e.delivery : e.original) ?? fail(404, "NOT_FOUND");
    }
    if (!post) fail(404, "NOT_FOUND");
    if (["respond", "report", "deliver", "replace"].includes(op)) guard(mine);
    else own(g);
    if (op === "mark") {
      if (!["reviewed", "shortlisted", "new"].includes(b.mark))
        invalid("Choose a valid review state.");
      e.mark = b.mark;
    } else if (op === "revision") {
      if (g.mode === "challenge" || e.stage !== "submitted")
        fail(409, "BAD_STAGE");
      if (!b.message?.trim() || b.message.length > 1000)
        invalid("Describe the requested changes.");
      e.feedback = b.message.trim();
      e.stage = "revision";
    } else if (op === "deliver") {
      if (
        g.mode === "challenge" ||
        !["hired", "revision", "submitted"].includes(e.stage)
      )
        fail(409, "BAD_STAGE");
      if (b.file) e.delivery = validateFile(b.file, g.format);
      else if (!https(b.workUrl))
        invalid("Provide a valid HTTPS link or file.");
      else delete e.delivery;
      e.workUrl = b.file ? null : b.workUrl;
      e.stage = "submitted";
      e.version = (e.version ?? 0) + 1;
    } else if (op === "replace") {
      if (
        g.mode !== "challenge" ||
        e.stage !== "submitted" ||
        !match(g).eligible
      )
        fail(409, "BAD_STAGE");
      const candidate = solutionFields(b.solution, g);
      Object.assign(
        e,
        {
          clip: undefined,
          clipKind: undefined,
          original: undefined,
          mark: "new",
        },
        candidate,
      );
      e.version = (e.version ?? 0) + 1;
    } else if (op === "offer") {
      if (e.stage !== "paid" || e.offer) fail(409, "BAD_STAGE");
      if (
        !b.message?.trim() ||
        b.message.length > 500 ||
        !Number.isSafeInteger(b.amount) ||
        b.amount < 1
      )
        invalid("Enter a brief and a positive whole-rupee amount.");
      e.offer = {
        message: b.message.trim(),
        amount: b.amount,
        status: "pending",
      };
    } else if (op === "respond") {
      if (
        e.offer?.status !== "pending" ||
        !["accepted", "declined"].includes(b.status)
      )
        fail(409, "BAD_STAGE");
      e.offer.status = b.status;
    } else {
      if (
        !g.reviewBy ||
        Date.parse(g.reviewBy) >= Date.now() ||
        g.status !== "open"
      )
        fail(409, "BAD_STAGE");
      e.reported = true;
    }
    return show(e, !student);
  }
  switch (route) {
    case "POST /logout":
      sessions.delete(sid);
      return { ok: true };
    case "GET /me":
      return view(u);
    case "POST /profile":
      guard(student);
      if (
        !(Array.isArray(b.skills) && !b.skills.length) &&
        !validSkills(b.skills)
      )
        fail(400, "INVALID");
      u.skills = b.skills.map((s) => s.trim().replace(/\s+/g, " "));
      u.profileReady = true;
      return view(u);
    case "GET /gigs":
      return gigs.filter((g) => student || g.company === u.name);
    case "POST /gigs": {
      guard(!student);
      const { title, description, skills, amountInr, firstOnly } = b;
      const { mode, deadline } = b;
      const requestKey = b.requestId && u.id + ":" + b.requestId;
      if (requestKey && requests.has(requestKey))
        return requests.get(requestKey);
      if (b.resource && !https(b.resource))
        invalid("Use an HTTPS resource link.");
      if (
        b.deliveryDays != null &&
        (!Number.isInteger(b.deliveryDays) ||
          b.deliveryDays < 1 ||
          b.deliveryDays > 365)
      )
        invalid("Delivery time must be 1–365 days.");
      if (mode !== undefined && !["challenge", "direct"].includes(mode))
        fail(400, "INVALID");
      const challenge = mode === "challenge";
      if (
        challenge &&
        (firstOnly ||
          typeof deadline !== "string" ||
          !(Date.parse(deadline) > Date.now()))
      )
        fail(400, "INVALID");
      if (
        !(challenge && Array.isArray(skills) && !skills.length) &&
        !validSkills(skills)
      )
        fail(400, "INVALID");
      if (
        !Number.isSafeInteger(amountInr) ||
        amountInr <= 0 ||
        typeof firstOnly !== "boolean" ||
        [title, description].some((t) => typeof t !== "string" || !t.trim())
      )
        fail(400, "INVALID");
      if (
        b.format !== undefined &&
        (typeof b.format !== "string" || !Object.hasOwn(formats, b.format))
      )
        fail(400, "INVALID");
      const g = {
        resource: b.resource || undefined,
        deliveryDays: challenge ? undefined : b.deliveryDays,
        reviewBy: challenge ? reviewDate(deadline) : undefined,
        format: b.format ?? suggestFormat(skills, title),
        mode,
        deadline: challenge ? new Date(deadline).toISOString() : undefined,
        id: uid(),
        title,
        description,
        skills,
        amountInr,
        firstOnly,
        company: u.name,
        status: "open",
      };
      gigs.unshift(g);
      if (requestKey) requests.set(requestKey, g);
      return g;
    }
    case "GET /questions":
      guard(student);
      return questions;
    case "GET /proof":
      guard(student);
      return proof();
    case "POST /assess": {
      guard(student);
      const a = b.answers;
      const batch = questions.filter((q) => q.skill === b.skill);
      if (
        batch.length !== 5 ||
        !a ||
        Array.isArray(a) ||
        Object.keys(a).length !== 5 ||
        batch.some((q) => ![0, 1, 2].includes(a[q.id]))
      )
        invalid("Answer all five questions for one skill.");
      const missed = batch.filter((q) => answerKey.get(q.id) !== a[q.id]);
      const scores = { ...proof()?.scores, [b.skill]: 5 - missed.length };
      const passed = skills.filter((s) => scores[s] >= 3);
      const gaps = skills.filter((s) => scores[s] < 3);
      const mistakes = {
        ...proof()?.mistakes,
        [b.skill]: missed.map((q) => q.id),
      };
      proofs.set(u.id, {
        passed,
        gaps,
        scores,
        mistakes,
        feedback: missed.length
          ? "Review " + missed.map((q) => q.prompt).join(" ")
          : "All five correct.",
      });
      return proof();
    }
    case "GET /matches":
      guard(student);
      return gigs.map(match);
    case "GET /applications":
      guard(student);
      return entries.filter((e) => e.owner === u.id).map((e) => show(e, false));
    case "POST /applications": {
      guard(student);
      const g = getGig(b.gigId);
      if (entries.some((e) => e.owner === u.id && e.gigId === g.id))
        fail(409, "DUPLICATE");
      if (!match(g).eligible) fail(409, "INELIGIBLE");
      const e = {
        owner: u.id,
        id: uid(),
        alias:
          "Candidate " + (1 + entries.filter((x) => x.gigId === g.id).length),
        gigId: g.id,
        stage: "applied",
        proof: proof()?.passed ?? [],
        scores: Object.fromEntries(
          (proof()?.passed ?? []).map((s) => [s, proof().scores[s]]),
        ),
        studentName: null,
        workUrl: null,
        receipt: null,
      };
      if (g.mode === "challenge") {
        Object.assign(e, solutionFields(b.solution, g));
        e.stage = "submitted";
      } else if (g.mode === "direct" || b.pitch) {
        const { approach, days, sample, clip, excerpt } = b.pitch ?? {};
        attachClip(e, clip, g.format, false);
        if (
          (g.deliveryDays && days > g.deliveryDays) ||
          !Number.isInteger(days) ||
          days < 1 ||
          days > 365 ||
          !approach?.trim?.()
        )
          fail(400, "INVALID");
        e.pitch = {
          approach: blindText(approach),
          days,
          sample: preview(sample),
          excerpt: excerpt === undefined ? undefined : blindText(excerpt),
        };
      }
      entries.push(e);
      return show(e);
    }
  }
  const list = p.match(/^\/gigs\/([^/]+)\/applicants$/);
  if (list && req.method === "GET") {
    own(getGig(list[1]));
    return entries.filter((e) => e.gigId === list[1]).map((e) => show(e, true));
  }
  const action = p.match(
    /^\/applications\/([^/]+)\/(hire|reject|submit|approve|award)$/,
  );
  if (!action || !post) fail(404, "NOT_FOUND");
  const [, id, op] = action,
    e = entries.find((e) => e.id === id) ?? fail(404, "NOT_FOUND"),
    g = getGig(e.gigId);
  if (op === "submit") guard(student && e.owner === u.id);
  else own(g);
  if (
    (op === "award" || op === "approve") &&
    b.version !== undefined &&
    b.version !== (e.version ?? 0)
  )
    fail(409, "BAD_STAGE", "Work changed. Refresh before approving.");
  if (g.mode === "challenge") {
    if (op !== "award") fail(409, "BAD_STAGE");
    if (e.stage === "paid") return show(e);
    if (g.status !== "open" || e.stage !== "submitted") fail(409, "BAD_STAGE");
    for (const x of entries)
      if (x.gigId === g.id && x !== e) x.stage = "rejected";
    e.studentName = people.find((x) => x.id === e.owner).name;
    return pay(e, g);
  }
  if (op === "award") fail(409, "BAD_STAGE");
  if (op === "approve" && e.stage === "paid") return show(e);
  if (
    e.stage !==
    {
      hire: "applied",
      reject: "applied",
      submit: "hired",
      approve: "submitted",
    }[op]
  )
    fail(409, "BAD_STAGE");
  if (op === "reject") e.stage = "rejected";
  if (op === "hire") {
    if (g.status !== "open" || (g.firstOnly && !first(e.owner)))
      fail(409, "INELIGIBLE");
    g.status = "assigned";
    e.stage = "hired";
    e.due = new Date(
      Date.now() + (e.pitch?.days ?? g.deliveryDays ?? 7) * 86400000,
    ).toISOString();
    e.studentName = people.find((x) => x.id === e.owner).name;
    for (const x of entries)
      if (x.gigId === g.id && x.stage === "applied") x.stage = "rejected";
  }
  if (op === "submit") {
    if (
      typeof b.workUrl !== "string" ||
      !/^https:\/\/[^/\s\\][^\s\\]*$/i.test(b.workUrl) ||
      !URL.canParse(b.workUrl)
    )
      fail(400, "INVALID");
    e.stage = "submitted";
    e.version = 1;
    e.workUrl = b.workUrl;
  }
  if (op === "approve") return pay(e, g);
  return show(e);
}
function pay(e, g) {
  e.stage = "paid";
  g.status = "completed";
  e.receipt = {
    id: uid(),
    amountInr: g.amountInr,
    paidAt: new Date().toISOString(),
    simulated: true,
  };
  return show(e);
}
createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (["http://localhost:3000", "http://127.0.0.1:3000"].includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const c of req) {
      raw += c;
      if (raw.length > 32_000_000) fail(400, "INVALID");
    }
    const data = handle(req, JSON.parse(raw || "{}"), (v) =>
      res.setHeader("Set-Cookie", v),
    );
    res.end(JSON.stringify({ data }));
  } catch (e) {
    const code = e.code || "INVALID";
    res.statusCode = e.status || 400;
    res.end(
      JSON.stringify({
        error: {
          code,
          message: (e.code && e.message) || code.replaceAll("_", " "),
        },
      }),
    );
  }
}).listen(process.env.FIRSTEARN_DEMO==="1"?4311:4310, "127.0.0.1", () => console.log("Mock ready on loopback"));
