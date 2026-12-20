import { randomBytes } from "node:crypto";
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const dir = process.env.FIRSTEARN_DATA || join(homedir(), ".firstearn");
mkdirSync(dir, { recursive: true });
const path = join(dir, "evaluation-employer.json");
if (!existsSync(path))
  writeFileSync(
    path,
    JSON.stringify(
      {
        email:
          "evaluation-" + randomBytes(5).toString("hex") + "@firstearn.test",
        password: randomBytes(18).toString("base64url"),
      },
      null,
      2,
    ),
    { flag: "wx", mode: 0o600 },
  );
const credentials = JSON.parse(readFileSync(path, "utf8"));
let cookie = "";
async function call(route, body) {
  const r = await fetch("http://127.0.0.1:4312/api/v1/" + route, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  const result = await r.json();
  if (!r.ok)
    throw Object.assign(Error(result.error.message), { status: r.status });
  if (r.headers.get("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  return result.data;
}
try {
  await call("login", credentials);
} catch (e) {
  if (e.status !== 401) throw e;
  await call("register", {
    ...credentials,
    name: "Campus Studio · Evaluation",
    role: "employer",
  });
}
const specs = [
  [
    "direct",
    "Build a weekly sales dashboard",
    "Turn these daily sales into a chart and a weekly total. Mon ₹920, Tue ₹780, Wed ₹1,140, Thu ₹960, Fri ₹1,300. Include one recommendation.",
    500,
    ["Excel", "Business analytics", "Power BI", "Data analytics"],
    "data",
  ],
  [
    "direct",
    "Create a responsive café menu",
    "Build a mobile menu for Chai Lane with masala tea ₹30, coffee ₹50 and toast ₹40. Include a clear order button and a desktop layout.",
    750,
    ["CSS", "HTML", "JavaScript"],
    "code",
  ],
  [
    "direct",
    "Cut a 20-second campus reel",
    "Use your own campus footage for a vertical welcome reel. Include captions, three quick transitions and a closing welcome screen.",
    800,
    ["Video editing", "Reels"],
    "video",
  ],
  [
    "direct",
    "Design a reading club logo",
    "Create a square icon and wordmark for Page Turners using navy and gold. Show a sample of your style when applying.",
    600,
    ["Logo design", "Figma", "Canva"],
    "image",
  ],
  [
    "challenge",
    "Find the best campus stall",
    "Tea sold 80 cups at ₹25, coffee sold 55 at ₹40 and juice sold 45 at ₹50. Rank revenue, show the totals and explain which stall to expand.",
    500,
    ["Business analytics", "Excel", "Data analysis"],
    "data",
  ],
  [
    "challenge",
    "Name the midnight snack box",
    "Suggest a catchy name and a tagline under 12 words for a ₹99 study-night snack box. Explain your choice in one sentence.",
    350,
    ["Copywriting", "Content writing"],
    "writing",
  ],
  [
    "challenge",
    "Design a campus concert poster",
    "Create a square poster for Echo Night, 7 pm on 15 February at the campus amphitheatre. Use two bold colours and include Free entry.",
    500,
    ["Canva", "Poster design", "Figma"],
    "image",
  ],
];
for (const [mode, title, description, amountInr, skills, format] of specs)
  await call("gigs", {
    mode,
    title,
    description,
    amountInr,
    skills,
    format,
    requestId: "evaluation-v1-" + title,
    firstOnly: false,
    ...(mode === "challenge"
      ? { deadline: new Date(Date.now() + 30 * 86400000).toISOString() }
      : { deliveryDays: 4 }),
  });
console.log(
  "Evaluation gigs:",
  (await call("gigs")).map((g) => g.title),
  "Login file:",
  path,
);
await call("logout", {});
