import { expect, test } from "@playwright/test";

const RUN_E2E = process.env.RUN_E2E === "1";

test.describe("Storefront COD Checkout to Admin Fulfillment E2E", () => {
  test.skip(!RUN_E2E, "Set RUN_E2E=1 against a running seeded server to execute");

  test("shopper filters product, checks out via COD, admin ships, and /track reflects SHIPPED", async ({
    page,
  }) => {
    // 1. Storefront Home -> Category -> Product Detail
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/c/beauty/skincare");
    await expect(page.getByRole("heading", { name: "Skincare" })).toBeVisible();

    await page.getByRole("link", { name: /GlowVeda Vitamin C/i }).first().click();
    await expect(
      page.getByRole("heading", { name: /GlowVeda Vitamin C/i })
    ).toBeVisible();

    // 2. Add to Bag & proceed to Checkout
    await page.getByRole("button", { name: /Add to Bag/i }).first().click();
    await expect(page.getByText(/Your Shopping Bag/i)).toBeVisible();
    await page.getByRole("link", { name: "Checkout" }).click();

    // 3. Complete Bangladesh COD Checkout
    await page.getByLabel(/Full Name/i).fill("Nusrat Jahan");
    await page.getByLabel(/Bangladesh Mobile/i).fill("01712345678");
    await page.getByLabel(/District/i).fill("Dhaka");
    await page.getByLabel(/Area \/ Thana/i).fill("Dhanmondi");
    await page.getByLabel(/Street \/ House/i).fill("House 12, Road 4");
    await page.getByRole("button", { name: /Place COD Order/i }).click();

    await expect(page).toHaveURL(/\/order\/confirmed\?order=GLS-/);
    const url = new URL(page.url());
    const orderNumber = url.searchParams.get("order") ?? "";
    expect(orderNumber).toMatch(/^GLS-/);

    // 4. Admin Login -> Confirm & Ship
    await page.goto("/admin/login");
    await page
      .getByLabel(/Email or BD Phone/i)
      .fill(process.env.SEED_ADMIN_EMAIL || "admin@glossory.local");
    await page
      .getByLabel(/Password/i)
      .fill(process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!");
    await page.getByRole("button", { name: /Sign in to Admin/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/orders");
    await page.getByRole("link", { name: orderNumber }).click();

    // Confirm COD order
    await page.getByLabel(/Next Status/i).selectOption("CONFIRMED");
    await page.getByRole("button", { name: /Apply Status Update/i }).click();
    await expect(page.getByText(/Order transitioned to CONFIRMED/i)).toBeVisible();

    // Pack & Ship with courier tracking
    await page.getByLabel(/Next Status/i).selectOption("PACKED");
    await page.getByRole("button", { name: /Apply Status Update/i }).click();
    await page.getByLabel(/Next Status/i).selectOption("SHIPPED");
    await page.getByLabel(/Courier Name/i).fill("Pathao");
    await page.getByLabel(/Tracking Code/i).fill("PTH-998877");
    await page.getByRole("button", { name: /Apply Status Update/i }).click();

    // 5. Verify Public Order Tracker reflects SHIPPED
    await page.goto(`/track?order=${encodeURIComponent(orderNumber)}`);
    await page.getByLabel(/Mobile Number/i).fill("01712345678");
    await page.getByRole("button", { name: /^Track$/i }).click();

    await expect(page.getByText("SHIPPED")).toBeVisible();
    await expect(page.getByText("PTH-998877")).toBeVisible();
  });
});
