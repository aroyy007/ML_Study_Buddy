import React from "react";
import { LogoMark } from "@/components/brand/Logo";
import { IconBook, IconNotes, IconPaper, IconPhoto, IconText, IconVoice } from "@/components/icons";

// Coordinates live on a 1000 × 320 grid; tiles are positioned in % of that grid.
const W = 1000;
const H = 320;

const nodes = [
  { id: "text", label: "Text", x: 90, y: 160, Icon: IconText },
  { id: "voice", label: "Voice", x: 230, y: 56, Icon: IconVoice },
  { id: "photo", label: "Photo", x: 230, y: 264, Icon: IconPhoto },
  { id: "books", label: "Textbooks", x: 910, y: 160, Icon: IconBook },
  { id: "papers", label: "Papers", x: 770, y: 56, Icon: IconPaper },
  { id: "notes", label: "Lecture notes", x: 770, y: 264, Icon: IconNotes },
];

// Every path ends at the hub, so beams always travel inward.
const paths = [
  "M90 160 H450",
  "M230 56 H322 Q340 56 340 74 V142 Q340 160 358 160 H450",
  "M230 264 H322 Q340 264 340 246 V178 Q340 160 358 160 H450",
  "M910 160 H550",
  "M770 56 H678 Q660 56 660 74 V142 Q660 160 642 160 H550",
  "M770 264 H678 Q660 264 660 246 V178 Q660 160 642 160 H550",
];

// Ruler ticks ("scales") on the two long runs
const ticks = [
  ...Array.from({ length: 7 }, (_, i) => 130 + i * 30),
  ...Array.from({ length: 7 }, (_, i) => 690 + i * 30),
];

export default function HubDiagram() {
  return (
    <figure className="relative mx-auto w-full max-w-5xl" style={{ aspectRatio: `${W} / ${H}` }}>
      <figcaption className="sr-only">
        Your question, typed, spoken or photographed, goes to ML Study Buddy, which pulls matching passages from textbooks, papers and lecture notes.
      </figcaption>

      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {paths.map((d) => (
          <path key={`line-${d}`} d={d} fill="none" className="stroke-border" strokeWidth={1.5} />
        ))}
        {ticks.map((x) => (
          <path key={`tick-${x}`} d={`M${x} 155 V165`} className="stroke-border" strokeWidth={1} />
        ))}
        {paths.map((d, i) => (
          <path
            key={`beam-${d}`}
            d={d}
            fill="none"
            className="beam stroke-foreground"
            strokeWidth={2}
            strokeLinecap="round"
            style={{ animationDelay: `${i * 0.45}s` }}
          />
        ))}
      </svg>

      {/* Bus labels */}
      <span className="absolute hidden -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-muted-foreground md:block" style={{ left: "39.5%", top: "50%" }}>
        Your question
      </span>
      <span className="absolute hidden -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-muted-foreground md:block" style={{ left: "60.5%", top: "50%" }}>
        61k passages
      </span>

      {nodes.map(({ id, label, x, y, Icon }) => (
        <div key={id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5" style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.06)] sm:h-11 sm:w-11 sm:rounded-xl">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <span className="hidden text-xs text-muted-foreground sm:block">{label}</span>
        </div>
      ))}

      {/* Hub */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <span className="absolute inset-0 rounded-2xl bg-foreground" style={{ animation: "hub-pulse 3.2s ease-in-out infinite" }} aria-hidden />
        <LogoMark className="relative h-12 w-12 drop-shadow-[0_8px_24px_rgba(0,0,0,0.25)] sm:h-[72px] sm:w-[72px]" />
      </div>
    </figure>
  );
}
