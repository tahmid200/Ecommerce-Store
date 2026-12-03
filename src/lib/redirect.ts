// Only same-origin relative paths are allowed as post-login redirect targets
// (blocks open redirects such as "//evil.com" or "/\evil.com").
export function safeNext(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}

export function signInUrl(next?: string): string {
  const target = safeNext(next, "");
  return target ? `/sign-in?next=${encodeURIComponent(target)}` : "/sign-in";
}
