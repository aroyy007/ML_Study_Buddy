"use client";

import React from "react";
import { IconBook, IconCite, IconPaper, IconThread } from "@/components/icons";
import { Selectable, SelectionGroup } from "@/components/interactions/direction-aware-selection";

interface WelcomeScreenProps {
  onSuggestionClick: (suggestion: string) => void;
}

const suggestions = [
  { Icon: IconBook, text: "Explain how neural networks work with a simple analogy" },
  { Icon: IconPaper, text: "Explain the transformer architecture and self-attention" },
  { Icon: IconCite, text: "What is the bias-variance tradeoff, and how do I spot it?" },
  { Icon: IconThread, text: "When should I use a random forest instead of logistic regression?" },
];

export default function WelcomeScreen({ onSuggestionClick }: WelcomeScreenProps) {
  return (
    <div className="flex min-h-[55vh] flex-col justify-center py-10">
      <h1 className="max-w-[18ch] text-balance text-3xl font-semibold sm:text-4xl">What are you studying today?</h1>
      <p className="mt-3 max-w-[48ch] leading-relaxed text-muted-foreground">
        Ask about any machine learning concept. Answers are written from textbooks and papers, with numbered sources you can open.
      </p>

      <SelectionGroup as="div" showSize={false} className="mt-8 grid gap-3 sm:grid-cols-2">
        {suggestions.map(({ Icon, text }) => (
          <Selectable
            key={text}
            id={text}
            as="button"
            onClick={() => onSuggestionClick(text)}
            icon={<Icon className="h-[0.85em] w-[0.85em]" />}
            className="h-full w-full items-start rounded-xl border border-border bg-card px-4 py-3.5 text-left text-[15px] leading-snug text-muted-foreground"
          >
            {text}
          </Selectable>
        ))}
      </SelectionGroup>
    </div>
  );
}
