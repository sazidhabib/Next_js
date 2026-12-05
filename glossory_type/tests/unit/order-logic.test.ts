import { describe, expect, it } from "vitest";
import {
  calculateShippingFeePaisa,
  canTransitionOrderStatus,
  generateOrderNumber,
  getStockActionForTransition,
  verifySslCommerzAmountParity,
} from "@/features/orders/services/order-logic";

describe("calculateShippingFeePaisa", () => {
  const insideDhaka = { feePaisa: 7000, freeOverPaisa: 150000 };
  const flatOnly = { feePaisa: 13000, freeOverPaisa: null };

  it("charges zone fee below threshold and waives it at or above threshold", () => {
    expect(calculateShippingFeePaisa(0, insideDhaka)).toBe(0);
    expect(calculateShippingFeePaisa(149900, insideDhaka)).toBe(7000);
    expect(calculateShippingFeePaisa(150000, insideDhaka)).toBe(0);
    expect(calculateShippingFeePaisa(220000, insideDhaka)).toBe(0);
    expect(calculateShippingFeePaisa(500000, flatOnly)).toBe(13000);
  });
});

describe("generateOrderNumber", () => {
  it("formats GLS-YYYYMMDD-XXXXXX with unique random suffixes", () => {
    const fixed = new Date("2026-12-05T10:00:00.000Z");
    const a = generateOrderNumber(fixed);
    const b = generateOrderNumber(fixed);

    expect(a).toMatch(/^GLS-20261205-[A-Z0-9]{6}$/);
    expect(b).toMatch(/^GLS-20261205-[A-Z0-9]{6}$/);
    expect(a).not.toBe(b);
  });
});

describe("Order state machine & stock actions", () => {
  it("enforces valid status transitions and rejects terminal/backwards moves", () => {
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderStatus("CONFIRMED", "PACKED")).toBe(true);
    expect(canTransitionOrderStatus("PACKED", "SHIPPED")).toBe(true);
    expect(canTransitionOrderStatus("SHIPPED", "DELIVERED")).toBe(true);
    expect(canTransitionOrderStatus("DELIVERED", "RETURNED")).toBe(true);

    expect(canTransitionOrderStatus("DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransitionOrderStatus("CANCELLED", "CONFIRMED")).toBe(false);
    expect(canTransitionOrderStatus("RETURNED", "SHIPPED")).toBe(false);
  });

  it("computes correct inventory stock actions per transition", () => {
    expect(getStockActionForTransition("PENDING_PAYMENT", "CONFIRMED")).toBe(
      "COMMIT_RESERVATION"
    );
    expect(getStockActionForTransition("PENDING_PAYMENT", "CANCELLED")).toBe(
      "RELEASE_RESERVATION"
    );
    expect(getStockActionForTransition("PENDING_CONFIRMATION", "CANCELLED")).toBe(
      "RESTOCK"
    );
    expect(getStockActionForTransition("DELIVERED", "RETURNED")).toBe(
      "RESTOCK"
    );
    expect(getStockActionForTransition("CONFIRMED", "PACKED")).toBe("NONE");
    expect(getStockActionForTransition("CANCELLED", "CONFIRMED")).toBe("NONE");
  });
});

describe("verifySslCommerzAmountParity", () => {
  it("accepts exact BDT amount match and rejects tampering or foreign currency", () => {
    expect(
      verifySslCommerzAmountParity({
        expectedTotalPaisa: 122000,
        paidAmount: "1220.00",
        currency: "BDT",
      })
    ).toBe(true);

    expect(
      verifySslCommerzAmountParity({
        expectedTotalPaisa: 122050,
        paidAmount: 1220.5,
        currency: "bdt",
      })
    ).toBe(true);

    expect(
      verifySslCommerzAmountParity({
        expectedTotalPaisa: 122000,
        paidAmount: "1219.00",
        currency: "BDT",
      })
    ).toBe(false);

    expect(
      verifySslCommerzAmountParity({
        expectedTotalPaisa: 122000,
        paidAmount: "1220.00",
        currency: "USD",
      })
    ).toBe(false);
  });
});
