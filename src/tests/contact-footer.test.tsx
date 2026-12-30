// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/footer";
import { Contact } from "@/components/sections/contact";
import { linkedinDisplay, profile } from "@/content";

const EXPECTED_EMAIL = "maheshchnayak24@gmail.com";
const EXPECTED_LINKEDIN =
  "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/";
const EXPECTED_GITHUB = "https://github.com/Maheshmsss";

describe("Contact section", () => {
  it("renders clickable email, LinkedIn, and GitHub links from the central config", () => {
    expect(profile.publicEmail).toBe(EXPECTED_EMAIL);
    expect(profile.linkedinUrl).toBe(EXPECTED_LINKEDIN);
    expect(profile.githubUrl).toBe(EXPECTED_GITHUB);
    expect(linkedinDisplay).toBe(
      "linkedin.com/in/mahesh-chandra-nayak-9a4355376",
    );

    const markup = renderToStaticMarkup(<Contact />);

    expect(markup).toContain(`href="mailto:${EXPECTED_EMAIL}"`);
    expect(markup).toContain(EXPECTED_EMAIL);
    expect(markup).toContain(`href="${EXPECTED_LINKEDIN}"`);
    expect(markup).toContain("linkedin.com/in/mahesh-chandra-nayak-9a4355376");
    expect(markup).toContain(`href="${EXPECTED_GITHUB}"`);
    expect(markup).toContain("github.com/Maheshmsss");

    // Each direct channel appears once, without the old placeholder message.
    expect(markup.match(/href="mailto:/g)).toHaveLength(1);
    expect(markup.split(`href="${EXPECTED_LINKEDIN}"`).length - 1).toBe(1);
    expect(markup.split(`href="${EXPECTED_GITHUB}"`).length - 1).toBe(1);
    expect(markup).not.toContain("not published yet");
  });
});

describe("Footer", () => {
  it("shows email, LinkedIn, GitHub, and copyright information", () => {
    const markup = renderToStaticMarkup(<Footer />);

    expect(markup).toContain(`href="mailto:${EXPECTED_EMAIL}"`);
    expect(markup).toContain(EXPECTED_EMAIL);
    expect(markup).toContain(`href="${EXPECTED_LINKEDIN}"`);
    expect(markup).toContain("LinkedIn");
    expect(markup).toContain(`href="${EXPECTED_GITHUB}"`);
    expect(markup).toContain("GitHub · Maheshmsss");
    expect(markup).toContain(`© ${new Date().getFullYear()} ${profile.name}`);
  });
});
