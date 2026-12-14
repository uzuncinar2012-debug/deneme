import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { DEFAULT_SETTINGS, getSettings, notify } from "@/lib/platform.server";
import { fulfilPayment } from "@/lib/payment-fulfil.server";

function requireAdmin(user) {
  if (user?.role !== "admin") {
    const error = new Error("Bu işlem için yönetici yetkisi gerekiyor.");
    error.status = 403;
    throw error;
  }
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const [users, stores, products, orders, payments, samples, contacts, reports] = await Promise.all([
      db.asServiceRole.entities.User.list({ sort: "-created_date", limit: 200 }),
      db.asServiceRole.entities.Store.list({ sort: "-created_date", limit: 200 }),
      db.asServiceRole.entities.Product.list({ sort: "-created_date", limit: 300 }),
      db.asServiceRole.entities.Order.list({ sort: "-created_date", limit: 300 }),
      db.asServiceRole.entities.Payment.list({ sort: "-created_date", limit: 200 }),
      db.asServiceRole.entities.SampleRequest.list({ sort: "-created_date", limit: 200 }),
      db.asServiceRole.entities.ContactMessage.list({ sort: "-created_date", limit: 100 }),
      db.asServiceRole.entities.SustainabilityReport.list({ sort: "-created_date", limit: 300 }),
    ]);
    const orderList = orders.items || [];
    const paymentList = payments.items || [];
    const paidOrders = orderList.filter((o) => o.payment_status === "odendi" && o.status !== "iptal");
    const commission = paidOrders.reduce((s, o) => s + (o.commission_amount || 0), 0);
    const gmv = paidOrders.reduce((s, o) => s + (o.total || 0), 0);
    const byType = (type) =>
      paymentList.filter((p) => p.type === type && p.status === "onaylandi").reduce((s, p) => s + (p.amount || 0), 0);

    const monthly = new Map();
    for (const order of paidOrders) {
      const d = new Date(order.created_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = monthly.get(key) || { month: key, gmv: 0, commission: 0 };
      entry.gmv += order.total || 0;
      entry.commission += order.commission_amount || 0;
      monthly.set(key, entry);
    }

    return {
      counts: {
        users: (users.items || []).length,
        stores: (stores.items || []).length,
        products: (products.items || []).length,
        orders: orderList.length,
        pendingPayments: paymentList.filter((p) => ["beklemede", "bildirildi"].includes(p.status)).length,
        openSamples: (samples.items || []).filter((s) => ["beklemede", "onaylandi", "odendi"].includes(s.status)).length,
        newContacts: (contacts.items || []).filter((c) => c.status === "yeni").length,
        certificates: (reports.items || []).length,
      },
      revenue: {
        gmv: Math.round(gmv),
        commission: Math.round(commission),
        premium: Math.round(byType("premium")),
        credits: Math.round(byType("kredi")),
        promotion: Math.round(byType("promosyon")),
        total: Math.round(commission + byType("premium") + byType("kredi") + byType("promosyon")),
      },
      monthly: Array.from(monthly.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6),
      pendingPayments: paymentList.filter((p) => ["beklemede", "bildirildi"].includes(p.status)).slice(0, 12),
      recentOrders: orderList.slice(0, 8),
      recentContacts: (contacts.items || []).slice(0, 6),
    };
  });

export const listAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const users = await db.asServiceRole.entities.User.list({ sort: "-created_date", limit: 200 });
    return { items: users.items || [] };
  });

export const updateUserAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      verified: z.boolean().optional(),
      account_type: z.enum(["corporate", "merchant", "consumer"]).optional(),
      entrepreneur_status: z.enum(["none", "woman", "young", "small"]).optional(),
      premium_months: z.number().int().min(0).max(24).optional(),
      bonus_credits: z.number().int().min(0).max(1000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const patch = {};
    if (data.verified !== undefined) patch.verified = data.verified;
    if (data.account_type) patch.account_type = data.account_type;
    if (data.entrepreneur_status) patch.entrepreneur_status = data.entrepreneur_status;
    if (data.bonus_credits !== undefined) patch.ai_bonus_credits = data.bonus_credits;
    if (data.premium_months) {
      const expires = new Date();
      expires.setMonth(expires.getMonth() + data.premium_months);
      patch.premium_until = expires.toISOString();
    }
    const updated = await db.asServiceRole.entities.User.update(data.id, patch);
    if (data.premium_months) {
      await db.asServiceRole.entities.Subscription.create({
        user_id: data.id,
        user_name: updated.full_name || updated.email,
        plan: "premium",
        status: "aktif",
        starts_at: new Date().toISOString(),
        expires_at: patch.premium_until,
        months: data.premium_months,
        price: 0,
        campaign: "none",
        is_free_campaign: false,
      });
    }
    await notify(db, {
      user_id: data.id,
      title: "Hesabınız güncellendi",
      body: "Yönetici hesabınızda güncelleme yaptı.",
      type: "sistem",
      link: "/profil",
    });
    return { ok: true };
  });

export const listAdminProducts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const page = await db.asServiceRole.entities.Product.list({ sort: "-created_date", limit: 200 });
    return { items: page.items || [] };
  });

export const updateProductAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      status: z.enum(["active", "paused", "rejected", "pending"]).optional(),
      featured: z.boolean().optional(),
      is_demo: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const patch = {};
    if (data.status) patch.status = data.status;
    if (data.featured !== undefined) patch.featured = data.featured;
    if (data.is_demo !== undefined) patch.is_demo = data.is_demo;
    await db.asServiceRole.entities.Product.update(data.id, patch);
    return { ok: true };
  });

export const listAdminOrders = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const [orders, samples] = await Promise.all([
      db.asServiceRole.entities.Order.list({ sort: "-created_date", limit: 200 }),
      db.asServiceRole.entities.SampleRequest.list({ sort: "-created_date", limit: 200 }),
    ]);
    return { orders: orders.items || [], samples: samples.items || [] };
  });

export const listAdminPayments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const page = await db.asServiceRole.entities.Payment.list({ sort: "-created_date", limit: 200 });
    return { items: page.items || [] };
  });

export const approvePayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), approve: z.boolean(), note: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const payment = await db.asServiceRole.entities.Payment.get(data.id);
    if (payment.status === "onaylandi") throw new Error("Bu ödeme zaten onaylanmış.");

    if (!data.approve) {
      await db.asServiceRole.entities.Payment.update(payment.id, { status: "reddedildi", note: data.note || "" });
      await notify(db, {
        user_id: payment.user_id,
        title: "Ödeme onaylanmadı",
        body: data.note || "Ödeme bildiriminiz reddedildi. Lütfen destek ile iletişime geçin.",
        type: "odeme",
        link: "/hesabim",
      });
      return { ok: true };
    }

    await fulfilPayment(db, payment, data.note || "");
    return { ok: true };
  });

export const getAdminSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const settings = await getSettings(db);
    const page = await db.asServiceRole.entities.PlatformSetting.filter({ key: "main" }, { limit: 1 });
    return { settings, rowId: page.items?.[0]?.id || null, defaults: DEFAULT_SETTINGS };
  });

export const saveAdminSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      free_daily_credits: z.number().min(0).max(1000),
      free_image_limit: z.number().min(0).max(100),
      credit_pack_size: z.number().min(1).max(1000),
      credit_pack_price: z.number().min(0).max(100000),
      premium_price_monthly: z.number().min(0).max(100000),
      commission_corporate: z.number().min(0).max(0.5),
      commission_merchant: z.number().min(0).max(0.5),
      featured_store_price: z.number().min(0).max(100000),
      featured_product_price: z.number().min(0).max(100000),
      spotlight_price: z.number().min(0).max(100000),
      water_per_kg: z.number().min(0).max(100000),
      co2_per_kg: z.number().min(0).max(1000),
      waste_factor: z.number().min(0).max(10),
      reference_price_per_meter: z.number().min(0).max(100000),
      support_campaign_months: z.number().min(0).max(12),
      banner_text: z.string().max(300).optional(),
      banner_link: z.string().max(300).optional(),
      method_note: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const page = await db.asServiceRole.entities.PlatformSetting.filter({ key: "main" }, { limit: 1 });
    const row = page.items?.[0];
    if (row) await db.asServiceRole.entities.PlatformSetting.update(row.id, data);
    else await db.asServiceRole.entities.PlatformSetting.create({ key: "main", ...data });
    return { ok: true };
  });

export const listAdminPromotions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    const [promotions, contacts] = await Promise.all([
      db.asServiceRole.entities.Promotion.list({ sort: "-created_date", limit: 100 }),
      db.asServiceRole.entities.ContactMessage.list({ sort: "-created_date", limit: 100 }),
    ]);
    return { promotions: promotions.items || [], contacts: contacts.items || [] };
  });

export const setContactStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), status: z.enum(["yeni", "okundu", "yanitlandi"]) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const db = context.getBase44();
    await db.asServiceRole.entities.ContactMessage.update(data.id, { status: data.status });
    return { ok: true };
  });