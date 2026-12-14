import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSettings, getViewer } from "@/lib/platform.server";

const canSeeCorporate = (user) =>
  Boolean(user && (user.account_type === "corporate" || user.account_type === "merchant" || user.role === "admin"));

const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

export const getHomeData = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const db = context.getBase44();
  const settings = await getSettings(db);
  const user = await getViewer(context);
  const corporateVisible = canSeeCorporate(user);
  const base = { status: "active" };

  const featuredQuery = corporateVisible ? base : { ...base, seller_type: "merchant" };
  const [featured, fresh, stores, reportAgg, storeCount] = await Promise.all([
    db.entities.Product.filter({ ...featuredQuery, featured: true }, { limit: 8, sort: "-created_date" }),
    db.entities.Product.filter(featuredQuery, { limit: 8, sort: "-created_date" }),
    db.entities.Store.filter({ status: "active" }, { limit: 4, sort: "-featured" }),
    db.entities.SustainabilityReport.aggregate({ sum: ["water_liters", "co2_kg", "meters"] }),
    db.entities.Store.count({ status: "active" }),
  ]);

  const totals = reportAgg?.rows?.[0] || {};
  return {
    featured: featured.items || [],
    fresh: fresh.items || [],
    stores: stores.items || [],
    stats: {
      meters: Math.round(totals.sum_meters || 0),
      water: Math.round(totals.sum_water_liters || 0),
      co2: Math.round(totals.sum_co2_kg || 0),
      stores: storeCount || 0,
    },
    banner: { text: settings.banner_text, link: settings.banner_link },
    corporateVisible,
  };
});

export const listProducts = createServerFn({ method: "GET" })
  .validator(
    z.object({
      q: z.string().optional(),
      category: z.string().optional(),
      color: z.string().optional(),
      city: z.string().optional(),
      sellerType: z.string().optional(),
      quality: z.string().optional(),
      defect: z.string().optional(),
      sampleOnly: z.boolean().optional(),
      gsmMin: z.number().optional(),
      gsmMax: z.number().optional(),
      widthMin: z.number().optional(),
      widthMax: z.number().optional(),
      priceMin: z.number().optional(),
      priceMax: z.number().optional(),
      qtyMin: z.number().optional(),
      minOrderMax: z.number().optional(),
      sort: z.string().optional(),
      cursor: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = await getViewer(context);
    const corporateVisible = canSeeCorporate(user);
    const query = { status: "active" };

    if (data.sellerType) query.seller_type = data.sellerType;
    else if (!corporateVisible) query.seller_type = "merchant";
    if (data.category) query.category = data.category;
    if (data.color) query.color = data.color;
    if (data.city) query.city = data.city;
    if (data.quality) query.quality_grade = data.quality;
    if (data.defect) query.defect_status = data.defect;
    if (data.sampleOnly) query.sample_available = true;

    const range = (min, max) => {
      const r = {};
      if (num(min) !== null) r.$gte = Number(min);
      if (num(max) !== null) r.$lte = Number(max);
      return Object.keys(r).length ? r : null;
    };
    const gsm = range(data.gsmMin, data.gsmMax);
    if (gsm) query.gsm = gsm;
    const width = range(data.widthMin, data.widthMax);
    if (width) query.width_cm = width;
    const price = range(data.priceMin, data.priceMax);
    if (price) query.price_per_meter = price;
    if (num(data.qtyMin) !== null) query.quantity_meters = { $gte: Number(data.qtyMin) };
    if (num(data.minOrderMax) !== null) query.min_order_meters = { $lte: Number(data.minOrderMax) };

    const q = (data.q || "").trim();
    if (q) {
      query.$or = [
        { name: { $regex: q } },
        { category: { $regex: q } },
        { color: { $regex: q } },
        { seller_name: { $regex: q } },
        { city: { $regex: q } },
        { description: { $regex: q } },
      ];
    }

    const sortMap = {
      newest: "-created_date",
      price_asc: "price_per_meter",
      price_desc: "-price_per_meter",
      gsm_asc: "gsm",
      gsm_desc: "-gsm",
      qty_desc: "-quantity_meters",
      name: "name",
    };
    const page = await db.entities.Product.filter(query, {
      limit: 24,
      sort: sortMap[data.sort] || "-created_date",
      ...(data.cursor ? { cursor: data.cursor } : {}),
    });

    const items = page.items || [];
    const total = await db.entities.Product.count(query);
    return { items, next_cursor: page.next_cursor || null, has_more: Boolean(page.has_more), total, corporateVisible };
  });

export const getFacets = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const db = context.getBase44();
  const [categories, colors, cities] = await Promise.all([
    db.entities.Product.list({ distinct: "category" }),
    db.entities.Product.list({ distinct: "color" }),
    db.entities.Product.list({ distinct: "city" }),
  ]);
  const clean = (res) => (res?.items || []).filter(Boolean).sort();
  return { categories: clean(categories), colors: clean(colors), cities: clean(cities) };
});

export const getProduct = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = await getViewer(context);
    let product;
    try {
      product = await db.asServiceRole.entities.Product.get(data.id);
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
    const isOwner = user && product.created_by_id === user.id;
    const isAdmin = user?.role === "admin";
    if (product.status !== "active" && !isOwner && !isAdmin) return null;
    if (product.seller_type === "corporate" && !canSeeCorporate(user) && !isOwner) {
      return { restricted: true, product: { id: product.id, name: product.name } };
    }

    const [storePage, similar] = await Promise.all([
      db.entities.Store.filter({ created_by_id: product.created_by_id }, { limit: 1 }),
      db.entities.Product.filter(
        { status: "active", category: product.category, id: { $ne: product.id }, seller_type: product.seller_type },
        { limit: 4 },
      ),
    ]);

    return {
      restricted: false,
      product,
      store: storePage.items?.[0] || null,
      similar: similar.items || [],
    };
  });

export const listStores = createServerFn({ method: "GET" })
  .validator(z.object({ q: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const query = { status: "active" };
    if (data?.q) query.name = { $regex: data.q.trim() };
    const page = await db.entities.Store.filter(query, { limit: 40, sort: "-featured" });
    return { items: page.items || [] };
  });

export const getStore = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = await getViewer(context);
    let store;
    try {
      store = await db.asServiceRole.entities.Store.get(data.id);
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
    const corporate = store.type === "corporate";
    if (corporate && !canSeeCorporate(user) && store.created_by_id !== user?.id) {
      return { restricted: true, store };
    }
    const [products, reviews] = await Promise.all([
      db.entities.Product.filter({ store_id: store.id, status: "active" }, { limit: 24, sort: "-created_date" }),
      db.entities.Review.filter({ store_id: store.id }, { limit: 20, sort: "-created_date" }),
    ]);
    return { restricted: false, store, products: products.items || [], reviews: reviews.items || [] };
  });