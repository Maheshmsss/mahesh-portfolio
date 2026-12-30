import {
  Activity,
  ArrowUpRight,
  GitFork,
  History,
  RefreshCw,
  Star,
} from "lucide-react";
import { profile, projects } from "@/content";
import { GithubIcon } from "@/components/icons/github-icon";
import { SectionHeading } from "@/components/ui/section-heading";
import { getGitHubOverview } from "@/lib/github";
import { formatDate } from "@/lib/utils";

const LANGUAGE_CLASSES: Record<string, string> = {
  Python: "lang-python",
  TypeScript: "lang-typescript",
  JavaScript: "lang-javascript",
  HTML: "lang-html",
  CSS: "lang-css",
  "Jupyter Notebook": "lang-notebook",
};

export async function GitHubSection() {
  const overview = await getGitHubOverview();
  const isLive = overview.source === "live";
  const visibleRepos = overview.repos.slice(0, 6);
  const featuredSummaries = new Map(
    projects.map((project) => [project.repoName.split("/")[1], project.summary]),
  );

  return (
    <section
      id="github"
      className="section section--line"
      aria-labelledby="github-heading"
    >
      <div className="container-wide">
        <SectionHeading
          index="05"
          label="GitHub"
          title={
            <span id="github-heading">
              Code in the open.
              <br />
              <span className="text-amber">Context included.</span>
            </span>
          }
          description={
            <div className="section-heading-actions">
              <p>
                Public repositories, pulled from the GitHub API and cached for
                six hours. If the API is unavailable or rate-limited, this
                section shows a dated snapshot instead of an empty state.
              </p>
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                <GithubIcon size={15} />
                github.com/{profile.githubHandle}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          }
        />

        <div className="github-layout">
          <aside className="github-overview" aria-label="GitHub profile summary">
            <div className="github-profile">
              <span className="github-avatar" aria-hidden="true">
                MN
              </span>
              <div>
                <p className="github-handle">@{overview.profile.login}</p>
                {overview.profile.bio && (
                  <p className="github-profile-bio">{overview.profile.bio}</p>
                )}
                <p className="github-profile-note">
                  Public GitHub profile · {profile.location.display}
                </p>
              </div>
            </div>

            <dl className="github-stats">
              <div>
                <dt>Public repos</dt>
                <dd>{overview.stats.publicRepos}</dd>
              </div>
              <div>
                <dt>Stars on listed repos</dt>
                <dd>{overview.stats.totalStars}</dd>
              </div>
              <div>
                <dt>Primary language</dt>
                <dd>{overview.stats.topLanguage ?? "Not listed"}</dd>
              </div>
            </dl>

            <div className="github-source-note">
              {isLive ? (
                <>
                  <Activity size={15} aria-hidden="true" />
                  <p>
                    <strong>Live from the GitHub API.</strong> Responses are
                    cached for six hours to stay within rate limits and keep the
                    page fast.
                  </p>
                </>
              ) : (
                <>
                  <History size={15} aria-hidden="true" />
                  <p>
                    <strong>Dated snapshot.</strong> The live GitHub API was
                    unavailable, so this section uses data captured on{" "}
                    {formatDate(
                      overview.fallbackCapturedAt ?? "2026-12-29",
                    )}
                    .
                  </p>
                </>
              )}
            </div>

            <a
              href={overview.profile.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary github-profile-btn"
            >
              <GithubIcon size={15} />
              Open GitHub profile
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </aside>

          <div className="github-repos" aria-label="Public repositories">
            {visibleRepos.map((repo) => {
              const description =
                repo.description ??
                featuredSummaries.get(repo.name) ??
                "No description provided in the repository metadata.";
              return (
                <article key={repo.name} className="github-repo">
                  <header className="github-repo-head">
                    <h3>
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {repo.name}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    </h3>
                    {repo.isFeatured && (
                      <span className="github-featured">Featured here</span>
                    )}
                  </header>
                  <p className="github-repo-description">{description}</p>
                  <footer className="github-repo-meta">
                    <span className="github-repo-lang">
                      <span
                        className={`lang-dot ${
                          LANGUAGE_CLASSES[repo.language ?? ""] ?? ""
                        }`}
                        aria-hidden="true"
                      />
                      {repo.language ?? "Language not listed"}
                    </span>
                    <span>
                      <Star size={13} aria-hidden="true" />
                      {repo.stars}
                    </span>
                    <span>
                      <GitFork size={13} aria-hidden="true" />
                      {repo.forks}
                    </span>
                    <span>
                      <RefreshCw size={12} aria-hidden="true" />
                      Updated {formatDate(repo.updatedAt)}
                    </span>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>

        {isLive && overview.events.length > 0 && (
          <div className="github-activity" aria-label="Recent public GitHub activity">
            <p className="github-activity-title">
              <Activity size={14} aria-hidden="true" />
              Recent public activity
            </p>
            <ul>
              {overview.events.map((event) => (
                <li key={event.id}>
                  <span className="github-activity-dot" aria-hidden="true" />
                  <span>{event.summary}</span>
                  <time dateTime={event.createdAt}>
                    {formatDate(event.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
