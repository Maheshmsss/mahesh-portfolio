// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  createFormToken,
  FORM_TOKEN_MAX_AGE_MS,
  FORM_TOKEN_MIN_AGE_MS,
  verifyFormToken,
} from "@/lib/security/form-token";

const TEST_SECRET = "test-contact-form-secret-0123456789";

function withSecret() {
  vi.stubEnv("CONTACT_FORM_SECRET", TEST_SECRET);
}

describe("contact form timing token", () => {
  it("creates a signed token that verifies after the minimum delay", () => {
    withSecret();
    const issuedAt = 1_800_000_000_000;
    const token = createFormToken(issuedAt);
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

    expect(verifyFormToken(token!, issuedAt + FORM_TOKEN_MIN_AGE_MS)).toEqual({ ok: true });
    expect(verifyFormToken(token!, issuedAt + FORM_TOKEN_MAX_AGE_MS)).toEqual({ ok: true });
  });

  it("rejects submissions that are too fast", () => {
    withSecret();
    const issuedAt = 1_800_000_000_000;
    const token = createFormToken(issuedAt)!;
    expect(verifyFormToken(token, issuedAt + FORM_TOKEN_MIN_AGE_MS - 1)).toEqual({
      ok: false,
      reason: "too_fast",
    });
  });

  it("rejects expired tokens and timestamps from the future", () => {
    withSecret();
    const issuedAt = 1_800_000_000_000;
    const token = createFormToken(issuedAt)!;
    expect(verifyFormToken(token, issuedAt + FORM_TOKEN_MAX_AGE_MS + 1)).toEqual({
      ok: false,
      reason: "expired",
    });
    expect(verifyFormToken(token, issuedAt - 1000)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("rejects tampered payloads and signatures", () => {
    withSecret();
    const issuedAt = 1_800_000_000_000;
    const token = createFormToken(issuedAt)!;
    const [encoded, signature] = token.split(".");

    const forgedPayload = Buffer.from(
      JSON.stringify({ t: issuedAt - 60_000, n: "forged" }),
      "utf8",
    ).toString("base64url");
    expect(verifyFormToken(`${forgedPayload}.${signature}`, issuedAt)).toEqual({
      ok: false,
      reason: "invalid",
    });

    const tamperedSignature = `${signature.slice(0, -2)}${signature.endsWith("AA") ? "BB" : "AA"}`;
    expect(verifyFormToken(`${encoded}.${tamperedSignature}`, issuedAt)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("rejects malformed tokens and tokens signed with another secret", () => {
    withSecret();
    const issuedAt = 1_800_000_000_000;
    const token = createFormToken(issuedAt)!;

    expect(verifyFormToken("", issuedAt)).toEqual({ ok: false, reason: "invalid" });
    expect(verifyFormToken("no-dot", issuedAt)).toEqual({ ok: false, reason: "invalid" });
    expect(verifyFormToken(".", issuedAt)).toEqual({ ok: false, reason: "invalid" });
    expect(verifyFormToken("a.b.c", issuedAt)).toEqual({ ok: false, reason: "invalid" });

    vi.stubEnv("CONTACT_FORM_SECRET", "a-completely-different-secret-value");
    expect(verifyFormToken(token, issuedAt + 5000)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("uses a development fallback outside production", () => {
    vi.stubEnv("CONTACT_FORM_SECRET", "");
    expect(createFormToken(1000)).not.toBeNull();
  });

  it("fails closed in production when the secret is missing or too short", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CONTACT_FORM_SECRET", "");
    expect(createFormToken(1000)).toBeNull();
    expect(verifyFormToken("anything.here", 1000)).toEqual({
      ok: false,
      reason: "invalid",
    });

    vi.stubEnv("CONTACT_FORM_SECRET", "too-short");
    expect(createFormToken(1000)).toBeNull();
  });
});
