export interface CourierDispatchInput {
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  district: string;
  area: string;
  streetAddress: string;
  codAmountPaisa: number;
}

export interface CourierDispatchResult {
  courierName: string;
  trackingCode: string;
}

export interface CourierAdapter {
  dispatch(input: CourierDispatchInput): Promise<CourierDispatchResult>;
  track(trackingCode: string): Promise<{ status: string; updatedAt: string }>;
}

/**
 * V1 manual courier adapter storing admin-entered courier & tracking IDs.
 * Ready to swap for Pathao, Steadfast, or RedX API adapters in V2.
 */
export class ManualCourierAdapter implements CourierAdapter {
  constructor(private readonly defaultCourier = "Manual Courier") {}

  async dispatch(input: CourierDispatchInput): Promise<CourierDispatchResult> {
    return {
      courierName: this.defaultCourier,
      trackingCode: input.orderNumber,
    };
  }

  async track(
    trackingCode: string
  ): Promise<{ status: string; updatedAt: string }> {
    return {
      status: `Tracking ${trackingCode} via manual courier`,
      updatedAt: new Date().toISOString(),
    };
  }
}
