"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useState } from "react";

type RotatingTextProps = {
  words: readonly string[];
  /** Time each word stays visible, in ms */
  interval?: number;
};

/**
 * Cycles through words with a short slide animation.
 * Screen readers get the full list once (no constant announcements);
 * with "reduce motion" all words are shown at once, without movement.
 */
export function RotatingText({ words, interval = 2600 }: RotatingTextProps) {
  const [index, setIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || words.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % words.length);
    }, interval);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion, words.length, interval]);

  if (prefersReducedMotion) {
    return <span>{words.join(" · ")}</span>;
  }

  const word = words[index] ?? "";

  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <span className="sr-only">{words.join(", ")}</span>
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={word}
          aria-hidden="true"
          className="inline-block"
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {word}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
