import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

/*
 * Shared frame for both e-mails. E-mail clients (Outlook, Gmail, …) only
 * understand simple HTML with inline styles – no Tailwind classes,
 * no custom fonts. React Email takes care of compatible markup.
 * All visitor input is rendered as React text, which escapes HTML
 * automatically → no XSS through the form.
 */

export const colors = {
  canvas: "#111318",
  graphite: "#1D222B",
  line: "#2B313C",
  text: "#FFFFFF",
  muted: "#B5BAC5",
  accent: "#3978FF",
  accentSoft: "#6B9BFF",
};

export const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

type EmailLayoutProps = {
  preview: string;
  children: ReactNode;
  footer: string;
};

export function EmailLayout({ preview, children, footer }: EmailLayoutProps) {
  return (
    <Html lang="de">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.canvas, margin: 0, padding: "32px 12px", fontFamily }}>
        <Container
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            backgroundColor: colors.graphite,
            border: `1px solid ${colors.line}`,
            borderRadius: "16px",
            overflow: "hidden",
          }}
        >
          {/* Electric Blue light line at the top */}
          <Section style={{ height: "4px", backgroundColor: colors.accent }} />
          <Section style={{ padding: "32px 32px 8px" }}>{children}</Section>
          <Section style={{ padding: "0 32px 28px" }}>
            <Hr style={{ borderColor: colors.line, margin: "8px 0 16px" }} />
            <Text style={{ color: colors.muted, fontSize: "12px", lineHeight: "18px", margin: 0 }}>
              {footer}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
