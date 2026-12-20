import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Custom FirstEarn wordmark: tight lowercase type with an edge-on coin as the full stop. */
export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline font-display text-[1.6rem] leading-none font-extrabold tracking-[-0.06em]",
        inverted ? "text-paper" : "text-ink",
        className,
      )}
    >
      <span className="font-medium">first</span>
      <span>earn</span>
      <span aria-hidden="true" className="relative ml-[0.14em] inline-block size-[0.42em] translate-y-[-0.02em]">
        <span className="absolute inset-0 translate-x-[0.07em] translate-y-[0.07em] rounded-full bg-marigold-deep" />
        <span
          className={cn(
            "absolute inset-0 rounded-full border-[1.5px] bg-marigold",
            inverted ? "border-paper" : "border-ink",
          )}
        />
      </span>
    </span>
  );
}

/** Fades and lifts its children in when they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-shown={shown}
      className={cn("reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** The marigold ₹ coin, built in CSS so it can tilt toward the cursor. */
export function Coin({ size, className }: { size?: number; className?: string }) {
  const id = useId();
  const layers = Array.from({ length: 9 }, (_, index) => index + 1);
  return (
    <div className={cn("coin-scene", className)} aria-hidden="true">
      <div className="coin-tilt">
        <div className="coin" style={size ? ({ "--coin": `${size}px` } as CSSProperties) : undefined}>
          {layers.map((layer) => (
            <span key={layer} className="coin-layer" style={{ "--i": layer } as CSSProperties} />
          ))}
          <div className="coin-face">
            <svg viewBox="0 0 200 200" className="absolute inset-0 size-full text-ink">
              <defs>
                <path id={id} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
              </defs>
              <circle cx="100" cy="100" r="91" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 5" />
              <circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <text
                fill="currentColor"
                style={{ fontFamily: "var(--font-mono)", fontSize: 10.5 }}
              >
                <textPath href={`#${id}`} textLength="478" lengthAdjust="spacing">
                  FIRST EARNING · SKILL PAID · NO RESUME NEEDED ·
                </textPath>
              </text>
              {/* Rupee glyph drawn by hand so it never depends on a font */}
              <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M74 68h52" />
                <path d="M74 86h52" />
                <path d="M86 68c30 0 30 36 0 36H74l38 34" />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Circular rubber-stamp badge used for verified skills and milestones. */
export function Stamp({
  ring,
  children,
  className,
  size = 120,
}: {
  ring: string;
  children: ReactNode;
  className?: string;
  size?: number;
}) {
  const id = useId();
  return (
    <div
      className={cn("relative grid place-items-center rounded-full", className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <path id={id} d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
        </defs>
        <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <text fill="currentColor" style={{ fontFamily: "var(--font-mono)", fontSize: 9 }}>
          <textPath href={`#${id}`} textLength="274" lengthAdjust="spacing">
            {ring}
          </textPath>
        </text>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/** Ring that shows how well a gig fits the student's proven skills. */
export function MatchRing({
  value,
  size = 56,
  className,
  trackClassName = "text-ink/15",
}: {
  value: number;
  size?: number;
  className?: string;
  trackClassName?: string;
}) {
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value}% match`}
    >
      <svg viewBox="0 0 50 50" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="25" cy="25" r={radius} fill="none" stroke="currentColor" strokeWidth="3.5" className={trackClassName} />
        <circle
          cx="25"
          cy="25"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span className="relative font-mono text-[0.7rem] font-medium tracking-tight">{value}</span>
    </div>
  );
}

/** Hand-drawn underline that sits under a highlighted word. */
export function Scribble({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 24" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M4 16c38-9 80-12 122-10 30 1 58 6 88 6 28 0 54-5 82-6-32 4-60 10-92 11-40 2-78-3-118-2-28 1-54 4-82 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
