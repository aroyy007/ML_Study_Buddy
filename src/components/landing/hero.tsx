import Link from "next/link";
import { IconArrowRight, IconBook, IconPaper, IconPhoto, IconText, IconVoice } from "@/components/icons";
import { Selectable, SelectionGroup } from "@/components/interactions/direction-aware-selection";
import { Cover } from "@/components/ui/cover";
import HubDiagram from "./hub-diagram";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="ruler h-2 border-b border-border" aria-hidden />
      <div className="px-4 pb-16 pt-16 sm:px-8 lg:pb-20 lg:pt-24">
        <h1 className="hero-title mx-auto max-w-5xl bg-clip-text py-4 text-center text-4xl font-semibold leading-tight text-transparent sm:text-6xl lg:text-7xl">
          Machine learning answers <br className="hidden sm:block" />
          you can <Cover>check</Cover>
        </h1>

        <SelectionGroup as="p" className="mx-auto mt-5 max-w-[56ch] text-center text-lg leading-[2.05] text-muted-foreground sm:text-xl sm:leading-[2.25]">
          Ask in{" "}
          <Selectable id="text" icon={<IconText className="h-[0.8em] w-[0.8em]" />}>text</Selectable>, by{" "}
          <Selectable id="voice" icon={<IconVoice className="h-[0.8em] w-[0.8em]" />}>voice</Selectable> or with a{" "}
          <Selectable id="photo" icon={<IconPhoto className="h-[0.8em] w-[0.8em]" />}>photo</Selectable> of your notes. Every answer cites the{" "}
          <Selectable id="book" icon={<IconBook className="h-[0.8em] w-[0.8em]" />}>textbook</Selectable> or{" "}
          <Selectable id="paper" icon={<IconPaper className="h-[0.8em] w-[0.8em]" />}>paper</Selectable> it came from.
        </SelectionGroup>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/chat"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition-opacity hover:opacity-90"
          >
            Start asking <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
          <a
            href="#demo"
            className="inline-flex h-12 items-center rounded-full border border-border bg-background px-6 text-[15px] font-medium transition-colors hover:bg-muted"
          >
            See a cited answer
          </a>
        </div>

        <div className="mt-16 sm:mt-20">
          <HubDiagram />
        </div>
      </div>
    </section>
  );
}
