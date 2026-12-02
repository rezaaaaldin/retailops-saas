import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/core/auth/password";
import { createSessionToken, verifySessionToken } from "@/core/auth/session";

describe("Authentication & Session Core", () => {
  it("hashes and verifies passwords securely", async () => {
    const hash = await hashPassword("RetailOps#2026");
    expect(hash).toContain(":");
    expect(await verifyPassword("RetailOps#2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
    expect(await verifyPassword("anything", "malformed-hash")).toBe(false);
  });

  it("creates and verifies signed session tokens", () => {
    const token = createSessionToken({
      userId: "user_123",
      activeTenantId: "tenant_abc",
    });

    const verified = verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("user_123");
    expect(verified?.activeTenantId).toBe("tenant_abc");
  });

  it("rejects tampered or expired session tokens", () => {
    const token = createSessionToken({
      userId: "user_123",
      activeTenantId: "tenant_abc",
    });
    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifySessionToken(tampered)).toBeNull();

    const expired = createSessionToken(
      { userId: "user_123", activeTenantId: null },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();
  });
});
