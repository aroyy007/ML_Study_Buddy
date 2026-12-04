"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { IconArrowDown } from "@/components/icons";
import MessageBubble, { Message } from "./MessageBubble";
import ChatInput from "./ChatInput";
import WelcomeScreen from "./WelcomeScreen";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";

interface ChatInterfaceProps {
  sessionId: string | null;
  messages: Message[];
  onSendMessage: (content: string) => void;
  onSendImageMessage?: (image: File, question: string) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
}

const NEAR_BOTTOM_PX = 120;

export default function ChatInterface({ messages, onSendMessage, onSendImageMessage, onRegenerate, isGenerating }: ChatInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const { speak, stop, isSpeaking, isSupported } = useTextToSpeech();

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Follow new content only while the reader is already at the bottom.
  useEffect(() => {
    if (stickToBottom.current) scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    stickToBottom.current = near;
    setShowScrollButton((prev) => (prev === !near ? prev : !near));
  }, []);

  useEffect(() => {
    if (!isSpeaking) setSpeakingId(null);
  }, [isSpeaking]);

  const handleSpeak = useCallback(
    (id: string, text: string) => {
      setSpeakingId(id);
      speak(text);
    },
    [speak]
  );

  const handleStop = useCallback(() => {
    stop();
    setSpeakingId(null);
  }, [stop]);

  const handleSend = useCallback(
    (text: string) => {
      stickToBottom.current = true;
      onSendMessage(text);
    },
    [onSendMessage]
  );

  const visible = messages.filter((m) => !(m.role === "assistant" && m.isStreaming && !m.content));
  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;
  const waitingForFirstToken = isGenerating && visible.length !== messages.length;

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto overscroll-contain" role="log" aria-live="polite" aria-label="Conversation">
          <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
            {visible.length === 0 && !isGenerating ? (
              <WelcomeScreen onSuggestionClick={handleSend} />
            ) : (
              <div className="space-y-7">
                {visible.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onRegenerate={message.id === lastAssistantId && !isGenerating ? onRegenerate : undefined}
                    onSpeak={isSupported && message.role === "assistant" ? handleSpeak : undefined}
                    onStopSpeaking={handleStop}
                    isSpeaking={speakingId === message.id && isSpeaking}
                  />
                ))}
                {waitingForFirstToken && (
                  <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
                    <span className="flex gap-1" aria-hidden>
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                    </span>
                    Searching the sources
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {showScrollButton && visible.length > 0 && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label="Scroll to latest message"
            className="absolute bottom-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card shadow-md transition-colors hover:bg-accent"
          >
            <IconArrowDown className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="shrink-0 bg-background px-4 pb-4 pt-2 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <ChatInput onSendMessage={handleSend} onSendImageMessage={onSendImageMessage} isLoading={isGenerating} disabled={false} />
        </div>
      </div>
    </div>
  );
}
