import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface TestMessage {
  id: string;
  role: "user" | "assistant";
  parts: Array<{ type: "text"; text: string; state?: "done" | "streaming" }>;
}

type ChatStatus = "ready" | "submitted" | "streaming" | "error";

const chatMock = vi.hoisted(() => ({
  state: {
    messages: [] as TestMessage[],
    sendMessage: vi.fn(),
    status: "ready" as ChatStatus,
    stop: vi.fn(),
    error: undefined as Error | undefined,
    regenerate: vi.fn(),
    setMessages: vi.fn(),
    clearError: vi.fn(),
  },
}));

const motionFlags = vi.hoisted(() => ({ reduceMotion: true }));

vi.mock("@ai-sdk/react", () => ({
  useChat: () => chatMock.state,
}));

vi.mock("@/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => motionFlags.reduceMotion,
}));

import { AssistantProvider } from "@/components/assistant/assistant-provider";
// Warm the lazily imported panel during file collection so a cold transform in
// a busy worker does not eat into the first test's timeout.
import "@/components/assistant/assistant-panel";
import { assistantConfig } from "@/content";

function userMessage(id: string, text: string): TestMessage {
  return { id, role: "user", parts: [{ type: "text", text }] };
}

function assistantMessage(id: string, text: string): TestMessage {
  return { id, role: "assistant", parts: [{ type: "text", text, state: "done" }] };
}

function resetChat(overrides: Partial<typeof chatMock.state> = {}) {
  chatMock.state.messages = [];
  chatMock.state.status = "ready";
  chatMock.state.error = undefined;
  for (const fn of [
    chatMock.state.sendMessage,
    chatMock.state.stop,
    chatMock.state.regenerate,
    chatMock.state.setMessages,
    chatMock.state.clearError,
  ]) {
    fn.mockReset();
  }
  Object.assign(chatMock.state, overrides);
}

function renderAssistant() {
  return render(
    <AssistantProvider>
      <main>Portfolio content</main>
    </AssistantProvider>,
  );
}

async function openAssistant(user: ReturnType<typeof userEvent.setup>) {
  const launcher = screen.getByRole("button", { name: "Ask about Mahesh's work" });
  await user.click(launcher);
  // The panel is lazily imported on first open, so the initial transform in a
  // cold Vitest worker can take longer than the 1 s Testing Library default.
  const dialog = await screen.findByRole(
    "dialog",
    { name: "Mahesh AI Portfolio Assistant" },
    { timeout: 5000 },
  );
  return { launcher, dialog };
}

function mockClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

describe("Assistant launcher and panel", () => {
  beforeEach(() => {
    resetChat();
    document.body.className = "";
  });

  it("opens from the launcher, shows grounded intro, and focuses the composer", async () => {
    const user = userEvent.setup();
    renderAssistant();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Portfolio content")).toBeInTheDocument();

    const { dialog, launcher } = await openAssistant(user);

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription(
      assistantConfig.description,
    );
    expect(screen.getByText("Verified portfolio data only")).toBeInTheDocument();
    expect(screen.getByText(assistantConfig.intro)).toBeInTheDocument();
    expect(document.body).toHaveClass("assistant-open");
    expect(launcher).toHaveAttribute("aria-expanded", "true");

    const textarea = screen.getByLabelText("Ask about Mahesh's work");
    await waitFor(() => expect(textarea).toHaveFocus());

    for (const suggestion of assistantConfig.suggestions.slice(0, 4)) {
      expect(
        screen.getByRole("button", { name: suggestion }),
      ).toBeInTheDocument();
    }
    // Only the first four starter suggestions are shown before a conversation.
    expect(
      screen.queryByRole("button", {
        name: assistantConfig.suggestions[4],
      }),
    ).not.toBeInTheDocument();
  });

  it("sends a starter suggestion and clears busy input when submitting", async () => {
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    const suggestion = assistantConfig.suggestions[0];
    await user.click(screen.getByRole("button", { name: suggestion }));

    expect(chatMock.state.sendMessage).toHaveBeenCalledTimes(1);
    expect(chatMock.state.sendMessage).toHaveBeenCalledWith({ text: suggestion });
  });

  it("supports Enter to send, Shift+Enter for a new line, and trims input", async () => {
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    const textarea = screen.getByLabelText("Ask about Mahesh's work");
    const send = screen.getByRole("button", { name: "Send message" });
    expect(send).toBeDisabled();

    await user.type(textarea, "   ");
    expect(send).toBeDisabled();

    await user.clear(textarea);
    await user.type(textarea, "  What is the flagship project?  ");
    expect(send).toBeEnabled();

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(chatMock.state.sendMessage).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(chatMock.state.sendMessage).toHaveBeenCalledTimes(1);
    expect(chatMock.state.sendMessage).toHaveBeenCalledWith({
      text: "What is the flagship project?",
    });
    expect(textarea).toHaveValue("");

    await user.click(send);
    expect(chatMock.state.sendMessage).toHaveBeenCalledTimes(1);
  });

  it("shows a typing indicator and a working stop button while waiting", async () => {
    resetChat({
      status: "submitted",
      messages: [userMessage("u1", "What is the flagship project?")],
    });
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    expect(screen.getByText("What is the flagship project?")).toBeInTheDocument();
    expect(
      screen.getByRole("status", {
        name: "Assistant is checking verified portfolio information",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Checking verified portfolio context…")).toBeInTheDocument();

    const stop = screen.getByRole("button", { name: "Stop generating" });
    await user.click(stop);
    expect(chatMock.state.stop).toHaveBeenCalledTimes(1);
    expect(chatMock.state.sendMessage).not.toHaveBeenCalled();
  });

  it("renders streaming assistant text without copy controls until finished", async () => {
    resetChat({
      status: "streaming",
      messages: [
        userMessage("u1", "What is the flagship project?"),
        {
          id: "a1",
          role: "assistant",
          parts: [{ type: "text", text: "The flagship is", state: "streaming" }],
        },
      ],
    });
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    expect(screen.getByText("The flagship is")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy answer" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Stop generating" }),
    ).toBeInTheDocument();
  });

  it("renders an answer, copies its raw markdown, and offers approved follow-ups", async () => {
    const answer =
      "The flagship uses **hybrid retrieval** with RRF. See the [repository](https://github.com/Maheshmsss/customer-support-resolution-agent).";
    resetChat({
      status: "ready",
      messages: [
        userMessage("u1", "How does retrieval work in the flagship project?"),
        assistantMessage("a1", answer),
      ],
    });
    // userEvent.setup() installs its own clipboard stub, so override it after.
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    renderAssistant();
    await openAssistant(user);

    expect(screen.getByText("hybrid retrieval").tagName).toBe("STRONG");
    const link = screen.getByRole("link", { name: "repository" });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/Maheshmsss/customer-support-resolution-agent",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");

    await user.click(screen.getByRole("button", { name: "Copy answer" }));
    expect(writeText).toHaveBeenCalledWith(answer);
    expect(
      await screen.findByRole("button", { name: "Answer copied" }),
    ).toBeInTheDocument();

    const followUps = assistantConfig.followUps.rag;
    expect(
      screen.getByRole("button", { name: followUps[0] }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: followUps[1] }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: followUps[0] }));
    expect(chatMock.state.sendMessage).toHaveBeenCalledWith({
      text: followUps[0],
    });
  });

  it("reports a clipboard failure without crashing", async () => {
    resetChat({
      status: "ready",
      messages: [
        userMessage("u1", "What is the flagship project?"),
        assistantMessage("a1", "Customer Support Resolution Agent."),
      ],
    });
    const user = userEvent.setup();
    mockClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    renderAssistant();
    await openAssistant(user);

    await user.click(screen.getByRole("button", { name: "Copy answer" }));
    const failure = await screen.findByText(
      "Copy failed — select the text instead.",
    );
    expect(failure).toHaveAttribute("role", "status");
    expect(failure).toHaveClass("chat-copy-failed");
    expect(
      screen.getByRole("button", { name: "Copy answer" }),
    ).toBeInTheDocument();
  });

  it("explains an unconfigured provider and retries through regenerate", async () => {
    resetChat({
      status: "error",
      error: new Error(JSON.stringify({ code: "chat_not_configured" })),
      messages: [userMessage("u1", "What is the flagship project?")],
    });
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "The assistant isn't connected to an AI provider yet. Add OPENAI_API_KEY on the server to enable live answers.",
    );
    expect(alert).not.toHaveTextContent("sk-");

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(chatMock.state.clearError).toHaveBeenCalledTimes(1);
    expect(chatMock.state.regenerate).toHaveBeenCalledTimes(1);
    expect(chatMock.state.clearError.mock.invocationCallOrder[0]).toBeLessThan(
      chatMock.state.regenerate.mock.invocationCallOrder[0],
    );
  });

  it("clears the conversation and input with the Clear button", async () => {
    resetChat({
      status: "ready",
      messages: [
        userMessage("u1", "Hello"),
        assistantMessage("a1", "Hi, ask me about Mahesh's work."),
      ],
    });
    const user = userEvent.setup();
    renderAssistant();
    await openAssistant(user);

    const textarea = screen.getByLabelText("Ask about Mahesh's work");
    await user.type(textarea, "Draft question");
    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(chatMock.state.setMessages).toHaveBeenCalledWith([]);
    expect(chatMock.state.clearError).toHaveBeenCalledTimes(1);
    expect(textarea).toHaveValue("");
  });

  it("closes with Escape, unlocks the page, and restores focus to the launcher", async () => {
    const user = userEvent.setup();
    renderAssistant();
    const { dialog, launcher } = await openAssistant(user);
    const textarea = screen.getByLabelText("Ask about Mahesh's work");
    await waitFor(() => expect(textarea).toHaveFocus());

    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(document.body).not.toHaveClass("assistant-open");
    await waitFor(() => expect(launcher).toHaveFocus());
    expect(launcher).toHaveAttribute("aria-expanded", "false");
  });

  it("closes from the backdrop and the header close button", async () => {
    const user = userEvent.setup();
    renderAssistant();
    const { dialog } = await openAssistant(user);

    const closeButtons = screen.getAllByRole("button", {
      name: "Close assistant",
    });
    expect(closeButtons.length).toBeGreaterThanOrEqual(2);

    // The header X button is the last "Close assistant" control in the panel.
    await user.click(closeButtons[closeButtons.length - 1]);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await openAssistant(user);
    const reopened = screen.getByRole("dialog");
    expect(reopened).toBeInTheDocument();

    const backdrop = screen
      .getAllByRole("button", { name: "Close assistant" })
      .find((button) => button.classList.contains("assistant-backdrop"));
    expect(backdrop).toBeDefined();
    await user.click(backdrop!);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(dialog).not.toBeInTheDocument();
  });
});
