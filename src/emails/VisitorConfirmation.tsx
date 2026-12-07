import { Heading, Text } from "@react-email/components";

import { colors, EmailLayout } from "./EmailLayout";

export type VisitorConfirmationProps = {
  firstName: string;
  ownerName: string;
  subjectLabel: string;
};

const paragraph = { color: colors.muted, fontSize: "15px", lineHeight: "24px", margin: "0 0 16px" };

/*
 * Automatic confirmation to the visitor.
 * It deliberately does NOT repeat the visitor's message: otherwise
 * spammers could use the form to send their own text, from your address,
 * to any inbox they type in.
 */
export function VisitorConfirmation({
  firstName,
  ownerName,
  subjectLabel,
}: VisitorConfirmationProps) {
  return (
    <EmailLayout
      preview="Danke für deine Nachricht – sie ist gut angekommen."
      footer="Diese E-Mail wurde automatisch versendet, weil über das Kontaktformular meiner Website eine Nachricht mit deiner E-Mail-Adresse abgeschickt wurde. Falls du das nicht warst, kannst du diese E-Mail ignorieren."
    >
      <Heading as="h1" style={{ color: colors.text, fontSize: "24px", margin: "0 0 20px" }}>
        Hallo {firstName},
      </Heading>
      <Text style={paragraph}>danke für deine Nachricht!</Text>
      <Text style={paragraph}>
        Deine Anfrage zum Thema „{subjectLabel}“ ist gut bei mir angekommen. Ich schaue sie mir so
        schnell wie möglich an und melde mich bei dir.
      </Text>
      <Text style={{ ...paragraph, color: colors.text, margin: "24px 0 8px" }}>
        Viele Grüße
        <br />
        {ownerName}
      </Text>
    </EmailLayout>
  );
}
