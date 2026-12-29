import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const motionFlags = vi.hoisted(() => ({ reduceMotion: true }));
const navigationMock = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("@/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => motionFlags.reduceMotion,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationMock.pathname,
}));

import { Header } from "@/components/layout/header";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { navItems } from "@/content";

function renderHeader(pathname = "/") {
  navigationMock.pathname = pathname;
  return render(
    <ThemeProvider>
      <Header />
    </ThemeProvider>,
  );
}

describe("Header", () => {
  beforeEach(() => {
    navigationMock.pathname = "/";
    document.documentElement.dataset.theme = "dark";
    window.localStorage.clear();
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 600,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 4000,
    });
  });

  it("renders brand, primary navigation, resume link, theme toggle, and menu button", () => {
    renderHeader();

    // The brand link's accessible name is built from its visible text plus a
    // screen-reader-only "home" hint, so it satisfies label-in-name.
    expect(
      screen.getByRole("link", { name: /Mahesh Chandra Nayak.*— home/ }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByText("AI Engineer · Hyderabad")).toBeInTheDocument();

    const desktopNav = screen.getByRole("navigation", { name: "Primary" });
    expect(desktopNav).toBeInTheDocument();
    for (const item of navItems) {
      const link = screen
        .getAllByRole("link", { name: item.label })
        .find((candidate) => candidate.getAttribute("href") === item.href);
      expect(link).toBeDefined();
    }

    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute(
      "href",
      "/resume",
    );
    expect(
      screen.getByRole("button", { name: "Switch to light theme" }),
    ).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Open navigation menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "mobile-navigation");
    expect(
      screen.queryByRole("navigation", { name: "Mobile primary" }),
    ).not.toBeInTheDocument();
  });

  it("marks the current section link with aria-current on the home page", () => {
    renderHeader();
    const primary = screen.getByRole("navigation", { name: "Primary" });
    const home = primary.querySelector('a[href="/#top"]');
    expect(home).toHaveAttribute("aria-current", "location");
    expect(primary.querySelector('a[href="/#projects"]')).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("updates the active section as the visitor scrolls", async () => {
    renderHeader();
    const projectsSection = document.createElement("section");
    projectsSection.id = "projects";
    Object.defineProperty(projectsSection, "offsetTop", { value: 300 });
    document.body.appendChild(projectsSection);
    try {
      Object.defineProperty(window, "scrollY", { configurable: true, value: 250 });
      fireEvent.scroll(window);

      await waitFor(() => {
        const primary = screen.getByRole("navigation", { name: "Primary" });
        expect(primary.querySelector('a[href="/#projects"]')).toHaveAttribute(
          "aria-current",
          "location",
        );
      });
    } finally {
      projectsSection.remove();
    }
  });

  it("opens the mobile navigation, closes it with Escape, and closes on link click", async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggle = screen.getByRole("button", { name: "Open navigation menu" });
    await user.click(toggle);

    const mobileNav = await screen.findByRole("navigation", {
      name: "Mobile primary",
    });
    expect(mobileNav).toHaveAttribute("id", "mobile-navigation");
    // Both the header toggle and the backdrop close the menu.
    const closeButtons = screen.getAllByRole("button", {
      name: "Close navigation menu",
    });
    const close = closeButtons.find((button) =>
      button.hasAttribute("aria-expanded"),
    );
    expect(close).toHaveAttribute("aria-expanded", "true");
    expect(
      closeButtons.some((button) =>
        button.classList.contains("mobile-nav-backdrop"),
      ),
    ).toBe(true);

    const mobileLinks = Array.from(mobileNav.querySelectorAll("a"));
    expect(mobileLinks.map((link) => link.getAttribute("href"))).toEqual([
      ...navItems.map((item) => item.href),
      "/resume",
    ]);
    expect(screen.getByRole("link", { name: "View resume" })).toHaveAttribute(
      "href",
      "/resume",
    );

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("navigation", { name: "Mobile primary" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveAttribute("aria-expanded", "false");

    // Reopen, then navigate: the menu must close on client-side navigation.
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const reopened = await screen.findByRole("navigation", {
      name: "Mobile primary",
    });
    const contactLink = Array.from(reopened.querySelectorAll("a")).find(
      (link) => link.getAttribute("href") === "/#contact",
    );
    expect(contactLink).toBeDefined();
    await user.click(contactLink!);

    await waitFor(() =>
      expect(
        screen.queryByRole("navigation", { name: "Mobile primary" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("closes the mobile menu when the backdrop is clicked", async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    await screen.findByRole("navigation", { name: "Mobile primary" });

    const backdrop = document.querySelector(".mobile-nav-backdrop");
    expect(backdrop).not.toBeNull();
    await user.click(backdrop as HTMLElement);

    await waitFor(() =>
      expect(
        screen.queryByRole("navigation", { name: "Mobile primary" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("does not mark home-only sections as current on other pages", () => {
    renderHeader("/projects");
    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(primary.querySelectorAll("[aria-current]")).toHaveLength(0);
  });
});
