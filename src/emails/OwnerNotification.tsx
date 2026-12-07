import { Heading, Link, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

import { colors, EmailLayout } from "./EmailLayout";

export type OwnerNotificationProps = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  subjectLabel: string;
  message: string;
  /** Already formatted, e.g. "05.12.2026, 14:32 Uhr" */
  sentAt: string;
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr>
      <td
        style={{
          color: colors.muted,
          fontSize: "13px",
          padding: "8px 16px 8px 0",
          verticalAlign: "top",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </td>
      <td style={{ color: colors.text, fontSize: "14px", padding: "8px 0", verticalAlign: "top" }}>
        {children}
      </td>
    </tr>
  );
}

/** E-mail to the site owner with every detail of the request */
export function OwnerNotification(props: OwnerNotificationProps) {
  const { firstName, lastName, email, phone, subjectLabel, message, sentAt } = props;

  return (
    <EmailLayout
      preview={`${subjectLabel} von ${firstName} ${lastName}`}
      footer="Gesendet über das Kontaktformular deiner Portfolio-Website. Antworte direkt auf diese E-Mail, um der Person zu schreiben."
    >
      <Text style={{ color: colors.accentSoft, fontSize: "12px", letterSpacing: "1px", margin: 0 }}>
        NEUE ANFRAGE · {subjectLabel.toUpperCase()}
      </Text>
      <Heading as="h1" style={{ color: colors.text, fontSize: "24px", margin: "8px 0 20px" }}>
        {firstName} {lastName} hat dir geschrieben
      </Heading>

      <table cellPadding={0} cellSpacing={0} role="presentation" style={{ width: "100%" }}>
        <tbody>
          <Row label="Vorname">{firstName}</Row>
          <Row label="Nachname">{lastName}</Row>
          <Row label="E-Mail">
            <Link href={`mailto:${email}`} style={{ color: colors.accentSoft }}>
              {email}
            </Link>
          </Row>
          <Row label="Telefon">{phone || "–"}</Row>
          <Row label="Betreff">{subjectLabel}</Row>
          <Row label="Gesendet">{sentAt}</Row>
        </tbody>
      </table>

      <Section
        style={{
          backgroundColor: colors.canvas,
          border: `1px solid ${colors.line}`,
          borderRadius: "12px",
          margin: "20px 0 16px",
          padding: "16px 18px",
        }}
      >
        {/* whiteSpace keeps the visitor's line breaks without using raw HTML */}
        <Text
          style={{
            color: colors.text,
            fontSize: "15px",
            lineHeight: "24px",
            margin: 0,
            whiteSpace: "pre-wrap",
          }}
        >
          {message}
        </Text>
      </Section>
    </EmailLayout>
  );
}
