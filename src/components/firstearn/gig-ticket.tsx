import { ArrowUpRight, Clock, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { formatRupees, toneSurface, type Gig } from "@/data/gigs";
import { cn } from "@/lib/utils";

export function CompanyMark({
  gig,
  className,
}: {
  gig: Gig;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-xl border-[1.5px] border-ink font-display text-base font-extrabold tracking-[-0.05em]",
        toneSurface[gig.tone],
        className,
      )}
    >
      {gig.monogram}
    </span>
  );
}

export function SkillTag({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border border-ink/25 px-2.5 font-mono text-[0.68rem] tracking-wide",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * The signature gig card: a ticket with a tear-off stub that carries the pay.
 * `notchBg` must be the colour of the surface behind the ticket.
 */
export function GigTicket({
  gig,
  size = "md",
  notchBg = "var(--background)",
  action,
  visual,
  className,
}: {
  gig: Gig;
  size?: "md" | "lg";
  notchBg?: string;
  action?: ReactNode;
  /** Optional illustration shown between the description and the pay stub. */
  visual?: ReactNode;
  className?: string;
}) {
  const large = size === "lg";
  return (
    <article
      className={cn(
        "ticket ticket-hover group flex h-full flex-col",
        className,
      )}
    >
      <div className={cn("flex flex-1 flex-col", large ? "p-7 sm:p-9" : "p-6")}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <CompanyMark gig={gig} className={large ? "size-14 text-xl" : ""} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{gig.company}</p>
            <p className="truncate text-xs text-muted-foreground">
              {gig.companyKind}
            </p>
          </div>
        </div>

        <h3
          className={cn(
            "mt-6 font-display font-bold tracking-[-0.04em] text-balance",
            large
              ? "text-4xl leading-[0.95] sm:text-5xl"
              : "text-2xl leading-[1.02]",
          )}
        >
          {gig.title}
        </h3>
        <p
          className={cn(
            "mt-3 text-muted-foreground text-pretty",
            large ? "max-w-md text-base" : "text-sm",
          )}
        >
          {gig.blurb}
        </p>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {gig.skills.map((skill) => (
            <SkillTag key={skill}>{skill}</SkillTag>
          ))}
          {gig.firstEarner ? (
            <SkillTag className="border-ink bg-marigold">
              <Sparkles className="mr-1 size-3" aria-hidden="true" />
              First-earner friendly
            </SkillTag>
          ) : null}
        </div>
        {visual ? (
          <div className="mt-8 flex flex-1 flex-col">{visual}</div>
        ) : null}
      </div>

      <div
        className={cn(
          "perforation flex items-end justify-between gap-4",
          large ? "px-7 py-6 sm:px-9" : "px-6 py-5",
        )}
        style={{ "--notch-bg": notchBg } as React.CSSProperties}
      >
        <div>
          <p className="eyebrow text-muted-foreground">You earn</p>
          <p
            className={cn(
              "mt-1 font-display font-extrabold tracking-[-0.05em]",
              large ? "text-6xl" : "text-4xl",
            )}
          >
            {formatRupees(gig.pay)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <p className="flex items-center gap-1.5 font-mono text-[0.7rem] text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" />
            {gig.duration}
          </p>
          {action ?? (
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full border-[1.5px] border-ink bg-card transition-all duration-300 group-hover:rotate-45 group-hover:bg-ink group-hover:text-paper"
            >
              <ArrowUpRight className="size-4" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
