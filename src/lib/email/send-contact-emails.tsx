import "server-only";

import { render } from "@react-email/components";
import { Resend } from "resend";

import { siteConfig } from "@/config/site";
import { OwnerNotification } from "@/emails/OwnerNotification";
import { VisitorConfirmation } from "@/emails/VisitorConfirmation";
import { getSubjectLabel, type ContactFormData } from "@/lib/validation/contact";

/*
 * Server-only: "server-only" makes the build fail if this file is ever
 * imported into browser code – the API key can never leak to visitors.
 *
 * Recipient and sender come exclusively from environment variables.
 * Visitors can never choose where an e-mail goes (except their own
 * confirmation, which goes to the address they typed in).
 */

type EmailConfig = {
  apiKey: string;
  to: string;
  from: string;
  confirmationEnabled: boolean;
};

/** Reads the configuration. Returns null if something required is missing. */
function getEmailConfig(): EmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) return null;

  return {
    apiKey,
    to,
    // Without your own domain Resend only allows its test sender
    from: process.env.CONTACT_FROM_EMAIL || `${siteConfig.name} <onboarding@resend.dev>`,
    // Turn on once a domain is verified in Resend (see .env.example)
    confirmationEnabled: process.env.CONTACT_CONFIRMATION_ENABLED === "true",
  };
}

const dateFormatter = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Berlin",
});

export type SendResult = { ok: true } | { ok: false; reason: "config" | "owner_email" };

/**
 * 1. Sends the notification to the site owner.
 * 2. ONLY if that succeeded (and confirmations are enabled), sends the
 *    confirmation to the visitor. A failed confirmation does not fail the
 *    request – the owner already has the message.
 */
export async function sendContactEmails(data: ContactFormData): Promise<SendResult> {
  const config = getEmailConfig();
  if (!config) {
    console.error("[contact] missing RESEND_API_KEY or CONTACT_TO_EMAIL");
    return { ok: false, reason: "config" };
  }

  const resend = new Resend(config.apiKey);
  const subjectLabel = getSubjectLabel(data.subject);

  const ownerEmail = (
    <OwnerNotification
      firstName={data.firstName}
      lastName={data.lastName}
      email={data.email}
      phone={data.phone}
      subjectLabel={subjectLabel}
      message={data.message}
      sentAt={`${dateFormatter.format(new Date())} Uhr`}
    />
  );

  const owner = await resend.emails.send({
    from: config.from,
    to: [config.to],
    replyTo: data.email,
    subject: `Neue Portfolio-Anfrage: ${subjectLabel}`,
    html: await render(ownerEmail),
    text: await render(ownerEmail, { plainText: true }),
  });

  if (owner.error) {
    // Log only the error type – never names, addresses or message text
    console.error("[contact] owner email failed:", owner.error.name);
    return { ok: false, reason: "owner_email" };
  }

  if (config.confirmationEnabled) {
    const confirmation = (
      <VisitorConfirmation
        firstName={data.firstName}
        ownerName={siteConfig.name}
        subjectLabel={subjectLabel}
      />
    );

    const visitor = await resend.emails.send({
      from: config.from,
      to: [data.email],
      replyTo: config.to,
      subject: "Danke für deine Nachricht!",
      html: await render(confirmation),
      text: await render(confirmation, { plainText: true }),
    });

    if (visitor.error) {
      console.error("[contact] confirmation email failed:", visitor.error.name);
    }
  }

  return { ok: true };
}
