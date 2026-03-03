/**
 * Header injection validation — blocks CRLF injection and forbidden headers.
 *
 * SEC-005
 */

const FORBIDDEN_HEADERS = new Set([
  "host",
  "content-length",
  "transfer-encoding",
  "connection",
  "keep-alive",
  "upgrade",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
]);

const CRLF_PATTERN = /[\r\n]/;
const VALID_HEADER_NAME = /^[a-zA-Z0-9\-_]+$/;

export interface HeaderValidationResult {
  ok: boolean;
  reason?: string;
}

export function validateHeaders(
  headers: Record<string, string> | null | undefined
): HeaderValidationResult {
  if (!headers) return { ok: true };

  for (const [name, value] of Object.entries(headers)) {
    if (!VALID_HEADER_NAME.test(name)) {
      return { ok: false, reason: `Invalid header name: "${name}"` };
    }
    if (CRLF_PATTERN.test(name)) {
      return { ok: false, reason: `Header name contains CRLF: "${name}"` };
    }
    if (CRLF_PATTERN.test(value)) {
      return { ok: false, reason: `Header value contains CRLF for: "${name}"` };
    }
    if (FORBIDDEN_HEADERS.has(name.toLowerCase())) {
      return { ok: false, reason: `Forbidden header: "${name}"` };
    }
  }

  return { ok: true };
}
