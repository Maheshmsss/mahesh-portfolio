import { Resend } from "resend";
import type { ContactRequestData } from "@/lib/validation/contact";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

/** Header-safe single-line text for subjects. */
function singleLine(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").trim();
}

export interface ContactEmailContent {
  subject: string;
  text: string;
  html: string;
}

export function buildContactEmail(
  data: Pick<ContactRequestData, "name" | "email" | "company" | "message">,
): ContactEmailContent {
  const subject = `Portfolio inquiry from ${singleLine(data.name)}`;
  const text = [
    "New message from the portfolio contact form",
    "",
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Company / role: ${data.company || "Not provided"}`,
    "",
    "Message:",
    data.message,
    "",
    "—",
    "Sent from the contact form on Mahesh Chandra Nayak's portfolio.",
    "Reply directly to this email to respond to the sender.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; line-height: 1.6; color: #15191c; max-width: 640px;">
      <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #6b5a3e; margin: 0 0 12px;">
        Portfolio contact form
      </p>
      <h1 style="font-size: 22px; margin: 0 0 20px;">New inquiry from ${escapeHtml(data.name)}</h1>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr><td style="padding: 6px 0; color: #555; width: 130px;">Name</td><td style="padding: 6px 0;">${escapeHtml(data.name)}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Email</td><td style="padding: 6px 0;">${escapeHtml(data.email)}</td></tr>
        <tr><td style="padding: 6px 0; color: #555;">Company / role</td><td style="padding: 6px 0;">${escapeHtml(data.company || "Not provided")}</td></tr>
      </table>
      <div style="border-left: 3px solid #c27a1a; padding: 4px 0 4px 16px; white-space: pre-wrap;">${escapeHtml(data.message)}</div>
      <p style="font-size: 13px; color: #666; margin-top: 24px;">
        Reply directly to this email to respond to the sender. Sent from the contact form on Mahesh Chandra Nayak's portfolio.
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

export interface SendContactResult {
  ok: boolean;
  id?: string;
}

/**
 * Sends a contact-form notification through Resend. Resolves with `ok: false`
 * on provider errors so the route can return an honest failure without leaking
 * provider details to the visitor.
 */
export async function sendContactEmail(
  settings: { apiKey: string; from: string; to: string },
  data: ContactRequestData,
): Promise<SendContactResult> {
  const resend = new Resend(settings.apiKey);
  const content = buildContactEmail(data);

  try {
    const { data: result, error } = await resend.emails.send({
      from: settings.from,
      to: [settings.to],
      replyTo: data.email,
      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    if (error) {
      console.error(
        "[contact] Resend rejected the message:",
        error.name ?? "unknown error",
      );
      return { ok: false };
    }
    return { ok: true, id: result?.id };
  } catch (error) {
    console.error(
      "[contact] Resend request failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return { ok: false };
  }
}
