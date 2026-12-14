import { createFileRoute } from "@tanstack/react-router";

// Stripe webhook'u. İmza doğrulanmadan hiçbir ödeme onaylanmaz; sunucuya özel modüller
// yalnızca handler içinde yüklenir.
export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const { verifyStripeSignature } = await import("@/lib/stripe.server");
        const verified = await verifyStripeSignature({ request: request.clone() });
        if (!verified) return Response.json({ error: "Unauthorized" }, { status: 401 });

        let event = null;
        try {
          event = JSON.parse(verified.payload);
        } catch {
          return Response.json({ error: "invalid payload" }, { status: 400 });
        }

        const type = event?.type;
        const session = event?.data?.object;

        if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
          if (session?.metadata?.base44_test_checkout === "true") {
            return Response.json({ received: true, skipped: "base44 self-test" });
          }

          const paid = type === "checkout.session.async_payment_succeeded" || session?.payment_status === "paid";
          const paymentId = session?.metadata?.payment_id;

          if (paid && paymentId) {
            const { fulfilPayment } = await import("@/lib/payment-fulfil.server");
            const db = context.getBase44();
            const payment = await db.asServiceRole.entities.Payment.get(paymentId).catch(() => null);
            if (payment) {
              const amountMatches =
                Math.round(session.amount_total || 0) === Math.round(Number(payment.amount) * 100);
              if (amountMatches) {
                await fulfilPayment(db, payment, "Stripe kart ödemesi");
              } else {
                console.error("stripe_amount_mismatch", paymentId, session.amount_total, payment.amount);
              }
            }
          }
        }

        return Response.json({ received: true });
      },
    },
  },
});