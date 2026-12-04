import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="flex flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-8">
        <Link href="/" aria-label="ML Study Buddy home">
          <Logo />
        </Link>
        <p className="text-sm text-muted-foreground">
          Answers come from indexed ML textbooks and papers and can still be wrong. Check the sources.
        </p>
      </div>
    </footer>
  );
}
