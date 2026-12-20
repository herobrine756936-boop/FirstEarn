import {
  attachClip,
  preview,
  blindText,
  invalid,
  validateFile,
} from "./uploads.mjs";
import { formats, suggestFormat } from "../src/lib/formats.ts";
import { createServer } from "node:http";
import { randomUUID as uid } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const dir = process.env.FIRSTEARN_DATA || join(homedir(), ".firstearn");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(dir, "firstearn.sqlite"));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,hash BLOB);
CREATE TABLE IF NOT EXISTS student_details(account TEXT PRIMARY KEY REFERENCES accounts(id),json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS student_skills(account TEXT PRIMARY KEY REFERENCES accounts(id), skills TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS gigs(id TEXT PRIMARY KEY, json TEXT);
CREATE TABLE IF NOT EXISTS applications(id TEXT PRIMARY KEY, json TEXT);`);
const digest = (v) =>
  createHash("sha256")
    .update(v || "")
    .digest("hex");
const loginAttempts = new Map();
function authenticate(b, signup, set, old) {
  const email = String(b.email || "")
      .trim()
      .toLowerCase(),
    name = String(b.name || "").trim(),
    role = b.role;
  if (
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email.length > 254 ||
    typeof b.password !== "string" ||
    b.password.length < 8 ||
    b.password.length > 128
  )
    invalid("Use a valid email and a password of 8–128 characters.");
  const recent = (loginAttempts.get(email) || []).filter(
    (t) => Date.now() - t < 60000,
  );
  if (recent.length >= 8) fail(429, "LIMIT", "Try again in a minute.");
  loginAttempts.set(email, [...recent, Date.now()]);
  let row = db.prepare("SELECT * FROM accounts WHERE email=?").get(email);
  if (signup) {
    if (!name || name.length > 80 || !["student", "employer"].includes(role))
      invalid("Choose your role and enter a display name.");
    if (row)
      fail(409, "EXISTS", "This email is already registered. Sign in instead.");
    const id = uid(),
      salt = randomBytes(16).toString("hex");
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,?,?)").run(
      id,
      email,
      name,
      role,
      salt,
      scryptSync(b.password, salt, 64),
    );
    row = { id, name, role };
  } else {
    const hash = scryptSync(b.password, row?.salt || "unknown", 64);
    if (!row || !timingSafeEqual(hash, row.hash))
      fail(401, "AUTH", "Email or password is incorrect.");
  }
  loginAttempts.delete(email);
  const token = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires<=? OR token=?").run(
    Date.now(),
    digest(old),
  );
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
    digest(token),
    row.id,
    Date.now() + 604800000,
  );
  set(
    "firstearn=" + token + "; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax",
  );
  return view({ id: row.id, role: row.role, name: row.name });
}
const account = (id) =>
  db.prepare("SELECT id,name,role FROM accounts WHERE id=?").get(id);
const loadRows = (name, order) =>
  db
    .prepare("SELECT json FROM " + name + " ORDER BY rowid " + order)
    .all()
    .map((r) => JSON.parse(r.json));
let gigs = loadRows("gigs", "DESC"),
  entries = loadRows("applications", "ASC");
function save() {
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [table, rows] of [
      ["gigs", gigs],
      ["applications", entries],
    ]) {
      const put = db.prepare(
        "INSERT INTO " +
          table +
          " VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json WHERE json<>excluded.json",
      );
      for (const row of rows) put.run(row.id, JSON.stringify(row));
    }
    db.prepare(
      "DELETE FROM gigs WHERE id NOT IN (SELECT value FROM json_each(?))",
    ).run(JSON.stringify(gigs.map((g) => g.id)));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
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
const skillsFor = (id) =>
  JSON.parse(
    db.prepare("SELECT skills FROM student_skills WHERE account=?").get(id)
      ?.skills ?? "[]",
  );
const view = (u) => ({
  ...u,
  ...(u.role === "student"
    ? {
        email: db.prepare("SELECT email FROM accounts WHERE id=?").get(u.id)
          .email,
        ...JSON.parse(
          db
            .prepare("SELECT json FROM student_details WHERE account=?")
            .get(u.id)?.json ?? "{}",
        ),
      }
    : {}),
  skills: skillsFor(u.id),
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
    relevantSkills,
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
    relevantSkills,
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
  const sid = req.headers.cookie?.match(/(?:^|; *)firstearn=([^;]+)/)?.[1];
  if (route === "POST /login" || route === "POST /register")
    return authenticate(b, route === "POST /register", set, sid);
  const u = db
    .prepare(
      "SELECT a.id,a.name,a.role FROM accounts a JOIN sessions s ON a.id=s.account WHERE s.token=? AND s.expires>?",
    )
    .get(digest(sid), Date.now());
  if (!u) fail(401, "AUTH");
  const student = u.role === "student";
  const guard = (ok) => {
    if (!ok) fail(403, "FORBIDDEN");
  };
  const own = (g) => guard(!student && g.employerId === u.id);
  const getGig = (id) =>
    gigs.find((g) => g.id === id) ?? fail(404, "NOT_FOUND");
  const media = p.match(/^\/applications\/([^/]+)\/clip$/);
  if (media && req.method === "GET") {
    const e = entries.find((x) => x.id === media[1]) ?? fail(404, "NOT_FOUND");
    if (student) guard(u.id === e.owner);
    else own(getGig(e.gigId));
    return e.clip ?? fail(404, "NOT_FOUND");
  }
  const match = (g) => {
    const eligible =
      g.status === "open" &&
      (g.mode !== "challenge" || Date.parse(g.deadline) > Date.now());
    return {
      gigId: g.id,
      eligible,
      reason: eligible
        ? g.mode === "challenge"
          ? "One winning entry receives the reward."
          : ""
        : "Closed",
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
      db.prepare("DELETE FROM sessions WHERE token=?").run(digest(sid));
      set("firstearn=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax");
      return { ok: true };
    case "POST /student": {
      guard(student);
      const text = (value, max) => {
        if (typeof value !== "string" || value.length > max)
          invalid("Check your profile fields.");
        return value.trim();
      };
      const name = text(b.name, 80),
        email = text(b.email, 254).toLowerCase();
      if (
        !name ||
        !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
        email.split("@").length !== 2
      )
        invalid("Enter a name and valid email.");
      const row = db
        .prepare("SELECT email,salt,hash FROM accounts WHERE id=?")
        .get(u.id);
      if (email !== row.email) {
        if (
          typeof b.password !== "string" ||
          b.password.length > 128 ||
          !timingSafeEqual(scryptSync(b.password, row.salt, 64), row.hash)
        )
          invalid("Enter your current password to change email.");
        if (db.prepare("SELECT id FROM accounts WHERE email=?").get(email))
          fail(409, "EXISTS", "Email already registered.");
      }
      if (!Array.isArray(b.projects) || b.projects.length > 6)
        invalid("Use up to six projects.");
      const projects = b.projects.map((project) => {
        const title = text(project?.title, 100),
          url = text(project?.url, 2048);
        if (!title || !https(url))
          invalid("Add a title and HTTPS link for each project.");
        return { title, url };
      });
      const details = JSON.stringify({
        college: text(b.college, 120),
        course: text(b.course, 100),
        bio: text(b.bio, 600),
        projects,
      });
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("UPDATE accounts SET name=?,email=? WHERE id=?").run(
          name,
          email,
          u.id,
        );
        db.prepare(
          "INSERT INTO student_details VALUES(?,?) ON CONFLICT(account) DO UPDATE SET json=excluded.json",
        ).run(u.id, details);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      return view({ ...u, name });
    }
    case "POST /profile": {
      guard(student);
      if (
        !Array.isArray(b.skills) ||
        b.skills.length > 50 ||
        (b.skills.length && !validSkills(b.skills))
      )
        invalid("Choose up to 50 distinct skills of 60 characters or fewer.");
      const skills = b.skills.map((x) => x.trim().replace(/\s+/g, " "));
      db.prepare(
        "INSERT INTO student_skills VALUES(?,?) ON CONFLICT(account) DO UPDATE SET skills=excluded.skills",
      ).run(u.id, JSON.stringify(skills));
      return view(u);
    }
    case "GET /me":
      return view(u);
    case "GET /gigs":
      return gigs.filter((g) => student || g.employerId === u.id);
    case "POST /gigs": {
      guard(!student);
      const { title, description, skills = [], amountInr } = b;
      const firstOnly = false;
      const { mode, deadline } = b;
      const requestKey = b.requestId && u.id + ":" + b.requestId;
      const previous =
        requestKey && gigs.find((g) => g.requestKey === requestKey);
      if (previous) return previous;
      if (b.resource && !https(b.resource))
        invalid("Use an HTTPS resource link.");
      if (
        b.deliveryDays != null &&
        (!Number.isInteger(b.deliveryDays) ||
          b.deliveryDays < 1 ||
          b.deliveryDays > 365)
      )
        invalid("Delivery time must be 1–365 days.");
      if (!["challenge", "direct"].includes(mode)) fail(400, "INVALID");
      const challenge = mode === "challenge";
      if (
        challenge &&
        (firstOnly ||
          typeof deadline !== "string" ||
          !(Date.parse(deadline) > Date.now()))
      )
        fail(400, "INVALID");
      if (!(Array.isArray(skills) && !skills.length) && !validSkills(skills))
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
        employerId: u.id,
        requestKey,
        status: "open",
      };
      gigs.unshift(g);

      return g;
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
        proof: [],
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
        const declared = new Set(skillsFor(u.id).map(skillKey));
        e.relevantSkills = g.skills.filter((x) => declared.has(skillKey(x)));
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
    e.studentName = account(e.owner).name;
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
    e.studentName = account(e.owner).name;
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
  if (
    req.method === "POST" &&
    (!req.headers["content-type"]?.startsWith("application/json") ||
      req.headers["sec-fetch-site"] === "cross-site")
  ) {
    res.writeHead(403);
    return res.end();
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
    if (
      req.method === "POST" &&
      !["/login", "/logout", "/register", "/profile", "/student"].some((x) =>
        req.url.endsWith(x),
      )
    )
      save();
    res.end(JSON.stringify({ data }));
  } catch (e) {
    if (req.method === "POST") {
      gigs = loadRows("gigs", "DESC");
      entries = loadRows("applications", "ASC");
    }
    const code = e.status ? e.code : "INVALID";
    res.statusCode = e.status || 400;
    res.end(
      JSON.stringify({
        error: {
          code,
          message: (e.status && e.message) || code.replaceAll("_", " "),
        },
      }),
    );
  }
}).listen(Number(process.env.FIRSTEARN_API_PORT || 4312), "127.0.0.1", () =>
  console.log("FirstEarn database API ready"),
);
