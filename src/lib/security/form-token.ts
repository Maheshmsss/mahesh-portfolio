import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { getContactFormSecret } from "@/lib/env";

export const FORM_TOKEN_MIN_AGE_MS = 2500;
export const FORM_TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1000;

interface FormTokenPayload {
  /** Issued-at timestamp in milliseconds. */
  t: number;
  /** Random nonce to make every token unique. */
  n: string;
}

export type FormTokenCheck =
  | { ok: true }
  | { ok: false; reason: "invalid" | "too_fast" | "expired" };

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}

/**
 * Creates a signed, timestamped token embedded in the contact form. Bots that
 * submit instantly or reuse tampered tokens are rejected before email sending.
 * Returns null if the signing secret is unavailable (production misconfigured).
 */
export function createFormToken(now = Date.now()): string | null {
  const secret = getContactFormSecret();
  if (!secret) return null;
  const payload: FormTokenPayload = { t: now, n: randomUUID() };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifyFormToken(
  token: string,
  now = Date.now(),
): FormTokenCheck {
  const secret = getContactFormSecret();
  if (!secret) return { ok: false, reason: "invalid" };

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "invalid" };
  }
  const [encoded, signature] = parts;
  if (!safeEqual(signature, sign(encoded, secret))) {
    return { ok: false, reason: "invalid" };
  }

  let payload: FormTokenPayload;
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as FormTokenPayload).t !== "number" ||
      typeof (parsed as FormTokenPayload).n !== "string"
    ) {
      return { ok: false, reason: "invalid" };
    }
    payload = parsed as FormTokenPayload;
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const age = now - payload.t;
  if (!Number.isFinite(age) || age < 0) return { ok: false, reason: "invalid" };
  if (age < FORM_TOKEN_MIN_AGE_MS) return { ok: false, reason: "too_fast" };
  if (age > FORM_TOKEN_MAX_AGE_MS) return { ok: false, reason: "expired" };
  return { ok: true };
}
