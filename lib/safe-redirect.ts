/** Accepts only paths on this site, so `?redirect=` can't send people elsewhere. */
export function getSafeRedirect(value: string | string[] | undefined, fallback = "/workspace") {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;

  const base = "http://internal.invalid";

  try {
    const url = new URL(value, base);

    return url.origin === base ? `${url.pathname}${url.search}` : fallback;
  } catch {
    return fallback;
  }
}
