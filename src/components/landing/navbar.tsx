"use client";

import Link from "next/link";
import { useState } from "react";
import { IconClose, IconMenu, IconMoon, IconSun } from "@/components/icons";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";

const links = [
  { name: "Example", href: "#demo" },
  { name: "Features", href: "#features" },
  { name: "How it works", href: "#how-it-works" },
];

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
      {theme === "dark" ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
    </Button>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <nav className="flex h-16 items-center justify-between px-4 sm:px-8" aria-label="Main">
        <Link href="/" aria-label="ML Study Buddy home">
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
              {l.name}
            </a>
          ))}
          <ThemeToggle />
          <Link href="/chat" className="ml-2 inline-flex h-9 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90">
            Start asking
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"}>
            {open ? <IconClose className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-border/60 bg-background px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-base text-muted-foreground hover:bg-muted hover:text-foreground">
                {l.name}
              </a>
            ))}
            <Button asChild className="mt-2">
              <Link href="/chat">Start asking</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
