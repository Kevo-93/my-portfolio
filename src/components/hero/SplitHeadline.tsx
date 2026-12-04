import { cn } from "@/lib/utils/cn";

type SplitHeadlineProps = {
  id?: string;
  text: string;
  /** Words at the end that get the blue light gradient */
  emphasis?: string;
  className?: string;
  /** Delay before the first word, in ms */
  startDelay?: number;
};

const STAGGER_MS = 45;

/**
 * Headline whose words slide up out of a mask one after another.
 * Pure CSS (server component): starts immediately, no JavaScript needed.
 * Screen readers read the normal sentence – the spans are only visual.
 */
export function SplitHeadline({
  id,
  text,
  emphasis,
  className,
  startDelay = 80,
}: SplitHeadlineProps) {
  const words = [
    ...text.split(" ").map((word) => ({ word, emphasis: false })),
    ...(emphasis ? emphasis.split(" ").map((word) => ({ word, emphasis: true })) : []),
  ];

  return (
    <h1 id={id} className={className}>
      {words.map((item, index) => (
        <span key={`${item.word}-${index}`}>
          {/* The outer span is the mask; padding keeps descenders (g, p) visible */}
          <span className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom">
            <span
              className={cn("inline-block animate-word-in", item.emphasis && "light-text")}
              style={{ animationDelay: `${startDelay + index * STAGGER_MS}ms` }}
            >
              {item.word}
            </span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}
