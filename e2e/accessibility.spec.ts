import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type Theme = "dark" | "light";

const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

async function useStoredTheme(page: Page, theme: Theme) {
  await page.addInitScript((value) => {
    window.localStorage.setItem("mn-theme", value);
  }, theme);
}

async function scan(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.slice(0, 4).map((node) => node.target.join(" ")),
    failure: violation.nodes[0]?.failureSummary?.split("\n").slice(0, 4).join(" | "),
  }));
  expect(summary, `axe violations on ${label}`).toEqual([]);
}

const PAGES: Array<{ path: string; ready: (page: Page) => Promise<void> }> = [
  {
    path: "/",
    ready: async (page) => {
      await expect(page.locator("h1#hero-title")).toBeVisible();
    },
  },
  {
    path: "/projects",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
  {
    path: "/projects/customer-support-resolution-agent",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
  {
    path: "/projects/proofchain-ai",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
  {
    path: "/resume",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
  {
    path: "/privacy",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
  {
    path: "/this-page-does-not-exist",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
];

test.describe("Accessibility (axe, WCAG 2.0/2.1/2.2 A + AA and best practices)", () => {
  // Entrance animations fade content in from opacity 0. Axe computes contrast
  // from the opacity at scan time, so run these scans with reduced motion:
  // the same markup renders with entrance animations disabled, which keeps
  // contrast results deterministic.
  test.use({ reducedMotion: "reduce" });

  for (const theme of ["dark", "light"] as const) {
    test(`all page templates pass in the ${theme} theme at desktop width`, async ({
      page,
    }) => {
      await useStoredTheme(page, theme);
      await page.setViewportSize({ width: 1280, height: 900 });

      for (const entry of PAGES) {
        await page.goto(entry.path);
        await entry.ready(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await scan(page, `${entry.path} (${theme})`);
      }
    });
  }

  test("home page passes with the assistant dialog open", async ({ page }) => {
    await useStoredTheme(page, "dark");
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.locator(".assistant-launcher").click();
    await expect(
      page.getByRole("dialog", { name: "Mahesh AI Portfolio Assistant" }),
    ).toBeVisible();
    await scan(page, "home with assistant open (dark)");

    await page.getByRole("dialog").getByLabel("Ask about Mahesh's work").fill("What did Mahesh build?");
    await scan(page, "home with assistant composer filled (dark)");
  });

  test.describe("mobile", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    for (const theme of ["dark", "light"] as const) {
      test(`home page passes with the mobile menu closed and open in the ${theme} theme`, async ({
        page,
      }) => {
        await useStoredTheme(page, theme);
        await page.goto("/");
        await expect(page.locator("h1#hero-title")).toBeVisible();
        await scan(page, `home mobile menu closed (${theme})`);

        await page.getByRole("button", { name: "Open navigation menu" }).click();
        await expect(
          page.getByRole("navigation", { name: "Mobile primary" }),
        ).toBeVisible();
        await scan(page, `home mobile menu open (${theme})`);
      });
    }
  });
});
