/**
 * Server-only environment access. Never import this module from a Client
 * Component, and never expose these values through NEXT_PUBLIC_* variables.
 */

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * Groq's OpenAI-compatible API endpoint. The assistant keeps the existing
 * `OPENAI_*` variable names for the `@ai-sdk/openai` adapter, but requests go
 * to Groq by default. `OPENAI_BASE_URL` can override the endpoint.
 */
export const GROQ_OPENAI_BASE_URL = "https://api.groq.com/openai/v1";

/**
 * Default Groq production model, verified against Groq's supported-models and
 * deprecation pages on 2026-12-30. `openai/gpt-oss-20b` is the lower-cost,
 * faster alternative. Override with `OPENAI_MODEL`.
 */
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";

export interface OpenAISettings {
  apiKey: string;
  model: string;
  baseURL: string;
}

export function getOpenAISettings(): OpenAISettings | null {
  const apiKey = read("OPENAI_API_KEY");
  if (!apiKey) return null;
  return {
    apiKey,
    model: read("OPENAI_MODEL") ?? GROQ_DEFAULT_MODEL,
    baseURL: read("OPENAI_BASE_URL") ?? GROQ_OPENAI_BASE_URL,
  };
}

export interface ResendSettings {
  apiKey: string;
  from: string;
  to: string;
}

export function getResendSettings(): ResendSettings | null {
  const apiKey = read("RESEND_API_KEY");
  const from = read("CONTACT_FROM_EMAIL");
  const to = read("CONTACT_TO_EMAIL");
  if (!apiKey || !from || !to) return null;
  return { apiKey, from, to };
}

export interface UpstashSettings {
  url: string;
  token: string;
}

export function getUpstashSettings(): UpstashSettings | null {
  const url = read("UPSTASH_REDIS_REST_URL");
  const token = read("UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) return null;
  return { url, token };
}

export function getGitHubToken(): string | undefined {
  return read("GITHUB_TOKEN");
}

const DEV_CONTACT_SECRET = "dev-only-contact-form-secret-not-for-production";

/**
 * Secret used to sign the contact form timing token. Production deployments
 * must configure CONTACT_FORM_SECRET; local development and tests fall back to
 * a fixed development-only value so the form can be exercised without secrets.
 */
export function getContactFormSecret(): string | null {
  const secret = read("CONTACT_FORM_SECRET");
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") return null;
  return DEV_CONTACT_SECRET;
}
