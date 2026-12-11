import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  computePaymobHmac,
  isValidPaymobHmac,
  paymobHmacString,
} from "@/adapters/payment/paymob-hmac";

const obj = {
  id: 192036465,
  pending: false,
  amount_cents: 185000,
  success: true,
  is_auth: false,
  is_capture: false,
  is_standalone_payment: true,
  is_voided: false,
  is_refunded: false,
  is_3d_secure: true,
  integration_id: 4097558,
  has_parent_transaction: false,
  order: { id: 217503754, merchant_order_id: "pay-1" },
  created_at: "2026-12-11T20:00:00.000000",
  currency: "EGP",
  error_occured: false,
  owner: 1600977,
  source_data: { pan: "2346", type: "card", sub_type: "MasterCard" },
};

describe("Paymob HMAC", () => {
  it("concatenates fields in the documented order", () => {
    expect(paymobHmacString(obj)).toBe(
      "1850002026-12-11T20:00:00.000000EGPfalsefalse192036465" +
        "4097558truefalsefalsefalsetruefalse2175037541600977false" +
        "2346MasterCardcardtrue",
    );
  });

  it("accepts a matching signature and rejects a tampered body", () => {
    const secret = "test-secret";
    const hmac = createHmac("sha512", secret).update(paymobHmacString(obj)).digest("hex");
    expect(computePaymobHmac(obj, secret)).toBe(hmac);
    expect(isValidPaymobHmac(obj, hmac, secret)).toBe(true);
    expect(isValidPaymobHmac({ ...obj, amount_cents: 1 }, hmac, secret)).toBe(false);
    expect(isValidPaymobHmac(obj, null, secret)).toBe(false);
  });
});
