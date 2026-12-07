import { z } from "zod";

/*
 * ONE schema for the browser (instant feedback) and the server (the real
 * security check). Because both import this file, the rules can never
 * drift apart.
 */

export const contactSubjects = [
  { value: "allgemein", label: "Allgemeine Anfrage" },
  { value: "projekt", label: "Projektzusammenarbeit" },
  { value: "job", label: "Jobangebot" },
  { value: "freelance", label: "Freelance- / Geschäftsanfrage" },
  { value: "sonstiges", label: "Sonstiges" },
] as const;

type SubjectValue = (typeof contactSubjects)[number]["value"];
const subjectValues = contactSubjects.map((s) => s.value) as [SubjectValue, ...SubjectValue[]];

export function getSubjectLabel(value: SubjectValue): string {
  return contactSubjects.find((s) => s.value === value)?.label ?? "Anfrage";
}

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 2000;

/** Removes line breaks and control characters from single-line fields */
const singleLine = (value: string) =>
  value
    .replace(/\p{Cc}+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** nominative / accusative, e.g. "Vorname" / "Vornamen" */
const nameField = (label: string, labelAccusative: string) =>
  z
    .string()
    .transform(singleLine)
    .pipe(
      z
        .string()
        .min(1, { message: `Bitte gib deinen ${labelAccusative} ein.` })
        .max(60, { message: `Der ${label} darf höchstens 60 Zeichen lang sein.` }),
    );

export const contactSchema = z.object({
  firstName: nameField("Vorname", "Vornamen"),
  lastName: nameField("Nachname", "Nachnamen"),

  email: z
    .string()
    .trim()
    .min(1, { message: "Bitte gib deine E-Mail-Adresse ein." })
    .max(254, { message: "Diese E-Mail-Adresse ist zu lang." })
    .email({ message: "Bitte gib eine gültige E-Mail-Adresse ein." }),

  // optional – an empty string means "not provided"
  phone: z
    .string()
    .trim()
    .max(40, { message: "Die Telefonnummer ist zu lang." })
    .regex(/^[+()\d\s/.-]*$/, {
      message: "Bitte nur Ziffern, Leerzeichen und + ( ) / - verwenden.",
    }),

  subject: z.enum(subjectValues, { message: "Bitte wähle einen Betreff." }),

  message: z
    .string()
    .trim()
    .min(MESSAGE_MIN, { message: `Bitte schreib mindestens ${MESSAGE_MIN} Zeichen.` })
    .max(MESSAGE_MAX, {
      message: `Die Nachricht darf höchstens ${MESSAGE_MAX} Zeichen lang sein.`,
    }),

  privacy: z.boolean().refine((accepted) => accepted, {
    message: "Bitte bestätige die Datenschutzerklärung.",
  }),
});

/** What the form fields hold (before validation) */
export type ContactFormInput = z.input<typeof contactSchema>;
/** Clean, validated data (after trimming) */
export type ContactFormData = z.output<typeof contactSchema>;

/* ---------------------------------------------------------------------------
   API contract between ContactForm and /api/contact
   --------------------------------------------------------------------------- */

/** Extra anti-spam fields sent with the form, never shown to visitors */
export type ContactSpamFields = {
  /** Honeypot: hidden field, real visitors leave it empty */
  website: string;
  /** Milliseconds between opening the form and submitting it */
  elapsedMs: number;
};

export type ContactApiResponse =
  | { ok: true }
  | {
      ok: false;
      error: "validation" | "rate_limited" | "server";
      fieldErrors?: Partial<Record<keyof ContactFormInput, string>>;
    };
