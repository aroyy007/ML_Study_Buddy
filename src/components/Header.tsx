"use client";

import React from "react";
import Link from "next/link";
import { IconMenu, IconMoon, IconPanel, IconPanelClose, IconSun } from "@/components/icons";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";

interface HeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export default function Header({ onMenuClick, sidebarCollapsed, onToggleSidebar }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-3 sm:px-4">
      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick} aria-label="Open chat history">
          <IconMenu className="h-5 w-5" />
        </Button>
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? "Show chat history" : "Hide chat history"}
          >
            {sidebarCollapsed ? <IconPanel className="h-5 w-5" /> : <IconPanelClose className="h-5 w-5" />}
          </Button>
        )}
        <Link href="/" aria-label="ML Study Buddy home" className="ml-1">
          <Logo />
        </Link>
      </div>

      <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
        {theme === "dark" ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
      </Button>
    </header>
  );
}
