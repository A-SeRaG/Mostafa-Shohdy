import { createHmac, timingSafeEqual } from "node:crypto";

// Field order for the "transaction processed" callback, from Paymob's docs:
// https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
const FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

function pick(obj: Record<string, unknown>, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined,
      obj,
    );
}

/** Concatenate the callback's `obj` fields in Paymob's order (booleans as lowercase strings). */
export function paymobHmacString(obj: Record<string, unknown>): string {
  return FIELDS.map((f) => {
    const v = pick(obj, f);
    return v === undefined || v === null ? "" : String(v);
  }).join("");
}

export function computePaymobHmac(obj: Record<string, unknown>, secret: string): string {
  return createHmac("sha512", secret).update(paymobHmacString(obj)).digest("hex");
}

export function isValidPaymobHmac(
  obj: Record<string, unknown>,
  received: string | null,
  secret: string,
): boolean {
  if (!received) return false;
  const expected = Buffer.from(computePaymobHmac(obj, secret), "hex");
  const given = Buffer.from(received.toLowerCase(), "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
