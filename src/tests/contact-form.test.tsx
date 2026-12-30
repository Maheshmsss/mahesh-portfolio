import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/sections/contact-form";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function jsonRequest(body: unknown): Response {
  return jsonResponse(body);
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response>;

function stubFetch(handler: FetchHandler) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init)),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function tokenAndContact(
  options: {
    token?: () => Response | Promise<Response>;
    contact?: (body: Record<string, unknown>) => Response | Promise<Response>;
  } = {},
) {
  let tokenCount = 0;
  return stubFetch((url, init) => {
    if (url === "/api/contact/token") {
      tokenCount += 1;
      return options.token
        ? options.token()
        : jsonRequest({ ok: true, token: `token-${tokenCount}` });
    }
    if (url === "/api/contact") {
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return options.contact ? options.contact(body) : jsonRequest({ ok: true });
    }
    throw new Error(`Unexpected request to ${url}`);
  });
}

async function flushAsync() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function contactPosts(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.filter(([url]) => url === "/api/contact");
}

const VALID_MESSAGE = "I would like to talk about the AI Engineer role on your team.";

async function pasteInto(
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp,
  value: string,
) {
  const field = screen.getByLabelText(label);
  await user.click(field);
  await user.paste(value);
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await pasteInto(user, /^Name/, "Asha Rao");
  await pasteInto(user, /^Email/, "asha@example.com");
  await pasteInto(user, /Company or role/, "Acme AI");
  await pasteInto(user, /^Message/, VALID_MESSAGE);
}

describe("ContactForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders accessible fields and validates before calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = tokenAndContact();
    render(<ContactForm />);

    expect(screen.getByRole("form", { name: "Contact Mahesh" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toBeRequired();
    expect(screen.getByLabelText(/^Email/)).toBeRequired();
    expect(screen.getByLabelText(/^Message/)).toBeRequired();
    expect(screen.getByLabelText(/Company or role/)).not.toBeRequired();
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute("autocomplete", "name");
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("autocomplete", "email");

    await user.click(screen.getByRole("button", { name: "Send message" }));

    const name = screen.getByLabelText(/^Name/);
    const email = screen.getByLabelText(/^Email/);
    const message = screen.getByLabelText(/^Message/);

    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Please enter your name.");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Enter a valid email address.");
    expect(message).toHaveAttribute("aria-invalid", "true");
    expect(message).toHaveAccessibleDescription(
      "Please include at least 20 characters so Mahesh has enough context.",
    );
    expect(contactPosts(fetchMock)).toHaveLength(0);
    // Keyboard focus lands on the first field that needs attention.
    await waitFor(() => expect(name).toHaveFocus());

    // Editing a field clears its error immediately.
    await user.type(name, "A");
    expect(name).toHaveAttribute("aria-invalid", "false");
  });

  it("submits normalized values with the timing token and resets after success", async () => {
    const user = userEvent.setup();
    const fetchMock = tokenAndContact();
    render(<ContactForm />);
    await flushAsync();

    await pasteInto(user, /^Name/, "  Asha Rao  ");
    await pasteInto(user, /^Email/, "  ASHA@Example.com ");
    await pasteInto(user, /Company or role/, "  Acme AI ");
    await pasteInto(user, /^Message/, VALID_MESSAGE);

    // A bot-style value in the hidden honeypot is forwarded, not blocked client-side.
    fireEvent.change(document.getElementById("contact-website")!, {
      target: { value: "" },
    });

    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(contactPosts(fetchMock)).toHaveLength(1));
    const [, init] = contactPosts(fetchMock)[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(String(init.body))).toEqual({
      name: "Asha Rao",
      email: "asha@example.com",
      company: "Acme AI",
      message: VALID_MESSAGE,
      website: "",
      formToken: "token-1",
    });

    const success = await screen.findByRole("status");
    expect(success).toHaveTextContent("Thanks for reaching out.");
    expect(success).toHaveTextContent("Message delivered");
    await waitFor(() => expect(success).toHaveFocus());

    await user.click(screen.getByRole("button", { name: "Send another message" }));
    expect(screen.getByRole("button", { name: "Send message" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toHaveValue("");
    expect(screen.getByLabelText(/^Message/)).toHaveValue("");
    await flushAsync();
    expect(
      fetchMock.mock.calls.filter(([url]) => url === "/api/contact/token"),
    ).toHaveLength(2);

    // The refreshed token is used for a second message.
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(contactPosts(fetchMock)).toHaveLength(2));
    const secondBody = JSON.parse(
      String((contactPosts(fetchMock)[1] as [string, RequestInit])[1].body),
    );
    expect(secondBody.formToken).toBe("token-2");
    expect(await screen.findByText("Thanks for reaching out.")).toBeInTheDocument();
  });

  it("forwards the honeypot value when a bot fills the hidden field", async () => {
    const user = userEvent.setup();
    const fetchMock = tokenAndContact();
    render(<ContactForm />);
    await flushAsync();

    await fillValidForm(user);
    fireEvent.change(document.getElementById("contact-website")!, {
      target: { value: "https://spam.example" },
    });
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(contactPosts(fetchMock)).toHaveLength(1));
    const body = JSON.parse(
      String((contactPosts(fetchMock)[0] as [string, RequestInit])[1].body),
    );
    expect(body.website).toBe("https://spam.example");
  });

  it("shows the server's honest message when email delivery is not configured", async () => {
    const user = userEvent.setup();
    tokenAndContact({
      contact: () =>
        jsonResponse(
          {
            ok: false,
            code: "email_not_configured",
            error:
              "The contact form isn't fully configured yet. Please try again later.",
          },
          503,
        ),
    });
    render(<ContactForm />);
    await flushAsync();
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "The contact form isn't fully configured yet. Please try again later.",
    );
    // Focus moves to the alert because the submit button was disabled while
    // sending and lost focus.
    await waitFor(() => expect(alert).toHaveFocus());
    // The visitor's message is preserved so nothing is lost.
    expect(screen.getByLabelText(/^Name/)).toHaveValue("Asha Rao");
    expect(screen.getByLabelText(/^Message/)).toHaveValue(VALID_MESSAGE);
  });

  it("requests a fresh token after expiry and resubmits with it", async () => {
    const user = userEvent.setup();
    let contactAttempts = 0;
    const fetchMock = tokenAndContact({
      contact: () => {
        contactAttempts += 1;
        if (contactAttempts === 1) {
          return jsonResponse(
            {
              ok: false,
              code: "form_expired",
              error: "Your form session expired. Please submit the message again.",
            },
            400,
          );
        }
        return jsonResponse({ ok: true });
      },
    });
    render(<ContactForm />);
    await flushAsync();
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your form session expired. Please submit the message again.",
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(([url]) => url === "/api/contact/token"),
      ).toHaveLength(2),
    );
    await flushAsync();

    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(contactPosts(fetchMock)).toHaveLength(2));
    const secondBody = JSON.parse(
      String((contactPosts(fetchMock)[1] as [string, RequestInit])[1].body),
    );
    expect(secondBody.formToken).toBe("token-2");
    expect(await screen.findByText("Thanks for reaching out.")).toBeInTheDocument();
  });

  it("explains when the secure form session could not be loaded", async () => {
    const user = userEvent.setup();
    const fetchMock = tokenAndContact({
      token: () =>
        jsonResponse(
          {
            ok: false,
            code: "contact_not_configured",
            error: "The contact form is not fully configured yet.",
          },
          503,
        ),
    });
    render(<ContactForm />);
    await flushAsync();

    expect(
      screen.getByText(/The secure form session could not be prepared/),
    ).toBeInTheDocument();

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The form session couldn't be prepared. Please refresh the page and try again.",
    );
    expect(contactPosts(fetchMock)).toHaveLength(0);
  });

  it("asks the visitor to wait while the form token is still loading", async () => {
    const user = userEvent.setup();
    let releaseToken: (() => void) | null = null;
    const gate = new Promise<void>((resolve) => {
      releaseToken = resolve;
    });
    const fetchMock = tokenAndContact({
      token: async () => {
        await gate;
        return jsonResponse({ ok: true, token: "token-after-gate" });
      },
    });
    render(<ContactForm />);
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The form is still getting ready. Please try again in a moment.",
    );
    expect(contactPosts(fetchMock)).toHaveLength(0);

    releaseToken!();
    await flushAsync();

    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(contactPosts(fetchMock)).toHaveLength(1));
    const body = JSON.parse(
      String((contactPosts(fetchMock)[0] as [string, RequestInit])[1].body),
    );
    expect(body.formToken).toBe("token-after-gate");
    expect(await screen.findByText("Thanks for reaching out.")).toBeInTheDocument();
  });

  it("shows returned field errors and retries cleanly after a network failure", async () => {
    const user = userEvent.setup();
    let attempt = 0;
    tokenAndContact({
      contact: () => {
        attempt += 1;
        if (attempt === 1) {
          return jsonResponse(
            {
              ok: false,
              code: "validation_error",
              error: "Please fix the highlighted fields.",
              fields: { email: "Enter a valid email address." },
            },
            422,
          );
        }
        if (attempt === 2) throw new TypeError("Failed to fetch");
        return jsonResponse({ ok: true });
      },
    });
    render(<ContactForm />);
    await flushAsync();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please fix the highlighted fields.",
    );
    const email = screen.getByLabelText(/^Email/);
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Enter a valid email address.");

    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't reach the server. Check your connection and try again.",
    );

    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByText("Thanks for reaching out.")).toBeInTheDocument();
  });
});
