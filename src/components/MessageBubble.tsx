"use client";

import React, { memo, useCallback, useState } from "react";
import { IconCheck, IconChevronDown, IconCopy, IconRetry, IconVolume, IconVolumeOff } from "@/components/icons";
import { LogoMark } from "@/components/brand/Logo";
import MarkdownRenderer from "./MarkdownRenderer";

export interface Source {
  index: number;
  title: string;
  url: string | null;
  page: number | null;
  snippet: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  sources?: Source[];
  isStreaming?: boolean;
}

interface MessageBubbleProps {
  message: Message;
  onRegenerate?: () => void;
  onSpeak?: (messageId: string, text: string) => void;
  onStopSpeaking?: () => void;
  isSpeaking?: boolean;
}

function ActionButton({
  onClick,
  active,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors hover:bg-muted ${
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function MessageBubble({ message, onRegenerate, onSpeak, onStopSpeaking, isSpeaking = false }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [activeSource, setActiveSource] = useState<number | null>(null);

  const isUser = message.role === "user";
  const sources = message.sources ?? [];

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }, [message.content]);

  const handleCitation = useCallback((n: number) => {
    setSourcesOpen(true);
    setActiveSource(n);
    requestAnimationFrame(() => document.getElementById(`${message.id}-src-${n}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }, [message.id]);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground sm:max-w-[75%]">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 sm:gap-4">
      <LogoMark className="mt-0.5 h-8 w-8 shrink-0" />

      <div className="min-w-0 flex-1">
        <div className="text-[15px]">
          <MarkdownRenderer
            content={message.content}
            citationCount={sources.length}
            activeCitation={activeSource}
            onCitationClick={handleCitation}
          />
          {message.isStreaming && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-foreground/60" aria-hidden />}
        </div>

        {sources.length > 0 && !message.isStreaming && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setSourcesOpen((o) => !o)}
              aria-expanded={sourcesOpen}
              className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <IconChevronDown className={`h-4 w-4 transition-transform ${sourcesOpen ? "rotate-180" : ""}`} aria-hidden />
              {sources.length} {sources.length === 1 ? "source" : "sources"}
            </button>

            {sourcesOpen && (
              <ol className="mt-2 space-y-2">
                {sources.map((s) => (
                  <li
                    key={s.index}
                    id={`${message.id}-src-${s.index}`}
                    className={`rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed transition-colors ${
                      activeSource === s.index ? "border-mark/70 bg-mark/10" : "border-border bg-card"
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-2 font-medium">
                      <span className="cite !cursor-default">{s.index}</span>
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="truncate underline underline-offset-4 hover:opacity-80">
                          {s.title}
                        </a>
                      ) : (
                        <span className="truncate">{s.title}</span>
                      )}
                      {s.page ? <span className="shrink-0 font-normal text-muted-foreground">page {s.page}</span> : null}
                    </div>
                    <p className="line-clamp-3 text-muted-foreground">{s.snippet}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {!message.isStreaming && message.content && (
          <div className="-ml-2.5 mt-3 flex items-center gap-0.5">
            <ActionButton onClick={handleCopy}>
              {copied ? <IconCheck className="h-3.5 w-3.5" aria-hidden /> : <IconCopy className="h-3.5 w-3.5" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </ActionButton>
            {onSpeak && (
              <ActionButton active={isSpeaking} onClick={() => (isSpeaking ? onStopSpeaking?.() : onSpeak(message.id, message.content))}>
                {isSpeaking ? <IconVolumeOff className="h-3.5 w-3.5" aria-hidden /> : <IconVolume className="h-3.5 w-3.5" aria-hidden />}
                {isSpeaking ? "Stop" : "Read aloud"}
              </ActionButton>
            )}
            {onRegenerate && (
              <ActionButton onClick={onRegenerate}>
                <IconRetry className="h-3.5 w-3.5" aria-hidden />
                Try again
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(MessageBubble);
