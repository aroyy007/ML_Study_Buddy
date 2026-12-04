"use client";

import React, { memo, useMemo } from "react";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTheme } from "@/context/ThemeContext";

// The syntax highlighter is only downloaded when an answer actually contains a code block.
const CodeBlock = dynamic(() => import("./CodeBlock"), {
  ssr: false,
  loading: () => <div className="my-4 h-24 animate-pulse rounded-xl bg-muted/60" aria-hidden />,
});

interface MarkdownRendererProps {
  content: string;
  /** Number of sources available; [n] markers beyond this are left as plain text. */
  citationCount?: number;
  activeCitation?: number | null;
  onCitationClick?: (n: number) => void;
}

type MdNode = { type: string; value?: string; url?: string; children?: MdNode[] };

/** Remark plugin: turns "[2]" in prose into a link node pointing at #cite-2 (code is untouched). */
function remarkCitations(max: number) {
  return () => (tree: MdNode) => {
    const walk = (node: MdNode) => {
      if (!node.children) return;
      const next: MdNode[] = [];
      for (const child of node.children) {
        if (child.type === "text" && child.value && /\[\d{1,2}\]/.test(child.value)) {
          let last = 0;
          for (const m of child.value.matchAll(/\[(\d{1,2})\]/g)) {
            const n = Number(m[1]);
            if (n < 1 || n > max) continue;
            const at = m.index ?? 0;
            if (at > last) next.push({ type: "text", value: child.value.slice(last, at) });
            next.push({ type: "link", url: `#cite-${n}`, children: [{ type: "text", value: String(n) }] });
            last = at + m[0].length;
          }
          if (last < child.value.length) next.push({ type: "text", value: child.value.slice(last) });
        } else {
          walk(child);
          next.push(child);
        }
      }
      node.children = next;
    };
    walk(tree);
  };
}

function MarkdownRenderer({ content, citationCount = 0, activeCitation = null, onCitationClick }: MarkdownRendererProps) {
  const { theme } = useTheme();
  const dark = theme === "dark";

  const plugins = useMemo(
    () => (citationCount > 0 ? [remarkGfm, remarkCitations(citationCount)] : [remarkGfm]),
    [citationCount]
  );

  return (
    <ReactMarkdown
      remarkPlugins={plugins as never}
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || "");
          if (match) {
            return <CodeBlock language={match[1]} code={String(children).replace(/\n$/, "")} dark={dark} />;
          }
          return (
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.88em]" {...props}>
              {children}
            </code>
          );
        },
        p: ({ children }) => <p className="mb-4 leading-[1.75] last:mb-0">{children}</p>,
        h1: ({ children }) => <h1 className="mb-3 mt-7 text-2xl font-semibold first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="mb-3 mt-6 text-xl font-semibold first:mt-0">{children}</h2>,
        h3: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-semibold first:mt-0">{children}</h3>,
        ul: ({ children }) => <ul className="mb-4 list-disc space-y-1.5 pl-6 marker:text-muted-foreground">{children}</ul>,
        ol: ({ children }) => <ol className="mb-4 list-decimal space-y-1.5 pl-6 marker:text-muted-foreground">{children}</ol>,
        li: ({ children }) => <li className="pl-1 leading-[1.7]">{children}</li>,
        blockquote: ({ children }) => (
          <blockquote className="my-4 border-l-2 border-foreground/30 pl-4 text-muted-foreground">{children}</blockquote>
        ),
        a({ href, children }) {
          const cite = href?.match(/^#cite-(\d+)$/);
          if (cite) {
            const n = Number(cite[1]);
            return (
              <button
                type="button"
                className="cite"
                data-active={activeCitation === n}
                onClick={() => onCitationClick?.(n)}
                aria-label={`Show source ${n}`}
              >
                {n}
              </button>
            );
          }
          return (
            <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-4 hover:opacity-80">
              {children}
            </a>
          );
        },
        table: ({ children }) => (
          <div className="my-4 overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full text-sm">{children}</table>
          </div>
        ),
        th: ({ children }) => <th className="border-b border-border bg-muted px-4 py-2 text-left font-semibold">{children}</th>,
        td: ({ children }) => <td className="border-b border-border px-4 py-2 last:border-b-0">{children}</td>,
        hr: () => <hr className="my-6 border-border" />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export default memo(MarkdownRenderer);
