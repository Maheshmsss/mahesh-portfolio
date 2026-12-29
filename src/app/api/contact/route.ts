import {
  isAllowedOrigin,
  jsonError,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from "@/lib/api/http";
import {
  checkRateLimit,
  getClientIp,
  hashIdentifier,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";
import { sendContactEmail } from "@/lib/contact";
import { getResendSettings } from "@/lib/env";
import { verifyFormToken } from "@/lib/security/form-token";
import {
  CONTACT_LIMITS,
  contactRequestSchema,
  extractContactFieldErrors,
} from "@/lib/validation/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return jsonError(
      "This request did not come from the portfolio site.",
      403,
      "origin_not_allowed",
    );
  }

  const limited = await checkRateLimit(
    "contact",
    hashIdentifier(getClientIp(request)),
  );
  const limitHeaders = rateLimitHeaders(limited);
  if (!limited.success) {
    if (limited.unavailable) {
      return jsonError(
        "Message delivery is temporarily unavailable. Please try again shortly.",
        503,
        "rate_limit_unavailable",
        { headers: limitHeaders },
      );
    }
    return jsonError(
      "Too many messages from this connection. Please wait a few minutes before trying again.",
      429,
      "rate_limited",
      { headers: limitHeaders },
    );
  }

  const body = await readJsonBody(request, CONTACT_LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;

  const parsed = contactRequestSchema.safeParse(body.data);
  if (!parsed.success) {
    const fields = extractContactFieldErrors(parsed.error.issues);
    return jsonError(
      "Please check the highlighted fields and try again.",
      422,
      "validation_error",
      { fields, headers: limitHeaders },
    );
  }

  const data = parsed.data;

  // Honeypot: a hidden field real visitors never see. Silently accept so bots
  // cannot tell that they were filtered.
  if (data.website.trim().length > 0) {
    return jsonResponse({ ok: true }, { headers: limitHeaders });
  }

  const tokenCheck = verifyFormToken(data.formToken);
  if (!tokenCheck.ok) {
    if (tokenCheck.reason === "too_fast") {
      return jsonError(
        "That was a little too fast. Please wait a moment and submit again.",
        400,
        "form_too_fast",
        { headers: limitHeaders },
      );
    }
    if (tokenCheck.reason === "expired") {
      return jsonError(
        "This form session expired. Please refresh the page and try again.",
        400,
        "form_expired",
        { headers: limitHeaders },
      );
    }
    return jsonError(
      "This form session is invalid. Please reload the page and try again.",
      400,
      "invalid_form_token",
      { headers: limitHeaders },
    );
  }

  const settings = getResendSettings();
  if (!settings) {
    console.error(
      "[contact] RESEND_API_KEY, CONTACT_FROM_EMAIL and CONTACT_TO_EMAIL must all be configured.",
    );
    return jsonError(
      "Email delivery is not configured yet. Please try again later or reach out through GitHub.",
      503,
      "email_not_configured",
      { headers: limitHeaders },
    );
  }

  const sent = await sendContactEmail(settings, data);
  if (!sent.ok) {
    return jsonError(
      "Your message could not be sent right now. Please try again shortly.",
      502,
      "email_send_failed",
      { headers: limitHeaders },
    );
  }

  return jsonResponse({ ok: true }, { headers: limitHeaders });
}

export function GET() {
  return methodNotAllowed("POST");
}
