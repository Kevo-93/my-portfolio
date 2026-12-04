import { Container } from "@/components/layout/Container";
import { HeroVisual } from "@/components/hero/HeroVisual";
import { RotatingText } from "@/components/hero/RotatingText";
import { SplitHeadline } from "@/components/hero/SplitHeadline";
import { ButtonLink } from "@/components/ui/Button";
import { heroFocusWords } from "@/data/hero-focus";
import { homeContent } from "@/data/home";

import { QueryCard } from "./QueryCard";

/*
 * Layers (back to front):
 *   1. CSS light gradient   – visible immediately, and the fallback without WebGL
 *   2. WebGL canvas         – flowing light + glass object, loaded lazily
 *   3. readability scrim    – keeps the text area calm on large screens
 *   4. content              – text animates with pure CSS (no JS needed)
 *
 * The empty element #hero-object marks where the glass object is drawn.
 * Because it is a normal element, CSS decides the object's position and
 * size for every screen size – the canvas just reads its position.
 */
const OBJECT_ANCHOR_ID = "hero-object";

export function Hero() {
  const { hero } = homeContent;

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-30 hero-fallback-light" />

      <div aria-hidden="true" className="absolute inset-0 -z-20 hero-canvas-fade">
        <HeroVisual anchorId={OBJECT_ANCHOR_ID} />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 hidden hero-scrim lg:block"
      />

      <Container className="relative flex flex-col pt-14 pb-16 sm:pt-20 lg:min-h-[calc(100svh-4rem)] lg:justify-center lg:pt-16 lg:pb-28">
        <p className="animate-fade-up font-mono text-label text-accent-soft uppercase">
          <span aria-hidden="true">{"// "}</span>
          fokus: <RotatingText words={heroFocusWords} />
        </p>

        <SplitHeadline
          id="hero-title"
          text={hero.titleStart}
          emphasis={hero.titleEmphasis}
          className="relative mt-6 max-w-5xl font-display text-display"
        />

        <p
          className="mt-8 max-w-xl animate-fade-up text-lead text-fg-muted"
          style={{ animationDelay: "650ms" }}
        >
          {hero.intro}
        </p>

        <div
          className="mt-10 flex animate-fade-up flex-col gap-3 sm:flex-row"
          style={{ animationDelay: "750ms" }}
        >
          <ButtonLink href={hero.primaryCta.href} size="lg" icon="arrow">
            {hero.primaryCta.label}
          </ButtonLink>
          <ButtonLink href={hero.secondaryCta.href} size="lg" variant="secondary">
            {hero.secondaryCta.label}
          </ButtonLink>
        </div>

        {/* Where the glass object is drawn: below the text on phones,
            on the right behind the headline on large screens */}
        <div
          id={OBJECT_ANCHOR_ID}
          aria-hidden="true"
          className="pointer-events-none mx-auto mt-6 aspect-square w-[80vw] max-w-[26rem] sm:mt-10 lg:absolute lg:top-1/2 lg:right-0 lg:mt-0 lg:w-[44vw] lg:max-w-[640px] lg:-translate-y-1/2"
        />

        {/* The SQL profile card floats over the object on large screens */}
        <div
          className="absolute right-8 bottom-16 hidden w-[19rem] animate-fade-up xl:block"
          style={{ animationDelay: "1100ms" }}
        >
          <QueryCard />
        </div>

        <div
          aria-hidden="true"
          className="absolute bottom-8 left-5 hidden animate-fade-up items-center gap-3 font-mono text-label text-fg-subtle uppercase sm:left-6 lg:left-8 lg:flex"
          style={{ animationDelay: "1300ms" }}
        >
          <span className="relative block h-8 w-px overflow-hidden bg-line-strong">
            <span className="absolute inset-x-0 top-0 h-3 animate-scroll-cue bg-accent" />
          </span>
          Scrollen
        </div>
      </Container>
    </section>
  );
}
