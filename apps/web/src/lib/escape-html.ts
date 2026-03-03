/**
 * HTML escaping for safe inclusion of user-generated content in emails.
 *
 * SEC-007
 */

const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const ESCAPE_RE = /[&<>"']/g;

export function escapeHtml(str: string): string {
  return str.replace(ESCAPE_RE, (char) => ESCAPE_MAP[char] ?? char);
}
