import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { appOrigin, createCheckoutSession, retrieveSession } from "@/lib/stripe.server";
import { fulfilPayment } from "@/lib/payment-fulfil.server";

// Ödeme kaydı sunucuda oluşturulur; burada yalnızca sahibi olduğu kayıt için kart oturumu açılır.
export const startCardPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ payment_id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const payment = await db.asServiceRole.entities.Payment.get(data.payment_id);

    if (payment.user_id !== user.id) throw new Error("Bu ödeme kaydı size ait değil.");
    if (payment.status === "onaylandi") throw new Error("Bu ödeme zaten tamamlanmış.");
    if (!(Number(payment.amount) > 0)) throw new Error("Ödeme tutarı geçersiz.");

    const origin = appOrigin();
    const session = await createCheckoutSession({ payment, email: user.email, origin });

    await db.asServiceRole.entities.Payment.update(payment.id, {
      stripe_session_id: session.id,
      method: "kart",
    });

    return { url: session.url, session_id: session.id };
  });

// Ödemesi yarım kalan sipariş için yeniden kart ödemesi başlatır.
export const startOrderPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const order = await db.asServiceRole.entities.Order.get(data.order_id);

    if (order.buyer_id !== user.id) throw new Error("Bu sipariş size ait değil.");
    if (order.payment_status === "odendi") throw new Error("Bu siparişin ödemesi tamamlanmış.");
    if (order.status === "iptal") throw new Error("İptal edilen sipariş için ödeme alınmaz.");

    const pending = await db.asServiceRole.entities.Payment.filter(
      { user_id: user.id, type: "siparis", status: "beklemede" },
      { limit: 20, sort: "-created_date" },
    );
    const payment = (pending.items || []).find((p) => (p.reference_id || "").split(",").includes(order.id));
    if (!payment) throw new Error("Bu sipariş için bekleyen ödeme kaydı bulunamadı.");

    const origin = appOrigin();
    const session = await createCheckoutSession({ payment, email: user.email, origin });
    await db.asServiceRole.entities.Payment.update(payment.id, {
      stripe_session_id: session.id,
      method: "kart",
    });
    return { url: session.url };
  });

// Dönüş sayfası: oturum Stripe'tan sunucu tarafında doğrulanır; ödeme gerçekten alındıysa
// sipariş/üyelik/kredi aynı anda aktifleşir (webhook gecikse bile).
export const confirmCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ session_id: z.string().min(5).max(200) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const session = await retrieveSession(data.session_id);
    const paymentId = session?.metadata?.payment_id;
    if (!paymentId) return { status: "unknown" };

    const payment = await db.asServiceRole.entities.Payment.get(paymentId);
    if (payment.user_id !== user.id && user.role !== "admin") throw new Error("Yetkiniz yok.");

    const paid = ["paid", "no_payment_required"].includes(session.payment_status);
    const amountMatches = Math.round(session.amount_total || 0) === Math.round(Number(payment.amount) * 100);

    if (paid && amountMatches) {
      await fulfilPayment(db, payment, "Stripe kart ödemesi");
    }

    const fresh = await db.asServiceRole.entities.Payment.get(paymentId);
    return {
      status: fresh.status,
      type: fresh.type,
      amount: fresh.amount,
      description: fresh.description,
      paid: fresh.status === "onaylandi",
    };
  });