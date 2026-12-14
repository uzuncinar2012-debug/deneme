import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getCreditState, getSettings, isPremium, notify } from "@/lib/platform.server";

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      account_type: z.enum(["corporate", "merchant", "consumer"]),
      company_name: z.string().max(120).optional(),
      phone: z.string().max(30).optional(),
      city: z.string().max(60).optional(),
      tax_number: z.string().max(30).optional(),
      tax_office: z.string().max(60).optional(),
      website: z.string().max(200).optional(),
      about: z.string().max(600).optional(),
      entrepreneur_status: z.enum(["none", "woman", "young", "small"]).optional(),
      store_description: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const fresh = await db.asServiceRole.entities.User.get(user.id);
    if (fresh.account_type && fresh.account_type !== data.account_type) {
      throw new Error("Hesap türü daha önce belirlenmiş. Değişiklik için destek ile iletişime geçin.");
    }

    const settings = await getSettings(db);
    const isSeller = data.account_type !== "consumer";
    const entrepreneur = data.entrepreneur_status || "none";
    const eligible = isSeller && ["woman", "young", "small"].includes(entrepreneur);

    const patch = {
      account_type: data.account_type,
      phone: data.phone || "",
      city: data.city || "",
      company_name: data.company_name || "",
      tax_number: data.tax_number || "",
      tax_office: data.tax_office || "",
      website: data.website || "",
      about: data.about || "",
      entrepreneur_status: entrepreneur,
      onboarding_complete: true,
    };

    if (eligible && !isPremium(fresh)) {
      const months = settings.support_campaign_months || 2;
      const expires = new Date();
      expires.setMonth(expires.getMonth() + months);
      patch.premium_until = expires.toISOString();
      await db.asServiceRole.entities.Subscription.create({
        user_id: user.id,
        user_name: user.full_name || user.email,
        plan: "premium",
        campaign: entrepreneur,
        status: "aktif",
        starts_at: new Date().toISOString(),
        expires_at: expires.toISOString(),
        months,
        price: 0,
        is_free_campaign: true,
      });
    }

    await db.asServiceRole.entities.User.update(user.id, patch);

    if (isSeller) {
      const existing = await db.asServiceRole.entities.Store.filter({ created_by_id: user.id }, { limit: 1 });
      if (!existing.items?.length) {
        await db.asServiceRole.entities.Store.create({
          name: data.company_name || user.full_name || "Yeni Mağaza",
          type: data.account_type,
          city: data.city || "",
          description: data.store_description || data.about || "",
          phone: data.phone || "",
          website: data.website || "",
          sample_free: true,
          sample_price: 0,
          shipping_price: 0,
          status: data.account_type === "corporate" ? "pending" : "active",
        });
      }
    }

    await notify(db, {
      user_id: user.id,
      title: "Kurulum tamamlandı",
      body: isSeller
        ? "Mağazanız oluşturuldu. Ürün ekleyerek satışa başlayabilirsiniz."
        : "Hesabınız hazır. Esnaf mağazalarından kumaş keşfedebilirsiniz.",
      type: "sistem",
      link: isSeller ? "/panel" : "/pazaryeri",
    });

    return { account_type: data.account_type, premium: eligible, campaign: entrepreneur };
  });

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const settings = await getSettings(db);
    const user = await db.asServiceRole.entities.User.get(context.user.id);
    const state = await getCreditState(db, user, settings);
    const [subs, payments, notifications, orders, samples, stores] = await Promise.all([
      db.asServiceRole.entities.Subscription.filter({ user_id: user.id }, { limit: 20, sort: "-created_date" }),
      db.asServiceRole.entities.Payment.filter({ user_id: user.id }, { limit: 30, sort: "-created_date" }),
      db.asServiceRole.entities.Notification.filter({ user_id: user.id }, { limit: 30, sort: "-created_date" }),
      db.entities.Order.filter({ buyer_id: user.id }, { limit: 50, sort: "-created_date" }),
      db.entities.SampleRequest.filter({ buyer_id: user.id }, { limit: 50, sort: "-created_date" }),
      db.asServiceRole.entities.Store.filter({ created_by_id: user.id }, { limit: 1 }),
    ]);
    const unread = (notifications.items || []).filter((n) => !n.read).length;
    return {
      user,
      credits: state,
      subscription: (subs.items || []).find((s) => s.status === "aktif") || null,
      subscriptions: subs.items || [],
      payments: payments.items || [],
      notifications: notifications.items || [],
      unread,
      orders: orders.items || [],
      samples: samples.items || [],
      store: stores.items?.[0] || null,
      settings: {
        premiumPrice: settings.premium_price_monthly,
        creditPack: { size: settings.credit_pack_size, price: settings.credit_pack_price },
      },
    };
  });

export const purchasePremium = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ months: z.number().int().min(1).max(12) }))
  .handler(async ({ context, data }) => {
    const db = context.getBase44();
    const settings = await getSettings(db);
    const user = context.user;
    const amount = settings.premium_price_monthly * data.months;
    const payment = await db.asServiceRole.entities.Payment.create({
      user_id: user.id,
      user_name: user.full_name || user.email,
      type: "premium",
      description: `${data.months} ay premium üyelik`,
      amount,
      months: data.months,
      method: "kart",
      status: "beklemede",
    });
    await db.asServiceRole.entities.Subscription.create({
      user_id: user.id,
      user_name: user.full_name || user.email,
      plan: "premium",
      status: "beklemede",
      months: data.months,
      price: amount,
      campaign: "none",
      is_free_campaign: false,
    });
    await notify(db, {
      user_id: user.id,
      title: "Premium ödemenizi tamamlayın",
      body: `${data.months} ay premium üyelik için ödeme adımını tamamlayın; ödeme alındığında üyeliğiniz aktifleşir.`,
      type: "uyelik",
      link: "/premium",
    });
    return { payment_id: payment.id, amount };
  });

export const purchaseCredits = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ packs: z.number().int().min(1).max(10) }))
  .handler(async ({ context, data }) => {
    const db = context.getBase44();
    const settings = await getSettings(db);
    const user = context.user;
    const credits = settings.credit_pack_size * data.packs;
    const amount = settings.credit_pack_price * data.packs;
    const payment = await db.asServiceRole.entities.Payment.create({
      user_id: user.id,
      user_name: user.full_name || user.email,
      type: "kredi",
      description: `${credits} ek yapay zekâ kredisi`,
      amount,
      credits,
      method: "kart",
      status: "beklemede",
    });
    await notify(db, {
      user_id: user.id,
      title: "Kredi ödemenizi tamamlayın",
      body: `${credits} kredi için ödeme adımını tamamlayın; ödeme alındığında krediler hesabınıza eklenir.`,
      type: "kredi",
      link: "/kredi",
    });
    return { payment_id: payment.id, amount, credits };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    await db.entities.Notification.updateMany({ user_id: context.user.id, read: false }, { $set: { read: true } });
    return { ok: true };
  });

export const submitReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      store_id: z.string(),
      product_id: z.string().optional(),
      order_id: z.string().optional(),
      rating: z.number().int().min(1).max(5),
      comment: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    await db.asServiceRole.entities.Review.create({
      store_id: data.store_id,
      product_id: data.product_id || "",
      order_id: data.order_id || "",
      buyer_id: user.id,
      buyer_name: user.full_name || "Alıcı",
      rating: data.rating,
      comment: data.comment || "",
    });
    const all = await db.asServiceRole.entities.Review.filter({ store_id: data.store_id }, { limit: 500 });
    const items = all.items || [];
    const avg = items.reduce((s, r) => s + (r.rating || 0), 0) / (items.length || 1);
    await db.asServiceRole.entities.Store.update(data.store_id, {
      rating: Math.round(avg * 10) / 10,
      review_count: items.length,
    });
    return { ok: true };
  });

export const submitContactMessage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().min(2).max(120),
      email: z.string().email().max(160),
      subject: z.string().max(160).optional(),
      message: z.string().min(10).max(2000),
      account_type: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    await db.asServiceRole.entities.ContactMessage.create({
      name: data.name,
      email: data.email,
      subject: data.subject || "Genel",
      message: data.message,
      account_type: data.account_type || "",
      status: "yeni",
    });
    return { ok: true };
  });