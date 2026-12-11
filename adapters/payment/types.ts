// Port: anything that can take a payment. Paymob today, Fawry or others later.
export type CheckoutInput = {
  reference: string; // our payments.id, echoed back by the provider
  amountCents: number;
  currency: string;
  itemName: string;
  customer: { fullName: string; email: string; phone: string };
  returnUrl: string;
  notificationUrl: string;
};

export type CheckoutResult = { redirectUrl: string };

export type VerifiedPaymentEvent = {
  reference: string; // our payments.id
  providerRef: string; // provider transaction id (idempotency key)
  succeeded: boolean;
  amountCents: number;
  raw: unknown;
};

export interface PaymentProvider {
  readonly name: "paymob" | "fawry";
  isConfigured(): boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** Returns null when the signature is invalid. */
  verifyWebhook(body: unknown, query: URLSearchParams): VerifiedPaymentEvent | null;
}
