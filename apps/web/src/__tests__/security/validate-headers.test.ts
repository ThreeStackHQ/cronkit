/**
 * SEC-005: Header Injection Validation Tests
 */

import { describe, it, expect } from "vitest";
import { validateHeaders } from "../../lib/validate-headers";

describe("Header Validation (SEC-005)", () => {
  it("allows valid headers", () => {
    const result = validateHeaders({
      "X-Custom-Header": "value",
      Authorization: "Bearer token",
    });
    expect(result.ok).toBe(true);
  });

  it("allows null/undefined headers", () => {
    expect(validateHeaders(null).ok).toBe(true);
    expect(validateHeaders(undefined).ok).toBe(true);
  });

  it("blocks CRLF in header name", () => {
    const result = validateHeaders({ "X-Bad\r\nHeader": "value" });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("Invalid header name");
  });

  it("blocks CRLF in header value", () => {
    const result = validateHeaders({ "X-Custom": "value\r\nInjected: evil" });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("CRLF");
  });

  it("blocks Host header", () => {
    const result = validateHeaders({ Host: "evil.com" });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("Forbidden header");
  });

  it("blocks Content-Length header", () => {
    const result = validateHeaders({ "Content-Length": "9999" });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("Forbidden header");
  });

  it("blocks Transfer-Encoding header", () => {
    const result = validateHeaders({ "Transfer-Encoding": "chunked" });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("Forbidden header");
  });

  it("is case-insensitive for forbidden header check", () => {
    const result = validateHeaders({ host: "evil.com" });
    expect(result.ok).toBe(false);
  });
});
