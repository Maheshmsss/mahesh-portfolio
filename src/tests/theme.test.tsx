import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ThemeProvider,
  THEME_STORAGE_KEY,
  useTheme,
} from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";

function ThemeProbe() {
  const { theme } = useTheme();
  return <output data-testid="theme-value">{theme}</output>;
}

function renderThemeUi() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
      <ThemeProbe />
    </ThemeProvider>,
  );
}

describe("theme provider and toggle", () => {
  beforeEach(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "";
    window.localStorage.clear();
  });

  it("defaults to dark and toggles between dark and light", () => {
    renderThemeUi();

    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    const toLight = screen.getByRole("button", { name: "Switch to light theme" });
    expect(toLight).toHaveAttribute("title", "Switch to light theme");

    fireEvent.click(toLight);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");

    const toDark = screen.getByRole("button", { name: "Switch to dark theme" });
    fireEvent.click(toDark);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
  });

  it("adopts the theme the inline head script already applied", () => {
    document.documentElement.dataset.theme = "light";
    renderThemeUi();
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    expect(
      screen.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeInTheDocument();
  });

  it("syncs theme changes made in another tab", () => {
    renderThemeUi();

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: THEME_STORAGE_KEY,
          newValue: "light",
        }),
      );
    });
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");

    // Unrelated keys and invalid values are ignored.
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "other-key", newValue: "dark" }),
      );
      window.dispatchEvent(
        new StorageEvent("storage", { key: THEME_STORAGE_KEY, newValue: "neon" }),
      );
    });
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
  });

  it("still applies the theme when storage writes are blocked", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage blocked");
      });

    renderThemeUi();
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));

    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
  });

  it("throws a clear error when useTheme is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ThemeProbe />)).toThrow(
      "useTheme must be used within a ThemeProvider",
    );
    consoleError.mockRestore();
  });
});
