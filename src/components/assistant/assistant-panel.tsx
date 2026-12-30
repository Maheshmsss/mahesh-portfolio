"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { assistantConfig } from "@/content";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { AssistantMarkdown } from "@/components/assistant/assistant-markdown";
import { BrandMark } from "@/components/brand-mark";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  friendlyChatError,
  messageText,
} from "@/lib/assistant/client-errors";
import { pickFollowUps } from "@/lib/assistant/followups";
import { toChatRequestMessages } from "@/lib/assistant/transport";
import { CHAT_LIMITS } from "@/lib/validation/chat";
import { cn } from "@/lib/utils";

const INITIAL_SUGGESTIONS = assistantConfig.suggestions.slice(0, 4);

function createTransport() {
  return new DefaultChatTransport<UIMessage>({
    api: "/api/chat",
    // Send only plain-text conversation turns. The server derives everything
    // else and validates this body strictly.
    prepareSendMessagesRequest: ({ messages }) => ({
      body: { messages: toChatRequestMessages(messages) },
    }),
  });
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Clipboard unavailable");
}

export function AssistantPanel() {
  const { isOpen, closeAssistant, triggerRef } = useAssistant();
  const reduceMotion = usePrefersReducedMotion();
  const panelRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [transport] = useState(createTransport);

  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    regenerate,
    setMessages,
    clearError,
  } = useChat<UIMessage>({ transport });

  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);

  const isBusy = status === "submitted" || status === "streaming";

  // Focus management, scroll lock, and focus restoration. The trigger is
  // captured by the provider when the assistant opens because the launcher
  // becomes `visibility: hidden` as soon as the panel mounts, which drops its
  // focus before this effect could read `document.activeElement`.
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("assistant-open");
      const frame = window.requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
      return () => {
        window.cancelAnimationFrame(frame);
      };
    }

    document.body.classList.remove("assistant-open");
    const trigger = triggerRef.current;
    triggerRef.current = null;
    if (trigger && document.contains(trigger)) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, [isOpen, triggerRef]);

  useEffect(
    () => () => {
      document.body.classList.remove("assistant-open");
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  // Keep the newest message in view while streaming.
  useEffect(() => {
    if (!isOpen) return;
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, status, error, isOpen]);

  // Auto-size the composer.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const next = Math.min(Math.max(textarea.scrollHeight, 44), 124);
    textarea.style.height = `${next}px`;
  }, [input, isOpen]);

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeAssistant();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.getClientRects().length > 0,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [closeAssistant],
  );

  const submitText = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || isBusy) return;
      if (error) clearError();
      setInput("");
      setCopyFailedId(null);
      void sendMessage({ text });
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [clearError, error, isBusy, sendMessage],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitText(input);
  };

  const handleComposerKeyDown = (
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitText(input);
    }
  };

  const handleClear = () => {
    if (isBusy) stop();
    setMessages([]);
    clearError();
    setInput("");
    setCopiedId(null);
    setCopyFailedId(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleRetry = () => {
    if (isBusy) return;
    clearError();
    void regenerate();
  };

  const handleCopy = async (id: string, text: string) => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    try {
      await writeClipboard(text);
      setCopiedId(id);
      setCopyFailedId(null);
    } catch {
      setCopiedId(null);
      setCopyFailedId(id);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyFailedId(null);
    }, 1800);
  };

  const lastMessage = messages[messages.length - 1];
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  const lastUserText = lastUserMessage ? messageText(lastUserMessage) : "";
  const lastMessageText = lastMessage ? messageText(lastMessage).trim() : "";
  const showTyping =
    isBusy &&
    (!lastMessage ||
      lastMessage.role === "user" ||
      (lastMessage.role === "assistant" && lastMessageText.length === 0));
  const showFollowUps =
    !error &&
    status === "ready" &&
    lastMessage?.role === "assistant" &&
    lastMessageText.length > 0 &&
    lastUserText.length > 0;
  const followUps = showFollowUps
    ? pickFollowUps(`${lastUserText} ${lastMessageText}`)
    : [];
  const liveStatus = error
    ? "Assistant response failed"
    : showTyping
      ? "Assistant is checking verified portfolio information"
      : status === "streaming"
        ? "Assistant is responding"
        : status === "ready" && messages.length > 0
          ? "Assistant response complete"
          : "";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="assistant-layer"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
        >
          <button
            type="button"
            className="assistant-backdrop"
            aria-label="Close assistant"
            tabIndex={-1}
            onClick={closeAssistant}
          />
          <motion.section
            ref={panelRef}
            id="assistant-panel"
            className="assistant-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-title"
            aria-describedby="assistant-description"
            onKeyDown={handleKeyDown}
            initial={
              reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{
              duration: reduceMotion ? 0 : 0.26,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {/* A plain div, not <header>: inside a role="dialog" container a
                <header> is exposed as a second banner landmark. */}
            <div className="assistant-header">
              <div className="assistant-identity">
                <BrandMark size={36} />
                <div>
                  <h2 id="assistant-title">{assistantConfig.name}</h2>
                  <p id="assistant-description">
                    <span className="status-dot" aria-hidden="true" />
                    {assistantConfig.description}
                  </p>
                </div>
              </div>
              <div className="assistant-header-actions">
                {messages.length > 0 && (
                  <button
                    type="button"
                    className="assistant-text-btn"
                    onClick={handleClear}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  className="icon-button"
                  onClick={closeAssistant}
                  aria-label="Close assistant"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="assistant-body" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="assistant-empty">
                  <span className="assistant-trust-badge">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Verified portfolio data only
                  </span>
                  <p className="assistant-intro">{assistantConfig.intro}</p>
                  <div className="assistant-suggestions">
                    <p className="assistant-suggest-label">Try asking</p>
                    <div className="assistant-suggestion-list">
                      {INITIAL_SUGGESTIONS.map((question) => (
                        <button
                          key={question}
                          type="button"
                          className="suggestion-chip"
                          onClick={() => submitText(question)}
                        >
                          <span>{question}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="assistant-messages">
                  {messages.map((message, index) => {
                    const text = messageText(message);
                    const isLast = index === messages.length - 1;

                    if (message.role === "user") {
                      return (
                        <div
                          key={message.id}
                          className="chat-row chat-row--user"
                        >
                          <div className="chat-bubble chat-bubble--user">
                            <span className="sr-only">You asked: </span>
                            {text}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={message.id}
                        className="chat-row chat-row--assistant"
                      >
                        <div className="chat-avatar" aria-hidden="true">
                          <BrandMark size={28} />
                        </div>
                        <div className="chat-assistant-content">
                          <div className="chat-bubble chat-bubble--assistant chat-markdown">
                            <span className="sr-only">Assistant answered: </span>
                            <AssistantMarkdown text={text} />
                            {status === "streaming" &&
                              isLast &&
                              text.length > 0 && (
                                <span className="chat-caret" aria-hidden="true" />
                              )}
                          </div>
                          {text.trim().length > 0 && status !== "streaming" && (
                            <div className="chat-message-actions">
                              <button
                                type="button"
                                className="chat-copy-btn"
                                onClick={() => void handleCopy(message.id, text)}
                                aria-label={
                                  copiedId === message.id
                                    ? "Answer copied"
                                    : "Copy answer"
                                }
                              >
                                {copiedId === message.id ? (
                                  <>
                                    <Check size={13} aria-hidden="true" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy size={13} aria-hidden="true" />
                                    Copy
                                  </>
                                )}
                              </button>
                              {copyFailedId === message.id && (
                                <span className="chat-copy-failed" role="status">
                                  Copy failed — select the text instead.
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {showTyping && (
                    <div className="chat-row chat-row--assistant">
                      <div className="chat-avatar" aria-hidden="true">
                        <BrandMark size={28} />
                      </div>
                      <div
                        className="typing-indicator"
                        role="status"
                        aria-label="Assistant is checking verified portfolio information"
                      >
                        <span className="typing-dots" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                        <em>Checking verified portfolio context…</em>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="assistant-error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <div>
                    <p>{friendlyChatError(error)}</p>
                    <button
                      type="button"
                      className="assistant-retry-btn"
                      onClick={handleRetry}
                      disabled={isBusy}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                </div>
              )}

              {showFollowUps && followUps.length > 0 && (
                <div
                  className="assistant-followups"
                  aria-label="Suggested follow-up questions"
                >
                  <p className="assistant-suggest-label">Follow up</p>
                  <div className="assistant-followup-list">
                    {followUps.map((question) => (
                      <button
                        key={question}
                        type="button"
                        className="suggestion-chip suggestion-chip--compact"
                        onClick={() => submitText(question)}
                      >
                        <span>{question}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form className="assistant-composer" onSubmit={handleSubmit}>
              <div className="assistant-input-row">
                <label htmlFor="assistant-input" className="sr-only">
                  Ask about Mahesh&apos;s work
                </label>
                <textarea
                  id="assistant-input"
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Ask about projects, RAG, agents, or role fit…"
                  maxLength={CHAT_LIMITS.maxInputChars}
                  autoComplete="off"
                  aria-describedby="assistant-hint"
                />
                {isBusy ? (
                  <button
                    type="button"
                    className="assistant-send assistant-send--stop"
                    onClick={() => stop()}
                    aria-label="Stop generating"
                    title="Stop generating"
                  >
                    <Square size={13} fill="currentColor" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="assistant-send"
                    disabled={input.trim().length === 0}
                    aria-label="Send message"
                    title="Send message"
                  >
                    <ArrowUp size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p id="assistant-hint" className="assistant-hint">
                Enter to send · Shift + Enter for a new line. Answers use
                verified portfolio data only.
              </p>
            </form>

            <span className={cn("sr-only")} role="status" aria-live="polite">
              {liveStatus}
            </span>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
