// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const resendSend = vi.hoisted(() => vi.fn());
const resendConstructor = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: resendSend };
    constructor(apiKey: string) {
      resendConstructor(apiKey);
    }
  },
}));

import {
  buildContactEmail,
  escapeHtml,
  sendContactEmail,
} from "@/lib/contact";
import type { ContactRequestData } from "@/lib/validation/contact";

const DATA: ContactRequestData = {
  name: "Asha Rao",
  email: "asha@example.com",
  company: "Acme AI",
  message: "Hello Mahesh,\nI'd like to discuss <script>alert(1)</script> & the role.",
  website: "",
  formToken: "signed-token-value",
};

const SETTINGS = {
  apiKey: "re_test_key",
  from: "Portfolio <portfolio@example.com>",
  to: "mahesh@example.com",
};

describe("contact email construction", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;",
    );
  });

  it("builds a subject, text body, and escaped HTML body", () => {
    const email = buildContactEmail(DATA);
    expect(email.subject).toBe("Portfolio inquiry from Asha Rao");
    expect(email.text).toContain("Name: Asha Rao");
    expect(email.text).toContain("Email: asha@example.com");
    expect(email.text).toContain("Company / role: Acme AI");
    expect(email.text).toContain(DATA.message);

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(email.html).toContain("Asha Rao");
  });

  it("strips line breaks from the subject and marks missing company", () => {
    const email = buildContactEmail({
      ...DATA,
      name: "Asha\r\nBcc: evil@example.com",
      company: "",
    });
    expect(email.subject).toBe("Portfolio inquiry from Asha Bcc: evil@example.com");
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.text).toContain("Company / role: Not provided");
    expect(email.html).toContain("Not provided");
  });
});

describe("sendContactEmail", () => {
  beforeEach(() => {
    resendSend.mockReset();
    resendConstructor.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("sends through Resend with reply-to and both bodies", async () => {
    resendSend.mockResolvedValue({ data: { id: "email_123" }, error: null });

    const result = await sendContactEmail(SETTINGS, DATA);
    expect(result).toEqual({ ok: true, id: "email_123" });
    expect(resendConstructor).toHaveBeenCalledWith("re_test_key");
    expect(resendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: SETTINGS.from,
        to: [SETTINGS.to],
        replyTo: "asha@example.com",
        subject: "Portfolio inquiry from Asha Rao",
      }),
    );
    const payload = resendSend.mock.calls[0][0] as Record<string, unknown>;
    expect(typeof payload.html).toBe("string");
    expect(typeof payload.text).toBe("string");
    expect(payload.html).not.toContain("<script>");
  });

  it("returns a failure result when Resend reports an error", async () => {
    resendSend.mockResolvedValue({ data: null, error: { name: "validation_error" } });
    const result = await sendContactEmail(SETTINGS, DATA);
    expect(result).toEqual({ ok: false });
  });

  it("returns a failure result when Resend throws", async () => {
    resendSend.mockRejectedValue(new Error("network"));
    const result = await sendContactEmail(SETTINGS, DATA);
    expect(result).toEqual({ ok: false });
  });
});
