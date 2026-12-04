"use client";

import React, { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from "react";

/**
 * Direction-aware selection: hovering (or focusing) an item moves a design-tool style
 * selection frame onto it — corner handles plus a live "W × H" size tag — and the item's
 * icon fills in from the edge the pointer entered through.
 */

type Edge = "left" | "right" | "top" | "bottom";
type Rect = { x: number; y: number; w: number; h: number };

interface Ctx {
  activeId: string | null;
  edges: Record<string, Edge>;
  select: (id: string, el: HTMLElement, edge: Edge) => void;
}

const SelectionContext = createContext<Ctx | null>(null);

function entryEdge(e: React.PointerEvent, rect: DOMRect): Edge {
  const d = {
    left: e.clientX - rect.left,
    right: rect.right - e.clientX,
    top: e.clientY - rect.top,
    bottom: rect.bottom - e.clientY,
  };
  return (Object.keys(d) as Edge[]).reduce((a, b) => (d[a] <= d[b] ? a : b));
}

export function SelectionGroup({
  children,
  className = "",
  showSize = true,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  showSize?: boolean;
  as?: "div" | "p" | "ul";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const activeEl = useRef<HTMLElement | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [edges, setEdges] = useState<Record<string, Edge>>({});
  const [rect, setRect] = useState<Rect | null>(null);

  const measure = useCallback(() => {
    const el = activeEl.current;
    const root = ref.current;
    if (!el || !root) return;
    const r = el.getBoundingClientRect();
    const p = root.getBoundingClientRect();
    setRect({ x: r.left - p.left - 4, y: r.top - p.top - 2, w: r.width + 8, h: r.height + 4 });
  }, []);

  const select = useCallback(
    (id: string, el: HTMLElement, edge: Edge) => {
      activeEl.current = el;
      setEdges((prev) => (prev[id] === edge ? prev : { ...prev, [id]: edge }));
      setActiveId(id);
      measure();
    },
    [measure]
  );

  useLayoutEffect(() => {
    if (!activeId) return;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeId, measure]);

  return (
    <SelectionContext.Provider value={{ activeId, edges, select }}>
      <Tag
        ref={ref as never}
        className={`relative ${className}`}
        onPointerLeave={() => setActiveId(null)}
        onBlur={(e: React.FocusEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setActiveId(null);
        }}
      >
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-10 rounded-[3px] border border-foreground/80"
          style={{
            opacity: activeId && rect ? 1 : 0,
            transform: `translate(${rect?.x ?? 0}px, ${rect?.y ?? 0}px)`,
            width: rect?.w ?? 0,
            height: rect?.h ?? 0,
            transition:
              "transform 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15), width 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15), height 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15), opacity 180ms ease",
          }}
        >
          {(["-left-[3.5px] -top-[3.5px]", "-right-[3.5px] -top-[3.5px]", "-left-[3.5px] -bottom-[3.5px]", "-right-[3.5px] -bottom-[3.5px]"] as const).map((pos) => (
            <span key={pos} className={`absolute h-[6px] w-[6px] border border-foreground bg-background ${pos}`} />
          ))}
          {showSize && rect && (
            <span className="absolute left-1/2 top-full mt-[5px] -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-foreground px-1.5 py-0.5 font-mono text-[10px] leading-none text-background">
              {Math.round(rect.w)} × {Math.round(rect.h)}
            </span>
          )}
        </span>
      </Tag>
    </SelectionContext.Provider>
  );
}

const FILL: Record<Edge, { origin: string; from: string }> = {
  left: { origin: "left center", from: "scaleX(0)" },
  right: { origin: "right center", from: "scaleX(0)" },
  top: { origin: "center top", from: "scaleY(0)" },
  bottom: { origin: "center bottom", from: "scaleY(0)" },
};

export function Selectable({
  id,
  icon,
  children,
  className = "",
  as: Tag = "span",
  onClick,
}: {
  id: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  as?: "span" | "button";
  onClick?: () => void;
}) {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("Selectable must be inside SelectionGroup");
  const active = ctx.activeId === id;
  const fill = FILL[ctx.edges[id] ?? "left"];

  return (
    <Tag
      tabIndex={Tag === "span" ? 0 : undefined}
      type={Tag === "button" ? "button" : undefined}
      onClick={onClick}
      onPointerEnter={(e: React.PointerEvent<HTMLElement>) => ctx.select(id, e.currentTarget, entryEdge(e, e.currentTarget.getBoundingClientRect()))}
      onFocus={(e: React.FocusEvent<HTMLElement>) => ctx.select(id, e.currentTarget, "left")}
      className={`inline-flex items-center gap-1.5 align-baseline outline-none ${className}`}
    >
      {icon && (
        <span className="relative inline-flex h-[1.15em] w-[1.15em] translate-y-[0.12em] items-center justify-center overflow-hidden rounded-[0.28em] border border-foreground/25">
          <span
            aria-hidden
            className="absolute inset-0 bg-foreground"
            style={{
              transformOrigin: fill.origin,
              transform: active ? "scale(1)" : fill.from,
              transition: "transform 320ms cubic-bezier(0.3, 0.7, 0.2, 1)",
            }}
          />
          <span className={`relative transition-colors duration-200 ${active ? "text-background delay-100" : "text-foreground"}`}>{icon}</span>
        </span>
      )}
      <span className={`transition-colors ${active ? "text-foreground" : ""}`}>{children}</span>
    </Tag>
  );
}
