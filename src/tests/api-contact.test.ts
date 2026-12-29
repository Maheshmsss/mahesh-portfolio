// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const resend = vi.hoisted(() => ({
  send: vi.fn(),
  constructorSpy: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: resend.send };
    constructor(apiKey: string) {
      resend.constructorSpy(apiKey);
    }
  },
}));

import { GET as getContactToken } from "@/app/api/contact/token/route";
import { GET as contactGet, POST as contactPost } from "@/app/api/contact/route";
import { resetMemoryRateLimitsForTests } from "@/lib/api/rate-limit";
import { createFormToken, FORM_TOKEN_MAX_AGE_MS } from "@/lib/security/form-token";

const ORIGIN = "https://portfolio.test";
let ipCounter = 0;

function nextIp(): string {
  ipCounter += 1;
  return `203.0.113.${ipCounter % 250}`;
}

function freshToken(): string {
  return createFormToken(Date.now() - 4000)!;
}

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Asha Rao",
    email: "asha@example.com",
    company: "Acme AI",
    message: "I would like to discuss the AI Engineer role with Mahesh.",
    website: "",
    formToken: freshToken(),
    ...overrides,
  };
}

function contactRequest(
  body: unknown,
  options: { ip?: string; origin?: string | null; headers?: Record<string, string> } = {},
): Request {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-forwarded-for": options.ip ?? nextIp(),
    ...options.headers,
  };
  if (options.origin !== null) headers.Origin = options.origin ?? ORIGIN;

  return new Request(`${ORIGIN}/api/contact`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("contact token endpoint", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("issues a signed timing token with no-store caching", async () => {
    vi.stubEnv("CONTACT_FORM_SECRET", "test-contact-form-secret-0123456789");
    const response = getContactToken();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();
    expect(payload.ok).toBe(true);
    expect(typeof payload.token).toBe("string");
    expect(payload.maxAgeMs).toBe(FORM_TOKEN_MAX_AGE_MS);
  });

  it("returns an honest 503 in production when the signing secret is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CONTACT_FORM_SECRET", "");
    const response = getContactToken();
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("contact_not_configured");
  });
});

describe("contact endpoint", () => {
  beforeEach(() => {
    resetMemoryRateLimitsForTests();
    resend.send.mockReset();
    resend.constructorSpy.mockReset();
    vi.stubEnv("CONTACT_FORM_SECRET", "test-contact-form-secret-0123456789");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("CONTACT_FROM_EMAIL", "");
    vi.stubEnv("CONTACT_TO_EMAIL", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  function configureEmail() {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("CONTACT_FROM_EMAIL", "Portfolio <portfolio@example.com>");
    vi.stubEnv("CONTACT_TO_EMAIL", "mahesh@example.com");
  }

  it("rejects non-POST methods", async () => {
    const response = contactGet();
    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("POST");
  });

  it("blocks requests from another origin before doing any work", async () => {
    const response = await contactPost(
      contactRequest(validPayload(), { origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("origin_not_allowed");
    expect(resend.send).not.toHaveBeenCalled();
  });

  it("rejects non-JSON content types and oversized bodies", async () => {
    const plain = new Request(`${ORIGIN}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "text/plain", Origin: ORIGIN, "x-forwarded-for": nextIp() },
      body: "{}",
    });
    expect((await contactPost(plain)).status).toBe(415);

    const oversized = await contactPost(
      contactRequest({ ...validPayload(), padding: "x".repeat(20_000) }),
    );
    expect(oversized.status).toBe(413);
    expect((await oversized.json()).code).toBe("payload_too_large");
  });

  it("returns field errors for invalid submissions", async () => {
    const response = await contactPost(
      contactRequest(
        validPayload({ name: "A", email: "nope", message: "short" }),
      ),
    );
    expect(response.status).toBe(422);
    const payload = await response.json();
    expect(payload.code).toBe("validation_error");
    expect(payload.fields.name).toMatch(/enter your name/i);
    expect(payload.fields.email).toMatch(/valid email/i);
    expect(payload.fields.message).toMatch(/at least 20 characters/i);
  });

  it("rejects unknown fields", async () => {
    const response = await contactPost(
      contactRequest(validPayload({ isAdmin: true })),
    );
    expect(response.status).toBe(422);
  });

  it("rejects a missing form token via validation", async () => {
    const response = await contactPost(
      contactRequest(validPayload({ formToken: undefined })),
    );
    expect(response.status).toBe(422);
    expect((await response.json()).code).toBe("validation_error");
  });

  it("accepts honeypot submissions silently without sending email", async () => {
    configureEmail();
    const response = await contactPost(
      contactRequest(validPayload({ website: "https://spam.example" })),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(resend.send).not.toHaveBeenCalled();
  });

  it("rejects too-fast, expired, and tampered form tokens", async () => {
    const fast = await contactPost(
      contactRequest(validPayload({ formToken: createFormToken() })),
    );
    expect(fast.status).toBe(400);
    expect((await fast.json()).code).toBe("form_too_fast");

    const expired = await contactPost(
      contactRequest(
        validPayload({
          formToken: createFormToken(Date.now() - FORM_TOKEN_MAX_AGE_MS - 5000),
        }),
      ),
    );
    expect(expired.status).toBe(400);
    expect((await expired.json()).code).toBe("form_expired");

    const tampered = await contactPost(
      contactRequest(validPayload({ formToken: "dGFtcGVyZWQ.bad-signature" })),
    );
    expect(tampered.status).toBe(400);
    expect((await tampered.json()).code).toBe("invalid_form_token");
  });

  it("returns an honest 503 when email delivery is not configured", async () => {
    const response = await contactPost(contactRequest(validPayload()));
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("email_not_configured");
    expect(resend.send).not.toHaveBeenCalled();
  });

  it("returns 502 when the email provider rejects the message", async () => {
    configureEmail();
    resend.send.mockResolvedValue({ data: null, error: { name: "provider_error" } });
    const response = await contactPost(contactRequest(validPayload()));
    expect(response.status).toBe(502);
    expect((await response.json()).code).toBe("email_send_failed");
  });

  it("delivers a valid message through Resend and returns rate-limit headers", async () => {
    configureEmail();
    resend.send.mockResolvedValue({ data: { id: "email_123" }, error: null });
    const ip = nextIp();

    const response = await contactPost(contactRequest(validPayload(), { ip }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-RateLimit-Limit")).toBe("3");
    expect(response.headers.get("X-RateLimit-Remaining")).toBe("2");

    expect(resend.constructorSpy).toHaveBeenCalledWith("re_test_key");
    expect(resend.send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Portfolio <portfolio@example.com>",
        to: ["mahesh@example.com"],
        replyTo: "asha@example.com",
        subject: "Portfolio inquiry from Asha Rao",
      }),
    );
  });

  it("rate limits after three messages from the same visitor", async () => {
    configureEmail();
    resend.send.mockResolvedValue({ data: { id: "email_123" }, error: null });
    const ip = nextIp();

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await contactPost(contactRequest(validPayload(), { ip }));
      expect(response.status).toBe(200);
    }

    const blocked = await contactPost(contactRequest(validPayload(), { ip }));
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).code).toBe("rate_limited");
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    expect(resend.send).toHaveBeenCalledTimes(3);
  });
});
