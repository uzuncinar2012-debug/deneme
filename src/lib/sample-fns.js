import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { notify } from "@/lib/platform.server";

export const createSampleRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      product_id: z.string(),
      quantity_meters: z.number().positive().max(50),
      note: z.string().max(500).optional(),
      address: z.object({
        full_name: z.string().min(2).max(120),
        phone: z.string().min(6).max(30),
        city: z.string().min(2).max(60),
        address: z.string().min(5).max(400),
      }),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const product = await db.asServiceRole.entities.Product.get(data.product_id);
    if (!product) throw new Error("Ürün bulunamadı.");
    if (!product.sample_available) throw new Error("Bu ürün için numune verilmiyor.");
    if (product.created_by_id === user.id) throw new Error("Kendi ürününüz için numune talebi oluşturamazsınız.");
    if (user.account_type === "consumer" && product.seller_type === "corporate") {
      throw new Error("Bireysel müşteriler kurumsal satıcılardan numune talep edemez.");
    }

    const storePage = await db.asServiceRole.entities.Store.filter({ created_by_id: product.created_by_id }, { limit: 1 });
    const store = storePage.items?.[0] || null;

    const request = await db.asServiceRole.entities.SampleRequest.create({
      buyer_id: user.id,
      buyer_name: user.full_name || user.email,
      buyer_email: user.email,
      seller_id: product.created_by_id,
      store_id: product.store_id,
      store_name: product.store_name || store?.name || "",
      product_id: product.id,
      product_name: product.name,
      quantity_meters: data.quantity_meters,
      note: data.note || "",
      status: "beklemede",
      address: data.address,
    });

    await notify(db, {
      user_id: product.created_by_id,
      title: "Yeni numune talebi",
      body: `${user.full_name || user.email}, "${product.name}" için ${data.quantity_meters} m numune istedi.`,
      type: "numune",
      link: "/panel/numuneler",
    });

    return { id: request.id };
  });

export const listMySamples = createServerFn({ method: "GET" }).middleware([requireUser]).handler(async ({ context }) => {
  const db = context.getBase44();
  const page = await db.entities.SampleRequest.filter({ buyer_id: context.user.id }, { limit: 60, sort: "-created_date" });
  return { items: page.items || [] };
});

export const listSellerSamples = createServerFn({ method: "GET" }).middleware([requireUser]).handler(async ({ context }) => {
  const db = context.getBase44();
  const page = await db.entities.SampleRequest.filter({ seller_id: context.user.id }, { limit: 100, sort: "-created_date" });
  return { items: page.items || [] };
});

export const respondSampleRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      accept: z.boolean(),
      sample_price: z.number().min(0).max(10000).optional(),
      shipping_price: z.number().min(0).max(10000).optional(),
      rejection_reason: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const request = await db.asServiceRole.entities.SampleRequest.get(data.id);
    if (request.seller_id !== user.id && user.role !== "admin") throw new Error("Yetkiniz yok.");
    if (request.status !== "beklemede") throw new Error("Bu talep zaten yanıtlanmış.");

    if (!data.accept) {
      await db.asServiceRole.entities.SampleRequest.update(request.id, {
        status: "reddedildi",
        rejection_reason: data.rejection_reason || "Satıcı uygun görmedi.",
      });
      await notify(db, {
        user_id: request.buyer_id,
        title: "Numune talebi reddedildi",
        body: `"${request.product_name}" için numune talebiniz reddedildi.`,
        type: "numune",
        link: "/numunelerim",
      });
      return { ok: true };
    }

    const sample = Number(data.sample_price || 0);
    const shipping = Number(data.shipping_price || 0);
    await db.asServiceRole.entities.SampleRequest.update(request.id, {
      status: "onaylandi",
      sample_price: sample,
      shipping_price: shipping,
      total: sample + shipping,
    });
    await notify(db, {
      user_id: request.buyer_id,
      title: "Numune talebiniz onaylandı",
      body: `"${request.product_name}" numunesi onaylandı. Toplam ${sample + shipping} TL ödeme bekleniyor.`,
      type: "numune",
      link: "/numunelerim",
    });
    return { ok: true };
  });

export const paySampleRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const request = await db.asServiceRole.entities.SampleRequest.get(data.id);
    if (request.buyer_id !== user.id) throw new Error("Bu talep size ait değil.");
    if (request.status !== "onaylandi") throw new Error("Bu talep ödeme aşamasında değil.");

    // Aynı numune için bekleyen ödeme varsa yeniden kullanılır (yarım kalan ödemeler tekrar denenebilsin).
    const existing = await db.asServiceRole.entities.Payment.filter(
      { user_id: user.id, type: "numune", reference_id: request.id, status: "beklemede" },
      { limit: 1 },
    );
    let payment = existing.items?.[0];
    if (!payment) {
      payment = await db.asServiceRole.entities.Payment.create({
        user_id: user.id,
        user_name: user.full_name || user.email,
        type: "numune",
        reference_id: request.id,
        description: `Numune — ${request.product_name}`,
        amount: request.total || 0,
        method: "kart",
        status: "beklemede",
      });
    }
    return { payment_id: payment.id, amount: payment.amount };
  });

export const shipSampleRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), cargo_company: z.string().min(2).max(60), tracking_no: z.string().min(3).max(60) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const request = await db.asServiceRole.entities.SampleRequest.get(data.id);
    if (request.seller_id !== user.id && user.role !== "admin") throw new Error("Yetkiniz yok.");
    if (!["odendi", "onaylandi"].includes(request.status)) throw new Error("Bu talep kargoya hazır değil.");
    await db.asServiceRole.entities.SampleRequest.update(request.id, {
      status: "kargoda",
      cargo_company: data.cargo_company,
      tracking_no: data.tracking_no,
    });
    await notify(db, {
      user_id: request.buyer_id,
      title: "Numuneniz kargoda",
      body: `${data.cargo_company} — takip no: ${data.tracking_no}`,
      type: "kargo",
      link: "/numunelerim",
    });
    return { ok: true };
  });

export const confirmSampleDelivered = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const request = await db.asServiceRole.entities.SampleRequest.get(data.id);
    if (request.buyer_id !== context.user.id) throw new Error("Bu talep size ait değil.");
    await db.asServiceRole.entities.SampleRequest.update(request.id, { status: "teslim_edildi" });
    return { ok: true };
  });