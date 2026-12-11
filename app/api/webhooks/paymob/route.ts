import { NextResponse, type NextRequest } from "next/server";
import { paymob } from "@/adapters/payment/paymob";
import {
  applySuccessfulPayment,
  markPaymentFailed,
} from "@/modules/billing/application/payments";

// Paymob "transaction processed" callback. The ONLY place a payment becomes "succeeded":
// the browser return page is never trusted.
export async function POST(request: NextRequest) {
  if (!paymob.isConfigured()) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const event = paymob.verifyWebhook(body, request.nextUrl.searchParams);
  if (!event) return NextResponse.json({ error: "invalid signature" }, { status: 401 });

  if (event.succeeded) {
    await applySuccessfulPayment({
      paymentId: event.reference,
      providerRef: event.providerRef,
      amountCents: event.amountCents,
      raw: event.raw,
    });
  } else {
    await markPaymentFailed(event.reference, event.providerRef, event.raw);
  }

  // Always 200 for a valid signature, so Paymob stops retrying.
  return NextResponse.json({ ok: true });
}
