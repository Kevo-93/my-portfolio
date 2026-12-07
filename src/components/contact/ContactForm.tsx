"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronDown, LoaderCircle, Send, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { cn } from "@/lib/utils/cn";
import {
  contactSchema,
  contactSubjects,
  MESSAGE_MAX,
  type ContactApiResponse,
  type ContactFormData,
  type ContactFormInput,
} from "@/lib/validation/contact";

import { FieldShell, fieldBase, fieldState, TextField } from "./FormField";

type Status = "idle" | "loading" | "success" | "error";

const buttonLabels: Record<Status, string> = {
  idle: "Nachricht senden",
  loading: "Nachricht wird gesendet …",
  success: "Nachricht erfolgreich gesendet",
  error: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
};

const defaultValues: Partial<ContactFormInput> = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  // empty = "Bitte wählen" is selected; Zod rejects it with a clear message
  subject: "" as ContactFormInput["subject"],
  message: "",
  privacy: false,
};

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [notice, setNotice] = useState("");
  const honeypotRef = useRef<HTMLInputElement>(null);
  const openedAt = useRef(0);

  // Remember when the form became visible (spam check: bots are instant)
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  // After a success, return to the normal button after a few seconds
  useEffect(() => {
    if (status !== "success") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 6000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<ContactFormInput, unknown, ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues,
    mode: "onTouched",
  });

  const message = useWatch({ control, name: "message" }) ?? "";

  const onSubmit = async (data: ContactFormData) => {
    setStatus("loading");
    setNotice("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          website: honeypotRef.current?.value ?? "",
          elapsedMs: Date.now() - openedAt.current,
        }),
      });
      const result = (await response.json().catch(() => null)) as ContactApiResponse | null;

      if (response.ok && result?.ok) {
        setStatus("success");
        setNotice("Danke! Deine Nachricht ist angekommen – ich melde mich so schnell wie möglich.");
        reset(defaultValues);
        openedAt.current = Date.now();
        return;
      }

      if (result && !result.ok && result.error === "validation" && result.fieldErrors) {
        for (const [field, text] of Object.entries(result.fieldErrors)) {
          setError(field as keyof ContactFormInput, { message: text });
        }
        setStatus("idle");
        setNotice("Bitte prüfe die markierten Felder.");
        return;
      }

      setStatus("error");
      setNotice(
        result && !result.ok && result.error === "rate_limited"
          ? "Du hast gerade mehrere Nachrichten gesendet. Bitte versuche es später erneut."
          : "Die Nachricht konnte nicht gesendet werden. Du kannst mir auch direkt eine E-Mail schreiben.",
      );
    } catch {
      setStatus("error");
      setNotice("Keine Verbindung. Bitte prüfe deine Internetverbindung und versuche es erneut.");
    }
  };

  const isLoading = status === "loading";

  return (
    <form
      onSubmit={(event) => handleSubmit(onSubmit)(event)}
      noValidate
      className="relative space-y-2"
    >
      {/* Honeypot: invisible for people and screen readers, bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input
          ref={honeypotRef}
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <TextField
          id="firstName"
          label="Vorname"
          required
          autoComplete="given-name"
          error={errors.firstName?.message}
          {...register("firstName")}
        />
        <TextField
          id="lastName"
          label="Nachname"
          required
          autoComplete="family-name"
          error={errors.lastName?.message}
          {...register("lastName")}
        />
      </div>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <TextField
          id="email"
          type="email"
          label="E-Mail-Adresse"
          required
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          id="phone"
          type="tel"
          label="Telefon"
          autoComplete="tel"
          inputMode="tel"
          error={errors.phone?.message}
          {...register("phone")}
        />
      </div>

      {/* Subject: the label always sits at the top because a select always shows a value */}
      <FieldShell id="subject" label="Betreff" required error={errors.subject?.message}>
        <select
          id="subject"
          aria-required="true"
          aria-invalid={errors.subject ? true : undefined}
          aria-describedby="subject-error"
          className={cn(
            fieldBase,
            fieldState(Boolean(errors.subject)),
            "h-14 cursor-pointer appearance-none pt-5 pr-11",
          )}
          {...register("subject")}
        >
          {/* Not disabled on purpose: so it is shown before JavaScript loads.
              Zod rejects the empty value with "Bitte wähle einen Betreff." */}
          <option value="">Bitte wählen</option>
          {contactSubjects.map((subject) => (
            <option key={subject.value} value={subject.value}>
              {subject.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-fg-subtle"
        />
      </FieldShell>

      <FieldShell
        id="message"
        label="Nachricht"
        required
        error={errors.message?.message}
        hint={
          <p
            className={cn(
              "mt-1.5 shrink-0 font-mono text-xs tabular-nums",
              message.length > MESSAGE_MAX ? "text-danger" : "text-fg-subtle",
            )}
            aria-live="polite"
          >
            {message.length} / {MESSAGE_MAX}
          </p>
        }
      >
        <textarea
          id="message"
          placeholder=" "
          rows={6}
          aria-required="true"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby="message-error"
          className={cn(
            fieldBase,
            fieldState(Boolean(errors.message)),
            "min-h-40 resize-y pt-7 pb-3",
          )}
          {...register("message")}
        />
      </FieldShell>

      {/* Privacy checkbox */}
      <div className="pt-1">
        <label
          htmlFor="privacy"
          className="group flex cursor-pointer items-start gap-3 text-sm text-fg-muted"
        >
          <span className="relative mt-0.5 flex size-5 shrink-0">
            <input
              id="privacy"
              type="checkbox"
              aria-required="true"
              aria-invalid={errors.privacy ? true : undefined}
              aria-describedby="privacy-error"
              className={cn(
                "peer size-5 cursor-pointer appearance-none rounded-[5px] border bg-canvas/85 transition-colors",
                "checked:border-accent checked:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                errors.privacy
                  ? "border-danger/70"
                  : "border-line-strong group-hover:border-accent/60",
              )}
              {...register("privacy")}
            />
            <Check
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100"
            />
          </span>
          <span>
            Ich habe die{" "}
            <Link
              href="/datenschutz"
              className="text-accent-soft underline underline-offset-4 hover:text-fg"
            >
              Datenschutzerklärung
            </Link>{" "}
            gelesen und bin einverstanden, dass meine Angaben zur Beantwortung meiner Anfrage
            verarbeitet werden.
            <span aria-hidden="true" className="text-accent-soft">
              {" *"}
            </span>
          </span>
        </label>
        <p
          id="privacy-error"
          role={errors.privacy ? "alert" : undefined}
          className="mt-1.5 min-h-5 pl-8 text-sm text-danger"
        >
          {errors.privacy?.message}
        </p>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          aria-disabled={isLoading}
          className={cn(
            "group relative inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-md px-6 font-medium text-white",
            "transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.99] disabled:cursor-wait",
            status === "success" && "bg-success/90 text-canvas",
            status === "error" && "bg-surface-3 text-fg ring-1 ring-danger/60",
            (status === "idle" || status === "loading") &&
              "animate-glow-pulse bg-accent-strong hover:bg-accent-deep",
          )}
        >
          {status === "loading" ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : status === "success" ? (
            <Check aria-hidden="true" className="size-4" />
          ) : status === "error" ? (
            <TriangleAlert aria-hidden="true" className="size-4 text-danger" />
          ) : (
            <Send
              aria-hidden="true"
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          )}
          <span>{buttonLabels[status]}</span>
        </button>

        <p
          role="status"
          aria-live="polite"
          className={cn(
            "mt-3 min-h-5 text-center text-sm",
            status === "error"
              ? "text-danger"
              : status === "success"
                ? "text-success"
                : "text-fg-muted",
          )}
        >
          {notice}
        </p>

        <p className="text-center text-xs text-fg-subtle">
          <span aria-hidden="true" className="text-accent-soft">
            *
          </span>{" "}
          Pflichtfeld
        </p>
      </div>
    </form>
  );
}
