export interface ApiErrorBody {
  ok: false;
  error: string;
  code: string;
  fields?: Record<string, string>;
}

export function jsonResponse<T>(
  data: T,
  init: { status?: number; headers?: HeadersInit } = {},
): Response {
  return Response.json(data, {
    status: init.status ?? 200,
    headers: {
      "Cache-Control": "no-store",
      ...init.headers,
    },
  });
}

export function jsonError(
  message: string,
  status: number,
  code: string,
  options: { fields?: Record<string, string>; headers?: HeadersInit } = {},
): Response {
  const body: ApiErrorBody = {
    ok: false,
    error: message,
    code,
    ...(options.fields ? { fields: options.fields } : {}),
  };
  return jsonResponse(body, { status, headers: options.headers });
}

function parseOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Validates the Origin header against the request origin, the configured site
 * URL, and the forwarded host. Browsers cannot forge Origin on cross-site
 * requests, so this blocks cross-site form/fetch abuse. Production requests
 * without an Origin header are rejected; local development and tests may omit
 * it so curl and unit tests remain usable.
 */
export function isAllowedOrigin(
  request: Request,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return nodeEnv !== "production";

  const parsedOrigin = parseOrigin(origin);
  if (!parsedOrigin) return false;

  const allowed = new Set<string>();
  const requestOrigin = parseOrigin(request.url);
  if (requestOrigin) allowed.add(requestOrigin);

  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    const normalized = parseOrigin(configured);
    if (normalized) allowed.add(normalized);
  }

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (requestOrigin ? new URL(requestOrigin).protocol.replace(":", "") : null);
  if (host && proto && (proto === "http" || proto === "https")) {
    const forwarded = parseOrigin(`${proto}://${host}`);
    if (forwarded) allowed.add(forwarded);
  }

  return allowed.has(parsedOrigin);
}

export type BodyReadResult =
  | { ok: true; data: unknown }
  | { ok: false; response: Response };

/** Reads a JSON body with hard byte limits before parsing. */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<BodyReadResult> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    return {
      ok: false,
      response: jsonError(
        "Content-Type must be application/json.",
        415,
        "unsupported_media_type",
      ),
    };
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return {
      ok: false,
      response: jsonError(
        "Request body is too large.",
        413,
        "payload_too_large",
      ),
    };
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return {
      ok: false,
      response: jsonError("Could not read request body.", 400, "invalid_body"),
    };
  }

  if (new TextEncoder().encode(raw).byteLength > maxBytes) {
    return {
      ok: false,
      response: jsonError(
        "Request body is too large.",
        413,
        "payload_too_large",
      ),
    };
  }

  if (!raw.trim()) {
    return {
      ok: false,
      response: jsonError("Request body is empty.", 400, "invalid_json"),
    };
  }

  try {
    return { ok: true, data: JSON.parse(raw) as unknown };
  } catch {
    return {
      ok: false,
      response: jsonError("Request body must be valid JSON.", 400, "invalid_json"),
    };
  }
}

export function methodNotAllowed(allow: string): Response {
  return jsonError("Method not allowed.", 405, "method_not_allowed", {
    headers: { Allow: allow },
  });
}
