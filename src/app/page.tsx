import type { Metadata } from "next";
import { education, profile, projects, skillGroups, siteConfig } from "@/content";
import { About } from "@/components/sections/about";
import { Contact } from "@/components/sections/contact";
import { Education } from "@/components/sections/education";
import { GitHubSection } from "@/components/sections/github-section";
import { Hero } from "@/components/sections/hero";
import { Projects } from "@/components/sections/projects";
import { Skills } from "@/components/sections/skills";
import { absoluteUrl } from "@/lib/site-url";

export const revalidate = 21600;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        url: absoluteUrl("/"),
        name: siteConfig.name,
        description: siteConfig.description,
        inLanguage: "en-IN",
        publisher: { "@id": `${absoluteUrl("/")}#person` },
      },
      {
        "@type": "Person",
        "@id": `${absoluteUrl("/")}#person`,
        name: profile.name,
        url: absoluteUrl("/"),
        image: absoluteUrl("/icon.svg"),
        jobTitle: profile.role,
        description: profile.summary,
        email: profile.publicEmail ?? undefined,
        address: {
          "@type": "PostalAddress",
          addressLocality: profile.location.city,
          addressRegion: profile.location.region,
          addressCountry: "IN",
        },
        alumniOf: education.map((item) => ({
          "@type": "CollegeOrUniversity",
          name: item.institution,
        })),
        sameAs: [profile.githubUrl, profile.linkedinUrl].filter(
          (url): url is string => Boolean(url),
        ),
        knowsAbout: skillGroups.flatMap((group) =>
          group.skills.map((skill) => skill.name),
        ),
        subjectOf: projects.map((project) => ({
          "@type": "SoftwareSourceCode",
          name: project.name,
          description: project.summary,
          codeRepository: project.repoUrl,
          programmingLanguage: "Python",
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <About />
      <Projects />
      <Skills />
      <Education />
      <GitHubSection />
      <Contact />
    </>
  );
}
