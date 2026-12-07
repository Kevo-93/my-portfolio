import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/ContactForm";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { SplitHeadline } from "@/components/hero/SplitHeadline";
import { Container } from "@/components/layout/Container";
import { contactContent } from "@/data/contact";
import { pages } from "@/data/pages";

export const metadata: Metadata = {
  title: pages.contact.title,
  description: pages.contact.description,
};

/*
 * Split screen: contact details on the left, glass form on the right.
 * Behind everything: slowly drifting light orbs – they give the glass
 * something to blur and make the page feel alive (pure CSS, switched off
 * with "reduce motion").
 */
export default function ContactPage() {
  const text = contactContent;

  return (
    <section aria-labelledby="contact-title" className="relative isolate overflow-hidden">
      {/* Background light */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 dot-grid fade-mask opacity-60" />
      <div
        aria-hidden="true"
        className="absolute top-[6%] -left-[12%] -z-10 size-[34rem] animate-float rounded-full bg-accent/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="absolute top-[30%] -right-[10%] -z-10 size-[30rem] animate-float rounded-full bg-accent/15 blur-[120px] [animation-delay:-5s]"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-[12%] left-[35%] -z-10 size-[22rem] animate-float rounded-full bg-ice/10 blur-[110px] [animation-delay:-9s]"
      />

      <Container className="grid gap-14 py-16 md:py-24 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:py-28">
        {/* Left: contact details */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="animate-fade-up font-mono text-label text-accent-soft uppercase">
            {`// ${text.label}`}
            <span aria-hidden="true" className="ml-0.5 animate-caret">
              _
            </span>
          </p>

          <SplitHeadline
            id="contact-title"
            text={text.headingStart}
            emphasis={text.headingEmphasis}
            className="mt-5 font-display text-h1 xl:text-[4.25rem] xl:leading-[1.02]"
          />

          <p
            className="mt-6 max-w-md animate-fade-up text-lead text-fg-muted"
            style={{ animationDelay: "400ms" }}
          >
            {text.intro}
          </p>

          <div className="mt-10 animate-fade-up" style={{ animationDelay: "520ms" }}>
            <ContactInfo />
          </div>
        </div>

        {/* Right: glass form */}
        <div className="animate-fade-up" style={{ animationDelay: "300ms" }}>
          <div className="relative overflow-hidden rounded-[22px] glass-panel p-6 sm:p-8 lg:p-10">
            {/* light reflections on the glass */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-ice/70 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-36 -right-28 size-80 rounded-full bg-accent/25 blur-3xl"
            />

            <h2 className="relative font-display text-h2">{text.formTitle}</h2>
            <p className="relative mt-3 text-fg-muted">{text.formIntro}</p>

            <div className="relative mt-8">
              <ContactForm />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
