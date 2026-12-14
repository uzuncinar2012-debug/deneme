// Ödeme onaylandığında yapılan işlemler. Hem Stripe webhook'u hem de yönetici onayı bu
// tek fonksiyonu kullanır; böylece kart ödemesi ile elle onay aynı sonucu üretir.

import { notify } from "@/lib/platform.server";

export async function fulfilPayment(db, payment, note = "") {
  if (!payment) throw new Error("Ödeme kaydı bulunamadı.");
  if (payment.status === "onaylandi") return { already: true };

  const sr = db.asServiceRole.entities;
  const now = new Date();

  if (payment.type === "premium") {
    const months = payment.months || 1;
    const user = await sr.User.get(payment.user_id);
    const base = user.premium_until && new Date(user.premium_until) > now ? new Date(user.premium_until) : now;
    const expires = new Date(base);
    expires.setMonth(expires.getMonth() + months);
    await sr.User.update(payment.user_id, { premium_until: expires.toISOString() });

    const subs = await sr.Subscription.filter({ user_id: payment.user_id, status: "beklemede" }, { limit: 1 });
    const sub = subs.items?.[0];
    if (sub) {
      await sr.Subscription.update(sub.id, {
        status: "aktif",
        starts_at: now.toISOString(),
        expires_at: expires.toISOString(),
      });
    }
    await notify(db, {
      user_id: payment.user_id,
      title: "Premium üyeliğiniz aktif",
      body: `Üyeliğiniz ${expires.toLocaleDateString("tr-TR")} tarihine kadar geçerli.`,
      type: "uyelik",
      link: "/premium",
    });
  } else if (payment.type === "kredi") {
    const user = await sr.User.get(payment.user_id);
    await sr.User.update(payment.user_id, {
      ai_bonus_credits: (user.ai_bonus_credits || 0) + (payment.credits || 0),
    });
    await notify(db, {
      user_id: payment.user_id,
      title: "Kredileriniz yüklendi",
      body: `${payment.credits} yapay zekâ kredisi hesabınıza eklendi.`,
      type: "kredi",
      link: "/ai-kumas",
    });
  } else if (payment.type === "promosyon") {
    const promotion = await sr.Promotion.get(payment.reference_id);
    const ends = new Date();
    ends.setDate(ends.getDate() + (promotion.days || 30));
    await sr.Promotion.update(promotion.id, {
      status: "aktif",
      starts_at: now.toISOString(),
      ends_at: ends.toISOString(),
    });
    if (promotion.type === "featured_product" && promotion.product_id) {
      await sr.Product.update(promotion.product_id, { featured: true });
    } else {
      await sr.Store.update(promotion.store_id, { featured: true });
    }
    await notify(db, {
      user_id: payment.user_id,
      title: "Vitrin paketiniz yayında",
      body: `${promotion.days} gün boyunca öne çıkanlarda görüneceksiniz.`,
      type: "odeme",
      link: "/panel/promosyon",
    });
  } else if (payment.type === "siparis") {
    const ids = (payment.reference_id || "").split(",").filter(Boolean);
    for (const id of ids) {
      await sr.Order.update(id, { payment_status: "odendi", status: "hazirlaniyor" });
      const order = await sr.Order.get(id);
      await notify(db, {
        user_id: order.buyer_id,
        title: "Ödemeniz onaylandı",
        body: `${order.order_no} numaralı siparişiniz hazırlanıyor.`,
        type: "odeme",
        link: `/siparislerim/${order.id}`,
      });
      await notify(db, {
        user_id: order.seller_id,
        title: "Ödeme onaylandı",
        body: `${order.order_no} numaralı sipariş hazırlanabilir.`,
        type: "siparis",
        link: "/panel/siparisler",
      });
    }
  } else if (payment.type === "numune") {
    const request = await sr.SampleRequest.get(payment.reference_id);
    await sr.SampleRequest.update(request.id, { status: "odendi" });
    await notify(db, {
      user_id: request.seller_id,
      title: "Numune ödemesi alındı",
      body: `"${request.product_name}" numunesi için ödeme alındı, kargoya hazırlayabilirsiniz.`,
      type: "odeme",
      link: "/panel/numuneler",
    });
  }

  await sr.Payment.update(payment.id, { status: "onaylandi", note });
  return { already: false };
}