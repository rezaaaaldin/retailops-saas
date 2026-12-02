import { describe, expect, it } from "vitest";
import {
  createLocationSchema,
  inviteMemberSchema,
  registerWorkspaceSchema,
} from "@/modules/company/validators";

describe("Company Module Validators", () => {
  it("validates workspace registration and normalizes currency/email", () => {
    const parsed = registerWorkspaceSchema.parse({
      companyName: "Nusantara Mart",
      ownerName: "Budi Santoso",
      email: "Budi@Nusantara.id",
      password: "Password123!",
      timezone: "Asia/Jakarta",
      currency: "idr",
    });

    expect(parsed.email).toBe("budi@nusantara.id");
    expect(parsed.currency).toBe("IDR");
  });

  it("validates location code format and uppercases it", () => {
    const parsed = createLocationSchema.parse({
      name: "Cabang Selatan",
      code: "jkt-02",
    });
    expect(parsed.code).toBe("JKT-02");

    expect(() =>
      createLocationSchema.parse({
        name: "Cabang Invalid",
        code: "JKT 02!",
      })
    ).toThrow();
  });

  it("validates member invitation payload", () => {
    const parsed = inviteMemberSchema.parse({
      email: "staff@urbanliving.id",
      name: "Siti Rahma",
      role: "STAFF",
      locationScopeMode: "RESTRICTED",
      allowedLocationIds: ["loc_1"],
    });
    expect(parsed.role).toBe("STAFF");
    expect(parsed.allowedLocationIds).toEqual(["loc_1"]);
  });
});
