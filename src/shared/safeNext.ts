/**
 * Where to go after sign-in, taken from `?next=`. Anyone can put anything in a URL,
 * so only a path on our own site is accepted (otherwise: "open redirect", a phishing aid).
 * Returns null when there is no usable value.
 */
export function safeNextPath(next: unknown): string | null {
  // Browsers treat "\" like "/" and silently drop tabs/newlines, so refuse both.
  if (typeof next !== 'string' || !next.startsWith('/') || /[\\\u0000-\u001f]/.test(next)) return null;
  const base = 'http://app.invalid';
  const url = new URL(next, base);
  // "//evil.com" is another site; "/..//evil.com" turns into one after normalising.
  if (url.origin !== base || url.pathname.startsWith('//')) return null;
  return url.pathname + url.search + url.hash;
}

/** Keeps `next` when switching between the sign-in and sign-up screens. */
export function withNext(href: string, next: string | null): string {
  return next ? `${href}?next=${encodeURIComponent(next)}` : href;
}
