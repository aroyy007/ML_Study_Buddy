"use client";

import React, { useMemo, useState } from "react";
import { IconClose, IconMessage, IconPlus, IconSearch, IconTrash } from "@/components/icons";
import { Button } from "@/components/ui/button";

export interface ChatSession {
  id: string;
  title: string;
  preview: string;
  timestamp: Date;
  messageCount: number;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string | null;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  isCollapsed?: boolean;
}

const DAY = 24 * 60 * 60 * 1000;

function formatDate(date: Date) {
  const days = Math.floor((Date.now() - date.getTime()) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
}

/** Previews show raw message text; strip markdown so "**bold**" and "[1]" don't leak into the list. */
const plain = (s: string) => s.replace(/[*_`#>]|\[\d+\]|\(#cite-\d+\)/g, "").replace(/\s+/g, " ").trim();

function SessionList({
  sessions,
  currentSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
}: Pick<SidebarProps, "sessions" | "currentSessionId" | "onNewChat" | "onSelectSession" | "onDeleteSession">) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? sessions.filter((s) => s.title.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q)) : sessions;
  }, [sessions, query]);

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 p-3">
        <Button onClick={onNewChat} className="w-full justify-start gap-2">
          <IconPlus className="h-4 w-4" aria-hidden />
          New chat
        </Button>
        <div className="relative">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-foreground/40"
          />
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="Chat history">
        {filtered.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            {query ? "No chats match your search." : "Your chats will appear here."}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filtered.map((s) => {
              const active = s.id === currentSessionId;
              return (
                <li key={s.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelectSession(s.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active ? "bg-accent text-accent-foreground" : "hover:bg-muted"
                    }`}
                  >
                    <IconMessage className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 pr-6">
                      <span className="block truncate text-sm font-medium">{s.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{plain(s.preview) || "No messages"}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground/80">
                        {formatDate(s.timestamp)} · {s.messageCount} {s.messageCount === 1 ? "message" : "messages"}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label={`Delete chat: ${s.title}`}
                    className="absolute right-2 top-2.5 rounded-md p-1.5 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </div>
  );
}

export default function Sidebar({ isOpen, onClose, isCollapsed = false, ...list }: SidebarProps) {
  return (
    <>
      {/* Desktop: width collapses with a CSS transition (no JS animation) */}
      <aside
        className={`hidden shrink-0 overflow-hidden border-r border-border bg-sidebar transition-[width] duration-200 md:block ${
          isCollapsed ? "w-0 border-r-0" : "w-72"
        }`}
        aria-hidden={isCollapsed}
        inert={isCollapsed}
      >
        <div className="h-full w-72">
          <SessionList {...list} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-label="Close chat history" />
          <aside className="absolute inset-y-0 left-0 w-[85%] max-w-xs bg-sidebar shadow-xl">
            <Button variant="ghost" size="icon" className="absolute right-2 top-2" onClick={onClose} aria-label="Close">
              <IconClose className="h-4 w-4" />
            </Button>
            <div className="h-full pt-10">
              <SessionList
                {...list}
                onNewChat={() => {
                  list.onNewChat();
                  onClose();
                }}
                onSelectSession={(id) => {
                  list.onSelectSession(id);
                  onClose();
                }}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
