/**
 * Runs once when a Next.js server instance starts, before route handlers are
 * evaluated.
 *
 * `@ai-sdk/openai` constructs its default provider at module load by reading
 * `OPENAI_BASE_URL` from the environment, and it throws when that variable is
 * present but empty. Placeholder `.env` files routinely leave optional keys
 * blank, which would otherwise turn every request to `/api/chat` into a 500
 * during module import. Removing a blank value here makes an empty optional
 * setting behave exactly like an unset one, so `getOpenAISettings()` falls back
 * to Groq's OpenAI-compatible endpoint. A non-empty value is left alone: if it
 * is malformed, the failure should stay visible instead of silently falling
 * back to the default endpoint.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const rawBaseUrl = process.env.OPENAI_BASE_URL;
  if (rawBaseUrl !== undefined && rawBaseUrl.trim() === "") {
    delete process.env.OPENAI_BASE_URL;
  }
}
