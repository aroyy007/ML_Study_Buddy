"use client";

import { useEffect, useState } from "react";

const QUESTION = "Why does a deep network need non-linear activations?";

// Sample content for the demo only; the real app cites your indexed textbooks and papers.
const ANSWER: Array<string | number> = [
  "Without a non-linear activation, stacking layers collapses into a single linear map, so extra depth adds nothing ",
  1,
  ". A function like ReLU or tanh between layers lets the network bend its decision boundary and fit curved patterns ",
  2,
  ".",
];

const SOURCES = [
  {
    id: 1,
    title: "Sample textbook, neural networks chapter",
    before: "A composition of linear functions is itself linear, so ",
    mark: "a network with only linear layers is equivalent to a single layer",
    after: ", no matter how many it has.",
  },
  {
    id: 2,
    title: "Sample lecture notes, activation functions",
    before: "Non-linear activations such as ReLU or tanh ",
    mark: "let stacked layers represent functions a single linear layer cannot",
    after: ".",
  },
];

const WORDS: Array<string | number> = ANSWER.flatMap((part): Array<string | number> =>
  typeof part === "number" ? [part] : part.split(/(?<=\s)/)
);

export default function HeroDemo() {
  const [shown, setShown] = useState(0);
  const [active, setActive] = useState(1);
  const done = shown >= WORDS.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(WORDS.length);
      return;
    }
    const start = setTimeout(() => {
      const id = setInterval(() => {
        setShown((n) => {
          if (n >= WORDS.length) {
            clearInterval(id);
            return n;
          }
          return n + 1;
        });
      }, 70);
    }, 600);
    return () => clearTimeout(start);
  }, []);

  return (
    <figure className="relative rounded-2xl border border-border bg-card p-5 shadow-[0_1px_0_0_var(--border),0_30px_60px_-30px_rgba(0,0,0,0.35)] sm:p-6" aria-label="Example of a cited answer">
      <figcaption className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>Example</span>
        <span>Hover a number to see its source</span>
      </figcaption>

      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground">{QUESTION}</p>
      </div>

      <div className="mt-4 min-h-[7.5rem] text-[15px] leading-relaxed" aria-live="polite">
        {WORDS.slice(0, shown).map((w, i) =>
          typeof w === "number" ? (
            <button
              key={i}
              type="button"
              className="cite"
              data-active={active === w}
              onMouseEnter={() => setActive(w)}
              onFocus={() => setActive(w)}
              aria-label={`Source ${w}`}
            >
              {w}
            </button>
          ) : (
            <span key={i}>{w}</span>
          )
        )}
        {!done && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-foreground/60" aria-hidden />}
      </div>

      <ol className={`mt-4 space-y-2 border-t border-border pt-4 transition-opacity duration-500 ${done ? "opacity-100" : "opacity-0"}`}>
        {SOURCES.map((s) => (
          <li
            key={s.id}
            className={`rounded-lg border px-3 py-2.5 text-[13px] leading-relaxed transition-colors ${active === s.id ? "border-mark/70 bg-mark/10" : "border-transparent"}`}
          >
            <p className="mb-1 flex items-center gap-2 font-medium">
              <span className="cite !cursor-default">{s.id}</span>
              {s.title}
            </p>
            <p className="text-muted-foreground">
              {s.before}
              <span className={active === s.id ? "mark-passage text-foreground" : ""}>{s.mark}</span>
              {s.after}
            </p>
          </li>
        ))}
      </ol>
    </figure>
  );
}
