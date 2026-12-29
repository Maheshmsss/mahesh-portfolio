// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  isAllowedOrigin,
  jsonError,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from "@/lib/api/http";

function jsonRequest(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("JSON response helpers", () => {
  it("marks responses as non-cacheable", async () => {
    const response = jsonResponse({ ok: true }, { headers: { "X-Test": "1" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Test")).toBe("1");
    expect(await response.json()).toEqual({ ok: true });
  });

  it("builds structured error bodies with optional fields", async () => {
    const response = jsonError("Bad input", 422, "validation_error", {
      fields: { email: "Invalid" },
    });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      ok: false,
      error: "Bad input",
      code: "validation_error",
      fields: { email: "Invalid" },
    });
  });

  it("returns a 405 with an Allow header", async () => {
    const response = methodNotAllowed("POST");
    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("POST");
    expect((await response.json()).code).toBe("method_not_allowed");
  });
});

describe("origin validation", () => {
  const origin = (value: string, headers: Record<string, string> = {}) =>
    new Request("https://portfolio.example/api/chat", {
      method: "POST",
      headers: { Origin: value, ...headers },
    });

  it("accepts same-origin requests", () => {
    expect(isAllowedOrigin(origin("https://portfolio.example"), "production")).toBe(true);
  });

  it("rejects cross-site and malformed origins", () => {
    expect(isAllowedOrigin(origin("https://evil.example"), "production")).toBe(false);
    expect(isAllowedOrigin(origin("null"), "production")).toBe(false);
    expect(isAllowedOrigin(origin("not a url"), "production")).toBe(false);
    expect(isAllowedOrigin(origin("javascript:alert(1)"), "production")).toBe(false);
  });

  it("rejects missing Origin in production but allows it in development", () => {
    const noOrigin = new Request("https://portfolio.example/api/chat", { method: "POST" });
    expect(isAllowedOrigin(noOrigin, "production")).toBe(false);
    expect(isAllowedOrigin(noOrigin, "development")).toBe(true);
  });

  it("accepts the forwarded production host and configured site URL", () => {
    expect(
      isAllowedOrigin(
        origin("https://mahesh.example", { "x-forwarded-host": "mahesh.example" }),
        "production",
      ),
    ).toBe(true);

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.mahesh.example");
    expect(
      isAllowedOrigin(origin("https://www.mahesh.example"), "production"),
    ).toBe(true);
    expect(isAllowedOrigin(origin("https://mahesh.example"), "production")).toBe(false);
  });

  it("does not trust an unrelated forwarded host", () => {
    expect(
      isAllowedOrigin(
        origin("https://evil.example", { "x-forwarded-host": "portfolio.example, evil.example" }),
        "production",
      ),
    ).toBe(false);
  });
});

describe("readJsonBody", () => {
  it("parses valid JSON under the limit", async () => {
    const result = await readJsonBody(jsonRequest("https://x.test/", { hello: "world" }), 1024);
    expect(result).toEqual({ ok: true, data: { hello: "world" } });
  });

  it("requires an application/json content type", async () => {
    const request = new Request("https://x.test/", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "{}",
    });
    const result = await readJsonBody(request, 1024);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(415);
    expect((await result.response.json()).code).toBe("unsupported_media_type");
  });

  it("rejects bodies with a declared length above the limit", async () => {
    const request = jsonRequest("https://x.test/", { a: "b" }, { "Content-Length": "99999" });
    const result = await readJsonBody(request, 1024);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(413);
    expect((await result.response.json()).code).toBe("payload_too_large");
  });

  it("rejects actual bodies above the byte limit even without a declared length", async () => {
    const large = JSON.stringify({ text: "é".repeat(700) });
    const request = jsonRequest("https://x.test/", large);
    const result = await readJsonBody(request, 1000);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(413);
  });

  it("rejects empty and malformed JSON bodies", async () => {
    const empty = await readJsonBody(jsonRequest("https://x.test/", "   "), 1024);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.response.status).toBe(400);

    const malformed = await readJsonBody(jsonRequest("https://x.test/", "{not json"), 1024);
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.response.status).toBe(400);
      expect((await malformed.response.json()).code).toBe("invalid_json");
    }
  });
});
