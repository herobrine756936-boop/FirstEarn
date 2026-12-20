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
import { readImage } from "./read-image";
import { SkillPicker, chosenSkills, categories } from "./skill-picker";
import { formats, suggestFormat, type Format } from "@/lib/formats";
import { ClipPlayer, WorkFields, readClip } from "./work-fields";
import Link from "next/link";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import {
  LayoutGrid,
  Compass,
  FileText,
  Wallet,
  Medal,
  Plus,
  RefreshCw,
  LogOut,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Wordmark, MatchRing, Stamp } from "@/components/firstearn/brand";
import { api } from "@/lib/api";
import {
  ApiError,
  type Gig,
  type Entry,
  type Me,
  type Match,
  type Proof,
  type Question,
} from "@/lib/gigs";
import { cn } from "@/lib/utils";
import { formatRupees as money } from "@/data/gigs";

type State = {
  me: Me;
  gigs: Gig[];
  entries: Entry[];
  matches: Match[];
  proof: Proof | null;
  questions: Question[];
};
const modes = ["All", "Open Challenge", "Direct Gig"];
const labels = Object.values(categories).flat();
const label = (s: string) => labels.find((x) => x.toLowerCase() === s) ?? s;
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
      proof: null,
      questions: [],
    };
  const [entries, matches, proof, questions] = await Promise.all([
    api.mine(),
    api.matches(),
    api.proof(),
    api.questions(true),
  ]);
  return { me, gigs, entries, matches, proof, questions };
}

export default function Dashboard() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const [state, set] = useState<State | null>();
  const [quiz, setQuiz] = useState("");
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
    setQuiz("");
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
            ? "Sign in with a demo account."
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
              () => api.login(input(d, "email"), input(d, "password")),
              "",
              "Overview",
            );
          }}
        >
          <Link href="/">
            <Wordmark />
          </Link>
          <p className="eyebrow">Demo access · Simulated payments</p>
          <h1 className="display text-6xl font-extrabold">
            {employer ? "Find talent." : "Your turn."}
          </h1>
          <label>
            Choose your workspace
            <select
              name="email"
              defaultValue={(employer ? "employer" : "student") + "@demo.test"}
            >
              {[
                "Riya · Student",
                "Dev · Student",
                "Campus Club · Employer",
                "Design Club · Employer",
              ].map((x, i) => (
                <option
                  key={x}
                  value={
                    ["student", "peer", "employer", "other"][i] + "@demo.test"
                  }
                >
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label>
            Demo password
            <input
              type="password"
              name="password"
              defaultValue="demo"
              required
            />
          </label>
          <button disabled={busy} className="btn btn-marigold w-full">
            Sign in <ArrowRight size={16} />
          </button>
          <p role="status">{note}</p>
        </form>
      </main>
    );
  }
  const { me, gigs, entries, matches, proof, questions } = state;
  const student = me.role === "student";
  const tabs = student
    ? ["Overview", "Explore Gigs", "My Skills", "Applications", "Earnings"]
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
  const interests = new Set(me.skills.map((s) => s.toLowerCase()));
  const ordered = [
    ...new Map(questions.map((q) => [q.skill, q])).values(),
  ].sort(
    (a, b) => Number(interests.has(b.skill)) - Number(interests.has(a.skill)),
  );
  const current = ordered.find((q) => q.skill === quiz) ?? ordered[0];
  const status = (s: string) =>
    proof?.passed.includes(s)
      ? "Passed"
      : proof?.gaps.includes(s)
        ? "Practice"
        : "Untested";
  const relevance = (g: Gig) =>
    g.skills.filter((s) => interests.has(s.toLowerCase())).length /
    Math.max(g.skills.length, 1);
  const visible = gigs
    .filter(
      (g) =>
        (!student ||
          (g.status === "open" &&
            (!g.deadline || Date.parse(g.deadline) > now))) &&
        (filter === "All" || mode(g) === filter) &&
        [g.title, g.company, g.description, ...g.skills]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(relevance(b) > 0) - Number(relevance(a) > 0) ||
        Number(match(b)?.eligible) - Number(match(a)?.eligible) ||
        relevance(b) - relevance(a),
    );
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
    if (!challenge && !tags.length)
      return say("Choose at least one required skill.");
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
          firstOnly: !challenge && d.has("first"),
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
                ? [LayoutGrid, Compass, Medal, FileText, Wallet]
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
          <b>{me.name}</b>
          <p className="text-xs opacity-70">Demo · Simulated payments</p>
        </div>
      </aside>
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
        {overview && (
          <Activity
            entries={entries}
            gigs={gigs}
            student={student}
            jump={(id) => go(tabs[3], id)}
          />
        )}
        {overview && student && me.profileReady && (
          <>
            <EarningsCard total={total} />
            <Journey entries={entries} me={me} proof={proof ?? null} />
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

        {student && (overview || tab === "My Skills") && (
          <section className={panel}>
            <p className="eyebrow">Your profile · Self-declared</p>
            <h2 className={title}>
              {me.profileReady ? "Your skills" : "What are you good at?"}
            </h2>
            {overview && me.profileReady ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {!me.skills.length && (
                    <p>Select skills for personalized recommendations.</p>
                  )}
                  {me.skills.map((s) => (
                    <span className={pill} key={s}>
                      {s}
                    </span>
                  ))}
                </div>
                <button
                  className="btn btn-paper"
                  onClick={() => go("My Skills")}
                >
                  Edit skills →
                </button>
              </>
            ) : (
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const selected = chosenSkills(new FormData(e.currentTarget));
                  void run(
                    () => api.profile(selected),
                    "Skills saved. Your recommendations are updated.",
                    "Overview",
                  );
                }}
              >
                <SkillPicker
                  key={JSON.stringify([me.id, me.skills])}
                  legend="Select suggestions or add your own"
                  initial={me.skills}
                />
                <p className="text-sm">
                  We’ll show matching opportunities first. Direct gigs require a
                  pass for skills with a check. Open challenges welcome
                  everyone.
                </p>
                <button className={button}>
                  {me.profileReady ? "Save skills" : "Personalize my dashboard"}
                </button>{" "}
                {!me.profileReady && (
                  <button
                    type="button"
                    className="btn btn-paper"
                    onClick={() =>
                      run(
                        () => api.profile([]),
                        "Add skills anytime from My Skills.",
                        "Overview",
                      )
                    }
                  >
                    Skip for now
                  </button>
                )}
              </form>
            )}
          </section>
        )}
        {student && (tab === "My Skills" || (overview && proof)) && current && (
          <section className={panel} id="quiz">
            <p className="eyebrow">
              Skill checks · {proof?.passed.length ?? 0} passed
            </p>
            <h2 className={title}>What you’ve proven</h2>
            <div className="flex gap-2 flex-wrap">
              {[
                ...new Set([
                  ...me.skills.map((s) => s.toLowerCase()),
                  ...(proof?.passed ?? []),
                  ...(proof?.gaps ?? []),
                ]),
              ].map((s) => {
                const check = questions.find((q) => q.skill === s);
                return check ? (
                  <button
                    key={s}
                    className={proof?.passed.includes(s) ? pill : tag}
                    onClick={() => {
                      go("My Skills");
                      setQuiz(s);
                      requestAnimationFrame(() =>
                        document.getElementById("quiz")?.scrollIntoView(),
                      );
                    }}
                  >
                    {label(s)} · {status(s)}
                  </button>
                ) : (
                  <span className={tag} key={s}>
                    {s} · Self-declared
                  </span>
                );
              })}
            </div>
            {overview ? (
              <button
                className="btn btn-paper w-full"
                onClick={() => go("My Skills")}
              >
                Take skill check →
              </button>
            ) : (
              <>
                <p>
                  Pick one skill at a time. Your other results stay saved.
                  Custom skills without a check are self-declared.
                </p>
                <label>
                  Choose a skill ({questions.length} available)
                  <select
                    value={current.skill}
                    onChange={(e) => {
                      setQuiz(e.target.value);
                      say("");
                    }}
                  >
                    {ordered.map((q) => (
                      <option key={q.id} value={q.skill}>
                        {label(q.skill)} · {status(q.skill)}
                      </option>
                    ))}
                  </select>
                </label>
                <form
                  key={current.id}
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = new FormData(e.currentTarget);
                    if (value !== null)
                      void run(
                        () =>
                          api.assess(
                            Object.fromEntries(
                              questions
                                .filter((q) => q.skill === current.skill)
                                .map((q) => [q.id, Number(value.get(q.id))]),
                            ),
                            current.skill,
                          ),
                        "Result saved for " + label(current.skill) + ".",
                      );
                  }}
                >
                  <p>
                    Pass with 3 of 5 · Last score{" "}
                    {proof?.scores?.[current.skill] ?? "—"}
                  </p>
                  {questions
                    .filter((q) => q.skill === current.skill)
                    .map((current) => (
                      <fieldset key={current.id}>
                        <legend className="font-semibold">
                          {current.prompt}
                        </legend>
                        {current.options.map((o, i) => (
                          <label key={o} className="choice">
                            <input
                              required
                              type="radio"
                              name={current.id}
                              value={i}
                            />{" "}
                            {o}
                          </label>
                        ))}
                      </fieldset>
                    ))}
                  <p aria-live="polite">
                    {label(current.skill)} · {status(current.skill)}
                  </p>
                  <button className={button}>Check answers</button>{" "}
                  <button
                    type="button"
                    className="btn btn-marigold"
                    onClick={() => go("Explore Gigs")}
                  >
                    View matches
                  </button>
                </form>
              </>
            )}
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
            <SkillPicker
              initial={editing?.skills}
              legend={challenge ? "Skill tags (optional)" : "Required skills"}
            />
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
            {!challenge && (
              <label className="choice">
                <input
                  type="checkbox"
                  name="first"
                  defaultChecked={editing?.firstOnly}
                />{" "}
                First earners only
              </label>
            )}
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
            {!visible.length && (
              <p className={panel}>
                No gigs here yet.{" "}
                {student
                  ? "Refresh after an employer publishes a task."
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
                            {student && relevance(g) > 0 ? "For you · " : ""}
                            {mode(g)} ·{" "}
                            {g.status === "open" &&
                            g.deadline &&
                            Date.parse(g.deadline) <= now
                              ? "Closed for review"
                              : g.status}
                          </p>
                          <b>{g.company}</b>
                        </div>
                        {m && !open && (
                          <div className="text-center">
                            <MatchRing value={m.percent} />
                            <small>% match</small>
                          </div>
                        )}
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
                              interests.has(s.toLowerCase())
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
                      ) : !open && m?.missing.length ? (
                        <button
                          className={button}
                          onClick={() => go("My Skills")}
                        >
                          Manage skills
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
                    {!open && (
                      <p>
                        Checks passed · {e.proof.join(", ") || "None"}{" "}
                        {e.pitch && " · " + e.pitch.days + " days"}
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
