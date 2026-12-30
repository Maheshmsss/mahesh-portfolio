import { z } from "zod";
import type { UIMessage } from "ai";

export const CHAT_LIMITS = {
  maxInputChars: 1500,
  maxAssistantTextChars: 6000,
  maxMessagesInRequest: 24,
  maxContextMessages: 12,
  maxTotalContextChars: 9000,
  maxPartsPerMessage: 6,
  maxBodyBytes: 32_000,
} as const;

const textPartSchema = z.object({
  type: z.literal("text"),
  state: z.enum(["streaming", "done"]).optional(),
});

/**
 * Only plain-text user/assistant messages are accepted from the browser.
 * System messages, tool calls, files, and unknown roles are rejected by the
 * schema, so client input cannot add server instructions or invoke tools.
 *
 * Visitor input is capped at 1500 characters per part. Assistant turns carry
 * the model's previous answer back as history, which can legitimately exceed
 * that, so they get a separate (still bounded) limit; the recent-context window
 * applies its own total-character budget before anything reaches the provider.
 */
const userMessageSchema = z.object({
  id: z.string().min(1).max(80),
  role: z.literal("user"),
  parts: z
    .array(
      textPartSchema.extend({
        text: z.string().min(1).max(CHAT_LIMITS.maxInputChars),
      }),
    )
    .min(1)
    .max(CHAT_LIMITS.maxPartsPerMessage),
});

const assistantMessageSchema = z.object({
  id: z.string().min(1).max(80),
  role: z.literal("assistant"),
  parts: z
    .array(
      textPartSchema.extend({
        text: z.string().min(1).max(CHAT_LIMITS.maxAssistantTextChars),
      }),
    )
    .min(1)
    .max(CHAT_LIMITS.maxPartsPerMessage),
});

const uiMessageSchema = z.discriminatedUnion("role", [
  userMessageSchema,
  assistantMessageSchema,
]);

export const chatRequestSchema = z
  .object({
    messages: z
      .array(uiMessageSchema)
      .min(1)
      .max(CHAT_LIMITS.maxMessagesInRequest),
  })
  .strict();

export type ChatRequestData = z.output<typeof chatRequestSchema>;
export type ChatUiMessage = z.output<typeof uiMessageSchema>;

export function messageText(message: Pick<ChatUiMessage, "parts">): string {
  return message.parts.map((part) => part.text).join("\n");
}

/**
 * Keeps the most recent conversation window within count and character
 * budgets, starting at a user turn and always preserving the latest user
 * message. Returns null when the payload has no usable user turn.
 */
export function selectRecentMessages(
  messages: ChatUiMessage[],
  options: {
    maxMessages?: number;
    maxTotalChars?: number;
  } = {},
): UIMessage[] | null {
  const maxMessages = options.maxMessages ?? CHAT_LIMITS.maxContextMessages;
  const maxTotalChars = options.maxTotalChars ?? CHAT_LIMITS.maxTotalContextChars;

  const windowed = messages.slice(-maxMessages);
  const selected: ChatUiMessage[] = [];
  let totalChars = 0;

  for (let index = windowed.length - 1; index >= 0; index -= 1) {
    const message = windowed[index];
    const length = messageText(message).length;
    const isLatest = index === windowed.length - 1;
    if (!isLatest && totalChars + length > maxTotalChars) break;
    selected.unshift(message);
    totalChars += length;
  }

  while (selected.length > 0 && selected[0].role !== "user") {
    selected.shift();
  }

  if (selected.length === 0 || selected[selected.length - 1].role !== "user") {
    return null;
  }

  return selected.map((message) => ({
    id: message.id,
    role: message.role,
    parts: message.parts.map((part) => ({
      type: "text" as const,
      text: part.text,
      state: "done" as const,
    })),
  }));
}
