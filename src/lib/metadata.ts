import type { Metadata } from "next";
import { siteConfig } from "@/content";
import { absoluteUrl } from "@/lib/site-url";

const SHARED_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — AI Engineer building AI systems that show their work.`,
};

const SHARED_TWITTER_IMAGE = {
  url: "/twitter-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — AI Engineer building AI systems that show their work.`,
};

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}

/**
 * Builds complete metadata for a subpage.
 *
 * Next.js replaces nested metadata objects from parent segments rather than
 * deep-merging them, so a page that only sets `title`, `description`, and
 * `canonical` would still inherit the root layout's Open Graph and Twitter
 * title, description, URL, and image. This helper keeps every field in sync
 * with the page and explicitly includes the generated social images.
 */
export function pageMetadata({
  title,
  description,
  path,
  keywords,
}: PageMetadataOptions): Metadata {
  const url = absoluteUrl(path);
  // Matches the document title produced by the root layout's title template.
  const socialTitle = `${title} | ${siteConfig.name}`;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url,
      siteName: siteConfig.name,
      title: socialTitle,
      description,
      images: [SHARED_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [SHARED_TWITTER_IMAGE],
    },
  };
}
