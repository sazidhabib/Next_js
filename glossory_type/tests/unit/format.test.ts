import { describe, expect, it } from "vitest";
import {
  formatBdt,
  isValidBdPhone,
  isVariantSellable,
  normalizeBdPhone,
} from "@/lib/format";

describe("formatBdt", () => {
  it("formats whole BDT amounts without decimals", () => {
    expect(formatBdt(0)).toBe("৳0");
    expect(formatBdt(125000)).toBe("৳1,250");
    expect(formatBdt(7000)).toBe("৳70");
  });

  it("formats fractional paisa with two decimal places", () => {
    expect(formatBdt(125050)).toBe("৳1,250.50");
    expect(formatBdt(5)).toBe("৳0.05");
  });

  it("handles negative amounts cleanly", () => {
    expect(formatBdt(-15000)).toBe("-৳150");
  });
});

describe("Bangladesh phone normalization and validation", () => {
  it("normalizes +88, 88, spaces, and hyphens", () => {
    expect(normalizeBdPhone("+8801712345678")).toBe("01712345678");
    expect(normalizeBdPhone("8801812-345 678")).toBe("01812345678");
    expect(normalizeBdPhone(" 01912345678 ")).toBe("01912345678");
  });

  it("validates BD operator prefixes 013-019 and rejects invalid numbers", () => {
    expect(isValidBdPhone("01312345678")).toBe(true);
    expect(isValidBdPhone("+8801712345678")).toBe(true);
    expect(isValidBdPhone("01912345678")).toBe(true);

    expect(isValidBdPhone("01112345678")).toBe(false);
    expect(isValidBdPhone("01212345678")).toBe(false);
    expect(isValidBdPhone("0171234567")).toBe(false);
    expect(isValidBdPhone("017123456789")).toBe(false);
    expect(isValidBdPhone("abc")).toBe(false);
  });
});

describe("isVariantSellable", () => {
  const fixedNow = new Date("2026-12-05T12:00:00.000Z");

  it("allows active variants with positive unreserved stock and no expiry", () => {
    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 5,
          reservedQty: 2,
          expiryDate: null,
        },
        fixedNow
      )
    ).toBe(true);
  });

  it("rejects inactive or fully reserved variants", () => {
    expect(
      isVariantSellable(
        {
          isActive: false,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: null,
        },
        fixedNow
      )
    ).toBe(false);

    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 3,
          reservedQty: 3,
          expiryDate: null,
        },
        fixedNow
      )
    ).toBe(false);
  });

  it("rejects expired or expiring-today variants and allows future expiry dates", () => {
    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: "2026-12-04",
        },
        fixedNow
      )
    ).toBe(false);

    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: "2026-12-05",
        },
        fixedNow
      )
    ).toBe(false);

    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: "2026-12-06",
        },
        fixedNow
      )
    ).toBe(true);

    expect(
      isVariantSellable(
        {
          isActive: true,
          stockQty: 10,
          reservedQty: 0,
          expiryDate: new Date("2027-01-15T00:00:00.000Z"),
        },
        fixedNow
      )
    ).toBe(true);
  });
});
