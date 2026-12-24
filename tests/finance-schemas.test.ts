import { describe, expect, it } from "vitest";
import { amountSchema, dateSchema, formatAmount, nextUtcDay, normalizeAmount } from "../src/modules/finance/schemas";

describe("valores e datas financeiras", () => {
  it("preserva centavos e limites sem conversão para ponto flutuante", () => {
    expect(normalizeAmount("0001,2")).toBe("1.20");
    expect(normalizeAmount("999999999999,99")).toBe("999999999999.99");
    expect(formatAmount("999999999999.99")).toBe("999.999.999.999,99");
    for (const invalid of ["0", "0,00", "-1", "1,234", "1000000000000", "NaN", "1.000,00"]) {
      expect(amountSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("valida datas e calcula limite exclusivo em UTC", () => {
    expect(dateSchema.safeParse("2024-02-29").success).toBe(true);
    expect(dateSchema.safeParse("2023-02-29").success).toBe(false);
    expect(dateSchema.safeParse("9999-01-01").success).toBe(false);
    expect(nextUtcDay("2024-02-29")).toBe("2024-03-01T00:00:00.000Z");
  });
});
