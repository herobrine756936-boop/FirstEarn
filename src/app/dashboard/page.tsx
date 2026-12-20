"use client";
import {
  Brief,
  Manage,
  Journey,
  Activity,
  Timeline,
  submission,
  FileFields,
  local,
} from "./workflow";
import { Avatar, StudentProfile } from "./student-profile";
import { readImage } from "./read-image";
import { SkillPicker, chosenSkills } from "./skill-picker";
import { formats, suggestFormat, type Format } from "@/lib/formats";
import { ClipPlayer, WorkFields, readClip } from "./work-fields";
import Link from "next/link";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import {
  CircleUserRound,
  LayoutGrid,
  Compass,
  Tags,
  FileText,
  Wallet,
  Plus,
  RefreshCw,
  LogOut,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Wordmark, Stamp } from "@/components/firstearn/brand";
import { api } from "@/lib/api";
import {
  ApiError,
  type Gig,
  type Entry,
  type Me,
  type Match,
} from "@/lib/gigs";
import { cn } from "@/lib/utils";
import { formatRupees as money } from "@/data/gigs";

type State = {
  me: Me;
  gigs: Gig[];
  entries: Entry[];
  matches: Match[];
};
const modes = ["All", "Open Challenge", "Direct Gig"];
const mode = (g: Gig) => modes[g.mode === "challenge" ? 1 : 2];
const input = (data: FormData, key: string) =>
  String(data.get(key) ?? "").trim();
const time = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const button = "btn btn-ink";
const panel = "ticket p-6 sm:p-8 space-y-5";
const title = "font-display text-3xl font-bold tracking-tight leading-tight";
const tag =
  "inline-block rounded-full border border-ink/40 px-3 py-1 text-xs font-mono";
const pill = tag + " bg-mint";
async function snapshot(): Promise<State> {
  const me = await api.me();
  const gigs = await api.gigs();
  if (me.role === "employer")
    return {
      me,
      gigs,
      entries: (
        await Promise.all(gigs.map((g) => api.applicants(g.id)))
      ).flat(),
      matches: [],
    };
  const [entries, matches] = await Promise.all([api.mine(), api.matches()]);
  return { me, gigs, entries, matches };
}

export default function Dashboard() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const [state, set] = useState<State | null>();
  const [signup, setSignup] = useState(false);
  const [tab, change] = useState("Overview");
  const [selected, select] = useState("");
  const [search, query] = useState("");
  const [filter, choose] = useState("All");
  const [challenge, toggle] = useState(true);
  const [note, say] = useState("");
  const [busy, lock] = useState(false);
  const [editing, edit] = useState<Gig>();
  const requestKey = useRef("");
  const [review, filterReview] = useState("");
  const [compare, pick] = useState<string[]>([]);
  const version = useRef(0);
  useEffect(() => {
    let mounted = true;
    async function refresh() {
      const id = ++version.current;
      try {
        const data = await snapshot();
        if (mounted && id === version.current) set(data);
      } catch (e) {
        if (!mounted || id !== version.current) return;
        if (e instanceof ApiError && e.status === 401) set(null);
        else {
          set((old) => old ?? null);
          say("Unable to refresh. Check the mock server and try again.");
        }
      }
    }
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      mounted = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function go(page: string, id = "") {
    edit(undefined);
    requestKey.current = "";
    filterReview("");
    pick([]);
    change(page);

    select(id);
    say("");
    query("");
    choose("All");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(
    action: () => Promise<unknown>,
    message: string,
    page?: string,
  ) {
    if (busy) return;
    lock(true);
    say("");
    version.current++;
    let saved = false;
    try {
      await action();
      saved = true;
      const data = await snapshot();
      version.current++;
      set(data);
      if (page) go(page);
      say(message);
    } catch (e) {
      if (saved) {
        if (page) go(page);
        say("Saved. Refresh to load updates.");
        return;
      }
      if (e instanceof ApiError) {
        if (e.status === 401) set(null);
        say(
          e.status === 401
            ? e.message || "Please sign in."
            : e.code === "INVALID" && !e.message
              ? tab === "Post a Gig"
                ? "Check the title, brief, reward and any deadline before publishing."
                : "Check your fields and remove contact details from anonymous entries."
              : e.message,
        );
      } else say(e instanceof Error ? e.message : "Please try again.");
    } finally {
      lock(false);
    }
  }
  if (state === undefined)
    return (
      <main className="p-10">
        <Wordmark /> Loading workspace…
      </main>
    );
  if (!state) {
    const employer =
      new URLSearchParams(location.search).get("role") === "employer";
    return (
      <main className="work paper-dots min-h-screen grid place-items-center p-5">
        <form
          className={panel + " w-full max-w-lg shadow-[6px_6px_var(--ink)]"}
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void run(
              () =>
                signup
                  ? api.register(
                      input(d, "email"),
                      String(d.get("password")),
                      input(d, "name"),
                      input(d, "role"),
                    )
                  : api.login(input(d, "email"), String(d.get("password"))),
              "",
              signup && input(d, "role") === "student"
                ? "My Skills"
                : "Overview",
            );
          }}
        >
          <Link href="/">
            <Wordmark />
          </Link>
          <p className="eyebrow">FirstEarn · Student gigs</p>
          <h1 className="display text-5xl font-extrabold">
            {signup ? "Join FirstEarn." : "Welcome back."}
          </h1>
          {signup && (
            <>
              <label>
                I want to
                <select
                  name="role"
                  defaultValue={employer ? "employer" : "student"}
                >
                  <option value="student">Earn as a student</option>
                  <option value="employer">Post gigs as an employer</option>
                </select>
              </label>
              <label>
                Your name or company
                <input
                  name="name"
                  required
                  maxLength={80}
                  autoComplete="name"
                />
              </label>
            </>
          )}
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              placeholder="At least 8 characters"
              required
              autoComplete={signup ? "new-password" : "current-password"}
            />
          </label>
          <button disabled={busy} className="btn btn-marigold w-full">
            {signup ? "Create account" : "Sign in"} <ArrowRight size={16} />
          </button>
          <button
            disabled={busy}
            className="underline w-full"
            type="button"
            onClick={() => {
              say("");
              setSignup(!signup);
            }}
          >
            {signup
              ? "Already registered? Sign in"
              : "New here? Create account"}
          </button>
          <p role="status">{note}</p>
        </form>
      </main>
    );
  }
  const { me, gigs, entries, matches } = state;
  const student = me.role === "student";
  const tabs = student
    ? [
        "Overview",
        "Explore Gigs",
        "My Skills",
        "Applications",
        "Earnings",
        "Profile",
      ]
    : ["Overview", "Post a Gig", "My Gigs", "Review", "Payments"];
  const total = Array.from(
    new Map(
      entries.flatMap((e) =>
        e.receipt ? [[e.receipt.id, e.receipt.amountInr] as const] : [],
      ),
    ).values(),
  ).reduce((a, b) => a + b, 0);
  const overview = tab === tabs[0],
    ledger = tab === tabs[4];
  const postings = tab === tabs[student ? 1 : 2];
  const match = (g: Gig) => matches.find((m) => m.gigId === g.id);
  const key = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
  const interests = new Set(me.skills.map(key));
  const analytics = [
    "business analytics",
    "business and analytics",
    "business & analytics",
    "business & data",
    "business and data",
    "business analysis",
    "business and analysis",
    "businnes and analytics",
  ];
  const related = [
    ...analytics,
    "data analytics",
    "data analysis",
    "excel",
    "microsoft excel",
    "power bi",
    "tableau",
    "google sheets",
    "spreadsheets",
  ];
  const matchesSkill = (tag: string) =>
    interests.has(key(tag)) ||
    [...interests].some(
      (x) =>
        (analytics.includes(x) && related.includes(key(tag))) ||
        (related.includes(x) && analytics.includes(key(tag))),
    );
  const matched = (g: Gig) => g.skills.filter(matchesSkill);
  const visible = gigs.filter(
    (g) =>
      (!student ||
        (g.status === "open" &&
          (g.mode === "challenge" || matched(g).length > 0) &&
          (!g.deadline || Date.parse(g.deadline) > now))) &&
      (filter === "All" || mode(g) === filter) &&
      [g.title, g.company, g.description, ...g.skills]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  if (student && interests.size)
    visible.sort((a, b) => matched(b).length - matched(a).length);
  const history = entries.filter((e) =>
    ledger
      ? e.receipt
      : (!selected || selected === e.gigId) &&
        (!review ||
          (review === "compare"
            ? compare.includes(e.id)
            : (e.mark ?? "new") === review)),
  );
  function post(d: FormData) {
    if (challenge && !(Date.parse(input(d, "deadline")) > Date.now()))
      return say("Entry deadline has passed. Choose a future date and time.");
    const tags = chosenSkills(d);
    void run(
      () =>
        (editing
          ? (input: import("@/lib/gigs").NewGig) => api.edit(editing.id, input)
          : api.postGig)({
          resource: input(d, "resource") || undefined,
          deliveryDays: challenge ? undefined : Number(d.get("deliveryDays")),
          requestId: editing
            ? undefined
            : (requestKey.current ||= crypto.randomUUID()),
          mode: challenge ? "challenge" : "direct",
          skills: tags,
          format: (input(d, "format") || undefined) as Format | undefined,
          title: input(d, "title"),
          description: input(d, "description"),
          amountInr: Number(d.get("amount")),
          firstOnly: false,
          deadline: challenge
            ? new Date(input(d, "deadline")).toISOString()
            : undefined,
        }),
      "Published. Students can now see your gig.",
      "My Gigs",
    );
  }
  return (
    <div
      aria-busy={busy}
      className="work lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]"
    >
      <aside className="ink-dots sticky top-0 z-30 flex flex-col bg-sidebar p-4 text-sidebar-foreground lg:h-screen lg:p-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Wordmark inverted />
          </Link>
          <button
            aria-label="Log out"
            disabled={busy}
            onClick={async () => {
              try {
                await api.logout();
                version.current++;
                set(null);
                setSignup(false);
                go("Overview");
              } catch {
                say("Could not sign out. Check the server.");
              }
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
        <p className="eyebrow mt-12 hidden lg:block opacity-60">
          {me.role} workspace
        </p>
        <nav className="flex gap-1 mt-4 overflow-auto lg:flex-col">
          {tabs.map((x, i) => {
            const Icon = (
              student
                ? [LayoutGrid, Compass, Tags, FileText, Wallet, CircleUserRound]
                : [LayoutGrid, Plus, Compass, FileText, Wallet]
            )[i];
            return (
              <button
                key={x}
                onClick={() => go(x)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl p-3 text-sm font-semibold",
                  tab === x
                    ? "bg-marigold text-ink"
                    : "hover:bg-sidebar-accent",
                )}
              >
                <Icon size={16} />
                {x}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto hidden lg:block">
          <div className="rounded-2xl bg-sidebar-accent p-4 mb-6">
            <p className="eyebrow text-marigold mb-2">Next up</p>
            <button
              className="font-display text-lg font-bold text-left"
              onClick={() => go(student ? "Explore Gigs" : "Post a Gig")}
            >
              {student
                ? "Find your next opportunity"
                : "Give someone a first break"}{" "}
              ↗
            </button>
          </div>
          {student ? (
            <button
              aria-label="Open student profile"
              onClick={() => go("Profile")}
              className="flex items-center gap-3 text-left w-full mb-2"
            >
              <Avatar name={me.name} />
              <span className="truncate">
                <b>{me.name}</b>
                <small className="block text-marigold">View profile ↗</small>
              </span>
            </button>
          ) : (
            <b>{me.name}</b>
          )}
          <p className="text-xs opacity-70">Simulated payments</p>
        </div>
      </aside>
      {student && (
        <button
          className="lg:hidden fixed bottom-4 left-4 z-30 rounded-full shadow-lg"
          aria-label="Open my profile"
          onClick={() => go("Profile")}
        >
          <Avatar name={me.name} />
        </button>
      )}
      <main className="mx-auto w-full max-w-6xl space-y-7 p-5 sm:p-10">
        <header className="flex items-center gap-3 justify-between">
          <div>
            <p className="eyebrow mb-3">
              {me.role} · {me.name}
            </p>
            <h1 className="display text-[clamp(2.7rem,5vw,5rem)] font-extrabold">
              {overview ? (
                <>
                  Hello, <i className="font-medium">{me.name}.</i>
                </>
              ) : (
                tab
              )}
            </h1>
          </div>
          <button
            aria-label="Refresh"
            className="rounded-full border p-3"
            onClick={() => run(async () => {}, "Updated.")}
          >
            <RefreshCw size={18} />
          </button>
        </header>
        {(note || busy) && (
          <div
            role="status"
            className="sticky top-32 lg:top-4 z-20 bg-marigold border rounded-2xl p-3 font-medium"
          >
            {busy ? "Working…" : note}
          </div>
        )}
        {student && tab === "Profile" && (
          <StudentProfile
            me={me}
            entries={entries}
            gigs={gigs}
            total={total}
            go={go}
            run={run}
            busy={busy}
          />
        )}
        {student && tab === "My Skills" && (
          <form
            key={me.id}
            className={panel}
            onSubmit={(ev) => {
              ev.preventDefault();
              const skills = chosenSkills(new FormData(ev.currentTarget));
              void run(
                () => api.profile(skills),
                "Skills saved. Your gig list is updated.",
                "Explore Gigs",
              );
            }}
          >
            <h2 className={title}>What do you do?</h2>
            <p>
              Choose skills to see matching direct gigs. All open challenges are
              available, with related ones first. When you apply for a direct
              gig, the employer sees the matching skills you selected at that
              time. You can enter open challenges without adding skills.
            </p>
            <SkillPicker
              initial={me.skills}
              legend="Choose your skills or add your own"
            />
            <div className="flex gap-3 flex-wrap">
              <button disabled={busy} className={button}>
                Save skills
              </button>
              <button
                disabled={busy}
                type="button"
                className="btn btn-paper"
                onClick={() => go("Overview")}
              >
                {me.skills.length ? "Cancel" : "Skip for now"}
              </button>
            </div>
          </form>
        )}
        {overview && (
          <Activity
            entries={entries}
            gigs={gigs}
            student={student}
            jump={(id) => go(tabs[3], id)}
          />
        )}
        {overview && student && (
          <>
            <EarningsCard total={total} />
            <Journey entries={entries} me={me} />
          </>
        )}
        {overview && !student && (
          <section className="ink-dots rounded-[2rem] bg-ink text-paper p-8 space-y-6">
            <p className="eyebrow text-marigold">For employers</p>
            <h2 className="display text-5xl sm:text-7xl font-extrabold">
              Give someone their <i className="text-marigold">first break.</i>
            </h2>
            <p>
              {
                gigs.filter(
                  (g) =>
                    g.status === "open" &&
                    (!g.deadline || Date.parse(g.deadline) > now),
                ).length
              }{" "}
              open · {entries.length} entries · {money(total)} simulated payouts
            </p>
            <button
              className="btn btn-marigold"
              onClick={() => go("Post a Gig")}
            >
              Post a Gig <Plus size={18} />
            </button>
          </section>
        )}
        {!student && tab === "Post a Gig" && (
          <form
            className={panel}
            onSubmit={(e) => {
              e.preventDefault();
              post(new FormData(e.currentTarget));
            }}
          >
            <div className="grid sm:grid-cols-2 gap-4">
              {modes.slice(1).map((x, i) => (
                <button
                  key={x}
                  type="button"
                  onClick={() => toggle(!i)}
                  className={cn(
                    "rounded-2xl border p-5 text-left",
                    challenge === !i
                      ? "bg-marigold shadow-[4px_4px_var(--ink)]"
                      : "bg-paper",
                  )}
                >
                  <strong className={title}>{x}</strong>
                  <p className="mt-2">
                    {i
                      ? "Choose a student before work begins."
                      : "Compare completed entries and reward one winner."}
                  </p>
                </button>
              ))}
            </div>
            <label>
              Task title
              <input
                name="title"
                defaultValue={editing?.title}
                required
                maxLength={100}
                placeholder="Design a campus festival poster"
              />
            </label>
            <label>
              Brief & deliverables
              <textarea
                name="description"
                defaultValue={editing?.description}
                rows={4}
                required
                maxLength={2000}
                placeholder="Describe the task, constraints and what makes a good solution."
              />
            </label>
            <label>
              {challenge ? "Winner’s reward" : "Budget"} (₹)
              <input
                type="number"
                required
                min={1}
                name="amount"
                defaultValue={editing?.amountInr ?? 500}
              />
            </label>
            {challenge && (
              <label>
                Entry deadline · choose a future date and time (local)
                <input
                  required
                  type="datetime-local"
                  name="deadline"
                  defaultValue={local(editing?.deadline)}
                />
              </label>
            )}
            <label>
              Reference materials (optional)
              <input
                type="url"
                name="resource"
                pattern="https://.+"
                placeholder="https://"
                defaultValue={editing?.resource}
              />
            </label>
            {!challenge && (
              <label>
                Maximum delivery days
                <input
                  type="number"
                  name="deliveryDays"
                  min={1}
                  max={365}
                  defaultValue={editing?.deliveryDays ?? 7}
                  required
                />
              </label>
            )}
            <SkillPicker initial={editing?.skills} legend={"Tags (optional)"} />
            <label>
              {challenge
                ? "Solution format"
                : "Previous work format (optional for applicants)"}
              <select name="format" defaultValue={editing?.format}>
                <option value="">Automatic · based on skills and title</option>
                {Object.entries(formats).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Publishing commits the displayed reward in the simulation. No
              money is transferred.
            </p>
            <button className={button}>
              {editing ? "Save changes" : "Publish gig →"}
            </button>
          </form>
        )}
        {(overview || postings) && (
          <>
            <div className="flex flex-wrap justify-between gap-4">
              <h2 className={title}>
                {student ? "Find your next gig" : "Your listings"}
              </h2>
              <input
                type="search"
                aria-label="Search gigs"
                placeholder="Search by skill, company or task"
                className="sm:max-w-sm"
                value={search}
                onChange={(e) => query(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {modes.map((m) => (
                <button
                  key={m}
                  className={
                    "btn btn-sm " + (filter === m ? "btn-ink" : "btn-paper")
                  }
                  onClick={() => choose(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            {student && !interests.size && (
              <button className="underline" onClick={() => go("My Skills")}>
                Add skills to see direct gigs →
              </button>
            )}
            {student && interests.size > 0 && (
              <p className="text-sm">
                Matching gigs first · More open challenges below ·{" "}
                <button className="underline" onClick={() => go("My Skills")}>
                  Edit skills
                </button>
              </p>
            )}{" "}
            {!visible.length && (
              <p className={panel}>
                No gigs here yet.{" "}
                {student
                  ? interests.size
                    ? "No gigs match your skills and current filters."
                    : "Add skills in My Skills to see direct gigs."
                  : "Post a gig or try another search."}
              </p>
            )}
            <div className="grid xl:grid-cols-2 gap-6">
              {visible.map((g, i) => {
                const open = g.mode === "challenge",
                  format = g.format ?? suggestFormat(g.skills, g.title),
                  m = match(g),
                  mine = entries.filter((e) => e.gigId === g.id);
                return (
                  <article
                    key={g.id}
                    className={cn(
                      "ticket flex flex-col",
                      i === 0 &&
                        "xl:col-span-2 !bg-marigold shadow-[5px_5px_var(--ink)]",
                    )}
                  >
                    <div className="space-y-4 p-6 flex-1">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="eyebrow">
                            {student && matched(g).length > 0
                              ? "For you · "
                              : student && open && interests.size
                                ? "Other challenges · "
                                : ""}
                            {mode(g)} ·{" "}
                            {g.status === "open" &&
                            g.deadline &&
                            Date.parse(g.deadline) <= now
                              ? "Closed for review"
                              : g.status}
                          </p>
                          <b>{g.company}</b>
                        </div>
                      </div>
                      <h3 className={title}>{g.title}</h3>
                      <p className="whitespace-pre-wrap">{g.description}</p>
                      <div className="flex gap-2 flex-wrap">
                        <span className={tag + " bg-lilac"}>
                          {formats[format]}
                        </span>
                        {g.skills.map((s) => (
                          <span
                            key={s}
                            className={
                              student && matchesSkill(s)
                                ? pill
                                : tag + " bg-paper"
                            }
                          >
                            {s}
                          </span>
                        ))}
                        {g.firstOnly && (
                          <span className={pill}>First earners only</span>
                        )}
                      </div>
                      {g.deadline && (
                        <p>
                          Until {time(g.deadline)} · One winner · May close
                          early
                        </p>
                      )}
                      <Brief g={g} />
                      {!student && (
                        <Manage
                          g={g}
                          count={mine.length}
                          run={run}
                          edit={() => {
                            go("Post a Gig");
                            edit(g);
                            toggle(open);
                          }}
                        />
                      )}
                      {m && <p className="text-sm">{m.reason}</p>}
                    </div>
                    <div className="perforation flex flex-wrap gap-3 justify-between p-6 items-center">
                      <strong className="font-display text-4xl font-extrabold">
                        {money(g.amountInr)}
                      </strong>
                      {!student ? (
                        <button
                          className={button}
                          onClick={() => go("Review", g.id)}
                        >
                          Review ({mine.length}) →
                        </button>
                      ) : mine.length ? (
                        <button
                          className={button}
                          onClick={() => go("Applications", g.id)}
                        >
                          View entry →
                        </button>
                      ) : m?.eligible ? (
                        <button
                          className={button}
                          onClick={() => select(selected === g.id ? "" : g.id)}
                        >
                          {selected === g.id
                            ? "Cancel"
                            : open
                              ? "Enter challenge"
                              : "Apply now"}
                        </button>
                      ) : null}
                    </div>
                    {student &&
                      selected === g.id &&
                      !mine.length &&
                      m?.eligible && (
                        <form
                          className="m-4 p-5 rounded-2xl space-y-4 bg-paper"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const data = new FormData(e.currentTarget);
                            void run(
                              async () => {
                                if (open)
                                  return api.enter(
                                    g.id,
                                    await submission(data, g),
                                  );
                                const clip =
                                    format === "video" || format === "audio"
                                      ? await readClip(data, format)
                                      : undefined,
                                  sample = await readImage(data),
                                  text = input(data, "text");
                                if (
                                  !confirm("Send this anonymous application?")
                                )
                                  throw Error("Application not sent.");
                                return api.apply(g.id, {
                                  approach: text,
                                  clip,
                                  excerpt: input(data, "excerpt") || undefined,
                                  days: Number(data.get("days")),
                                  sample,
                                });
                              },
                              "Entry sent for anonymous review.",
                              "Applications",
                            );
                          }}
                        >
                          <p className="eyebrow">Anonymous review</p>
                          <p>
                            Leave names, signatures, links and contact details
                            out of your work, including credits and file
                            metadata.{" "}
                            {open ? "Only one entry earns the reward." : ""}
                          </p>
                          <WorkFields open={open} format={format} />
                          <button className={button}>
                            {open ? "Submit solution" : "Send application"}
                          </button>
                        </form>
                      )}
                  </article>
                );
              })}
            </div>
          </>
        )}
        {(ledger || tab === tabs[3]) && (
          <>
            {ledger && (
              <div className="bg-marigold rounded-3xl border p-7">
                <p className="eyebrow">Simulated total</p>
                <strong className="display text-6xl">{money(total)}</strong>
              </div>
            )}
            {selected && (
              <button className="btn btn-paper" onClick={() => select("")}>
                Show all entries
              </button>
            )}
            {!student && !ledger && (
              <div className="flex flex-wrap gap-3">
                <select
                  aria-label="Review gig"
                  value={selected}
                  onChange={(ev) => go("Review", ev.target.value)}
                >
                  <option value="">All gigs</option>
                  {gigs.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Review status"
                  value={review}
                  onChange={(ev) => filterReview(ev.target.value)}
                >
                  <option value="">All entries</option>
                  {["new", "reviewed", "shortlisted", "compare"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
            )}
            {!history.length && (
              <p className={panel}>
                Nothing here yet. Check back after{" "}
                {ledger ? "a payout." : "the first entry."}
              </p>
            )}
            <div className="grid xl:grid-cols-2 gap-5">
              {history.map((e) => {
                const g = gigs.find((x) => x.id === e.gigId)!;
                const open = g.mode === "challenge",
                  pic = e.solution?.image || e.pitch?.sample;
                const award = () => {
                  if (
                    confirm(
                      "Choose this winner and issue " +
                        money(g.amountInr) +
                        " in simulated earnings? This closes the challenge.",
                    )
                  )
                    void run(
                      () => api.award(e.id, e.version ?? 0),
                      "Winner selected. Simulated receipt issued.",
                    );
                };
                return (
                  <article className={panel} key={e.id}>
                    <p className="eyebrow">
                      {mode(g)} · {money(g.amountInr)}
                    </p>
                    <h2 className={title}>{g.title}</h2>
                    {!student && !ledger && (
                      <label className="choice">
                        <input
                          type="checkbox"
                          checked={compare.includes(e.id)}
                          onChange={(ev) =>
                            pick(
                              ev.target.checked
                                ? [...compare, e.id]
                                : compare.filter((id) => id !== e.id),
                            )
                          }
                        />
                        Compare
                      </label>
                    )}
                    {!student && !ledger && (
                      <div className="flex gap-2 flex-wrap">
                        {(["new", "reviewed", "shortlisted"] as const).map(
                          (x) => (
                            <button
                              key={x}
                              className={
                                (e.mark ?? "new") === x
                                  ? "btn btn-marigold btn-sm"
                                  : "btn btn-paper btn-sm"
                              }
                              onClick={() =>
                                run(() => api.mark(e.id, x), "Review updated.")
                              }
                            >
                              {x}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <b>{student ? g.company : (e.studentName ?? e.alias)}</b>
                      <span className={pill}>
                        {open && e.stage === "rejected"
                          ? "Not selected"
                          : open && e.stage === "paid"
                            ? "Winner · paid"
                            : e.stage}
                      </span>
                    </div>
                    {!open && !!e.relevantSkills?.length && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-sm">Relevant skills</span>
                        {e.relevantSkills.map((x) => (
                          <span key={x} className={pill}>
                            {x}
                          </span>
                        ))}
                      </div>
                    )}
                    {!open && (
                      <p>
                        {e.pitch && "Delivery in " + e.pitch.days + " days"}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap">
                      {e.solution?.text || e.pitch?.approach}
                    </p>
                    {e.clipKind && (
                      <ClipPlayer key={e.id} id={e.id} kind={e.clipKind} />
                    )}
                    {e.pitch?.excerpt && (
                      <div className="bg-paper rounded-xl p-4">
                        <p className="eyebrow">Previous work</p>
                        <pre className="whitespace-pre-wrap text-sm mt-3">
                          {e.pitch.excerpt}
                        </pre>
                      </div>
                    )}
                    {pic && (
                      <figure>
                        <figcaption className="eyebrow mb-2">
                          {open ? "Solution" : "Previous work"}
                        </figcaption>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className="w-full rounded-xl border cursor-zoom-in"
                          onClick={(ev) => ev.currentTarget.requestFullscreen()}
                          src={pic}
                          alt={open ? "Submitted solution" : "Previous work"}
                        />
                      </figure>
                    )}
                    {e.workUrl && (
                      <a
                        className="underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={e.workUrl}
                      >
                        Review submitted work ↗
                      </a>
                    )}
                    <Timeline e={e} g={g} />
                    <FileFields
                      e={e}
                      g={g}
                      student={student}
                      run={run}
                      now={now}
                    />
                    {!student && e.stage === "applied" && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={button}
                          onClick={() => {
                            if (
                              confirm(
                                "Hire this candidate and reject other applications?",
                              )
                            )
                              void run(
                                () => api.hire(e.id),
                                "Candidate hired.",
                              );
                          }}
                        >
                          Hire
                        </button>
                        <button
                          className="btn btn-paper"
                          onClick={() =>
                            run(() => api.reject(e.id), "Application rejected.")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {!student && e.stage === "submitted" && (
                      <button
                        className="btn btn-marigold"
                        onClick={
                          open
                            ? award
                            : () =>
                                run(
                                  () => api.approve(e.id, e.version ?? 0),
                                  "Approved. Simulated receipt issued.",
                                )
                        }
                      >
                        {open ? "Select winner" : "Approve work"} ·{" "}
                        {money(g.amountInr)}
                      </button>
                    )}
                    {e.receipt && (
                      <div className="bg-marigold p-5 rounded-2xl">
                        <p className="eyebrow">Simulated receipt</p>
                        <strong className={title}>
                          {money(e.receipt.amountInr)}
                        </strong>
                        <p>{time(e.receipt.paidAt)}</p>
                        <small>{e.receipt.id}</small>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
const confetti: Array<{ className: string; rotate: number; delay: string }> = [
  {
    className: "top-[14%] left-[46%] h-3 w-6 rounded-full bg-persimmon",
    rotate: 24,
    delay: "0s",
  },
  {
    className: "top-[30%] right-[30%] size-3 rounded-full bg-mint",
    rotate: 0,
    delay: "-1.2s",
  },
  {
    className: "top-[52%] left-[58%] h-2.5 w-7 rounded-full bg-lilac",
    rotate: -32,
    delay: "-2.4s",
  },
  {
    className: "top-[10%] right-[10%] size-4 rounded-sm bg-marigold",
    rotate: 18,
    delay: "-0.6s",
  },
  {
    className: "top-[62%] right-[8%] h-2.5 w-5 rounded-full bg-peacock",
    rotate: 52,
    delay: "-3.1s",
  },
  {
    className: "top-[44%] left-[40%] size-2.5 rounded-full bg-paper",
    rotate: 0,
    delay: "-1.8s",
  },
];

function EarningsCard({ total }: { total: number }) {
  return (
    <section
      aria-labelledby="earnings-title"
      className="animate-rise ink-dots relative isolate flex flex-col overflow-hidden rounded-[2rem] border-[1.5px] border-ink bg-ink text-paper xl:col-span-7"
      style={{ animationDelay: "80ms" }}
    >
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-24 -z-10 size-96 rounded-full opacity-60 blur-3xl"
        style={{
          background: "color-mix(in oklab, var(--marigold) 45%, transparent)",
        }}
      />
      {total > 0 &&
        confetti.map((piece) => (
          <span
            key={piece.className}
            aria-hidden="true"
            className={cn("animate-confetti absolute", piece.className)}
            style={
              {
                "--r": `${piece.rotate}deg`,
                animationDelay: piece.delay,
              } as CSSProperties
            }
          />
        ))}

      <div className="relative flex-1 p-7 sm:p-9">
        <div className="flex items-center justify-between gap-4">
          <h2 id="earnings-title" className="eyebrow text-paper/60">
            Total earnings
          </h2>
          <span className="rounded-full border border-paper/25 px-3 py-1 font-mono text-[0.68rem] text-paper/75">
            Simulated
          </span>
        </div>

        <p className="display mt-8 text-[clamp(3rem,8vw,6rem)] font-extrabold text-marigold">
          {money(total)}
        </p>

        <div className="hidden md:block absolute right-5 bottom-5 rotate-12 text-marigold sm:right-9 sm:bottom-7">
          <div className="animate-pop" style={{ animationDelay: "500ms" }}>
            <Stamp
              ring={
                total
                  ? "FIRST EARNING · UNLOCKED · FIRST EARNING ·"
                  : "FIRST EARNING · YOUR TURN ·"
              }
              size={124}
            >
              <Sparkles
                className="size-9"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </Stamp>
          </div>
        </div>

        <p className="mt-4 max-w-[16rem] text-paper/75 text-pretty sm:max-w-xs">
          {total
            ? "You earned it with your skills."
            : "Your first earning starts here."}
        </p>
      </div>
    </section>
  );
}
