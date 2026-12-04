import Link from "next/link";

const steps = [
  {
    title: "You ask",
    body: "Type a question, speak it, or upload a photo. Follow-ups use the conversation so far.",
  },
  {
    title: "It finds the passages",
    body: "Your question is matched against 61,000+ passages from ML textbooks and papers, and the closest few are pulled up.",
  },
  {
    title: "You get a cited answer",
    body: "The answer is written from those passages, with a numbered citation on each claim. If the sources don't cover it, it says so.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border">
      <div className="px-4 py-20 sm:px-8 lg:py-28">
        <h2 className="max-w-[22ch] text-balance text-3xl font-semibold sm:text-4xl">From question to checkable answer in three steps</h2>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-card p-6 sm:p-8">
              <span className="font-display text-4xl font-semibold text-muted-foreground/60" aria-hidden>
                {i + 1}
              </span>
              <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-2xl bg-foreground px-6 py-10 text-background sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Got a concept that won't click?</h2>
            <p className="mt-1.5 opacity-85">Ask it now and check the sources.</p>
          </div>
          <Link href="/chat" className="inline-flex h-12 shrink-0 items-center rounded-full bg-background px-6 text-[15px] font-medium text-foreground transition-opacity hover:opacity-90">
            Start asking
          </Link>
        </div>
      </div>
    </section>
  );
}
