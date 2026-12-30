// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getGitHubOverviewMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/github", () => ({
  getGitHubOverview: getGitHubOverviewMock,
}));

import { GitHubSection } from "@/components/sections/github-section";
import type { GitHubOverview } from "@/lib/github";

function overview(overrides: Partial<GitHubOverview> = {}): GitHubOverview {
  return {
    source: "live",
    profile: {
      login: "Maheshmsss",
      htmlUrl: "https://github.com/Maheshmsss",
      bio: "Test bio from the public GitHub profile.",
      publicRepos: 12,
      followers: 3,
    },
    repos: [],
    events: [],
    stats: {
      publicRepos: 12,
      totalStars: 0,
      totalForks: 0,
      topLanguage: "Python",
    },
    ...overrides,
  };
}

describe("GitHubSection", () => {
  beforeEach(() => {
    getGitHubOverviewMock.mockReset();
  });

  it("renders the fetched public GitHub bio", async () => {
    getGitHubOverviewMock.mockResolvedValue(overview());

    const markup = renderToStaticMarkup(await GitHubSection());
    expect(markup).toContain("github-profile-bio");
    expect(markup).toContain("Test bio from the public GitHub profile.");
    expect(markup).toContain("Live from the GitHub API.");
  });

  it("omits the bio paragraph when the profile has no bio", async () => {
    const fallback = overview({
      source: "fallback",
      profile: {
        login: "Maheshmsss",
        htmlUrl: "https://github.com/Maheshmsss",
        bio: null,
        publicRepos: 10,
        followers: 0,
      },
      fallbackCapturedAt: "2026-12-29",
    });
    getGitHubOverviewMock.mockResolvedValue(fallback);

    const markup = renderToStaticMarkup(await GitHubSection());
    expect(markup).not.toContain("github-profile-bio");
    expect(markup).toContain("Dated snapshot.");
  });
});
