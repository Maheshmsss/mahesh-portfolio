"use client";

import { useEffect, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Hydration-safe replacement for Motion's `useReducedMotion`.
 *
 * Motion reads `matchMedia` synchronously during the first client render, so
 * a visitor with "reduce motion" enabled gets `true` on the client while the
 * server rendered `false`. React treats the difference as a hydration
 * mismatch and re-renders from the root, which resets `<html data-theme>` to
 * its server default and discards a stored light-theme preference.
 *
 * Starting from `false` on both sides and reading the media query after mount
 * keeps hydration stable. The UI switches to its reduced-motion presentation
 * on the next commit and keeps following later operating-system changes.
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => setPrefersReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return prefersReduced;
}
