"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const SAFE_LINK = /^(https?:\/\/|\/|#|mailto:)/i;

const components: Components = {
  a: ({ href, children }) => {
    if (typeof href !== "string" || !SAFE_LINK.test(href)) {
      return <span>{children}</span>;
    }
    const external = /^https?:\/\//i.test(href);
    return (
      <a
        href={href}
        {...(external
          ? { target: "_blank", rel: "noopener noreferrer nofollow" }
          : {})}
      >
        {children}
      </a>
    );
  },
};

/**
 * Renders assistant markdown without raw HTML. react-markdown escapes HTML by
 * default (rehype-raw is intentionally not installed) and the link renderer
 * rejects non-http(s) and non-relative URLs.
 */
export function AssistantMarkdown({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {text}
    </ReactMarkdown>
  );
}
