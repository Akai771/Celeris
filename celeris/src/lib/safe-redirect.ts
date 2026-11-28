// Only allow same-site relative paths, so ?next= cannot send users to another domain.
export function safeNext(next: unknown, fallback = "/cloud"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
