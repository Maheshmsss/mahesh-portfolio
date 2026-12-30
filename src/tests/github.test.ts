// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GITHUB_FALLBACK_CAPTURED_AT,
  githubFallbackProfile,
  githubFallbackRepos,
} from "@/content";
import { getGitHubOverview, GITHUB_REVALIDATE_SECONDS } from "@/lib/github";

const USER = {
  login: "Maheshmsss",
  html_url: "https://github.com/Maheshmsss",
  bio: "Test bio from the public GitHub profile.",
  public_repos: 12,
  followers: 3,
};

function repo(overrides: Record<string, unknown>) {
  return {
    name: "repo",
    html_url: "https://github.com/Maheshmsss/repo",
    description: "A repository",
    language: "Python",
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    archived: false,
    fork: false,
    ...overrides,
  };
}

const REPOS = [
  repo({
    name: "customer-support-resolution-agent",
    description: "Support agent",
    language: "Python",
    stargazers_count: 4,
    forks_count: 1,
    pushed_at: "2026-12-26T00:00:00Z",
  }),
  repo({
    name: "samanta-ai",
    description: null,
    language: "TypeScript",
    stargazers_count: 2,
    forks_count: 0,
    pushed_at: "2026-12-05T00:00:00Z",
    html_url: "https://github.com/Maheshmsss/samanta-ai",
  }),
  repo({
    name: "SmartEDA",
    description: "Local analytics",
    language: "Python",
    stargazers_count: 0,
    forks_count: 3,
    pushed_at: "2026-12-14T00:00:00Z",
    html_url: "https://github.com/Maheshmsss/SmartEDA",
  }),
  repo({
    name: "a-fork-to-ignore",
    fork: true,
    stargazers_count: 99,
  }),
];

const EVENTS = [
  {
    id: "e1",
    type: "PushEvent",
    repo: { name: "Maheshmsss/smarteda" },
    created_at: "2026-12-28T10:00:00Z",
    payload: { size: 2, commits: [{}, {}] },
  },
  {
    id: "e2",
    type: "CreateEvent",
    repo: { name: "Maheshmsss/proofchain-ai" },
    created_at: "2026-12-27T10:00:00Z",
    payload: { ref: "v1", ref_type: "tag" },
  },
  {
    id: "e3",
    type: "PullRequestEvent",
    repo: { name: "Maheshmsss/samanta-ai" },
    created_at: "2026-12-26T10:00:00Z",
    payload: { action: "opened" },
  },
  {
    id: "e4",
    type: "WatchEvent",
    repo: { name: "Maheshmsss/other" },
    created_at: "2026-12-25T10:00:00Z",
  },
  {
    id: "e5",
    type: "PushEvent",
    repo: { name: "Maheshmsss/other" },
    created_at: "2026-12-24T10:00:00Z",
  },
];

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(handler: (url: string, init?: RequestInit) => Promise<Response> | Response) {
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    handler(String(input), init),
  );
  vi.stubGlobal("fetch", mock);
  return mock;
}

function liveHandler(url: string): Response {
  if (url.endsWith("/users/Maheshmsss")) return json(USER);
  if (url.includes("/repos?")) return json(REPOS);
  if (url.includes("/events/public")) return json(EVENTS);
  return json({ message: "Not Found" }, 404);
}

describe("getGitHubOverview", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("maps live GitHub data, filters forks, and computes stats", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    stubFetch(liveHandler);

    const overview = await getGitHubOverview();
    expect(overview.source).toBe("live");
    expect(overview.fallbackCapturedAt).toBeUndefined();
    expect(overview.profile).toEqual({
      login: "Maheshmsss",
      htmlUrl: "https://github.com/Maheshmsss",
      bio: "Test bio from the public GitHub profile.",
      publicRepos: 12,
      followers: 3,
    });

    expect(overview.repos.map((item) => item.name)).toEqual([
      "customer-support-resolution-agent",
      "SmartEDA",
      "samanta-ai",
    ]);
    expect(overview.repos.some((item) => item.name === "a-fork-to-ignore")).toBe(false);
    expect(overview.repos.find((item) => item.name === "SmartEDA")?.isFeatured).toBe(true);
    expect(overview.repos.find((item) => item.name === "samanta-ai")?.description).toBeNull();

    expect(overview.stats).toEqual({
      publicRepos: 12,
      totalStars: 6,
      totalForks: 4,
      topLanguage: "Python",
    });
  });

  it("normalizes a null, blank, or omitted public bio to null", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");

    for (const bio of [null, "   ", undefined]) {
      stubFetch((url) => {
        if (url.endsWith("/users/Maheshmsss")) {
          return json({ ...USER, bio });
        }
        return liveHandler(url);
      });

      const overview = await getGitHubOverview();
      expect(overview.source).toBe("live");
      expect(overview.profile.bio).toBeNull();
    }
  });

  it("summarizes at most four public events", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    stubFetch(liveHandler);
    const overview = await getGitHubOverview();
    expect(overview.events).toHaveLength(4);
    expect(overview.events.map((event) => event.summary)).toEqual([
      "Pushed 2 commits to smarteda",
      "Created tag v1 in proofchain-ai",
      "Opened a pull request in samanta-ai",
      "Starred other",
    ]);
    expect(overview.events[0].repoName).toBe("smarteda");
  });

  it("requests cached GitHub endpoints with the expected headers", async () => {
    vi.stubEnv("GITHUB_TOKEN", "github-token-for-tests");
    const fetchMock = stubFetch(liveHandler);
    await getGitHubOverview();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const urls = fetchMock.mock.calls.map(([input]) => String(input)).sort();
    expect(urls).toEqual([
      "https://api.github.com/users/Maheshmsss",
      "https://api.github.com/users/Maheshmsss/events/public?per_page=30",
      "https://api.github.com/users/Maheshmsss/repos?per_page=100&sort=pushed",
    ]);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit & { next?: { revalidate: number } }];
    expect(init.next?.revalidate).toBe(GITHUB_REVALIDATE_SECONDS);
    expect(init.headers).toMatchObject({
      Accept: "application/vnd.github+json",
      "User-Agent": "mahesh-portfolio",
      Authorization: "Bearer github-token-for-tests",
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("omits the Authorization header when no token is configured", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    const fetchMock = stubFetch(liveHandler);
    await getGitHubOverview();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("falls back to the dated snapshot when every request fails", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch(() => json({ message: "rate limited" }, 403));

    const overview = await getGitHubOverview();
    expect(overview.source).toBe("fallback");
    expect(overview.fallbackCapturedAt).toBe(GITHUB_FALLBACK_CAPTURED_AT);
    expect(overview.repos).toHaveLength(githubFallbackRepos.length);
    expect(overview.profile).toEqual(githubFallbackProfile);
    expect(overview.events).toEqual([]);
    expect(overview.stats.publicRepos).toBe(githubFallbackProfile.publicRepos);
    expect(overview.stats.topLanguage).toBe("Python");

    const timestamps = overview.repos.map((item) => Date.parse(item.updatedAt));
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
    expect(warn).toHaveBeenCalled();
  });

  it("falls back when the repository list is empty or not an array", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch((url) => {
      if (url.includes("/repos?")) return json([]);
      return liveHandler(url);
    });
    expect((await getGitHubOverview()).source).toBe("fallback");

    stubFetch((url) => {
      if (url.includes("/repos?")) return json({ message: "unexpected" });
      return liveHandler(url);
    });
    expect((await getGitHubOverview()).source).toBe("fallback");
  });

  it("treats a network rejection as a fallback", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch(() => Promise.reject(new TypeError("fetch failed")));
    const overview = await getGitHubOverview();
    expect(overview.source).toBe("fallback");
  });

  it("keeps live repositories when only the profile and events requests fail", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch((url) => {
      if (url.endsWith("/users/Maheshmsss")) return json({ message: "boom" }, 500);
      if (url.includes("/events/public")) return json({ message: "boom" }, 500);
      return json(REPOS);
    });

    const overview = await getGitHubOverview();
    expect(overview.source).toBe("live");
    expect(overview.events).toEqual([]);
    expect(overview.profile.login).toBe(githubFallbackProfile.login);
    expect(overview.profile.bio).toBeNull();
    expect(overview.profile.publicRepos).toBe(
      Math.max(githubFallbackProfile.publicRepos, 3),
    );
    expect(overview.stats.publicRepos).toBe(overview.profile.publicRepos);
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
