import { expect, test } from "@playwright/test";

test.describe("Home page", () => {
  test("presents the hero, workflow, and every portfolio section", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    const heroTitle = page.locator("h1#hero-title");
    await expect(heroTitle).toContainText("I build AI systems that");
    await expect(heroTitle).toContainText("show their work.");
    await expect(
      page.getByText("Open to entry-level AI engineering roles").first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Explore the work/ }),
    ).toBeVisible();

    for (const id of [
      "top",
      "about",
      "projects",
      "skills",
      "education",
      "github",
      "contact",
    ]) {
      await expect(page.locator(`section#${id}`)).toBeVisible();
    }

    // Animated workflow: five steps in the required order, one active at a time.
    const steps = page.locator(".workflow-steps .workflow-step");
    await expect(steps).toHaveCount(5);
    expect(
      await steps.locator(".workflow-step-label").allTextContents(),
    ).toEqual(["Question", "Retrieval", "Evidence", "Reasoning", "Verified answer"]);
    await expect(
      page.locator('.workflow-step[aria-current="step"]'),
    ).toHaveCount(1);

    // About + principles + focus areas.
    await expect(page.locator("#about-heading")).toContainText(
      "Engineering judgment",
    );
    await expect(page.locator(".principle-item")).toHaveCount(3);
    await expect(page.locator(".focus-card").first()).toBeVisible();

    // Flagship + three supporting project cards.
    const flagship = page.locator(".flagship-card");
    await expect(flagship).toContainText("Flagship project · P.01");
    await expect(
      flagship.getByRole("link", {
        name: "Customer Support Resolution Agent",
        exact: true,
      }),
    ).toHaveAttribute("href", "/projects/customer-support-resolution-agent");
    await expect(
      flagship.getByRole("link", { name: "Read the case study" }),
    ).toHaveAttribute("href", "/projects/customer-support-resolution-agent");
    await expect(
      flagship.getByRole("link", { name: /View repository/ }),
    ).toHaveAttribute(
      "href",
      "https://github.com/Maheshmsss/customer-support-resolution-agent",
    );

    const otherCards = page.locator(".projects-grid .project-card");
    await expect(otherCards).toHaveCount(3);
    expect(await otherCards.locator(".project-card-title").allTextContents()).toEqual([
      "Samanta AI",
      "ProofChain AI",
      "SmartEDA",
    ]);
    await expect(otherCards.filter({ hasText: "Controlled local pilot" })).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "Compare all projects" }),
    ).toHaveAttribute("href", "/projects");

    // Skills: four evidence-linked groups, no percentages or proficiency labels.
    const skillGroups = page.locator(".skill-group");
    await expect(skillGroups).toHaveCount(4);
    expect(await skillGroups.locator("h3").allTextContents()).toEqual([
      "AI Engineering",
      "Backend",
      "AI Evaluation",
      "Infrastructure",
    ]);
    await expect(page.locator(".skill-item")).toHaveCount(23);
    const skillsText = await page.locator(".skills-groups").innerText();
    expect(skillsText).not.toMatch(/%/);
    expect(skillsText).not.toMatch(/\b(expert|advanced|intermediate|beginner)\b/i);

    // Education.
    await expect(page.locator(".education-item").first()).toBeVisible();
    expect(await page.locator(".education-item").count()).toBeGreaterThanOrEqual(2);

    // GitHub integration with live-or-dated-snapshot provenance.
    const github = page.locator("section#github");
    await expect(github).toContainText("@Maheshmsss");
    await expect(github.locator(".github-source-note")).toContainText(
      /Live from the GitHub API\.|Dated snapshot\./,
    );
    expect(await github.locator(".github-repo").count()).toBeGreaterThanOrEqual(4);
    await expect(
      github.locator('.github-repo a[href*="customer-support-resolution-agent"]'),
    ).toBeVisible();

    // Contact form + footer.
    await expect(
      page.getByRole("form", { name: "Contact Mahesh" }),
    ).toBeVisible();
    const footer = page.locator("footer.site-footer");
    await expect(footer).toContainText("Built with evidence, not adjectives.");
    await expect(
      footer.getByRole("link", { name: "Privacy policy" }),
    ).toHaveAttribute("href", "/privacy");
    await expect(
      footer.getByRole("link", { name: /GitHub · Maheshmsss/ }),
    ).toHaveAttribute("href", "https://github.com/Maheshmsss");
    await expect(
      footer.getByRole("link", { name: /maheshchnayak24@gmail.com/ }),
    ).toHaveAttribute("href", "mailto:maheshchnayak24@gmail.com");
    await expect(
      footer.getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/",
    );

    const contact = page.locator("#contact");
    await expect(
      contact.getByRole("link", { name: /Email maheshchnayak24@gmail.com/ }),
    ).toHaveAttribute("href", "mailto:maheshchnayak24@gmail.com");
    await expect(
      contact.getByRole("link", { name: /^LinkedIn/ }),
    ).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/",
    );
    await expect(
      contact.getByRole("link", { name: /GitHub github\.com\/Maheshmsss/ }),
    ).toHaveAttribute("href", "https://github.com/Maheshmsss");
    await expect(contact).not.toContainText("not published yet");

    // Content guardrails: excluded project and unverified personal data stay off the page.
    const bodyText = (await page.locator("body").innerText()).toLowerCase();
    expect(bodyText).not.toContain("traffic violation");
    expect(bodyText).not.toMatch(/cgpa/);
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  });

  test("animates the workflow trace and advances the active step", async ({
    page,
  }) => {
    await page.goto("/");
    const activeLabel = page.locator(
      '.workflow-step[aria-current="step"] .workflow-step-label',
    );
    const before = await activeLabel.innerText();
    await expect
      .poll(async () => activeLabel.innerText(), { timeout: 5_000 })
      .not.toBe(before);
  });

  test("shows the completed workflow without cycling when reduced motion is requested", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const active = page.locator('.workflow-step[aria-current="step"]');
    await expect(active).toHaveCount(1);
    await expect(active.locator(".workflow-step-label")).toHaveText("Verified answer");
    await expect(active).toHaveClass(/is-active/);
    await expect(page.locator(".workflow-step.is-complete")).toHaveCount(4);
    await expect(page.locator(".workflow-console-output")).toContainText(
      "Answer returns with its citation.",
    );

    // Give the normal interval more than enough time to fire; nothing changes.
    await page.waitForTimeout(2_300);
    await expect(active.locator(".workflow-step-label")).toHaveText("Verified answer");
    await expect(page.locator(".workflow-step.is-complete")).toHaveCount(4);
  });

  test("primary navigation scrolls to sections and marks the active link", async ({
    page,
  }) => {
    await page.goto("/");
    const primary = page.getByRole("navigation", { name: "Primary" });

    await expect(primary.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "location",
    );

    await primary.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL(/\/#projects$/);
    await expect(page.locator("#projects")).toBeInViewport();
    await expect(primary.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "location",
    );

    await primary.getByRole("link", { name: "Skills" }).click();
    await expect(page).toHaveURL(/\/#skills$/);
    await expect(page.locator("#skills")).toBeInViewport();
    await expect(primary.getByRole("link", { name: "Skills" })).toHaveAttribute(
      "aria-current",
      "location",
    );

    await primary.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
    await expect(primary.getByRole("link", { name: "Contact" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });

  test("resume button in the header opens the printable resume page", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator(".header-actions .resume-btn").click();
    await expect(page).toHaveURL(/\/resume$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mahesh Chandra Nayak",
    );
  });

  test("theme toggle switches palettes, persists across reloads, and avoids a flash", async ({
    page,
  }) => {
    await page.goto("/");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(),
      ),
    ).toBe("#090b0d");

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(root).toHaveAttribute("data-theme", "light");
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(),
      ),
    ).toBe("#f4f0e7");
    expect(
      await page.evaluate(() => window.localStorage.getItem("mn-theme")),
    ).toBe("light");

    // Simulate a reload where the preference is read in the document head.
    const themeWhenBodyStarts = await page.evaluate(() => {
      window.localStorage.setItem("mn-theme", "light");
      return null;
    });
    expect(themeWhenBodyStarts).toBeNull();
    await page.reload();
    await expect(root).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(root).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(() => window.localStorage.getItem("mn-theme")),
    ).toBe("dark");
    await page.reload();
    await expect(root).toHaveAttribute("data-theme", "dark");
  });

  test("supports keyboard navigation with a visible skip link", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.locator("#main-content")).toBeInViewport();
  });

  test("has no horizontal overflow at desktop and mobile widths", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 700 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.locator("h1#hero-title")).toBeVisible();
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `overflow at ${viewport.width}px`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("Mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the mobile menu, navigates, and closes with Escape, links, and backdrop", async ({
    page,
  }) => {
    await page.goto("/");
    const primary = page.getByRole("navigation", { name: "Primary" });
    await expect(primary).toBeHidden();

    const toggle = page.getByRole("button", { name: "Open navigation menu" });
    await expect(toggle).toBeVisible();
    await toggle.click();

    const mobileNav = page.getByRole("navigation", { name: "Mobile primary" });
    await expect(mobileNav).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Close navigation menu" }).first(),
    ).toHaveAttribute("aria-expanded", "true");
    const links = mobileNav.getByRole("link");
    await expect(links).toHaveCount(7);
    await expect(mobileNav.getByRole("link", { name: /View resume/ })).toHaveAttribute(
      "href",
      "/resume",
    );

    // Escape closes the menu.
    await page.keyboard.press("Escape");
    await expect(mobileNav).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveAttribute("aria-expanded", "false");

    // Following a section link scrolls and closes the menu.
    await toggle.click();
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: /About/ }).click();
    await expect(page).toHaveURL(/\/#about$/);
    await expect(mobileNav).toBeHidden();
    await expect(page.locator("#about")).toBeInViewport();

    // The backdrop closes the menu without navigating.
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(mobileNav).toBeVisible();
    await page.locator("button.mobile-nav-backdrop").click({ position: { x: 10, y: 700 } });
    await expect(mobileNav).toBeHidden();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe("Footer", () => {
  test("keeps footer links clickable above the floating assistant launcher", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );

    const privacy = page.locator('.footer-bottom-links a[href="/privacy"]');
    await expect(privacy).toBeVisible();
    await expect
      .poll(() =>
        privacy.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const topElement = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          );
          return topElement === element || element.contains(topElement);
        }),
      )
      .toBe(true);

    await privacy.click();
    await expect(page).toHaveURL(/\/privacy$/);
  });
});
