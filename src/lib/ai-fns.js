import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { bumpUsage, getCreditState, getSettings, isPremium } from "@/lib/platform.server";

export const getAiState = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const settings = await getSettings(db);
    const user = await db.asServiceRole.entities.User.get(context.user.id).catch(() => context.user);
    const state = await getCreditState(db, user, settings);
    return {
      ...state,
      extraPack: { size: settings.credit_pack_size, price: settings.credit_pack_price },
      premiumPrice: settings.premium_price_monthly,
    };
  });

export const aiFabricMatch = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      query: z.string().max(600).optional().default(""),
      image_uri: z.string().max(500).optional(),
      gsm: z.number().optional(),
      width_cm: z.number().optional(),
      min_meters: z.number().optional(),
      category: z.string().max(40).optional(),
      color: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const settings = await getSettings(db);
    const user = await db.asServiceRole.entities.User.get(context.user.id).catch(() => context.user);
    const state = await getCreditState(db, user, settings);
    const premium = isPremium(user);

    if (!data.query.trim() && !data.image_uri) {
      throw new Error("Lütfen bir açıklama yazın veya kumaş fotoğrafı yükleyin.");
    }
    if (!premium && state.remaining <= 0) {
      throw new Error("Günlük yapay zekâ krediniz doldu. Ek kredi satın alabilir veya premium'a geçebilirsiniz.");
    }
    if (data.image_uri && !premium && state.imageUploads >= (settings.free_image_limit || 3)) {
      throw new Error("Günlük görsel yükleme limitinize ulaştınız. Premium ile sınırsız görsel analiz yapabilirsiniz.");
    }

    const corporateVisible = user.account_type === "corporate" || user.account_type === "merchant" || user.role === "admin";
    const catalogQuery = corporateVisible ? { status: "active" } : { status: "active", seller_type: "merchant" };
    const page = await db.asServiceRole.entities.Product.filter(catalogQuery, { limit: premium ? 200 : 120 });
    const products = page.items || [];
    if (!products.length) {
      return {
        empty: true,
        summary: "Şu anda yapay zekânın eşleştirebileceği aktif kumaş ilanı yok.",
        analysis: null,
        matches: [],
        alternatives: [],
        credits: premium ? null : state.remaining,
      };
    }

    const catalog = products.map((p) => ({
      id: p.id,
      ad: p.name,
      tur: p.category,
      renk: p.color,
      gramaj: p.gsm,
      en_cm: p.width_cm,
      fiyat_m: p.price_per_meter,
      stok_m: p.quantity_meters,
      min_m: p.min_order_meters,
      satici_turu: p.seller_type,
      sehir: p.city,
      kalite: p.quality_grade,
      kusur: p.defect_status,
      kompozisyon: p.composition || "",
      aciklama: (p.description || "").slice(0, 160),
    }));

    const criteria = [];
    if (data.category) criteria.push(`Kumaş türü: ${data.category}`);
    if (data.color) criteria.push(`Renk: ${data.color}`);
    if (data.gsm) criteria.push(`Gramaj: ${data.gsm} gr/m²`);
    if (data.width_cm) criteria.push(`En: ${data.width_cm} cm`);
    if (data.min_meters) criteria.push(`İhtiyaç: en az ${data.min_meters} metre`);

    const prompt = `Sen sürdürülebilir bir tekstil pazaryerinin kumaş eşleştirme asistanısın.
Kullanıcının ihtiyacını analiz et ve YALNIZCA aşağıdaki envanterdeki ürünlerden en uygun eşleşmeleri seç.

KULLANICI İSTEĞİ: ${data.query || "(yalnızca görsel yüklendi)"}
${criteria.length ? `TEKNİK KRİTERLER: ${criteria.join(" | ")}` : ""}
${data.image_uri ? "Kullanıcı bir kumaş fotoğrafı yükledi. Görselden kumaş türü, renk, doku ve desen tahmini yap; bunun bir tahmin olduğunu belirt." : ""}

ENVANTER (JSON):
${JSON.stringify(catalog)}

Kurallar:
- Yalnızca envanterdeki id'leri kullan, olmayan id uydurma.
- Stok (stok_m) kullanıcının ihtiyacını karşılamıyorsa eşleşmeyi alternatif olarak işaretle.
- Her eşleşme için 0-100 arası uygunluk puanı ve kısa Türkçe gerekçe ver.
- Görsel analizi satıcı doğrulaması gibi sunma; "görsel tahmini" olduğunu belirt.
- Kumaş kalitesi garantisi verme.
- Yanıtı yalnızca istenen JSON şemasında döndür.`;

    const result = await db.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: data.image_uri ? [data.image_uri] : undefined,
      response_json_schema: {
        type: "object",
        properties: {
          analysis: {
            type: "object",
            properties: {
              fabric_type: { type: "string" },
              color: { type: "string" },
              texture: { type: "string" },
              pattern: { type: "string" },
              confidence: { type: "number" },
              notes: { type: "string" },
            },
            required: ["fabric_type", "color"],
          },
          matches: {
            type: "array",
            items: {
              type: "object",
              properties: {
                product_id: { type: "string" },
                score: { type: "number" },
                reason: { type: "string" },
              },
              required: ["product_id", "score", "reason"],
            },
          },
          alternatives: { type: "array", items: { type: "string" } },
          summary: { type: "string" },
        },
        required: ["analysis", "matches", "summary"],
      },
    });

    const byId = new Map(products.map((p) => [p.id, p]));
    const toCard = (entry) => {
      const product = byId.get(entry.product_id);
      if (!product) return null;
      return { ...product, ai_score: Math.round(entry.score), ai_reason: entry.reason };
    };
    const matches = (result.matches || []).map(toCard).filter(Boolean).slice(0, 8);
    const alternatives = (result.alternatives || []).map((id) => byId.get(id)).filter(Boolean).slice(0, 4);

    await bumpUsage(db, user, { credits: 1, image: Boolean(data.image_uri), query: data.query.slice(0, 200) });
    const next = await getCreditState(db, user, settings);

    return {
      empty: false,
      analysis: result.analysis || null,
      summary: result.summary || "",
      matches,
      alternatives,
      credits: next.premium ? null : next.remaining,
      premium,
      imageUsed: Boolean(data.image_uri),
    };
  });