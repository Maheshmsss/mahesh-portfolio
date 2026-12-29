interface ParsedApiError {
  code?: string;
  error?: string;
}

function parseErrorPayload(raw: string): ParsedApiError | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    return {
      code: typeof record.code === "string" ? record.code : undefined,
      error: typeof record.error === "string" ? record.error : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Turns transport errors (often a JSON error body or a network failure) into a
 * short, user-facing explanation without leaking internal details.
 */
export function friendlyChatError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const parsed = parseErrorPayload(raw);

  if (
    parsed?.code === "chat_not_configured" ||
    /OPENAI_API_KEY|not configured|chat_not_configured/i.test(raw)
  ) {
    return "The assistant isn't connected to an AI provider yet. Add OPENAI_API_KEY on the server to enable live answers.";
  }
  if (
    parsed?.code === "rate_limited" ||
    /rate_limited|too many requests|rate limit/i.test(raw)
  ) {
    return "You've reached the assistant's message limit for now. Please try again in a few minutes.";
  }
  if (
    parsed?.code === "origin_not_allowed" ||
    /origin_not_allowed|origin is not allowed/i.test(raw)
  ) {
    return "This request was blocked because it did not come from the portfolio site.";
  }
  if (parsed?.code === "invalid_request" && parsed.error) {
    return parsed.error;
  }
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(raw)) {
    return "Couldn't reach the assistant. Check your connection and try again.";
  }
  return "The assistant couldn't complete that request. Please try again in a moment.";
}

/** Extracts plain text from a text-part based UI message. */
export function messageText(message: {
  parts: Array<{ type: string; text?: string }>;
}): string {
  return message.parts
    .filter(
      (part): part is { type: "text"; text: string } =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("\n");
}
