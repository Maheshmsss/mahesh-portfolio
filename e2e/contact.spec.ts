import { expect, test, type APIRequestContext } from "@playwright/test";

const VALID_CONTACT = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  company: "Analytical Engines",
  message:
    "I would like to talk about entry-level AI engineering roles on your team.",
  website: "",
};

const TOKEN_WAIT_MS = 3_000;

async function fillContactForm(
  page: import("@playwright/test").Page,
  values: Partial<typeof VALID_CONTACT> = {},
) {
  const data = { ...VALID_CONTACT, ...values };
  await page.locator("#contact-name").fill(data.name);
  await page.locator("#contact-email").fill(data.email);
  await page.locator("#contact-company").fill(data.company);
  await page.locator("#contact-message").fill(data.message);
}

async function fetchFormToken(
  request: APIRequestContext,
): Promise<string> {
  const response = await request.get("/api/contact/token");
  expect(response.status()).toBe(200);
  const payload = (await response.json()) as { ok: boolean; token: string; maxAgeMs: number };
  expect(payload.ok).toBe(true);
  expect(payload.maxAgeMs).toBe(2 * 60 * 60 * 1000);
  expect(payload.token.length).toBeGreaterThan(20);
  return payload.token;
}

test.describe("Contact form validation (browser)", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.31" } });

  test("validates required fields, email format, and message length before any request is sent", async ({
    page,
  }) => {
    const contactPosts: string[] = [];
    page.on("request", (request) => {
      if (
        request.url().endsWith("/api/contact") &&
        request.method() === "POST"
      ) {
        contactPosts.push(request.url());
      }
    });

    const tokenResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact/token") &&
        response.request().method() === "GET",
    );
    await page.goto("/#contact");
    expect((await tokenResponse).status()).toBe(200);

    const form = page.getByRole("form", { name: "Contact Mahesh" });
    await expect(form).toBeVisible();
    await expect(page.locator("#contact")).toBeInViewport();
    await expect(form.locator(".form-token-error")).toHaveCount(0);

    const name = form.locator("#contact-name");
    const email = form.locator("#contact-email");
    const message = form.locator("#contact-message");
    const submit = form.getByRole("button", { name: "Send message" });

    // Empty submit: three field errors and no network call.
    await submit.click();
    await expect(form.locator("#contact-name-error")).toHaveText(
      "Please enter your name.",
    );
    await expect(form.locator("#contact-email-error")).toHaveText(
      "Enter a valid email address.",
    );
    await expect(form.locator("#contact-message-error")).toHaveText(
      "Please include at least 20 characters so Mahesh has enough context.",
    );
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(message).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAttribute("aria-describedby", "contact-name-error");
    await expect(form.locator(".form-alert")).toHaveCount(0);
    expect(contactPosts).toHaveLength(0);

    // Editing a field clears only that field's error, until the next submit.
    await name.fill("A");
    await expect(form.locator("#contact-name-error")).toHaveCount(0);
    await expect(name).toHaveAttribute("aria-invalid", "false");
    await expect(form.locator("#contact-email-error")).toHaveText(
      "Enter a valid email address.",
    );
    await expect(form.locator("#contact-message-error")).toContainText(
      "Please include at least 20 characters",
    );

    await email.fill("not-an-email");
    await message.fill("Too short");
    await expect(form.locator(".form-error")).toHaveCount(0);

    // Submitting again re-validates every field; all three are still invalid.
    await submit.click();
    await expect(form.locator("#contact-name-error")).toHaveText(
      "Please enter your name.",
    );
    await expect(form.locator("#contact-email-error")).toHaveText(
      "Enter a valid email address.",
    );
    await expect(form.locator("#contact-message-error")).toHaveText(
      "Please include at least 20 characters so Mahesh has enough context.",
    );
    expect(contactPosts).toHaveLength(0);

    await name.fill("Ada Lovelace");
    await email.fill("ada@example.com");
    await message.fill(
      "I would like to talk about entry-level AI engineering roles on your team.",
    );
    await expect(form.locator(".form-error")).toHaveCount(0);
    await expect(form.locator(".form-counter")).toHaveText(
      `${VALID_CONTACT.message.length} / 3000`,
    );
    await expect(submit).toBeEnabled();
    // The optional company field is not required.
    await expect(form.locator("#contact-company")).toHaveValue("");
    expect(contactPosts).toHaveLength(0);
  });
});

test.describe("Contact form submission (browser, no email provider configured)", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.32" } });

  test("rejects an instant submission, then reports the missing email configuration honestly", async ({
    page,
  }) => {
    // Hold the timing token response until the form is filled so filling the
    // fields under CI load cannot age the token past the 2.5 s "too fast" window.
    let markTokenRequested!: () => void;
    const tokenRequested = new Promise<void>((resolve) => {
      markTokenRequested = resolve;
    });
    let releaseToken!: () => void;
    const tokenGate = new Promise<void>((resolve) => {
      releaseToken = resolve;
    });
    await page.route("**/api/contact/token", async (route) => {
      markTokenRequested();
      await tokenGate;
      await route.continue();
    });

    await page.goto("/#contact", { waitUntil: "domcontentloaded" });
    await tokenRequested;
    const form = page.getByRole("form", { name: "Contact Mahesh" });
    await fillContactForm(page);

    const tokenResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact/token") &&
        response.request().method() === "GET",
    );
    releaseToken();
    expect((await tokenResponse).status()).toBe(200);
    // Let the client commit the fetched token to state before submitting.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );

    const submit = form.getByRole("button", { name: "Send message" });

    // 1. Submitting within 2.5 seconds of token issue is rejected.
    const tooFastResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact") &&
        response.request().method() === "POST",
    );
    await submit.click();
    const tooFast = await tooFastResponse;
    expect(tooFast.status()).toBe(400);
    expect(await tooFast.json()).toMatchObject({ code: "form_too_fast" });
    await expect(form.getByRole("alert")).toContainText(
      "That was a little too fast. Please wait a moment and submit again.",
    );
    // The completed error keeps the visitor's input intact.
    await expect(form.locator("#contact-name")).toHaveValue("Ada Lovelace");
    await expect(form.locator("#contact-message")).toHaveValue(
      VALID_CONTACT.message,
    );

    // 2. After the minimum age passes, the token is accepted but Resend is not
    //    configured, so the server answers 503 instead of pretending success.
    await page.waitForTimeout(TOKEN_WAIT_MS);
    const unconfiguredResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact") &&
        response.request().method() === "POST",
    );
    await submit.click();
    const unconfigured = await unconfiguredResponse;
    expect(unconfigured.status()).toBe(503);
    expect(unconfigured.headers()["x-ratelimit-limit"]).toBe("3");
    expect(await unconfigured.json()).toMatchObject({
      ok: false,
      code: "email_not_configured",
    });
    await expect(form.getByRole("alert")).toContainText(
      "Email delivery is not configured yet. Please try again later or reach out through GitHub.",
    );
    await expect(form).toBeVisible();
    await expect(page.getByText("Message delivered")).toHaveCount(0);

    // Editing a field clears the stale server error.
    await form.locator("#contact-company").fill("Analytical Engines Ltd");
    await expect(form.getByRole("alert")).toHaveCount(0);
  });
});

test.describe("Contact form honeypot (browser)", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.33" } });

  test("silently accepts bot-like honeypot submissions and resets the form afterwards", async ({
    page,
  }) => {
    const tokenResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact/token") &&
        response.request().method() === "GET",
    );
    await page.goto("/#contact");
    expect((await tokenResponse).status()).toBe(200);

    const form = page.getByRole("form", { name: "Contact Mahesh" });
    await fillContactForm(page);

    // The honeypot is parked off-screen, out of the tab order, and hidden
    // from assistive technology, so people never see or reach it.
    const honeypot = page.locator(".contact-honeypot");
    await expect(honeypot).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("#contact-website")).toHaveAttribute("tabindex", "-1");
    const honeypotBox = await honeypot.boundingBox();
    expect(honeypotBox).not.toBeNull();
    expect(honeypotBox!.x + honeypotBox!.width).toBeLessThanOrEqual(0);
    await expect(page.locator("#contact-name")).toBeInViewport();
    await page.locator("#contact-website").evaluate((element) => {
      const input = element as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(input, "https://spam.example");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(page.locator("#contact-website")).toHaveValue(
      "https://spam.example",
    );

    const honeypotResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact") &&
        response.request().method() === "POST",
    );
    await form.getByRole("button", { name: "Send message" }).click();
    const response = await honeypotResponse;
    // No timing wait is needed: the honeypot short-circuits before token checks.
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true });

    const success = page.getByRole("status").filter({ hasText: "Thanks for reaching out." });
    await expect(success).toBeVisible();
    await expect(success).toContainText("Message delivered");
    await expect(success).toBeFocused();
    await expect(page.getByRole("form", { name: "Contact Mahesh" })).toHaveCount(0);

    const refreshToken = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/contact/token") &&
        response.request().method() === "GET",
    );
    await page.getByRole("button", { name: "Send another message" }).click();
    expect((await refreshToken).status()).toBe(200);

    const freshForm = page.getByRole("form", { name: "Contact Mahesh" });
    await expect(freshForm).toBeVisible();
    await expect(freshForm.locator("#contact-name")).toHaveValue("");
    await expect(freshForm.locator("#contact-email")).toHaveValue("");
    await expect(freshForm.locator("#contact-company")).toHaveValue("");
    await expect(freshForm.locator("#contact-message")).toHaveValue("");
    await expect(freshForm.locator("#contact-website")).toHaveValue("");
    await expect(freshForm.locator("#contact-name")).toBeFocused();
  });
});

test.describe("Contact API guards (production server)", () => {
  async function postContact(
    request: APIRequestContext,
    baseURL: string,
    ip: string,
    data: unknown,
    extraHeaders: Record<string, string> = {},
  ) {
    return request.post("/api/contact", {
      headers: {
        origin: baseURL,
        "x-forwarded-for": ip,
        ...extraHeaders,
      },
      data,
    });
  }

  test("enforces origin, content type, size limits, schema, timing token, and method", async ({
    request,
    baseURL,
  }) => {
    const BASE = baseURL!;

    // Origin checks run before the rate limiter and do not consume quota.
    const rejectedOrigins: Array<Record<string, string>> = [
      { origin: "https://evil.example", "x-forwarded-for": "198.51.100.41" },
      { "x-forwarded-for": "198.51.100.41" },
    ];
    for (const headers of rejectedOrigins) {
      const rejected = await request.post("/api/contact", {
        headers,
        data: { ...VALID_CONTACT, formToken: "x".repeat(40) },
      });
      expect(rejected.status()).toBe(403);
      expect(await rejected.json()).toMatchObject({ code: "origin_not_allowed" });
    }

    const getContact = await request.get("/api/contact");
    expect(getContact.status()).toBe(405);
    expect(getContact.headers()["allow"]).toBe("POST");

    // IP .41: content type, body size, and malformed JSON (3 requests).
    const ipBody = "198.51.100.41";
    const wrongType = await request.post("/api/contact", {
      headers: {
        origin: BASE,
        "x-forwarded-for": ipBody,
        "content-type": "text/plain",
      },
      data: "hello",
    });
    expect(wrongType.status()).toBe(415);
    expect(await wrongType.json()).toMatchObject({ code: "unsupported_media_type" });

    const oversized = await postContact(request, BASE, ipBody, {
      ...VALID_CONTACT,
      message: "a".repeat(13_000),
      formToken: "x".repeat(40),
    });
    expect(oversized.status()).toBe(413);
    expect(await oversized.json()).toMatchObject({ code: "payload_too_large" });

    const malformed = await request.post("/api/contact", {
      headers: {
        origin: BASE,
        "x-forwarded-for": ipBody,
        "content-type": "application/json",
      },
      data: Buffer.from("{not-json", "utf8"),
    });
    expect(malformed.status()).toBe(400);
    expect(await malformed.json()).toMatchObject({ code: "invalid_json" });

    // IP .42: schema validation, too-fast token, and tampered token (3 requests).
    const ipToken = "198.51.100.42";
    const token = await fetchFormToken(request);

    const invalidFields = await postContact(request, BASE, ipToken, {
      ...VALID_CONTACT,
      email: "not-an-email",
      message: "Too short",
      formToken: token,
    });
    expect(invalidFields.status()).toBe(422);
    const invalidPayload = (await invalidFields.json()) as {
      code: string;
      fields?: Record<string, string>;
    };
    expect(invalidPayload.code).toBe("validation_error");
    expect(invalidPayload.fields?.email).toBe("Enter a valid email address.");
    expect(invalidPayload.fields?.message).toBe(
      "Please include at least 20 characters so Mahesh has enough context.",
    );

    const tooFast = await postContact(request, BASE, ipToken, {
      ...VALID_CONTACT,
      formToken: token,
    });
    expect(tooFast.status()).toBe(400);
    expect(await tooFast.json()).toMatchObject({ code: "form_too_fast" });

    const tampered = await postContact(request, BASE, ipToken, {
      ...VALID_CONTACT,
      formToken: `${token.split(".")[0]}.tampered-signature`,
    });
    expect(tampered.status()).toBe(400);
    expect(await tampered.json()).toMatchObject({ code: "invalid_form_token" });

    // IP .43: three allowed contact attempts, then 429 with rate-limit headers.
    const ipLimited = "198.51.100.43";
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const attemptResponse = await postContact(request, BASE, ipLimited, {
        ...VALID_CONTACT,
        formToken: "invalid-token-for-rate-limit-test",
      });
      expect(attemptResponse.status()).toBe(400);
      expect(attemptResponse.headers()["x-ratelimit-limit"]).toBe("3");
      expect(attemptResponse.headers()["x-ratelimit-remaining"]).toBe(
        String(3 - attempt),
      );
      expect(attemptResponse.headers()["x-ratelimit-reset"]).toMatch(/^\d+$/);
    }
    const limited = await postContact(request, BASE, ipLimited, {
      ...VALID_CONTACT,
      formToken: "invalid-token-for-rate-limit-test",
    });
    expect(limited.status()).toBe(429);
    expect(limited.headers()["x-ratelimit-remaining"]).toBe("0");
    expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
    expect(limited.headers()["cache-control"]).toContain("no-store");
    expect(await limited.json()).toMatchObject({ ok: false, code: "rate_limited" });
  });
});
