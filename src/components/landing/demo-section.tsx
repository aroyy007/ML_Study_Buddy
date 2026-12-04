import HeroDemo from "./hero-demo";

export default function DemoSection() {
  return (
    <section id="demo" className="border-t border-border">
      <div className="grid items-center gap-12 px-4 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-24">
        <div>
          <h2 className="max-w-[16ch] text-balance text-3xl font-semibold sm:text-4xl">Every claim points to a page you can read</h2>
          <p className="mt-4 max-w-[46ch] leading-relaxed text-muted-foreground">
            Numbers in the answer link to the passages it was written from. Hover one to see the exact sentence it relies on, then decide for yourself.
          </p>
        </div>
        <HeroDemo />
      </div>
    </section>
  );
}
