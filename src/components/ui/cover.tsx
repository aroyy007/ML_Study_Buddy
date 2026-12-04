import React from "react";

/**
 * Boxed highlight for a headline phrase: a tinted plate with corner dots and
 * thin beams that sweep across it (faster on hover). Monochrome, CSS only.
 */
const BEAMS = [
  { top: "18%", delay: "0s", dur: "3.2s" },
  { top: "42%", delay: "1.1s", dur: "2.6s" },
  { top: "66%", delay: "0.5s", dur: "3.8s" },
  { top: "86%", delay: "1.7s", dur: "2.9s" },
];

export function Cover({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`group/cover relative inline-block rounded-sm bg-foreground/[0.06] px-2 py-1 transition-colors duration-300 hover:bg-foreground/[0.1] dark:bg-foreground/[0.07] ${className}`}
    >
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-sm" aria-hidden>
        {BEAMS.map((b) => (
          <span
            key={b.top}
            className="cover-beam absolute left-0 h-px w-1/3 bg-gradient-to-r from-transparent via-foreground/50 to-transparent opacity-40 group-hover/cover:opacity-90"
            style={{ top: b.top, animationDelay: b.delay, animationDuration: b.dur }}
          />
        ))}
      </span>
      {(["-left-[3px] -top-[3px]", "-right-[3px] -top-[3px]", "-bottom-[3px] -left-[3px]", "-bottom-[3px] -right-[3px]"] as const).map((pos) => (
        <span key={pos} className={`absolute h-1.5 w-1.5 rounded-full bg-foreground/35 ${pos}`} aria-hidden />
      ))}
      <span className="relative inline-block text-foreground transition-transform duration-300 group-hover/cover:scale-[1.03]">
        {children}
      </span>
    </span>
  );
}
