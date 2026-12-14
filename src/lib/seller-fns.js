import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { commissionRateFor, getSettings, notify } from "@/lib/platform.server";

async function requireSeller(db, user) {
  const page = await db.asServiceRole.entities.Store.filter({ created_by_id: user.id }, { limit: 1 });
  const store = page.items?.[0];
  if (!store) throw new Error("Satıcı mağazanız bulunamadı. Önce mağaza kurulumunuzu tamamlayın.");
  return store;
}

export const getSellerDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const user = context.user;
    const store = await requireSeller(db, user);
    const settings = await getSettings(db);
    const [products, orders, samples, reports] = await Promise.all([
      db.asServiceRole.entities.Product.filter({ created_by_id: user.id }, { limit: 200, sort: "-created_date" }),
      db.asServiceRole.entities.Order.filter({ seller_id: user.id }, { limit: 200, sort: "-created_date" }),
      db.asServiceRole.entities.SampleRequest.filter({ seller_id: user.id }, { limit: 100, sort: "-created_date" }),
      db.asServiceRole.entities.SustainabilityReport.filter({ seller_id: user.id }, { limit: 100, sort: "-created_date" }),
    ]);
    const items = products.items || [];
    const orderItems = orders.items || [];
    const paid = orderItems.filter((o) => o.payment_status === "odendi" && o.status !== "iptal");
    const revenue = paid.reduce((s, o) => s + (o.total - o.commission_amount), 0);
    const pendingSamples = (samples.items || []).filter((s) => s.status === "beklemede").length;
    const lowStock = items.filter((p) => p.status === "active" && p.quantity_meters <= 50).length;

    return {
      store,
      settings: { commission: commissionRateFor(store.type, settings) },
      counts: {
        products: items.length,
        activeProducts: items.filter((p) => p.status === "active").length,
        orders: orderItems.length,
        openOrders: orderItems.filter((o) => ["odeme_bekliyor", "hazirlaniyor", "kargoda"].includes(o.status)).length,
        pendingSamples,
        lowStock,
        revenue: Math.round(revenue),
        commissionPaid: Math.round(paid.reduce((s, o) => s + (o.commission_amount || 0), 0)),
        metersSold: Math.round(paid.reduce((s, o) => s + (o.meters || 0), 0)),
        certificates: (reports.items || []).length,
      },
      recentOrders: orderItems.slice(0, 5),
      recentSamples: (samples.items || []).slice(0, 5),
      topProducts: items.sort((a, b) => (b.view_count || 0) - (a.view_count || 0)).slice(0, 4),
    };
  });

export const saveStore = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(120),
      city: z.string().max(60).optional(),
      description: z.string().max(1000).optional(),
      phone: z.string().max(30).optional(),
      website: z.string().max(200).optional(),
      logo_url: z.string().max(500).optional(),
      cover_url: z.string().max(500).optional(),
      sample_free: z.boolean().optional(),
      sample_price: z.number().min(0).max(10000).optional(),
      shipping_price: z.number().min(0).max(10000).optional(),
      min_order_note: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const store = await requireSeller(db, context.user);
    const updated = await db.asServiceRole.entities.Store.update(store.id, data);
    return updated;
  });

export const listSellerProducts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const page = await db.entities.Product.filter({ created_by_id: context.user.id }, { limit: 200, sort: "-created_date" });
    return { items: page.items || [] };
  });

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      name: z.string().min(2).max(160),
      description: z.string().max(2000).optional(),
      category: z.string().min(2).max(40),
      color: z.string().min(2).max(40),
      pattern: z.string().max(40).optional(),
      gsm: z.number().min(0).max(3000).optional(),
      width_cm: z.number().min(0).max(500).optional(),
      quantity_meters: z.number().min(0).max(1000000),
      min_order_meters: z.number().min(0.5).max(100000),
      price_per_meter: z.number().min(0).max(100000),
      quality_grade: z.enum(["A", "B", "C"]).optional(),
      defect_status: z.enum(["yok", "hafif", "belirgin"]).optional(),
      sample_available: z.boolean().optional(),
      image_url: z.string().max(500).optional(),
      composition: z.string().max(200).optional(),
      status: z.enum(["active", "paused"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const store = await requireSeller(db, user);
    const payload = {
      ...data,
      store_id: store.id,
      store_name: store.name,
      seller_name: store.name,
      seller_type: store.type,
      city: data.city || store.city || "",
      status: data.status || "active",
    };
    delete payload.id;
    if (data.quantity_meters <= 0) payload.status = "sold_out";

    if (data.id) {
      const existing = await db.asServiceRole.entities.Product.get(data.id);
      if (existing.created_by_id !== user.id && user.role !== "admin") throw new Error("Bu ürünü düzenleme yetkiniz yok.");
      return db.asServiceRole.entities.Product.update(data.id, payload);
    }
    return db.asServiceRole.entities.Product.create(payload);
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const product = await db.asServiceRole.entities.Product.get(data.id);
    if (product.created_by_id !== context.user.id && context.user.role !== "admin") throw new Error("Yetkiniz yok.");
    await db.asServiceRole.entities.Product.delete(data.id);
    return { ok: true };
  });

export const updateInventory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      items: z
        .array(
          z.object({
            id: z.string(),
            quantity_meters: z.number().min(0).max(1000000),
            price_per_meter: z.number().min(0).max(100000),
            status: z.enum(["active", "paused"]).optional(),
          }),
        )
        .max(100),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const ids = data.items.map((i) => i.id);
    const owned = await db.asServiceRole.entities.Product.filter({ id: { $in: ids } }, { limit: 200 });
    const map = new Map((owned.items || []).map((p) => [p.id, p]));
    for (const item of data.items) {
      const product = map.get(item.id);
      if (!product || product.created_by_id !== context.user.id) throw new Error("Yetkiniz olmayan ürün gönderildi.");
    }
    await db.asServiceRole.entities.Product.bulkUpdate(
      data.items.map((i) => ({
        id: i.id,
        quantity_meters: i.quantity_meters,
        price_per_meter: i.price_per_meter,
        status: i.quantity_meters <= 0 ? "sold_out" : i.status || "active",
      })),
    );
    return { ok: true };
  });

export const importProductsFromFile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ file_uri: z.string().min(3).max(500) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const store = await requireSeller(db, user);

    const extracted = await db.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url: data.file_uri,
      json_schema: {
        type: "object",
        properties: {
          products: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                category: { type: "string" },
                color: { type: "string" },
                gsm: { type: "number" },
                width_cm: { type: "number" },
                quantity_meters: { type: "number" },
                min_order_meters: { type: "number" },
                price_per_meter: { type: "number" },
                composition: { type: "string" },
                description: { type: "string" },
              },
              required: ["name", "price_per_meter", "quantity_meters"],
            },
          },
        },
        required: ["products"],
      },
    });

    if (extracted?.status !== "success") {
      throw new Error(extracted?.details || "Dosya okunamadı. Lütfen CSV veya Excel formatını kontrol edin.");
    }
    const rows = extracted.output?.products || [];
    if (!rows.length) throw new Error("Dosyada ürün satırı bulunamadı.");

    const payload = rows.slice(0, 200).map((row) => ({
      name: String(row.name || "İsimsiz kumaş").slice(0, 160),
      description: String(row.description || "").slice(0, 1000),
      category: String(row.category || "Karışım").slice(0, 40),
      color: String(row.color || "Diğer").slice(0, 40),
      gsm: Number(row.gsm) || 0,
      width_cm: Number(row.width_cm) || 0,
      quantity_meters: Number(row.quantity_meters) || 0,
      min_order_meters: Number(row.min_order_meters) || 1,
      price_per_meter: Number(row.price_per_meter) || 0,
      composition: String(row.composition || "").slice(0, 200),
      store_id: store.id,
      store_name: store.name,
      seller_name: store.name,
      seller_type: store.type,
      city: store.city || "",
      quality_grade: "A",
      defect_status: "yok",
      sample_available: true,
      status: Number(row.quantity_meters) > 0 ? "active" : "sold_out",
    }));

    const created = await db.asServiceRole.entities.Product.bulkCreate(payload);
    return { created: Array.isArray(created) ? created.length : payload.length, skipped: rows.length - payload.length };
  });

export const getSellerAnalytics = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const [orders, reports] = await Promise.all([
      db.entities.Order.filter({ seller_id: context.user.id }, { limit: 300, sort: "-created_date" }),
      db.entities.SustainabilityReport.filter({ seller_id: context.user.id }, { limit: 200, sort: "-created_date" }),
    ]);
    const list = (orders.items || []).filter((o) => o.status !== "iptal");
    const paid = list.filter((o) => o.payment_status === "odendi");

    const months = new Map();
    for (const order of paid) {
      const d = new Date(order.created_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = months.get(key) || { month: key, revenue: 0, commission: 0, meters: 0, orders: 0 };
      entry.revenue += order.total - order.commission_amount;
      entry.commission += order.commission_amount;
      entry.meters += order.meters || 0;
      entry.orders += 1;
      months.set(key, entry);
    }
    const monthly = Array.from(months.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);

    const products = new Map();
    for (const order of paid) {
      for (const item of order.items || []) {
        const entry = products.get(item.product_id) || { name: item.name, revenue: 0, meters: 0 };
        entry.revenue += item.line_total || 0;
        entry.meters += item.qty || 0;
        products.set(item.product_id, entry);
      }
    }

    return {
      monthly,
      topProducts: Array.from(products.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      totals: {
        revenue: Math.round(paid.reduce((s, o) => s + (o.total - o.commission_amount), 0)),
        commission: Math.round(paid.reduce((s, o) => s + (o.commission_amount || 0), 0)),
        meters: Math.round(paid.reduce((s, o) => s + (o.meters || 0), 0)),
        orders: paid.length,
        water: Math.round((reports.items || []).reduce((s, r) => s + (r.water_liters || 0), 0)),
        co2: Math.round((reports.items || []).reduce((s, r) => s + (r.co2_kg || 0), 0)),
      },
      reports: reports.items || [],
    };
  });

export const createPromotionRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      type: z.enum(["featured_product", "featured_store", "homepage", "spotlight"]),
      days: z.number().int().min(7).max(90),
      product_id: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const store = await requireSeller(db, user);
    const settings = await getSettings(db);
    const priceMap = {
      featured_product: settings.featured_product_price,
      featured_store: settings.featured_store_price,
      homepage: settings.featured_store_price,
      spotlight: settings.spotlight_price,
    };
    const price = Math.round(priceMap[data.type] * (data.days / 30));
    const promotion = await db.asServiceRole.entities.Promotion.create({
      seller_id: user.id,
      seller_name: store.name,
      store_id: store.id,
      product_id: data.product_id || "",
      type: data.type,
      days: data.days,
      price,
      status: "beklemede",
    });
    const payment = await db.asServiceRole.entities.Payment.create({
      user_id: user.id,
      user_name: user.full_name || user.email,
      type: "promosyon",
      reference_id: promotion.id,
      description: `${data.type} — ${data.days} gün vitrin paketi`,
      amount: price,
      method: "kart",
      status: "beklemede",
    });
    await notify(db, {
      user_id: user.id,
      title: "Vitrin ödemenizi tamamlayın",
      body: "Ödeme alındığında promosyonunuz yayına alınacak.",
      type: "odeme",
      link: "/panel/promosyon",
    });
    return { id: promotion.id, price, payment_id: payment.id };
  });