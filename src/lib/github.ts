import {
  GITHUB_FALLBACK_CAPTURED_AT,
  githubFallbackProfile,
  githubFallbackRepos,
  projects,
  siteConfig,
} from "@/content";
import type {
  GitHubEventSummary,
  GitHubRepoSnapshot,
} from "@/content/types";
import { getGitHubToken } from "@/lib/env";

const GITHUB_API = "https://api.github.com";
export const GITHUB_REVALIDATE_SECONDS = 6 * 60 * 60;
const REQUEST_TIMEOUT_MS = 6000;
const MAX_REPOS = 30;
const MAX_EVENTS = 4;

interface GitHubUserResponse {
  login: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
}

interface GitHubRepoResponse {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  updated_at: string;
  archived: boolean;
  fork: boolean;
}

interface GitHubEventResponse {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload?: {
    action?: string;
    ref?: string;
    ref_type?: string;
    size?: number;
    commits?: unknown[];
  };
}

export interface GitHubOverview {
  source: "live" | "fallback";
  profile: {
    login: string;
    htmlUrl: string;
    bio: string | null;
    publicRepos: number;
    followers: number;
  };
  repos: GitHubRepoSnapshot[];
  events: GitHubEventSummary[];
  stats: {
    publicRepos: number;
    totalStars: number;
    totalForks: number;
    topLanguage: string | null;
  };
  fallbackCapturedAt?: string;
}

const featuredRepoNames = new Set(
  projects.map((project) => project.repoName.split("/")[1]),
);

function githubHeaders(token?: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    "User-Agent": "mahesh-portfolio",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function githubFetch<T>(path: string, token?: string): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: githubHeaders(token),
    next: { revalidate: GITHUB_REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub API responded with ${response.status}`);
  }
  return (await response.json()) as T;
}

function normalizeBio(value: string | null | undefined): string | null {
  const bio = value?.trim();
  return bio ? bio : null;
}

function mapRepo(repo: GitHubRepoResponse): GitHubRepoSnapshot {
  return {
    name: repo.name,
    htmlUrl: repo.html_url,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    updatedAt: repo.pushed_at || repo.updated_at,
    archived: repo.archived,
    isFeatured: featuredRepoNames.has(repo.name),
  };
}

function mapEvent(event: GitHubEventResponse): GitHubEventSummary {
  const repoName = event.repo.name.replace(`${siteConfig.githubUsername}/`, "");
  const action = event.payload?.action
    ? event.payload.action.charAt(0).toUpperCase() +
      event.payload.action.slice(1)
    : "Updated";
  const commitCount =
    event.payload?.commits?.length ?? event.payload?.size ?? 0;

  let summary: string;
  switch (event.type) {
    case "PushEvent":
      summary =
        commitCount > 0
          ? `Pushed ${commitCount} commit${commitCount === 1 ? "" : "s"} to ${repoName}`
          : `Pushed to ${repoName}`;
      break;
    case "CreateEvent":
      summary = `Created ${event.payload?.ref_type ?? "resource"}${
        event.payload?.ref ? ` ${event.payload.ref}` : ""
      } in ${repoName}`;
      break;
    case "PullRequestEvent":
      summary = `${action} a pull request in ${repoName}`;
      break;
    case "IssuesEvent":
      summary = `${action} an issue in ${repoName}`;
      break;
    case "WatchEvent":
      summary = `Starred ${repoName}`;
      break;
    case "ForkEvent":
      summary = `Forked ${repoName}`;
      break;
    default:
      summary = `${event.type.replace(/Event$/, "")} activity in ${repoName}`;
  }

  return {
    id: event.id,
    repoName,
    summary,
    createdAt: event.created_at,
  };
}

function computeStats(
  repos: GitHubRepoSnapshot[],
  publicRepos: number,
): GitHubOverview["stats"] {
  const languageCounts = new Map<string, number>();
  let totalStars = 0;
  let totalForks = 0;

  for (const repo of repos) {
    totalStars += repo.stars;
    totalForks += repo.forks;
    if (repo.language) {
      languageCounts.set(
        repo.language,
        (languageCounts.get(repo.language) ?? 0) + 1,
      );
    }
  }

  let topLanguage: string | null = null;
  let topCount = 0;
  for (const [language, count] of languageCounts) {
    if (count > topCount) {
      topLanguage = language;
      topCount = count;
    }
  }

  return { publicRepos, totalStars, totalForks, topLanguage };
}

function fallbackOverview(): GitHubOverview {
  const repos = [...githubFallbackRepos].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
  return {
    source: "fallback",
    profile: { ...githubFallbackProfile },
    repos,
    events: [],
    stats: computeStats(repos, githubFallbackProfile.publicRepos),
    fallbackCapturedAt: GITHUB_FALLBACK_CAPTURED_AT,
  };
}

/**
 * Fetches public GitHub data with Next.js fetch caching (6 hours). If the API
 * fails, times out, or is rate-limited, the section falls back to a dated
 * snapshot rather than showing an empty state or failing the page render.
 */
export async function getGitHubOverview(): Promise<GitHubOverview> {
  const token = getGitHubToken();
  const username = siteConfig.githubUsername;

  const [userResult, reposResult, eventsResult] = await Promise.allSettled([
    githubFetch<GitHubUserResponse>(`/users/${username}`, token),
    githubFetch<GitHubRepoResponse[]>(
      `/users/${username}/repos?per_page=100&sort=pushed`,
      token,
    ),
    githubFetch<GitHubEventResponse[]>(
      `/users/${username}/events/public?per_page=30`,
      token,
    ),
  ]);

  const fallback = fallbackOverview();
  const liveRepos =
    reposResult.status === "fulfilled" && Array.isArray(reposResult.value)
      ? reposResult.value
          .filter((repo) => !repo.fork)
          .map(mapRepo)
          .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
          .slice(0, MAX_REPOS)
      : null;

  if (!liveRepos || liveRepos.length === 0) {
    console.warn(
      "[github] Live repository data unavailable; using the dated snapshot.",
    );
    return fallback;
  }

  const liveUser =
    userResult.status === "fulfilled" ? userResult.value : null;
  const liveEvents =
    eventsResult.status === "fulfilled" && Array.isArray(eventsResult.value)
      ? eventsResult.value.slice(0, MAX_EVENTS).map(mapEvent)
      : [];

  const profile = liveUser
    ? {
        login: liveUser.login,
        htmlUrl: liveUser.html_url,
        bio: normalizeBio(liveUser.bio),
        publicRepos: liveUser.public_repos,
        followers: liveUser.followers,
      }
    : {
        ...githubFallbackProfile,
        publicRepos: Math.max(
          githubFallbackProfile.publicRepos,
          liveRepos.length,
        ),
      };

  if (userResult.status === "rejected") {
    console.warn("[github] Profile request failed; using partial data.");
  }
  if (eventsResult.status === "rejected") {
    console.warn("[github] Public events unavailable; omitting activity.");
  }

  return {
    source: "live",
    profile,
    repos: liveRepos,
    events: liveEvents,
    stats: computeStats(liveRepos, profile.publicRepos),
  };
}
