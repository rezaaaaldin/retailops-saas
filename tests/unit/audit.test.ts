import { describe, expect, it } from "vitest";
import { sanitizeAuditMetadata } from "@/core/audit/audit.service";

describe("Audit Log Sanitization", () => {
  it("redacts sensitive credentials and secrets recursively", () => {
    const sanitized = sanitizeAuditMetadata({
      role: "ADMIN",
      password: "plain-password",
      nested: {
        token: "jwt-123",
        passwordHash: "salt:hash",
        locationId: "loc_1",
      },
    }) as Record<string, unknown>;

    expect(sanitized.role).toBe("ADMIN");
    expect(sanitized.password).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).token).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).passwordHash).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).locationId).toBe(
      "loc_1"
    );
  });
});
