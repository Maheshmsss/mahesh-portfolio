import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How this portfolio handles contact-form messages, AI assistant questions, rate limiting, local theme preferences, and hosting logs.",
  path: "/privacy",
});

const EFFECTIVE_DATE = "29 December 2026";

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <div className="container-wide legal-inner">
        <Link href="/" className="text-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to portfolio
        </Link>

        <header className="legal-header">
          <p className="eyebrow">
            <span className="eyebrow-index">LEGAL</span>
            <span className="eyebrow-separator" aria-hidden="true">
              /
            </span>
            Privacy
          </p>
          <h1>Privacy policy</h1>
          <p className="legal-updated">Effective {EFFECTIVE_DATE}</p>
          <p className="legal-intro">
            This portfolio is a personal site for Mahesh Chandra Nayak. It has
            no user accounts, no advertising, and no analytics or tracking
            cookies. This page explains the limited data that is processed when
            you use the contact form or the AI portfolio assistant.
          </p>
        </header>

        <div className="legal-body">
          <section aria-labelledby="privacy-contact">
            <h2 id="privacy-contact">Contact form</h2>
            <p>
              When you submit the contact form, you provide your name, email
              address, an optional company or role, and a message. Those details
              are sent to the site&apos;s server, validated, and delivered to
              Mahesh&apos;s inbox through Resend, an email delivery provider.
            </p>
            <p>
              The information is used only to read and respond to your message.
              It is not sold, added to a marketing list, or used for advertising.
              Email and hosting providers may retain copies of messages in
              accordance with their own policies. Do not send sensitive personal,
              financial, or confidential information through the form.
            </p>
          </section>

          <section aria-labelledby="privacy-assistant">
            <h2 id="privacy-assistant">AI portfolio assistant</h2>
            <p>
              When you ask the assistant a question, your message and the recent
              conversation window are sent from your browser to this site&apos;s
              server and then to the configured AI provider (currently Groq,
              through its OpenAI-compatible API) so a response can be
              generated.
            </p>
            <p>
              The assistant answers only from verified portfolio information.
              This site does not persist your assistant conversation in a
              database. Conversation state lives in your browser tab and is
              cleared when you close or reload the page. The AI provider may
              process and retain request data under its own terms and privacy
              policy. Do not share sensitive personal information with the
              assistant.
            </p>
          </section>

          <section aria-labelledby="privacy-security">
            <h2 id="privacy-security">Rate limiting and abuse prevention</h2>
            <p>
              To protect the contact form and assistant from abuse, the server
              applies rate limits. When Upstash Redis is configured, rate-limit
              keys are derived from a one-way hash of a request identifier such
              as an IP address rather than the raw address. When Upstash is not
              configured, counters are kept in memory for a short window and are
              reset when the server process restarts.
            </p>
            <p>
              The contact form also issues an HMAC-signed timing token when the
              form loads. The token contains a timestamp and a random nonce and
              is used only to reject automated or instantly submitted forms.
            </p>
          </section>

          <section aria-labelledby="privacy-local">
            <h2 id="privacy-local">Local storage and cookies</h2>
            <p>
              The site stores your light or dark theme preference in your
              browser&apos;s local storage under the key <code>mn-theme</code>.
              This value stays on your device and is not sent to the server. The
              site does not set tracking cookies.
            </p>
          </section>

          <section aria-labelledby="privacy-hosting">
            <h2 id="privacy-hosting">Hosting and technical logs</h2>
            <p>
              The site is designed to be hosted on Vercel. Like most hosting
              providers, Vercel and its infrastructure providers may process
              technical request data such as IP addresses, timestamps, browser
              details, and requested URLs in server logs for security and
              operational purposes. The GitHub section requests public GitHub
              data from the server; it does not use your GitHub credentials.
            </p>
          </section>

          <section aria-labelledby="privacy-links">
            <h2 id="privacy-links">External links</h2>
            <p>
              Links to GitHub or other third-party sites are governed by those
              sites&apos; privacy policies. This portfolio is not responsible for
              their content or data practices.
            </p>
          </section>

          <section aria-labelledby="privacy-choices">
            <h2 id="privacy-choices">Your choices and contact</h2>
            <p>
              You can ask what contact-form information was received, request a
              correction, or request deletion by sending a message through the{" "}
              <Link href="/#contact">contact form</Link>. Please do not include
              sensitive information in that request.
            </p>
            <p>
              This policy may be updated if the site&apos;s features change. The
              effective date at the top of this page will be revised when it
              does.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
