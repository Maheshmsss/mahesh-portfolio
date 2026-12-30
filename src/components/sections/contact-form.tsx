"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CircleCheck,
  LoaderCircle,
  Send,
} from "lucide-react";
import {
  CONTACT_LIMITS,
  contactFormSchema,
  extractContactFieldErrors,
  type ContactFieldName,
} from "@/lib/validation/contact";

interface FormValues {
  name: string;
  email: string;
  company: string;
  message: string;
  website: string;
}

const EMPTY_VALUES: FormValues = {
  name: "",
  email: "",
  company: "",
  message: "",
  website: "",
};

type FormStatus = "idle" | "submitting" | "success" | "error";
type TokenState = "loading" | "ready" | "error";

interface ContactApiResponse {
  ok?: boolean;
  error?: string;
  code?: string;
  fields?: Partial<Record<ContactFieldName, string>>;
}

export function ContactForm() {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<
    Partial<Record<ContactFieldName, string>>
  >({});
  const [formToken, setFormToken] = useState<string | null>(null);
  const [tokenState, setTokenState] = useState<TokenState>("loading");
  const [tokenNonce, setTokenNonce] = useState(0);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [invalidFocusTick, setInvalidFocusTick] = useState(0);
  const successRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadToken() {
      try {
        const response = await fetch("/api/contact/token", {
          method: "GET",
          cache: "no-store",
        });
        const payload: unknown = await response.json().catch(() => null);
        const token =
          typeof payload === "object" &&
          payload !== null &&
          "token" in payload &&
          typeof (payload as { token?: unknown }).token === "string"
            ? (payload as { token: string }).token
            : null;

        if (!response.ok || !token) throw new Error("Token unavailable");
        if (active) {
          setFormToken(token);
          setTokenState("ready");
        }
      } catch {
        if (active) {
          setFormToken(null);
          setTokenState("error");
        }
      }
    }

    void loadToken();
    return () => {
      active = false;
    };
  }, [tokenNonce]);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  // Move keyboard focus to the first invalid field after a validation attempt
  // or a server-side field-error response, so keyboard/screen-reader visitors
  // land on the field that needs attention.
  useEffect(() => {
    if (!invalidFocusTick) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [invalidFocusTick]);

  // When the submit button disables itself during a request it loses focus.
  // After a server-level error, move focus to the alert so the next Tab starts
  // from the error instead of the top of the document.
  useEffect(() => {
    if (status !== "error" || !serverMessage) return;
    const hasFieldErrors = Object.values(errors).some(Boolean);
    if (!hasFieldErrors) alertRef.current?.focus();
  }, [status, serverMessage, errors]);

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (field !== "website") {
      setErrors((previous) => {
        if (!previous[field]) return previous;
        return { ...previous, [field]: undefined };
      });
    }
    if (status === "error" && !serverMessage.startsWith("Please")) {
      setServerMessage("");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "submitting") return;

    const parsed = contactFormSchema.safeParse({
      name: values.name,
      email: values.email,
      company: values.company,
      message: values.message,
    });

    if (!parsed.success) {
      setErrors(extractContactFieldErrors(parsed.error.issues));
      setStatus("error");
      setServerMessage("");
      setInvalidFocusTick((tick) => tick + 1);
      return;
    }

    if (!formToken) {
      setStatus("error");
      setServerMessage(
        tokenState === "loading"
          ? "The form is still getting ready. Please try again in a moment."
          : "The form session couldn't be prepared. Please refresh the page and try again.",
      );
      return;
    }

    setErrors({});
    setServerMessage("");
    setStatus("submitting");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          website: values.website,
          formToken,
        }),
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ContactApiResponse | null;

      if (response.ok && payload?.ok) {
        setStatus("success");
        setValues(EMPTY_VALUES);
        setFormToken(null);
        return;
      }

      if (payload?.fields) {
        setErrors(payload.fields);
        setInvalidFocusTick((tick) => tick + 1);
      }
      setStatus("error");
      setServerMessage(
        payload?.error ??
          "Your message couldn't be sent right now. Please try again shortly.",
      );

      if (
        payload?.code === "form_expired" ||
        payload?.code === "invalid_form_token"
      ) {
        setFormToken(null);
        setTokenState("loading");
        setTokenNonce((nonce) => nonce + 1);
      }
    } catch {
      setStatus("error");
      setServerMessage(
        "Couldn't reach the server. Check your connection and try again.",
      );
    }
  };

  const handleReset = () => {
    setStatus("idle");
    setServerMessage("");
    setErrors({});
    setValues(EMPTY_VALUES);
    setFormToken(null);
    setTokenState("loading");
    setTokenNonce((nonce) => nonce + 1);
    window.requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  if (status === "success") {
    return (
      <div
        ref={successRef}
        className="contact-card contact-success"
        role="status"
        tabIndex={-1}
      >
        <span className="contact-success-icon" aria-hidden="true">
          <CircleCheck size={28} strokeWidth={1.7} />
        </span>
        <p className="contact-card-kicker">Message delivered</p>
        <h3>Thanks for reaching out.</h3>
        <p>
          Your message was sent to Mahesh&apos;s inbox. Reply to the email you
          shared if you want to add anything else.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleReset}
        >
          Send another message
        </button>
      </div>
    );
  }

  const isSubmitting = status === "submitting";

  return (
    <form
      ref={formRef}
      className="contact-card contact-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Contact Mahesh"
    >
      <div className="contact-card-head">
        <div>
          <p className="contact-card-kicker">Start a conversation</p>
          <h3>Send a message</h3>
        </div>
        <span className="contact-card-note">Fields marked * are required</span>
      </div>

      {/* Honeypot: hidden from visitors and assistive tech, tempting to bots. */}
      <div className="contact-honeypot" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => updateField("website", event.target.value)}
        />
      </div>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="contact-name">
            Name <span aria-hidden="true">*</span>
          </label>
          <input
            ref={nameInputRef}
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={CONTACT_LIMITS.nameMax}
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder="Your name"
          />
          {errors.name && (
            <p id="contact-name-error" className="form-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="contact-email">
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={CONTACT_LIMITS.emailMax}
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            placeholder="you@company.com"
          />
          {errors.email && (
            <p id="contact-email-error" className="form-error">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="contact-company">
          Company or role <span className="form-optional">(optional)</span>
        </label>
        <input
          id="contact-company"
          name="company"
          type="text"
          autoComplete="organization"
          maxLength={CONTACT_LIMITS.companyMax}
          value={values.company}
          onChange={(event) => updateField("company", event.target.value)}
          aria-invalid={Boolean(errors.company)}
          aria-describedby={errors.company ? "contact-company-error" : undefined}
          placeholder="Where you're hiring or what you're working on"
        />
        {errors.company && (
          <p id="contact-company-error" className="form-error">
            {errors.company}
          </p>
        )}
      </div>

      <div className="form-field">
        <div className="form-label-row">
          <label htmlFor="contact-message">
            Message <span aria-hidden="true">*</span>
          </label>
          <span className="form-counter" aria-hidden="true">
            {values.message.length} / {CONTACT_LIMITS.messageMax}
          </span>
        </div>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          maxLength={CONTACT_LIMITS.messageMax}
          value={values.message}
          onChange={(event) => updateField("message", event.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          placeholder="A role, a project question, or a problem worth solving together…"
        />
        {errors.message && (
          <p id="contact-message-error" className="form-error">
            {errors.message}
          </p>
        )}
      </div>

      {status === "error" && serverMessage && (
        <div
          ref={alertRef}
          className="form-alert"
          role="alert"
          tabIndex={-1}
        >
          <AlertCircle size={17} aria-hidden="true" />
          <p>{serverMessage}</p>
        </div>
      )}

      <div className="contact-submit-row">
        <button
          type="submit"
          className="btn btn-primary contact-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle
                size={16}
                className="spin"
                aria-hidden="true"
              />
              Sending…
            </>
          ) : (
            <>
              <Send size={15} aria-hidden="true" />
              Send message
            </>
          )}
        </button>
        <p className="contact-privacy-note">
          <Check size={13} aria-hidden="true" />
          Used only to reply. Read the{" "}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      </div>

      {tokenState === "error" && (
        <p className="form-token-error">
          The secure form session could not be prepared. Please refresh the page
          before sending.
        </p>
      )}
    </form>
  );
}
