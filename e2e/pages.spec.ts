import { expect, test } from "@playwright/test";

const CASE_STUDIES = [
  {
    slug: "customer-support-resolution-agent",
    name: "Customer Support Resolution Agent",
    repo: "customer-support-resolution-agent",
    status: "Flagship project",
    nextName: "Samanta AI",
    nextSlug: "samanta-ai",
    nextLabel: "Next case study · P.02 Samanta AI",
  },
  {
    slug: "samanta-ai",
    name: "Samanta AI",
    repo: "samanta-ai",
    status: "AI for Sustainability prototype",
    nextName: "ProofChain AI",
    nextSlug: "proofchain-ai",
    nextLabel: "Next case study · P.03 ProofChain AI",
  },
  {
    slug: "proofchain-ai",
    name: "ProofChain AI",
    repo: "proofchain-ai",
    status: "Controlled local pilot",
    nextName: "SmartEDA",
    nextSlug: "smarteda",
    nextLabel: "Next case study · P.04 SmartEDA",
  },
  {
    slug: "smarteda",
    name: "SmartEDA",
    repo: "SmartEDA",
    status: "Local analytics tool",
    nextName: "Customer Support Resolution Agent",
    nextSlug: "customer-support-resolution-agent",
    nextLabel: "Next case study · P.01 Customer Support Resolution Agent",
  },
] as const;

const CASE_SECTIONS = [
  "Overview",
  "Architecture blueprint",
  "What it does",
  "Engineering decisions",
  "Testing & evidence",
  "Limitations & scope",
] as const;

test.describe("Project library", () => {
  test("lists all four projects with links to case studies and repositories", async ({
    page,
  }) => {
    await page.goto("/projects");
    await expect(page).toHaveTitle("Projects | Mahesh Chandra Nayak");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toContainText("Four systems.");
    await expect(h1).toContainText("Four different kinds of proof.");

    const cards = page.locator(".projects-grid .project-card");
    await expect(cards).toHaveCount(4);
    for (const study of CASE_STUDIES) {
      const card = cards.filter({
        has: page.getByRole("link", { name: study.name, exact: true }),
      });
      await expect(card).toHaveCount(1);
      await expect(
        card.getByRole("link", { name: `Read the ${study.name} case study` }),
      ).toHaveAttribute("href", `/projects/${study.slug}`);
      await expect(
        card.getByRole("link", {
          name: `${study.name} on GitHub (opens in a new tab)`,
        }),
      ).toHaveAttribute("href", `https://github.com/Maheshmsss/${study.repo}`);
    }

    await page.getByRole("link", { name: "Back to the portfolio" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1#hero-title")).toBeVisible();
  });
});

test.describe("Project case studies", () => {
  for (const study of CASE_STUDIES) {
    test(`${study.name} renders a complete, honest case study`, async ({ page }) => {
      const response = await page.goto(`/projects/${study.slug}`);
      expect(response?.status()).toBe(200);

      await expect(page).toHaveTitle(`${study.name} | Mahesh Chandra Nayak`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(study.name);

      const badges = page.locator(".case-badges");
      await expect(badges).toContainText(study.status);

      // At-a-glance panel.
      const glance = page.getByRole("complementary", {
        name: "Project at a glance",
      });
      await expect(glance).toContainText("At a glance");
      await expect(glance).toContainText(study.status);
      await expect(glance).toContainText("Reviewed commit");
      await expect(glance).toContainText("Verified scope");
      await expect(glance).toContainText("Claims reviewed");
      await expect(glance).toContainText("29 Dec 2026");

      // Repository call to action is safe and points at the public repo.
      const repoLink = page
        .locator(".case-hero-actions")
        .getByRole("link", { name: /View repository/ });
      await expect(repoLink).toHaveAttribute(
        "href",
        `https://github.com/Maheshmsss/${study.repo}`,
      );
      await expect(repoLink).toHaveAttribute("target", "_blank");
      await expect(repoLink).toHaveAttribute("rel", /noopener/);

      // All six narrative sections.
      for (const section of CASE_SECTIONS) {
        await expect(
          page.getByRole("heading", { level: 2, name: section, exact: true }),
        ).toBeVisible();
      }
      await expect(page.locator(".case-overview-grid .case-problem")).toContainText(
        "THE PROBLEM",
      );
      await expect(page.locator(".case-feature").first()).toBeVisible();
      await expect(page.locator(".case-decisions li")).not.toHaveCount(0);
      await expect(page.locator(".tech-stack-card")).toContainText("Built with");
      await expect(page.locator(".testing-note")).toContainText(
        "Not re-run while building this portfolio.",
      );
      const limitations = page.locator(".limitations-panel");
      await expect(limitations).toContainText("What this project does not claim");
      expect(await limitations.locator("li").count()).toBeGreaterThanOrEqual(3);

      // Next project chain. The link's accessible name is its visible text.
      await expect(
        page.getByRole("link", { name: study.nextLabel, exact: true }),
      ).toHaveAttribute("href", `/projects/${study.nextSlug}`);

      // No excluded or unverified claims in the case study.
      const text = (await page.locator("body").innerText()).toLowerCase();
      expect(text).not.toContain("traffic violation");
      expect(text).not.toMatch(/cgpa/);
      expect(text).not.toContain("production-ready");
    });
  }

  test("presents ProofChain AI as a controlled local pilot with explicit blockers", async ({
    page,
  }) => {
    await page.goto("/projects/proofchain-ai");
    await expect(page.locator(".case-badges")).toContainText(
      "Controlled local pilot",
    );
    await expect(page.locator(".case-badges")).not.toContainText(/production/i);
    await expect(page.locator(".case-glance")).toContainText(
      "No production deployment is claimed",
    );
    await expect(page.locator(".limitations-panel")).toContainText(
      /production/i,
    );
    const nextLink = page.getByRole("link", {
      name: "Next case study · P.04 SmartEDA",
      exact: true,
    });
    await nextLink.click();
    await expect(page).toHaveURL(/\/projects\/smarteda$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SmartEDA");
  });

  test("returns 404 for excluded and unknown project slugs", async ({ page }) => {
    for (const slug of ["traffic-violation-ai", "not-a-real-project"]) {
      const response = await page.goto(`/projects/${slug}`);
      expect(response?.status(), slug).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "in the verified set",
      );
      await expect(page.getByText("Error 404 · Signal lost")).toBeVisible();
    }
  });
});

test.describe("Resume, privacy, and 404 pages", () => {
  test("resume is printable, complete, and free of unverified claims", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const testWindow = window as unknown as { __printed?: boolean };
      testWindow.__printed = false;
      window.print = () => {
        testWindow.__printed = true;
      };
    });

    await page.goto("/resume");
    await expect(page).toHaveTitle("Resume | Mahesh Chandra Nayak");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mahesh Chandra Nayak",
    );
    await expect(page.locator(".resume-role")).toContainText("AI Engineer");
    await expect(page.locator(".resume-role")).toContainText(
      "AI Forward Deployed Engineer",
    );

    for (const heading of ["Projects", "Skills", "Education"]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading, exact: true }),
      ).toBeVisible();
    }
    await expect(page.locator(".resume-project")).toHaveCount(4);
    for (const study of CASE_STUDIES) {
      await expect(page.locator(".resume-project h3").filter({ hasText: study.name })).not.toHaveCount(0);
    }
    for (const group of ["AI Engineering", "Backend", "AI Evaluation", "Infrastructure"]) {
      await expect(page.locator(".resume-skill-groups h3").filter({ hasText: group })).not.toHaveCount(0);
    }
    await expect(page.locator(".resume-foot")).toContainText(
      "Repository test suites were not re-run",
    );

    const text = (await page.locator("body").innerText()).toLowerCase();
    expect(text).not.toMatch(/cgpa/);
    expect(text).not.toContain("traffic violation");

    await page.getByRole("button", { name: "Print / Save as PDF" }).click();
    expect(
      await page.evaluate(
        () => (window as unknown as { __printed?: boolean }).__printed,
      ),
    ).toBe(true);

    await page.getByRole("link", { name: "Back to portfolio" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("privacy policy explains contact, assistant, rate limiting, storage, and hosting", async ({
    page,
  }) => {
    await page.goto("/privacy");
    await expect(page).toHaveTitle("Privacy Policy | Mahesh Chandra Nayak");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Privacy policy",
    );
    await expect(page.locator(".legal-updated")).toContainText(
      "Effective 29 December 2026",
    );
    for (const heading of [
      "Contact form",
      "AI portfolio assistant",
      "Rate limiting and abuse prevention",
      "Local storage and cookies",
      "Hosting and technical logs",
      "External links",
      "Your choices and contact",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading, exact: true }),
      ).toBeVisible();
    }
    await expect(page.locator(".legal-body")).toContainText("mn-theme");
    await expect(page.locator(".legal-body")).toContainText("Resend");
    await expect(page.locator(".legal-body")).toContainText("Upstash");

    await page.getByRole("link", { name: "Back to portfolio" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("unknown routes render the branded 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This page isn't in the verified set.",
    );
    await expect(
      page.getByRole("link", { name: /Explore projects/ }),
    ).toHaveAttribute("href", "/projects");
    await page.getByRole("link", { name: /Back to home/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1#hero-title")).toBeVisible();
  });
});

test.describe("SEO and discovery metadata", () => {
  test("the home page exposes canonical, Open Graph, Twitter, and structured data", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(
      "Mahesh Chandra Nayak — AI Engineer | RAG, Agents & Backend Systems",
    );

    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute("content", /Portfolio of Mahesh Chandra Nayak/);
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    const canonicalHref = await canonical.getAttribute("href");
    expect(new URL(canonicalHref!).pathname).toBe("/");

    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "website",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /Mahesh Chandra Nayak/,
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      "content",
      /grounded RAG systems/,
    );
    const ogImage = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(ogImage).toBeTruthy();
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      "content",
      /width=device-width/,
    );

    const ogImageResponse = await page.request.get(
      `${new URL(ogImage!).pathname}${new URL(ogImage!).search}`,
    );
    expect(ogImageResponse.status()).toBe(200);
    expect(ogImageResponse.headers()["content-type"]).toContain("image/png");
    expect((await ogImageResponse.body()).byteLength).toBeGreaterThan(1_000);

    const jsonLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    const jsonLd = JSON.parse(jsonLdRaw ?? "{}") as {
      "@graph"?: Array<{
        "@type": string;
        name?: string;
        email?: string;
        sameAs?: string[];
      }>;
    };
    const person = jsonLd["@graph"]?.find(
      (node) => node["@type"] === "Person",
    );
    expect(person?.name).toBe("Mahesh Chandra Nayak");
    expect(person?.email).toBe("maheshchnayak24@gmail.com");
    expect(person?.sameAs).toEqual([
      "https://github.com/Maheshmsss",
      "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/",
    ]);
  });

  test("project pages and the resume expose page-specific metadata", async ({
    page,
  }) => {
    const pages: Array<{ path: string; title: string; description: RegExp }> = [
      {
        path: "/projects",
        title: "Projects | Mahesh Chandra Nayak",
        description: /Four public AI engineering projects/,
      },
      {
        path: "/projects/customer-support-resolution-agent",
        title: "Customer Support Resolution Agent | Mahesh Chandra Nayak",
        description: /specialist agents and MCP tools/,
      },
      {
        path: "/resume",
        title: "Resume | Mahesh Chandra Nayak",
        description: /Printable resume of Mahesh Chandra Nayak/,
      },
      {
        path: "/privacy",
        title: "Privacy Policy | Mahesh Chandra Nayak",
        description: /contact-form messages, AI assistant questions/,
      },
    ];

    for (const entry of pages) {
      await page.goto(entry.path);
      await expect(page).toHaveTitle(entry.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        entry.description,
      );
      const href = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");
      expect(new URL(href!).pathname).toBe(entry.path);

      // Social metadata must be page-specific instead of inheriting the home
      // layout's title, description, URL, and images.
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        entry.title,
      );
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
        "content",
        entry.description,
      );
      const ogUrl = await page
        .locator('meta[property="og:url"]')
        .getAttribute("content");
      expect(new URL(ogUrl!).pathname).toBe(entry.path);
      const ogImage = await page
        .locator('meta[property="og:image"]')
        .getAttribute("content");
      expect(new URL(ogImage!).pathname).toBe("/opengraph-image");
      await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
        "content",
        entry.title,
      );
      await expect(
        page.locator('meta[name="twitter:description"]'),
      ).toHaveAttribute("content", entry.description);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
      );
      const twitterImage = await page
        .locator('meta[name="twitter:image"]')
        .getAttribute("content");
      expect(new URL(twitterImage!).pathname).toBe("/twitter-image");
    }

    await page.goto("/projects/customer-support-resolution-agent");
    const jsonLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    const jsonLd = JSON.parse(jsonLdRaw ?? "{}") as {
      "@graph"?: Array<{ "@type": string; name?: string; codeRepository?: string }>;
    };
    const software = jsonLd["@graph"]?.find(
      (node) => node["@type"] === "SoftwareSourceCode",
    );
    expect(software?.name).toBe("Customer Support Resolution Agent");
    expect(software?.codeRepository).toBe(
      "https://github.com/Maheshmsss/customer-support-resolution-agent",
    );
    expect(
      jsonLd["@graph"]?.some((node) => node["@type"] === "BreadcrumbList"),
    ).toBe(true);
  });

  test("serves robots.txt, sitemap.xml, and an SVG favicon", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("User-Agent: *");
    expect(robotsText).toContain("Allow: /");
    expect(robotsText).toContain("Disallow: /api/");
    expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapXml = await sitemap.text();
    const locations = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => new URL(match[1]).pathname,
    );
    expect(locations).toEqual(
      expect.arrayContaining([
        "/",
        "/projects",
        "/projects/customer-support-resolution-agent",
        "/projects/samanta-ai",
        "/projects/proofchain-ai",
        "/projects/smarteda",
        "/resume",
        "/privacy",
      ]),
    );
    expect(new Set(locations).size).toBe(locations.length);

    const icon = await request.get("/icon.svg");
    expect(icon.status()).toBe(200);
    expect(icon.headers()["content-type"]).toContain("image/svg+xml");

    // API routes are not indexable and never cached.
    const apiResponse = await request.get("/api/chat");
    expect(apiResponse.status()).toBe(405);
    expect(apiResponse.headers()["cache-control"]).toContain("no-store");
  });

  test("sends baseline security headers and hides the framework banner", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["permissions-policy"]).toContain("microphone=()");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("object-src 'none'");
    expect(headers["strict-transport-security"]).toContain("max-age=63072000");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["x-nextjs-cache"] ?? headers["x-nextjs-prerender"] ?? "").not.toContain("error");

    // API responses carry the same baseline protection.
    const api = await request.get("/api/contact");
    expect(api.status()).toBe(405);
    expect(api.headers()["x-content-type-options"]).toBe("nosniff");
    expect(api.headers()["cache-control"]).toContain("no-store");
  });
});
