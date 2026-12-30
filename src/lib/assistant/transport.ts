export interface ChatRequestMessage {
  id: string;
  role: "user" | "assistant";
  parts: Array<{ type: "text"; text: string }>;
}

interface ChatRequestSourceMessage {
  id: string;
  role: string;
  parts: ReadonlyArray<{ type: string; text?: string }>;
}

/**
 * Narrows the AI SDK's UI messages to the plain-text shape accepted by
 * `/api/chat`.
 *
 * `useChat` stores protocol parts such as `step-start` alongside answer text.
 * Sending those back on the next turn makes the server's strict schema reject
 * the request, so the transport strips everything except text parts and drops
 * empty assistant shells (for example after an immediate stop).
 */
export function toChatRequestMessages(
  messages: readonly ChatRequestSourceMessage[],
): ChatRequestMessage[] {
  const result: ChatRequestMessage[] = [];

  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") continue;

    const parts: ChatRequestMessage["parts"] = [];
    for (const part of message.parts) {
      if (part.type === "text" && typeof part.text === "string") {
        parts.push({ type: "text", text: part.text });
      }
    }
    if (parts.length === 0) continue;

    result.push({ id: message.id, role: message.role, parts });
  }

  return result;
}
