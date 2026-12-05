import { AppError } from "@/lib/api-error";
import { getEnv } from "@/lib/env";
import type {
  InitiatePaymentInput,
  InitiatePaymentResult,
  PaymentAdapter,
  VerifiedPaymentResult,
} from "../types/payment";

interface SslCommerzConfig {
  storeId: string;
  storePassword: string;
  baseUrl: string;
}

function readSslCommerzConfig(): SslCommerzConfig {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  const sandbox =
    (process.env.SSLCOMMERZ_SANDBOX ?? "true").trim().toLowerCase() !== "false";

  if (!storeId || !storePassword) {
    throw new AppError(
      503,
      "PAYMENT_GATEWAY_UNCONFIGURED",
      "Online payment gateway (SSLCommerz) is not configured yet. Please select Cash on Delivery."
    );
  }

  return {
    storeId,
    storePassword,
    baseUrl: sandbox
      ? "https://sandbox.sslcommerz.com"
      : "https://securepay.sslcommerz.com",
  };
}

export async function initiateSslCommerzPayment(
  input: InitiatePaymentInput
): Promise<InitiatePaymentResult> {
  const config = readSslCommerzConfig();
  const { APP_URL } = getEnv();
  const baseAppUrl = APP_URL.replace(/\/+$/, "");

  const params = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: (input.totalPaisa / 100).toFixed(2),
    currency: "BDT",
    tran_id: input.orderNumber,
    success_url: `${baseAppUrl}/api/payments/sslcommerz/success`,
    fail_url: `${baseAppUrl}/api/payments/sslcommerz/fail`,
    cancel_url: `${baseAppUrl}/api/payments/sslcommerz/cancel`,
    ipn_url: `${baseAppUrl}/api/payments/sslcommerz/ipn`,
    shipping_method: "Courier",
    product_name: input.productSummary.slice(0, 200) || "Glossory Order",
    product_category: "Beauty & Wellness",
    product_profile: "physical-goods",
    cus_name: input.customerName,
    cus_email: input.customerEmail || "customer@glossory.local",
    cus_add1: input.streetAddress,
    cus_city: input.district,
    cus_state: input.area,
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: input.customerPhone,
    ship_name: input.customerName,
    ship_add1: input.streetAddress,
    ship_city: input.district,
    ship_state: input.area,
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  });

  const response = await fetch(`${config.baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new AppError(
      502,
      "PAYMENT_GATEWAY_ERROR",
      "Failed to connect to SSLCommerz payment gateway"
    );
  }

  const data = (await response.json()) as {
    status?: string;
    failedreason?: string;
    GatewayPageURL?: string;
    sessionkey?: string;
  };

  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    throw new AppError(
      502,
      "PAYMENT_GATEWAY_REJECTED",
      data.failedreason || "Unable to initiate online payment session"
    );
  }

  return {
    gatewayUrl: data.GatewayPageURL,
    sessionKey: data.sessionkey ?? "",
  };
}

export async function validateSslCommerzTransaction(
  valId: string
): Promise<VerifiedPaymentResult> {
  const config = readSslCommerzConfig();
  const url = new URL(`${config.baseUrl}/validator/api/validationserverAPI.php`);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url.toString(), {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new AppError(
      502,
      "PAYMENT_VALIDATION_ERROR",
      "Failed to verify transaction with SSLCommerz"
    );
  }

  const raw = (await response.json()) as Record<string, unknown>;
  const status = typeof raw.status === "string" ? raw.status : "";
  const valid = status === "VALID" || status === "VALIDATED";

  return {
    valid,
    status,
    amount: String(raw.amount ?? "0"),
    currency: String(raw.currency_type ?? raw.currency ?? ""),
    tranId: String(raw.tran_id ?? ""),
    bankTranId: String(raw.bank_tran_id ?? ""),
    raw,
  };
}

export class SslCommerzPaymentAdapter implements PaymentAdapter {
  initiate(input: InitiatePaymentInput): Promise<InitiatePaymentResult> {
    return initiateSslCommerzPayment(input);
  }

  verifyTransaction(valId: string): Promise<VerifiedPaymentResult> {
    return validateSslCommerzTransaction(valId);
  }
}
