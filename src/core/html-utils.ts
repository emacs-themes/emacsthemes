/**
 * Escapes special characters in a string for use in HTML, preventing XSS.
 *
 * @param str - The string to escape.
 * @returns The escaped string.
 */
export function escapeHtml(str: string): string {
  const map = new Map<string, string>([
    ["&", "&amp;"],
    ["<", "&lt;"],
    [">", "&gt;"],
    ['"', "&quot;"],
    ["'", "&#039;"],
  ]);

  return str.replaceAll(/[&<>"']/g, (m) => map.get(m) ?? "");
}

/**
 * Returns a normalized `http:`/`https:` URL string, or undefined for unsafe values.
 *
 * Unparseable URLs (for example relative paths), non-http(s) schemes
 * (`javascript:`, `data:`, ...), and credential-bearing URLs are never
 * linked. The returned value is the normalized URL (`new URL(url).toString()`),
 * so escaping/encoding is applied consistently before the value reaches an
 * `href` attribute.
 *
 * Note: unlike {@link normalizeRepositoryUrl} (which derives a canonical
 * HTTPS identity for matching), this helper renders the original link target:
 * an `http:` scheme and query/fragment are preserved. Both reject credentials.
 *
 * @param {string} url - The candidate link URL.
 * @returns {string | undefined} The normalized URL when safe, or undefined.
 */
export function toSafeUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);

    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      if (parsed.username !== "" || parsed.password !== "") {
        return undefined;
      }

      return parsed.toString();
    }
  } catch {
    // Unparseable URLs (for example relative paths) are never linked.
  }

  return undefined;
}
