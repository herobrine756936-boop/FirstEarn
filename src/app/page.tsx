"use client";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  IndianRupee,
  Menu,
  MousePointer2,
  X,
} from "lucide-react";
import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";

import {
  Coin,
  MatchRing,
  Reveal,
  Scribble,
  Stamp,
  Wordmark,
} from "@/components/firstearn/brand";
import {
  CompanyMark,
  GigTicket,
  SkillTag,
} from "@/components/firstearn/gig-ticket";
import { formatRupees, gigs, landingGigIds, type Gig } from "@/data/gigs";
import { cn } from "@/lib/utils";

const landingGigs = landingGigIds
  .map((id) => gigs.find((gig) => gig.id === id))
  .filter((gig): gig is Gig => Boolean(gig));

function gigAt(index: number): Gig {
  const gig = landingGigs[index];
  if (!gig) throw new Error(`Missing landing gig at position ${index}`);
  return gig;
}

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <SiteNav />
      <main>
        <Hero />
        <SkillStrip />
        <Opportunities />
        <HowItWorks />
        <Employers />
        <FinalCall />
      </main>
      <SiteFooter />
    </div>
  );
}

/* ------------------------------- Navigation ------------------------------- */

const navLinks = [
  { href: "#gigs", label: "Explore Gigs" },
  { href: "#how", label: "How It Works" },
  { href: "#employers", label: "For Employers" },
];

function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-[88rem] items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" aria-label="FirstEarn home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-9 text-sm font-medium lg:flex"
        >
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="link-underline">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href="/dashboard"
            className="link-underline hidden text-sm font-medium sm:inline-block"
          >
            Sign In
          </Link>
          <Link href="/dashboard" className="btn btn-sm btn-marigold">
            Get Started
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border-[1.5px] border-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="border-t border-ink/10 bg-background px-5 pb-6 lg:hidden"
        >
          <ul className="divide-y divide-ink/10">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between py-4 font-display text-2xl font-bold tracking-[-0.04em]"
                >
                  {link.label}
                  <ArrowUpRight className="size-5" aria-hidden="true" />
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/dashboard"
                className="flex items-center justify-between py-4 font-display text-2xl font-bold tracking-[-0.04em]"
              >
                Sign In
                <ArrowUpRight className="size-5" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

/* ---------------------------------- Hero ---------------------------------- */

function Drift({
  depth,
  tilt = 0,
  className,
  children,
}: {
  depth: number;
  tilt?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("drift absolute", className)}
      style={{ "--depth": depth, "--tilt": `${tilt}deg` } as CSSProperties}
    >
      {children}
    </div>
  );
}

function Hero() {
  const ref = useRef<HTMLElement>(null);

  const handleMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    node.style.setProperty("--mx", ((x / rect.width) * 2 - 1).toFixed(3));
    node.style.setProperty("--my", ((y / rect.height) * 2 - 1).toFixed(3));
    node.style.setProperty("--px", `${x}px`);
    node.style.setProperty("--py", `${y}px`);
  };

  const handleLeave = () => {
    const node = ref.current;
    if (!node) return;
    node.style.setProperty("--mx", "0");
    node.style.setProperty("--my", "0");
  };

  const heroGig = gigAt(0);

  return (
    <section
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="relative isolate overflow-hidden"
    >
      <div
        className="paper-dots absolute inset-0 -z-20 opacity-60"
        aria-hidden="true"
      />
      {/* Cursor spotlight */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(460px circle at var(--px, 72%) var(--py, 38%), color-mix(in oklab, var(--marigold) 42%, transparent), transparent 70%)",
        }}
      />

      <div className="mx-auto grid max-w-[88rem] gap-y-10 px-5 pt-12 pb-20 sm:px-8 sm:pt-16 lg:grid-cols-12 lg:gap-x-6 lg:pt-20 lg:pb-28">
        <div className="relative z-10 lg:col-span-7">
          <p className="animate-rise eyebrow inline-flex items-center gap-2.5 rounded-full border border-ink/20 bg-card/70 py-1.5 pr-4 pl-2">
            <span className="grid size-5 place-items-center rounded-full bg-ink text-paper">
              <IndianRupee className="size-3" aria-hidden="true" />
            </span>
            Micro-gigs for college students
          </p>

          <h1
            className="animate-rise display mt-7 text-[clamp(3.4rem,10.2vw,9.25rem)] font-extrabold"
            style={{ animationDelay: "80ms" }}
          >
            Your skills.
            <br />
            <span className="font-medium italic">Your first</span>{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span className="relative z-10 inline-block -rotate-2 rounded-[0.18em] border-[1.5px] border-ink bg-marigold px-[0.14em] pb-[0.04em] shadow-[var(--shadow-hard)]">
                ₹500.
              </span>
            </span>
          </h1>

          <p
            className="animate-rise mt-8 max-w-xl text-lg text-pretty text-ink-soft sm:text-xl"
            style={{ animationDelay: "160ms" }}
          >
            No resume. No experience. Just your skills and an opportunity to
            prove them.
          </p>

          <div
            className="animate-rise mt-9 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "240ms" }}
          >
            <Link href="/dashboard" className="btn btn-ink">
              Start Earning
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a href="/dashboard?role=employer" className="btn btn-paper">
              Hire Talent
            </a>
          </div>

          <div
            className="animate-rise mt-12 flex items-center gap-4 border-t border-ink/15 pt-6 sm:max-w-md"
            style={{ animationDelay: "320ms" }}
          >
            <div className="flex -space-x-2.5" aria-hidden="true">
              {[
                ["AK", "bg-lilac"],
                ["MS", "bg-mint"],
                ["RV", "bg-marigold"],
                ["JP", "bg-persimmon text-paper"],
              ].map(([initials, tone]) => (
                <span
                  key={initials}
                  className={cn(
                    "grid size-9 place-items-center rounded-full border-[1.5px] border-ink font-mono text-[0.62rem] font-medium",
                    tone,
                  )}
                >
                  {initials}
                </span>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-ink">Two ways to earn.</span>{" "}
              Enter an open challenge or apply for a direct gig.
            </p>
          </div>
        </div>

        {/* Visual centerpiece */}
        <div
          className="relative h-[27rem] [--coin:190px] sm:h-[34rem] sm:[--coin:260px] lg:col-span-5 lg:h-auto lg:min-h-[40rem] lg:[--coin:300px]"
          aria-hidden="true"
        >
          {/* Sun disc + orbit */}
          <Drift
            depth={-8}
            className="top-1/2 left-1/2 -ml-[min(44vw,15rem)] -mt-[min(44vw,15rem)] sm:-mt-64 sm:-ml-64"
          >
            <div className="size-[min(88vw,30rem)] rounded-full border-[1.5px] border-ink/15 sm:size-[32rem]">
              <div className="animate-spin-slow size-full rounded-full border-[1.5px] border-dashed border-ink/30">
                <span className="absolute top-[8%] left-[18%] size-4 rounded-full border-[1.5px] border-ink bg-persimmon" />
                <span className="absolute right-[6%] bottom-[26%] size-3 rounded-full border-[1.5px] border-ink bg-peacock" />
                <span className="absolute bottom-[4%] left-[36%] size-5 rounded-full border-[1.5px] border-ink bg-lilac" />
              </div>
            </div>
          </Drift>

          {/* Coin */}
          <Drift depth={14} className="top-1/2 left-1/2">
            <div className="-translate-x-1/2 -translate-y-1/2">
              <Coin />
              <div className="mx-auto mt-6 h-4 w-[70%] rounded-[50%] bg-ink/20 blur-md" />
            </div>
          </Drift>

          {/* Floating gig preview */}
          <Drift
            depth={30}
            tilt={-7}
            className="top-2 left-0 sm:top-6 lg:-left-16 lg:top-10"
          >
            <div className="animate-float w-56 rounded-2xl border-[1.5px] border-ink bg-card p-4 shadow-[var(--shadow-float)] sm:w-64">
              <div className="flex items-center gap-2.5">
                <CompanyMark
                  gig={heroGig}
                  className="size-9 rounded-lg text-sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">
                    {heroGig.company}
                  </p>
                  <p className="truncate font-mono text-[0.62rem] text-muted-foreground">
                    {heroGig.duration}
                  </p>
                </div>
              </div>
              <p className="mt-3 font-display text-lg leading-tight font-bold tracking-[-0.03em]">
                {heroGig.title}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/30 pt-3">
                <span className="font-display text-2xl font-extrabold tracking-[-0.05em]">
                  {formatRupees(heroGig.pay)}
                </span>
                <span className="rounded-full bg-ink px-2.5 py-1 font-mono text-[0.62rem] text-paper">
                  100% match
                </span>
              </div>
            </div>
          </Drift>

          {/* Verified stamp */}
          <Drift
            depth={-22}
            tilt={12}
            className="top-0 right-0 sm:top-4 sm:right-4 lg:top-16 lg:-right-2"
          >
            <div
              className="animate-float rounded-full bg-background"
              style={{ animationDelay: "-2s" }}
            >
              <Stamp
                ring="HTML · SKILL VERIFIED · HTML · SKILL VERIFIED ·"
                className="text-peacock"
                size={112}
              >
                <BadgeCheck className="size-9" strokeWidth={1.6} />
              </Stamp>
            </div>
          </Drift>

          {/* CSS badge */}
          <Drift
            depth={-34}
            tilt={-4}
            className="bottom-24 left-1 sm:bottom-32 sm:left-6 lg:-left-6 lg:bottom-40"
          >
            <div
              className="animate-float flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-mint py-1.5 pr-4 pl-1.5 shadow-[var(--shadow-hard-sm)]"
              style={{ animationDelay: "-4s" }}
            >
              <span className="grid size-7 place-items-center rounded-full bg-ink text-paper">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span className="text-sm font-semibold">CSS · Passed</span>
            </div>
          </Drift>

          {/* Earnings notification */}
          <Drift
            depth={40}
            tilt={4}
            className="right-0 bottom-2 sm:right-2 sm:bottom-8 lg:-right-4 lg:bottom-14"
          >
            <div
              className="animate-float flex w-64 items-center gap-3 rounded-2xl border-[1.5px] border-ink bg-ink p-3.5 text-paper shadow-[var(--shadow-float)] sm:w-72"
              style={{ animationDelay: "-1s" }}
            >
              <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-marigold text-ink">
                <IndianRupee className="size-5" strokeWidth={2.4} />
                <span className="ping-dot absolute -top-1 -right-1 size-3 rounded-full bg-persimmon text-persimmon" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight font-bold tracking-[-0.03em]">
                  ₹500 · Demo reward
                </p>
                <p className="truncate text-xs text-paper/65">
                  Kettle &amp; Co. approved your work · now
                </p>
              </div>
            </div>
          </Drift>

          {/* Collaborator cursor */}
          <Drift depth={56} className="top-[38%] right-[12%] hidden sm:block">
            <MousePointer2 className="size-5 fill-ink text-ink" />
            <span className="ml-4 block rounded-full rounded-tl-none border-[1.5px] border-ink bg-persimmon px-2.5 py-0.5 text-xs font-semibold text-paper">
              Riya
            </span>
          </Drift>
        </div>
      </div>
    </section>
  );
}

function SkillStrip() {
  const skills = [
    "Landing pages",
    "Posters",
    "Forms",
    "Reels covers",
    "Bug fixes",
    "Product copy",
    "Logos",
    "Spreadsheets",
  ];
  return (
    <div className="border-y-[1.5px] border-ink bg-ink text-paper">
      <ul className="mx-auto flex max-w-[88rem] flex-wrap items-center gap-x-8 gap-y-3 px-5 py-5 sm:px-8">
        <li className="eyebrow text-marigold">Try your hand at</li>
        {skills.map((skill) => (
          <li
            key={skill}
            className="flex items-center gap-8 font-display text-xl font-semibold tracking-[-0.03em]"
          >
            {skill}
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-marigold"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------ Opportunities ----------------------------- */

function Opportunities() {
  return (
    <section id="gigs" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8">
        <Reveal className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow text-muted-foreground">
              Sample opportunities
            </p>
            <h2 className="display mt-5 text-[clamp(2.6rem,6.4vw,5.75rem)] font-extrabold">
              Small gigs.
              <br />
              <span className="relative inline-block">
                Big potential.
                <Scribble className="absolute -bottom-3 left-0 h-4 w-full text-persimmon" />
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-lg text-pretty text-ink-soft lg:col-span-4 lg:pb-3">
            Open challenges reward one winner. Direct gigs pay the hired student
            on approval. You see what you’ll earn and how well you fit before
            you apply.
          </p>
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7 lg:row-span-2">
            <Link className="block h-full" href="/dashboard">
              <GigTicket gig={gigAt(0)} size="lg" visual={<BeforeAfter />} />
            </Link>
          </Reveal>
          <Reveal className="lg:col-span-5" delay={100}>
            <Link className="block h-full" href="/dashboard">
              <GigTicket gig={gigAt(1)} />
            </Link>
          </Reveal>
          <Reveal className="lg:col-span-5" delay={180}>
            <Link className="block h-full" href="/dashboard">
              <GigTicket gig={gigAt(2)} />
            </Link>
          </Reveal>
          <Reveal className="lg:col-span-5" delay={80}>
            <Link className="block h-full" href="/dashboard">
              <GigTicket gig={gigAt(3)} />
            </Link>
          </Reveal>
          <Reveal className="lg:col-span-7" delay={160}>
            <Link
              href="/dashboard"
              className="group ink-dots relative flex h-full min-h-64 flex-col justify-between overflow-hidden rounded-[1.25rem] border-[1.5px] border-ink bg-ink p-7 text-paper transition-transform duration-300 hover:-translate-y-1 sm:p-9"
            >
              <div className="flex items-start justify-between gap-6">
                <p className="eyebrow text-marigold">Your choice</p>
                <span className="grid size-12 place-items-center rounded-full bg-marigold text-ink transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="size-5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="display text-[clamp(4rem,9vw,7.5rem)] font-extrabold text-marigold">
                  02
                </p>
                <p className="mt-2 max-w-sm font-display text-2xl leading-tight font-semibold tracking-[-0.03em]">
                  ways to start. Submit a solution or get hired before you
                  begin.
                </p>
              </div>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Tiny before/after of the landing-page gig, drawn with shapes. */
function BeforeAfter() {
  return (
    <div
      className="paper-dots relative flex flex-1 items-center justify-center gap-5 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-ink/30 bg-muted px-4 py-8 sm:gap-10"
      aria-hidden="true"
    >
      <figure className="flex flex-col items-center gap-3">
        <div className="relative h-52 w-28 overflow-hidden rounded-[1.4rem] border-[1.5px] border-ink bg-card p-2.5 sm:h-60 sm:w-32">
          <div className="h-3 w-24 -rotate-3 rounded-full bg-persimmon/70" />
          <div className="mt-2 h-16 w-36 rounded-lg bg-ink/15" />
          <div className="mt-2 h-2 w-40 rounded-full bg-ink/25" />
          <div className="mt-1.5 h-2 w-28 rounded-full bg-ink/25" />
          <div className="absolute right-[-1.5rem] bottom-6 h-7 w-24 rotate-6 rounded-full border-[1.5px] border-ink bg-persimmon/70" />
          <div className="absolute bottom-16 left-2 h-9 w-12 rotate-[-8deg] rounded-md bg-ink/15" />
        </div>
        <figcaption className="eyebrow text-muted-foreground">
          Before
        </figcaption>
      </figure>

      <svg viewBox="0 0 80 40" className="w-12 shrink-0 text-ink sm:w-20">
        <path
          d="M4 28c16-18 38-22 62-10m0 0-11-7m11 7-9 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <figure className="flex flex-col items-center gap-3">
        <div className="relative flex h-52 w-28 rotate-3 flex-col rounded-[1.4rem] border-[1.5px] border-ink bg-card p-2.5 shadow-[var(--shadow-hard)] transition-transform duration-500 group-hover:rotate-0 sm:h-60 sm:w-32">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-10 rounded-full bg-ink" />
            <div className="size-2.5 rounded-full bg-marigold" />
          </div>
          <div className="mt-2.5 h-16 rounded-lg bg-lilac sm:h-20" />
          <div className="mt-2.5 h-2 w-full rounded-full bg-ink/25" />
          <div className="mt-1.5 h-2 w-2/3 rounded-full bg-ink/25" />
          <div className="mt-auto grid h-8 place-items-center rounded-full border-[1.5px] border-ink bg-marigold font-mono text-[0.55rem] font-semibold tracking-wide">
            ORDER CHAI
          </div>
        </div>
        <figcaption className="eyebrow">After · by you</figcaption>
      </figure>
    </div>
  );
}

/* ------------------------------ How it works ------------------------------ */

function StepNumber({ children }: { children: ReactNode }) {
  return (
    <span
      className="display text-outline block text-[clamp(5.5rem,11vw,10rem)] font-extrabold [--outline:var(--marigold)] group-hover/step:text-marigold"
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

function HowItWorks() {
  return (
    <section
      id="how"
      className="ink-dots relative scroll-mt-20 overflow-hidden bg-ink py-24 text-paper sm:py-32"
    >
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8">
        <Reveal className="max-w-3xl">
          <p className="eyebrow text-marigold">How it works</p>
          <h2 className="display mt-5 text-[clamp(2.6rem,6.4vw,5.75rem)] font-extrabold">
            Three steps between you and{" "}
            <span className="italic font-medium text-marigold">payday.</span>
          </h2>
        </Reveal>

        <Reveal className="relative mt-16 lg:mt-24">
          {/* Connecting thread */}
          <svg
            viewBox="0 0 1200 520"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-10 hidden h-[30rem] w-full text-marigold lg:block"
            aria-hidden="true"
          >
            <path
              pathLength={1}
              className="draw-path"
              d="M120 70 C 300 -20, 380 220, 560 190 S 820 120, 900 300 S 1080 420, 1150 350"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          <ol className="relative grid gap-16 lg:grid-cols-3 lg:gap-10">
            <li className="group/step">
              <StepNumber>01</StepNumber>
              <h3 className="mt-4 font-display text-3xl font-bold tracking-[-0.04em]">
                Prove your skills
              </h3>
              <p className="mt-3 max-w-xs text-paper/70 text-pretty">
                Check your skills for a direct gig, or enter an open challenge
                with your work.
              </p>
              <div className="mt-8 max-w-xs -rotate-2 rounded-2xl border-[1.5px] border-paper/25 bg-ink-soft p-5 transition-transform duration-500 hover:rotate-0">
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-paper/60">
                    HTML · Sample check
                  </span>
                  <span className="grid size-6 place-items-center rounded-full bg-mint text-ink">
                    <Check
                      className="size-3.5"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <div
                  className="mt-4 space-y-2 font-mono text-xs leading-relaxed text-paper/80"
                  aria-hidden="true"
                >
                  <p>
                    <span className="text-lilac">&lt;button</span>{" "}
                    <span className="text-marigold">class</span>=
                    <span className="text-mint">&quot;order&quot;</span>
                    <span className="text-lilac">&gt;</span>
                  </p>
                  <p className="pl-4">Order chai</p>
                  <p>
                    <span className="text-lilac">&lt;/button&gt;</span>
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-dashed border-paper/25 pt-3">
                  <span className="text-sm font-semibold">Passed</span>
                  <span className="font-display text-2xl font-extrabold tracking-[-0.05em] text-marigold">
                    92%
                  </span>
                </div>
              </div>
            </li>

            <li className="group/step lg:mt-28">
              <StepNumber>02</StepNumber>
              <h3 className="mt-4 font-display text-3xl font-bold tracking-[-0.04em]">
                Find your match
              </h3>
              <p className="mt-3 max-w-xs text-paper/70 text-pretty">
                We line up gigs against what you’ve proven. A 100% match means
                you already have every skill it needs.
              </p>
              <div className="mt-8 flex max-w-xs items-center gap-4 rounded-2xl border-[1.5px] border-ink bg-paper p-5 text-ink transition-transform duration-500 hover:-translate-y-1">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <SkillTag className="bg-mint">HTML</SkillTag>
                    <SkillTag className="bg-mint">CSS</SkillTag>
                  </div>
                  <p className="font-mono text-[0.68rem] text-muted-foreground">
                    your skills ⟷ Kettle &amp; Co.
                  </p>
                </div>
                <div className="relative">
                  <MatchRing value={100} size={76} className="text-persimmon" />
                </div>
              </div>
            </li>

            <li className="group/step lg:mt-56">
              <StepNumber>03</StepNumber>
              <h3 className="mt-4 font-display text-3xl font-bold tracking-[-0.04em]">
                Earn your first income
              </h3>
              <p className="mt-3 max-w-xs text-paper/70 text-pretty">
                Win a challenge or deliver approved work. Track your simulated
                earnings in one place.
              </p>
              <div className="mt-8 max-w-xs rotate-2 rounded-2xl border-[1.5px] border-ink bg-marigold text-ink transition-transform duration-500 hover:rotate-0">
                <div className="p-5">
                  <p className="eyebrow">Payment received</p>
                  <p className="display mt-2 text-6xl font-extrabold">₹500</p>
                </div>
                <div
                  className="perforation flex items-center justify-between px-5 py-3.5 text-sm"
                  style={{ "--notch-bg": "var(--ink)" } as CSSProperties}
                >
                  <span className="font-semibold">To Riya Sharma</span>
                  <span className="font-mono text-xs">Demo receipt</span>
                </div>
              </div>
            </li>
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------- Employers ------------------------------- */

function Employers() {
  const points = [
    "Post a direct gig or an open challenge",
    "Review anonymous solutions or hire by skill",
    "Approve the work or pick a winner",
  ];
  return (
    <section id="employers" className="scroll-mt-20 py-24 sm:py-32">
      <div className="mx-auto grid max-w-[88rem] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:items-center">
        <Reveal className="lg:col-span-6">
          <p className="eyebrow text-muted-foreground">For employers</p>
          <h2 className="display mt-5 text-[clamp(2.4rem,5.4vw,4.75rem)] font-extrabold">
            Got a small task? Give a student their{" "}
            <span className="italic font-medium">first break.</span>
          </h2>
          <ul className="mt-9 space-y-4">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-3 text-lg">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-mint">
                  <Check
                    className="size-3.5"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard?role=employer"
            className="btn btn-marigold mt-10"
          >
            Hire Talent <ArrowRight size={16} />
          </Link>
        </Reveal>

        <Reveal className="relative lg:col-span-5 lg:col-start-8" delay={120}>
          <div className="absolute -top-6 -right-3 z-10 rotate-6 rounded-full bg-background sm:-right-8">
            <Stamp
              ring="VERIFIED STUDENTS MATCH · READY TO START ·"
              className="text-persimmon"
              size={116}
            >
              <span className="font-display text-3xl font-extrabold tracking-[-0.05em]">
                12
              </span>
            </Stamp>
          </div>
          <div className="ticket rotate-[-1.5deg] p-7 shadow-[var(--shadow-hard)] sm:p-8">
            <p className="eyebrow text-muted-foreground">New gig · draft</p>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-xs text-muted-foreground">
                  What needs doing
                </dt>
                <dd className="mt-1.5 border-b-[1.5px] border-ink pb-2 font-display text-2xl font-bold tracking-[-0.04em]">
                  Fix a mobile landing page
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <dt className="text-xs text-muted-foreground">Budget</dt>
                  <dd className="mt-1.5 border-b-[1.5px] border-ink pb-2 font-display text-2xl font-bold tracking-[-0.04em]">
                    ₹500
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Needed by</dt>
                  <dd className="mt-1.5 border-b-[1.5px] border-ink pb-2 font-display text-2xl font-bold tracking-[-0.04em]">
                    Tue, 22 Dec
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Skills required
                </dt>
                <dd className="mt-2.5 flex flex-wrap gap-1.5">
                  <SkillTag className="bg-lilac">HTML</SkillTag>
                  <SkillTag className="bg-lilac">CSS</SkillTag>
                  <SkillTag className="bg-lilac">Responsive</SkillTag>
                </dd>
              </div>
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------- Final CTA ------------------------------- */

function FinalCall() {
  return (
    <section className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="grain relative isolate overflow-hidden rounded-[2rem] border-[1.5px] border-ink bg-marigold sm:rounded-[3rem]">
        <div className="mx-auto grid max-w-[88rem] gap-10 px-6 py-20 sm:px-12 sm:py-28 lg:grid-cols-12 lg:items-end lg:py-36">
          <Reveal className="relative z-10 lg:col-span-9">
            <p className="eyebrow">Your turn</p>
            <h2 className="display mt-6 text-[clamp(3rem,9.4vw,9rem)] font-extrabold">
              Everyone starts somewhere.{" "}
              <span className="inline-block -rotate-1 rounded-[0.16em] bg-ink px-[0.14em] pb-[0.05em] text-marigold">
                Start here.
              </span>
            </h2>
            <div className="mt-12 flex flex-wrap items-center gap-5">
              <Link
                href="/dashboard"
                className="btn btn-paper h-14 px-8 text-base"
              >
                Start Earning
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <p className="max-w-xs text-sm font-medium text-ink/75">
                Free for students. All payments in this demo are simulated.
              </p>
            </div>
          </Reveal>
          <div
            className="pointer-events-none absolute -right-10 -bottom-16 opacity-90 [--coin:220px] sm:[--coin:300px] lg:right-10 lg:bottom-10"
            aria-hidden="true"
          >
            <Coin />
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-[88rem] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <Wordmark className="text-2xl" />
      <nav
        aria-label="Footer"
        className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium"
      >
        {navLinks.map((link) => (
          <a key={link.href} href={link.href} className="link-underline">
            {link.label}
          </a>
        ))}
      </nav>
      <p className="font-mono text-xs text-muted-foreground">
        © 2026 FirstEarn · Made for students across India
      </p>
    </footer>
  );
}
