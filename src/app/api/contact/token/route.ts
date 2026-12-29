import { jsonError, jsonResponse } from "@/lib/api/http";
import { createFormToken, FORM_TOKEN_MAX_AGE_MS } from "@/lib/security/form-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Issues a short-lived, HMAC-signed token when the contact form mounts.
 * Bots that post without first loading the page, or that submit instantly,
 * are rejected by the contact endpoint's timing check.
 */
export function GET() {
  const token = createFormToken();
  if (!token) {
    return jsonError(
      "The contact form is not fully configured yet. Please try again later.",
      503,
      "contact_not_configured",
    );
  }
  return jsonResponse({
    ok: true,
    token,
    maxAgeMs: FORM_TOKEN_MAX_AGE_MS,
  });
}
