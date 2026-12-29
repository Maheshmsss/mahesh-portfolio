function normalizeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Canonical site origin, resolved in this order:
 * 1. NEXT_PUBLIC_SITE_URL (explicit, recommended for production)
 * 2. VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL (set automatically by Vercel)
 * 3. http://localhost:3000 for local development
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    const normalized = normalizeUrl(configured);
    if (normalized) return normalized;
  }

  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercel) {
    const normalized = normalizeUrl(
      vercel.startsWith("http") ? vercel : `https://${vercel}`,
    );
    if (normalized) return normalized;
  }

  return "http://localhost:3000";
}

export function absoluteUrl(path = "/"): string {
  return new URL(path, getSiteUrl()).toString();
}
