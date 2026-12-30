import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 7_000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    permissions: ["clipboard-read", "clipboard-write"],
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // Runs against the production build created by `npm run build`
    // (see `npm run test:e2e`). Optional provider credentials are forced empty
    // so the unconfigured paths are tested deterministically. Keeping
    // OPENAI_BASE_URL as an empty string also guards the startup
    // normalization in `src/instrumentation.ts`: an unset variable and a blank
    // placeholder must behave identically before the chat route falls back to
    // Groq's OpenAI-compatible endpoint.
    command: `npm run start -- -p ${PORT} -H 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    env: {
      CONTACT_FORM_SECRET: "e2e-contact-form-secret-0123456789abcdef",
      OPENAI_API_KEY: "",
      OPENAI_MODEL: "",
      OPENAI_BASE_URL: "",
      RESEND_API_KEY: "",
      CONTACT_FROM_EMAIL: "",
      CONTACT_TO_EMAIL: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      GITHUB_TOKEN: "",
      NEXT_PUBLIC_SITE_URL: "",
    },
  },
});
