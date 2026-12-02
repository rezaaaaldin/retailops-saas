import { describe, expect, it } from "vitest";
import {
  buildCsvContent,
  computeAtv,
  computePeriodDeltaPercent,
  sanitizeCsvCell,
} from "@/modules/analytics/analytics.math";

describe("Analytics Math & CSV Export Safety", () => {
  it("computes Average Transaction Value and period delta safely", () => {
    expect(computeAtv(500000, 10)).toBe(50000);
    expect(computeAtv(0, 0)).toBe(0);

    expect(computePeriodDeltaPercent(150, 100)).toBe(50);
    expect(computePeriodDeltaPercent(150, 0)).toBeNull();
  });

  it("neutralizes CSV formula injection payloads and escapes commas/quotes", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(sanitizeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@HYPERLINK")).toBe("'@HYPERLINK");
    expect(sanitizeCsvCell('Kopi "Arabika", 250g')).toBe(
      '"Kopi ""Arabika"", 250g"'
    );
  });

  it("builds valid CRLF CSV output", () => {
    const csv = buildCsvContent(
      ["Periode", "Total"],
      [
        ["2026-11-01", 100000],
        ["2026-11-02", 250000],
      ]
    );
    expect(csv).toBe("Periode,Total\r\n2026-11-01,100000\r\n2026-11-02,250000");
  });
});
