import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  buildReport,
  commissionRateFor,
  getSettings,
  notify,
} from "@/lib/platform.server";

const addressSchema = z.object({
  full_name: z.string().min(2).max(120),
  phone: z.string().min(6).max(30),
  city: z.string().min(2).max(60),
  district: z.string().max(60).optional().default(""),
  address: z.string().min(5).max(400),
  postal_code: z.string().max(12).optional().default(""),
});

const orderNo = () => `SP-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      items: z
        .array(z.object({ product_id: z.string(), qty: z.number().positive().max(100000) }))
        .min(1)
        .max(30),
      address: addressSchema,
      note: z.string().max(500).optional(),
      method: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const settings = await getSettings(db);
    const buyerType = user.account_type || "consumer";

    const ids = data.items.map((i) => i.product_id);
    const found = await db.asServiceRole.entities.Product.filter({ id: { $in: ids } });
    const products = new Map((found.items || []).map((p) => [p.id, p]));

    const lines = [];
    for (const item of data.items) {
      const product = products.get(item.product_id);
      if (!product) throw new Error("Ürün bulunamadı veya kaldırılmış.");
      if (product.status !== "active") throw new Error(`"${product.name}" şu anda satışta değil.`);
      if (product.created_by_id === user.id) throw new Error("Kendi ürününüzü satın alamazsınız.");
      if (buyerType === "consumer" && product.seller_type === "corporate") {
        throw new Error("Bireysel müşteriler kurumsal satıcılardan doğrudan satın alamaz. Yalnızca esnaf mağazalarından alışveriş yapabilirsiniz.");
      }
      const qty = Math.round(item.qty * 100) / 100;
      if (qty < (product.min_order_meters || 1)) {
        throw new Error(`"${product.name}" için minimum sipariş ${product.min_order_meters} metre.`);
      }
      if (qty > product.quantity_meters) {
        throw new Error(`"${product.name}" için yeterli stok yok (${product.quantity_meters} m).`);
      }
      lines.push({ product, qty });
    }

    // Stok rezervasyonu: koşullu güncelleme + doğrulama (aşırı satışı engeller)
    const reserved = [];
    try {
      for (const line of lines) {
        const before = line.product.quantity_meters;
        await db.asServiceRole.entities.Product.updateMany(
          { id: line.product.id, quantity_meters: { $gte: line.qty } },
          { $inc: { quantity_meters: -line.qty } },
        );
        const after = await db.asServiceRole.entities.Product.get(line.product.id);
        if (Math.abs((after.quantity_meters || 0) - (before - line.qty)) > 0.001) {
          throw new Error(`"${line.product.name}" stoğu bu sırada değişti. Lütfen tekrar deneyin.`);
        }
        reserved.push(line);
        if (after.quantity_meters <= 0) {
          await db.asServiceRole.entities.Product.update(line.product.id, { status: "sold_out" });
        }
      }
    } catch (error) {
      for (const line of reserved) {
        await db.asServiceRole.entities.Product.updateMany(
          { id: line.product.id },
          { $inc: { quantity_meters: line.qty } },
        );
      }
      throw error;
    }

    const groups = new Map();
    for (const line of lines) {
      const key = line.product.created_by_id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(line);
    }

    const created = [];
    for (const [, groupLines] of groups) {
      const seller = groupLines[0].product;
      const subtotal = groupLines.reduce((sum, l) => sum + l.qty * l.product.price_per_meter, 0);
      const rate = commissionRateFor(seller.seller_type, settings);
      const commission = Math.round(subtotal * rate * 100) / 100;
      const meters = groupLines.reduce((sum, l) => sum + l.qty, 0);
      const order = await db.asServiceRole.entities.Order.create({
        order_no: orderNo(),
        buyer_id: user.id,
        buyer_name: user.full_name || user.email,
        buyer_email: user.email,
        buyer_type: buyerType,
        seller_id: seller.created_by_id,
        seller_name: seller.seller_name,
        seller_type: seller.seller_type,
        store_id: seller.store_id,
        items: groupLines.map((l) => ({
          product_id: l.product.id,
          name: l.product.name,
          category: l.product.category,
          color: l.product.color,
          gsm: l.product.gsm,
          width_cm: l.product.width_cm,
          image_url: l.product.image_url,
          price: l.product.price_per_meter,
          qty: l.qty,
          line_total: Math.round(l.qty * l.product.price_per_meter * 100) / 100,
        })),
        subtotal: Math.round(subtotal * 100) / 100,
        commission_rate: rate,
        commission_amount: commission,
        total: Math.round(subtotal * 100) / 100,
        meters,
        status: "odeme_bekliyor",
        payment_status: "beklemede",
        payment_method: "kart",
        shipping_address: data.address,
        buyer_note: data.note || "",
      });
      created.push(order);
      await notify(db, {
        user_id: seller.created_by_id,
        title: "Yeni sipariş",
        body: `${user.full_name || user.email} ${meters} m kumaş siparişi oluşturdu (${order.order_no}).`,
        type: "siparis",
        link: "/panel/siparisler",
      });
    }

    const total = created.reduce((sum, o) => sum + o.total, 0);
    const payment = await db.asServiceRole.entities.Payment.create({
      user_id: user.id,
      user_name: user.full_name || user.email,
      type: "siparis",
      reference_id: created.map((o) => o.id).join(","),
      description: `${created.length} sipariş — kumaş ödemesi`,
      amount: Math.round(total * 100) / 100,
      method: "kart",
      status: "beklemede",
    });
    await notify(db, {
      user_id: user.id,
      title: "Siparişiniz oluşturuldu",
      body: `${created.map((o) => o.order_no).join(", ")} numaralı siparişiniz ödeme adımını bekliyor.`,
      type: "siparis",
      link: "/siparislerim",
    });

    return {
      orders: created.map((o) => ({ id: o.id, order_no: o.order_no, total: o.total })),
      total,
      payment_id: payment.id,
    };
  });

export const listMyOrders = createServerFn({ method: "GET" }).middleware([requireUser]).handler(async ({ context }) => {
  const db = context.getBase44();
  const page = await db.entities.Order.filter({ buyer_id: context.user.id }, { limit: 60, sort: "-created_date" });
  return { items: page.items || [] };
});

export const listSellerOrders = createServerFn({ method: "GET" }).middleware([requireUser]).handler(async ({ context }) => {
  const db = context.getBase44();
  const page = await db.entities.Order.filter({ seller_id: context.user.id }, { limit: 100, sort: "-created_date" });
  return { items: page.items || [] };
});

export const getOrder = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const order = await db.entities.Order.get(data.id);
    let report = null;
    if (order.report_id) {
      report = await db.entities.SustainabilityReport.get(order.report_id).catch(() => null);
    }
    return { order, report };
  });

export const cancelOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const order = await db.asServiceRole.entities.Order.get(data.id);
    const user = context.user;
    if (order.buyer_id !== user.id && user.role !== "admin") throw new Error("Yetkiniz yok.");
    if (!["odeme_bekliyor", "hazirlaniyor"].includes(order.status)) {
      throw new Error("Bu sipariş artık iptal edilemez. Lütfen satıcıyla iletişime geçin.");
    }
    for (const item of order.items || []) {
      await db.asServiceRole.entities.Product.updateMany(
        { id: item.product_id },
        { $inc: { quantity_meters: item.qty } },
      );
      const product = await db.asServiceRole.entities.Product.get(item.product_id);
      if (product.status === "sold_out" && product.quantity_meters > 0) {
        await db.asServiceRole.entities.Product.update(product.id, { status: "active" });
      }
    }
    await db.asServiceRole.entities.Order.update(order.id, { status: "iptal", payment_status: "iade" });
    await notify(db, {
      user_id: order.seller_id,
      title: "Sipariş iptal edildi",
      body: `${order.order_no} numaralı sipariş iptal edildi, stok geri eklendi.`,
      type: "siparis",
      link: "/panel/siparisler",
    });
    return { ok: true };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      status: z.enum(["hazirlaniyor", "kargoda", "teslim_edildi"]),
      cargo_company: z.string().max(60).optional(),
      tracking_no: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const order = await db.asServiceRole.entities.Order.get(data.id);
    if (order.seller_id !== user.id && user.role !== "admin") throw new Error("Yetkiniz yok.");
    if (order.status === "iptal") throw new Error("İptal edilen sipariş güncellenemez.");
    if (data.status === "teslim_edildi" && order.payment_status !== "odendi") {
      throw new Error("Teslim edildi olarak işaretlemek için ödemenin onaylanmış olması gerekir.");
    }

    const patch = { status: data.status };
    if (data.cargo_company) patch.cargo_company = data.cargo_company;
    if (data.tracking_no) patch.tracking_no = data.tracking_no;

    let report = null;
    if (data.status === "teslim_edildi" && !order.report_id) {
      const settings = await getSettings(db);
      report = await db.asServiceRole.entities.SustainabilityReport.create(
        buildReport({ order, settings, certificateNo: `ETK-${order.order_no}` }),
      );
      patch.report_id = report.id;
      await notify(db, {
        user_id: order.buyer_id,
        title: "Etki sertifikası hazır",
        body: `${order.order_no} numaralı siparişinizin sürdürülebilirlik etki sertifikası oluşturuldu.`,
        type: "sertifika",
        link: `/siparislerim/${order.id}`,
      });
    }

    await db.asServiceRole.entities.Order.update(order.id, patch);
    await notify(db, {
      user_id: order.buyer_id,
      title:
        data.status === "kargoda"
          ? "Siparişiniz kargoda"
          : data.status === "teslim_edildi"
            ? "Sipariş teslim edildi"
            : "Siparişiniz hazırlanıyor",
      body: `${order.order_no} numaralı siparişiniz güncellendi.`,
      type: "kargo",
      link: `/siparislerim/${order.id}`,
    });
    return { ok: true, report };
  });