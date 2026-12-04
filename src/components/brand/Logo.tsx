import React from "react";

/**
 * Brand mark: citation brackets around a single node, i.e. "an answer with its source".
 * Drawn on a 32-unit grid so it stays crisp from 16px (favicon) up to hero size.
 */
export function LogoMark({ className = "h-8 w-8", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect width="32" height="32" rx="8" className="fill-foreground" />
      <path d="M12 9H8.75V23H12" className="stroke-background" strokeWidth="2.25" fill="none" strokeLinejoin="round" />
      <path d="M20 9h3.25V23H20" className="stroke-background" strokeWidth="2.25" fill="none" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="2.75" className="fill-background" />
    </svg>
  );
}

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={size === "sm" ? "h-7 w-7" : "h-8 w-8"} />
      <span className="font-display text-[17px] font-semibold leading-none tracking-[-0.02em]">
        ML Study Buddy
      </span>
    </span>
  );
}
