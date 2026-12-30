// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as chatPost } from "@/app/api/chat/route";
import { resetMemoryRateLimitsForTests } from "@/lib/api/rate-limit";

const ORIGIN = "https://portfolio.test";
let ipCounter = 100;

function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter % 250}`;
}

function groqStream(): string {
  const chunk = (payload: Record<string, unknown>) =>
    `data: ${JSON.stringify(payload)}\n\n`;
  const base = {
    id: "chatcmpl-test",
    object: "chat.completion.chunk",
    created: 1_767_139_200,
    model: "openai/gpt-oss-120b",
  };
  return [
    chunk({
      ...base,
      choices: [
        {
          index: 0,
          delta: {
            role: "assistant",
            reasoning: "The context names the flagship project.",
          },
          finish_reason: null,
        },
      ],
    }),
    chunk({
      ...base,
      choices: [
        {
          index: 0,
          delta: { content: "The flagship project is " },
          finish_reason: null,
        },
      ],
    }),
    chunk({
      ...base,
      choices: [
        {
          index: 0,
          delta: { content: "Customer Support Resolution Agent." },
          finish_reason: null,
        },
      ],
    }),
    chunk({
      ...base,
      choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
      usage: { prompt_tokens: 12, completion_tokens: 18, total_tokens: 30 },
    }),
    "data: [DONE]\n\n",
  ].join("");
}

async function readAll(response: Response): Promise<string> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let output = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    output += decoder.decode(value, { stream: true });
  }
  return output;
}

describe("chat route with the real AI SDK provider adapter", () => {
  beforeEach(() => {
    resetMemoryRateLimitsForTests();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("OPENAI_API_KEY", "gsk-test-key");
    vi.stubEnv("OPENAI_MODEL", "");
    vi.stubEnv("OPENAI_BASE_URL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts a streaming Chat Completions request to Groq and relays only the answer text", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(groqStream(), {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await chatPost(
      new Request(`${ORIGIN}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: ORIGIN,
          "x-forwarded-for": nextIp(),
        },
        body: JSON.stringify({
          messages: [
            {
              id: "u1",
              role: "user",
              parts: [{ type: "text", text: "What is the flagship project?" }],
            },
          ],
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    const body = await readAll(response);
    expect(body).toContain("The flagship project is ");
    expect(body).toContain("Customer Support Resolution Agent.");
    expect(body).not.toContain("gsk-test-key");
    expect(body).not.toContain("The context names the flagship project.");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init?.method).toBe("POST");
    const headers = new Headers(init?.headers);
    expect(headers.get("authorization")).toBe("Bearer gsk-test-key");
    expect(headers.get("content-type")).toBe("application/json");

    const payload = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(payload.model).toBe("openai/gpt-oss-120b");
    expect(payload.stream).toBe(true);
    expect(payload.temperature).toBe(0.2);
    expect(payload.max_completion_tokens).toBe(700);
    expect(payload.max_tokens).toBeUndefined();
    expect(payload.reasoning_effort).toBe("low");
    expect(payload.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ role: "system" }),
        expect.objectContaining({ role: "user" }),
      ]),
    );
    expect(JSON.stringify(payload)).not.toContain("gsk-test-key");
  });

  it("surfaces a friendly stream error when Groq rejects the request", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          error: {
            message: "Invalid API Key",
            type: "invalid_request_error",
          },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await chatPost(
      new Request(`${ORIGIN}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: ORIGIN,
          "x-forwarded-for": nextIp(),
        },
        body: JSON.stringify({
          messages: [
            {
              id: "u1",
              role: "user",
              parts: [{ type: "text", text: "What is the flagship project?" }],
            },
          ],
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    const body = await readAll(response);
    expect(body).toContain(
      "The assistant ran into a problem while answering. Please try again.",
    );
    expect(body).not.toContain("gsk-test-key");
    expect(body).not.toContain("Invalid API Key");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      consoleError.mock.calls.some((call) => String(call[0]).includes("[chat]")),
    ).toBe(true);
  });
});
