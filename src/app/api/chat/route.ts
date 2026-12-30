import { createOpenAI } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";
import {
  isAllowedOrigin,
  jsonError,
  methodNotAllowed,
  readJsonBody,
} from "@/lib/api/http";
import {
  checkRateLimit,
  getClientIp,
  hashIdentifier,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";
import { ASSISTANT_SYSTEM_PROMPT } from "@/lib/assistant/prompt";
import {
  PROMPT_INJECTION_REFUSAL,
  screenPromptInjection,
} from "@/lib/assistant/safety";
import { getOpenAISettings } from "@/lib/env";
import {
  CHAT_LIMITS,
  chatRequestSchema,
  messageText,
  selectRecentMessages,
} from "@/lib/validation/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Long "compare everything" questions regularly take 5–10 s and can exceed 30 s
// when Groq queues the request. 60 s stays within common serverless limits while
// giving the stream room to finish instead of being cut off mid-answer.
export const maxDuration = 60;

// Groq's GPT-OSS models are reasoning models. A low reasoning effort keeps
// latency and token use small for short, grounded portfolio answers while
// leaving most of the 700-token budget for the visible response. Other model
// IDs are sent without this option because Groq rejects unsupported values.
const GROQ_REASONING_MODELS = /^openai\/gpt-oss-(?:20b|120b)$/i;

function streamRefusal(text: string, headers: HeadersInit): Response {
  const stream = createUIMessageStream({
    execute({ writer }) {
      const textId = "policy-refusal";
      writer.write({ type: "start" });
      writer.write({ type: "text-start", id: textId });
      writer.write({ type: "text-delta", id: textId, delta: text });
      writer.write({ type: "text-end", id: textId });
      writer.write({ type: "finish", finishReason: "stop" });
    },
    onError: () => "The assistant could not complete that request.",
  });

  return createUIMessageStreamResponse({
    stream,
    headers: {
      ...headers,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return jsonError(
      "This request did not come from the portfolio site.",
      403,
      "origin_not_allowed",
    );
  }

  const limited = await checkRateLimit(
    "chat",
    hashIdentifier(getClientIp(request)),
  );
  const limitHeaders = rateLimitHeaders(limited);
  if (!limited.success) {
    if (limited.unavailable) {
      return jsonError(
        "The assistant is temporarily unavailable. Please try again shortly.",
        503,
        "rate_limit_unavailable",
        { headers: limitHeaders },
      );
    }
    return jsonError(
      "You've reached the assistant's message limit for now. Please try again in a few minutes.",
      429,
      "rate_limited",
      { headers: limitHeaders },
    );
  }

  const body = await readJsonBody(request, CHAT_LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;

  const parsed = chatRequestSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      "That message couldn't be processed. Please shorten it and try again.",
      400,
      "invalid_request",
      { headers: limitHeaders },
    );
  }

  const messages = parsed.data.messages;
  const latest = messages[messages.length - 1];
  if (latest.role !== "user") {
    return jsonError(
      "The latest message must be a question from the visitor.",
      400,
      "invalid_request",
      { headers: limitHeaders },
    );
  }

  // Screen every user-authored turn so an earlier injection attempt cannot be
  // smuggled in as conversation history. A deterministic refusal is streamed
  // in the same UI-message protocol without calling the model provider.
  const userAuthoredText = messages
    .filter((message) => message.role === "user")
    .map((message) => messageText(message))
    .join("\n");

  if (screenPromptInjection(userAuthoredText).blocked) {
    return streamRefusal(PROMPT_INJECTION_REFUSAL, limitHeaders);
  }

  const selected = selectRecentMessages(messages);
  if (!selected) {
    return jsonError(
      "That message couldn't be processed. Please start a new question.",
      400,
      "invalid_request",
      { headers: limitHeaders },
    );
  }

  const settings = getOpenAISettings();
  if (!settings) {
    console.error("[chat] OPENAI_API_KEY is not configured.");
    return jsonError(
      "The assistant isn't connected to an AI provider yet. Add OPENAI_API_KEY on the server to enable live answers.",
      503,
      "chat_not_configured",
      { headers: limitHeaders },
    );
  }

  try {
    const openai = createOpenAI({
      apiKey: settings.apiKey,
      baseURL: settings.baseURL,
    });
    const reasoningEffort: "low" | undefined = GROQ_REASONING_MODELS.test(
      settings.model,
    )
      ? "low"
      : undefined;

    const result = streamText({
      model: openai.chat(settings.model),
      instructions: ASSISTANT_SYSTEM_PROMPT,
      messages: await convertToModelMessages(selected),
      temperature: 0.2,
      providerOptions: {
        openai: {
          // Groq recommends `max_completion_tokens` over the deprecated
          // `max_tokens` parameter for Chat Completions requests.
          maxCompletionTokens: 700,
          ...(reasoningEffort ? { reasoningEffort } : {}),
        },
      },
      abortSignal: request.signal,
    });

    const stream = toUIMessageStream({
      stream: result.stream,
      onError: (error) => {
        console.error(
          "[chat] Stream failed:",
          error instanceof Error ? error.name : "unknown error",
        );
        return "The assistant ran into a problem while answering. Please try again.";
      },
    });

    return createUIMessageStreamResponse({
      stream,
      headers: {
        ...limitHeaders,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error(
      "[chat] Request failed before streaming:",
      error instanceof Error ? error.name : "unknown error",
    );
    return jsonError(
      "The assistant is temporarily unavailable. Please try again shortly.",
      502,
      "chat_failed",
      { headers: limitHeaders },
    );
  }
}

export function GET() {
  return methodNotAllowed("POST");
}
