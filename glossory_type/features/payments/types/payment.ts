export interface InitiatePaymentInput {
  orderNumber: string;
  totalPaisa: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  district: string;
  area: string;
  streetAddress: string;
  productSummary: string;
}

export interface InitiatePaymentResult {
  gatewayUrl: string;
  sessionKey: string;
}

export interface VerifiedPaymentResult {
  valid: boolean;
  status: string;
  amount: string;
  currency: string;
  tranId: string;
  bankTranId: string;
  raw: Record<string, unknown>;
}

export interface PaymentAdapter {
  initiate(input: InitiatePaymentInput): Promise<InitiatePaymentResult>;
  verifyTransaction(valId: string): Promise<VerifiedPaymentResult>;
}
