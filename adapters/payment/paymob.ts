import "server-only";
import { env } from "@/lib/env";
import { isValidPaymobHmac } from "./paymob-hmac";
import type {
  CheckoutInput,
  CheckoutResult,
  PaymentProvider,
  VerifiedPaymentEvent,
} from "./types";

// Paymob Intention API + Unified Checkout.
// Docs: https://developers.paymob.com/paymob-docs/developers/intention-apis/create-intention
export const paymob: PaymentProvider = {
  name: "paymob",

  isConfigured() {
    return Boolean(
      process.env.PAYMOB_SECRET_KEY &&
        process.env.PAYMOB_PUBLIC_KEY &&
        process.env.PAYMOB_INTEGRATION_ID &&
        process.env.PAYMOB_HMAC_SECRET,
    );
  },

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const [firstName, ...rest] = input.customer.fullName.trim().split(/\s+/);
    const res = await fetch(`${env.paymob.baseUrl()}/v1/intention/`, {
      method: "POST",
      headers: {
        Authorization: `Token ${env.paymob.secretKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountCents,
        currency: input.currency,
        payment_methods: [env.paymob.integrationId()],
        items: [{ name: input.itemName, amount: input.amountCents, quantity: 1 }],
        billing_data: {
          first_name: firstName || "NA",
          last_name: rest.join(" ") || "NA",
          email: input.customer.email,
          phone_number: input.customer.phone || "NA",
        },
        special_reference: input.reference,
        redirection_url: input.returnUrl,
        notification_url: input.notificationUrl,
      }),
    });
    if (!res.ok) {
      throw new Error(`Paymob intention failed: ${res.status} ${await res.text()}`);
    }
    const data = (await res.json()) as { client_secret: string };
    const url = new URL(`${env.paymob.baseUrl()}/unifiedcheckout/`);
    url.searchParams.set("publicKey", env.paymob.publicKey());
    url.searchParams.set("clientSecret", data.client_secret);
    return { redirectUrl: url.toString() };
  },

  verifyWebhook(body: unknown, query: URLSearchParams): VerifiedPaymentEvent | null {
    const obj = (body as { obj?: Record<string, unknown> })?.obj;
    if (!obj) return null;
    if (!isValidPaymobHmac(obj, query.get("hmac"), env.paymob.hmacSecret())) return null;

    const order = (obj.order ?? {}) as Record<string, unknown>;
    const reference = String(order.merchant_order_id ?? "");
    if (!reference) return null;

    return {
      reference,
      providerRef: String(obj.id),
      succeeded: obj.success === true && obj.pending !== true,
      amountCents: Number(obj.amount_cents ?? 0),
      raw: body,
    };
  },
};
