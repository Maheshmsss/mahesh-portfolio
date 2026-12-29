"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Menu, X } from "lucide-react";
import { navItems, profile } from "@/content";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

const SECTION_IDS = ["top", "projects", "about", "skills", "education", "github", "contact"];

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const reduceMotion = usePrefersReducedMotion();
  // The menu is tied to the pathname it was opened on, so client-side
  // navigation (including browser back/forward) closes it without an effect.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const [activeSection, setActiveSection] = useState("top");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const updateActiveSection = () => {
      const marker = window.scrollY + Math.min(window.innerHeight * 0.32, 220);
      // Pick the section nearest above the marker by its document position.
      // SECTION_IDS follows navigation order, which differs from the page
      // order (Projects is navigated before About but rendered after it), so
      // the last matching entry in that array is not the right answer.
      let current = "top";
      let closestTop = -Infinity;
      for (const id of SECTION_IDS) {
        const element = document.getElementById(id);
        if (element && element.offsetTop <= marker && element.offsetTop > closestTop) {
          closestTop = element.offsetTop;
          current = id;
        }
      }
      // Treat the bottom of the page as the contact section even when the
      // contact block is shorter than the viewport.
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 8;
      if (nearBottom) current = "contact";
      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, [isHome]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className={cn("site-header", scrolled && "is-scrolled")}>
      <div className="container-wide header-inner">
        <Link
          href="/"
          className="brand"
          onClick={() => setMenuPath(null)}
        >
          <BrandMark size={38} />
          <span className="brand-copy">
            <span className="brand-name">{profile.name}</span>
            <span className="brand-role">AI Engineer · Hyderabad</span>
          </span>
          <span className="sr-only">— home</span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary">
          <ul>
            {navItems.map((item) => {
              const active = isHome && activeSection === item.sectionId;
              return (
                <li key={item.sectionId}>
                  <Link
                    href={item.href}
                    className={cn("nav-link", active && "is-active")}
                    aria-current={active ? "location" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-actions">
          <Link href="/resume" className="btn btn-secondary btn-sm resume-btn">
            <FileText size={15} aria-hidden="true" />
            Resume
          </Link>
          <ThemeToggle />
          <button
            type="button"
            className="icon-button menu-toggle"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuPath(menuOpen ? null : pathname)}
          >
            {menuOpen ? (
              <X size={19} aria-hidden="true" />
            ) : (
              <Menu size={19} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              type="button"
              className="mobile-nav-backdrop"
              aria-label="Close navigation menu"
              tabIndex={-1}
              onClick={() => setMenuPath(null)}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            />
            <motion.nav
              id="mobile-navigation"
              className="mobile-nav"
              aria-label="Mobile primary"
              initial={reduceMotion ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
            >
              <ul>
                {navItems.map((item, index) => {
                  const active = isHome && activeSection === item.sectionId;
                  return (
                    <li key={item.sectionId}>
                      <Link
                        href={item.href}
                        className={cn("mobile-nav-link", active && "is-active")}
                        aria-current={active ? "location" : undefined}
                        onClick={() => setMenuPath(null)}
                      >
                        <span className="mobile-nav-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link
                href="/resume"
                className="btn btn-primary mobile-nav-resume"
                onClick={() => setMenuPath(null)}
              >
                <FileText size={16} aria-hidden="true" />
                View resume
              </Link>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
