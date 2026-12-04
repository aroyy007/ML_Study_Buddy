import { IconCite, IconMoon, IconPhoto, IconStream, IconThread, IconVoice } from "@/components/icons";

const features = [
  {
    icon: IconCite,
    title: "Every answer shows its sources",
    body: "Claims carry numbered citations. Open the sources to read the exact passage and the file it came from, and check it yourself.",
  },
  {
    icon: IconStream,
    title: "Answers stream in as they are written",
    body: "Start reading the first sentence while the rest is still coming, instead of waiting on a spinner.",
  },
  {
    icon: IconVoice,
    title: "Ask out loud",
    body: "Hold the microphone and speak your question. It is transcribed into the box so you can fix it before sending, and replies can be read aloud.",
  },
  {
    icon: IconPhoto,
    title: "Ask with a photo",
    body: "Snap a page of notes, a formula or a diagram. A vision model reads it, then the question runs against your sources.",
  },
  {
    icon: IconThread,
    title: "Follow-ups just work",
    body: "Say “explain that more simply” and it knows what “that” is. Past chats are saved in your browser and stay there.",
  },
  {
    icon: IconMoon,
    title: "Easy on the eyes at night",
    body: "A dark theme that follows your system setting, with code blocks you can copy in one click.",
  },
];

export default function Features() {
  return (
    <section id="features" className="border-t border-border bg-secondary/50">
      <div className="grid gap-12 px-4 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.4fr] lg:gap-20 lg:py-28">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-balance text-3xl font-semibold sm:text-4xl">Built for studying, not for chatting</h2>
          <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
            A general chatbot can sound sure and be wrong. This one only answers from material you can open and read.
          </p>
        </div>

        <dl className="divide-y divide-border/70 border-y border-border/70">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="grid gap-3 py-6 sm:grid-cols-[2.75rem_1fr] sm:gap-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card"><Icon className="h-5 w-5" /></span>
              <div>
                <dt className="font-display text-lg font-semibold">{title}</dt>
                <dd className="mt-1.5 max-w-[60ch] leading-relaxed text-muted-foreground">{body}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
