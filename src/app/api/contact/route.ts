import { sendContactEmails } from "@/lib/email/send-contact-emails";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  contactSchema,
  type ContactApiResponse,
  type ContactFormInput,
} from "@/lib/validation/contact";

/*
 * POST /api/contact
 *
 * Order of checks (cheapest first):
 *   1. size + JSON           → 400 / 413
 *   2. honeypot / too fast   → pretend success, send nothing
 *   3. rate limit per IP     → 429
 *   4. validation (Zod)      → 400 with field errors
 *   5. rate limit per e-mail → 429
 *   6. send e-mails          → 200, or 500 with a generic message
 *
 * Responses never contain stack traces, keys or internal details.
 */

const MAX_BODY_BYTES = 16_000;
/** Humans need longer than this to fill in the form */
const MIN_FILL_TIME_MS = 3_000;

function json(body: ContactApiResponse, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: Request) {
  // 1. Size limit and JSON parsing -----------------------------------------
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return json({ ok: false, error: "validation" }, 413);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "validation" }, 413);
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return json({ ok: false, error: "validation" }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "validation" }, 400);
  }

  // 2. Spam traps ------------------------------------------------------------
  // Bots get a normal-looking success, so they don't learn anything.
  const honeypot = typeof body.website === "string" ? body.website : "";
  const elapsed = typeof body.elapsedMs === "number" ? body.elapsedMs : 0;
  if (honeypot.length > 0 || elapsed < MIN_FILL_TIME_MS) {
    return json({ ok: true }, 200);
  }

  // 3. Rate limit per IP -----------------------------------------------------
  if (!(await checkRateLimit("ip", getClientIp(request)))) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  // 4. Validation – exactly the same rules as in the browser ----------------
  const result = contactSchema.safeParse(body);
  if (!result.success) {
    const fieldErrors: Partial<Record<keyof ContactFormInput, string>> = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && field in contactSchema.shape && !(field in fieldErrors)) {
        fieldErrors[field as keyof ContactFormInput] = issue.message;
      }
    }
    return json({ ok: false, error: "validation", fieldErrors }, 400);
  }

  // 5. Rate limit per e-mail address -----------------------------------------
  if (!(await checkRateLimit("email", result.data.email))) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  // 6. Send ------------------------------------------------------------------
  try {
    const sent = await sendContactEmails(result.data);
    if (!sent.ok) return json({ ok: false, error: "server" }, 500);
  } catch {
    console.error("[contact] unexpected error while sending");
    return json({ ok: false, error: "server" }, 500);
  }

  return json({ ok: true }, 200);
}
