"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Message, Source } from "@/components/MessageBubble";
import { ChatSession } from "@/components/Sidebar";

const STORAGE_KEY = "ml-study-buddy-chats";

interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: Source[];
}

interface StoredSession {
  id: string;
  title: string;
  messages: StoredMessage[];
  createdAt: string;
  updatedAt: string;
}

function readStorage(): StoredSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSession[]) : [];
  } catch (e) {
    console.error("Failed to parse stored sessions:", e);
    return [];
  }
}

function writeStorage(sessions: StoredSession[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error("Failed to save sessions:", e);
  }
}

function toChatSessions(stored: StoredSession[]): ChatSession[] {
  return stored
    .map((s) => ({
      id: s.id,
      title: s.title,
      preview: s.messages[s.messages.length - 1]?.content.slice(0, 100) || "",
      timestamp: new Date(s.updatedAt),
      messageCount: s.messages.length,
    }))
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

function toStoredMessages(messages: Message[]): StoredMessage[] {
  return messages.map(({ isStreaming: _isStreaming, ...m }) => ({
    ...m,
    timestamp: m.timestamp.toISOString(),
  }));
}

export function useChatStorage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Refs hold the latest values so callbacks never act on a stale session id.
  const sessionIdRef = useRef<string | null>(null);
  const messagesRef = useRef<Message[]>([]);

  const applyMessages = useCallback((next: Message[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const applySessionId = useCallback((id: string | null) => {
    sessionIdRef.current = id;
    setCurrentSessionId(id);
  }, []);

  useEffect(() => {
    setSessions(toChatSessions(readStorage()));
    setIsLoaded(true);
  }, []);

  /** Write the current in-memory messages into the stored session. */
  const persist = useCallback(() => {
    const id = sessionIdRef.current;
    if (!id) return;
    const stored = readStorage();
    const idx = stored.findIndex((s) => s.id === id);
    const msgs = messagesRef.current;
    const firstUser = msgs.find((m) => m.role === "user");
    const now = new Date().toISOString();
    const title =
      idx !== -1
        ? stored[idx].title
        : firstUser
        ? firstUser.content.slice(0, 50) + (firstUser.content.length > 50 ? "..." : "")
        : "New Chat";
    const session: StoredSession = {
      id,
      title,
      messages: toStoredMessages(msgs),
      createdAt: idx !== -1 ? stored[idx].createdAt : now,
      updatedAt: now,
    };
    if (idx !== -1) stored[idx] = session;
    else stored.unshift(session);
    writeStorage(stored);
    setSessions(toChatSessions(stored));
  }, []);

  /** Returns the active session id, creating a new session first if there is none. */
  const ensureSession = useCallback((): string => {
    if (sessionIdRef.current) return sessionIdRef.current;
    const id = `chat-${Date.now()}`;
    applySessionId(id);
    return id;
  }, [applySessionId]);

  const createNewChat = useCallback(() => {
    const id = `chat-${Date.now()}`;
    applySessionId(id);
    applyMessages([]);
    return id;
  }, [applySessionId, applyMessages]);

  const addMessage = useCallback(
    (message: Message) => {
      ensureSession();
      applyMessages([...messagesRef.current, message]);
      persist();
    },
    [ensureSession, applyMessages, persist]
  );

  /** Patch the last message. Pass persistNow=false for high-frequency updates (streaming tokens). */
  const updateLastMessage = useCallback(
    (updates: Partial<Message>, persistNow = true) => {
      const current = messagesRef.current;
      if (current.length === 0) return;
      const next = [...current];
      next[next.length - 1] = { ...next[next.length - 1], ...updates };
      applyMessages(next);
      if (persistNow) persist();
    },
    [applyMessages, persist]
  );

  /** Drop the last `count` messages (used by "Try again" so the question isn't duplicated). */
  const removeLastMessages = useCallback(
    (count: number) => {
      applyMessages(messagesRef.current.slice(0, Math.max(0, messagesRef.current.length - count)));
      persist();
    },
    [applyMessages, persist]
  );

  const deleteSession = useCallback(
    (id: string) => {
      const filtered = readStorage().filter((s) => s.id !== id);
      writeStorage(filtered);
      setSessions(toChatSessions(filtered));
      if (sessionIdRef.current === id) {
        applySessionId(null);
        applyMessages([]);
      }
    },
    [applySessionId, applyMessages]
  );

  const selectSession = useCallback(
    (id: string) => {
      const session = readStorage().find((s) => s.id === id);
      applySessionId(id);
      applyMessages(
        session ? session.messages.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })) : []
      );
    },
    [applySessionId, applyMessages]
  );

  return {
    sessions,
    currentSessionId,
    messages,
    isLoaded,
    createNewChat,
    ensureSession,
    addMessage,
    updateLastMessage,
    removeLastMessages,
    deleteSession,
    selectSession,
  };
}
