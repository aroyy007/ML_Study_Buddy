import { ThemeProvider } from "@/context/ThemeContext";
import Navbar from "@/components/landing/navbar";
import Hero from "@/components/landing/hero";
import DemoSection from "@/components/landing/demo-section";
import Features from "@/components/landing/features";
import HowItWorks from "@/components/landing/how-it-works";
import Footer from "@/components/landing/footer";

export default function Home() {
  return (
    <ThemeProvider>
      {/* Framed page: a ruled column with hatched gutters on wide screens */}
      <div className="hatch min-h-screen">
        <div className="mx-auto min-h-screen max-w-6xl border-x border-border bg-background shadow-[0_0_80px_-20px_rgba(0,0,0,0.18)]">
          <Navbar />
          <main>
            <Hero />
            <DemoSection />
            <Features />
            <HowItWorks />
          </main>
          <Footer />
        </div>
      </div>
    </ThemeProvider>
  );
}
