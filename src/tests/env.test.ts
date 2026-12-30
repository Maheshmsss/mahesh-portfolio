// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { register } from "@/instrumentation";
import {
  getOpenAISettings,
  GROQ_DEFAULT_MODEL,
  GROQ_OPENAI_BASE_URL,
} from "@/lib/env";

describe("AI provider environment settings", () => {
  beforeEach(() => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("OPENAI_MODEL", "");
    vi.stubEnv("OPENAI_BASE_URL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("points at Groq's OpenAI-compatible API with a supported GPT-OSS model", () => {
    expect(GROQ_OPENAI_BASE_URL).toBe("https://api.groq.com/openai/v1");
    expect(GROQ_DEFAULT_MODEL).toBe("openai/gpt-oss-120b");
  });

  it("returns null when OPENAI_API_KEY is missing or blank", () => {
    expect(getOpenAISettings()).toBeNull();
    vi.stubEnv("OPENAI_API_KEY", "   ");
    expect(getOpenAISettings()).toBeNull();
  });

  it("defaults OPENAI_BASE_URL and OPENAI_MODEL to the Groq settings when blank", () => {
    vi.stubEnv("OPENAI_API_KEY", "gsk-test-key");
    expect(getOpenAISettings()).toEqual({
      apiKey: "gsk-test-key",
      model: "openai/gpt-oss-120b",
      baseURL: "https://api.groq.com/openai/v1",
    });
  });

  it("trims whitespace and honors explicit model and base URL overrides", () => {
    vi.stubEnv("OPENAI_API_KEY", "  gsk-test-key  ");
    vi.stubEnv("OPENAI_MODEL", "  openai/gpt-oss-20b  ");
    vi.stubEnv("OPENAI_BASE_URL", "  https://api.groq.com/openai/v1  ");
    expect(getOpenAISettings()).toEqual({
      apiKey: "gsk-test-key",
      model: "openai/gpt-oss-20b",
      baseURL: "https://api.groq.com/openai/v1",
    });
  });
});

describe("instrumentation startup normalization", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("deletes a blank OPENAI_BASE_URL so it behaves like an unset variable", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("OPENAI_BASE_URL", "   ");
    await register();
    expect(process.env.OPENAI_BASE_URL).toBeUndefined();
  });

  it("keeps a non-empty OPENAI_BASE_URL so a malformed URL fails visibly", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("OPENAI_BASE_URL", "not-a-url");
    await register();
    expect(process.env.OPENAI_BASE_URL).toBe("not-a-url");
  });

  it("leaves the environment alone outside the Node.js runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    vi.stubEnv("OPENAI_BASE_URL", "");
    await register();
    expect(process.env.OPENAI_BASE_URL).toBe("");
  });
});
