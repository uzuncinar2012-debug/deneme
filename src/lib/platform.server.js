// Sunucu tarafı ortak yardımcılar: ayarlar, plan/kredi, bildirim ve etki hesabı.

export const DEFAULT_SETTINGS = {
  free_daily_credits: 7,
  free_image_limit: 3,
  credit_pack_size: 20,
  credit_pack_price: 149,
  premium_price_monthly: 349,
  commission_corporate: 0.06,
  commission_merchant: 0.1,
  featured_store_price: 799,
  featured_product_price: 249,
  spotlight_price: 1299,
  water_per_kg: 2700,
  co2_per_kg: 3.6,
  waste_factor: 1,
  reference_price_per_meter: 250,
  support_campaign_months: 2,
  banner_text: "Kadın ve genç girişimcilere ilk 2 ay premium ücretsiz.",
  banner_link: "/kayit/esnaf",
  method_note:
    "Değerler tahminidir. Kumaş ağırlığı gramaj × en × metre formülüyle hesaplanır; su ve karbon katsayıları yönetici tarafından yapılandırılabilir (varsayılan: 2.700 L/kg ve 3,6 kg CO₂e/kg yeni pamuk üretimi referansı).",
};

const BUILTIN = new Set(["id", "created_date", "updated_date", "created_by_id", "created_by", "key"]);

export async function getSettings(db) {
  const page = await db.asServiceRole.entities.PlatformSetting.filter({ key: "main" }, { limit: 1 });
  const row = page?.items ? page.items[0] : Array.isArray(page) ? page[0] : null;
  if (!row) return { ...DEFAULT_SETTINGS };
  const clean = {};
  for (const [k, v] of Object.entries(row)) {
    if (!BUILTIN.has(k) && v !== null && v !== undefined && v !== "") clean[k] = v;
  }
  return { ...DEFAULT_SETTINGS, ...clean };
}

export async function getViewer(context) {
  try {
    return await context.getBase44().auth.me();
  } catch (error) {
    if (error?.status === 401 || error?.status === 403) return null;
    throw error;
  }
}

export const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });

export const isPremium = (user) =>
  Boolean(user?.premium_until && new Date(user.premium_until).getTime() > Date.now());

export async function getCreditState(db, user, settings) {
  const date = todayKey();
  const page = await db.asServiceRole.entities.AiUsage.filter({ user_id: user.id, date }, { limit: 1 });
  const usage = page?.items ? page.items[0] : Array.isArray(page) ? page[0] : null;
  const premium = isPremium(user);
  const used = usage?.credits_used || 0;
  const bonus = user.ai_bonus_credits || 0;
  const limit = (settings.free_daily_credits || 7) + bonus;
  return {
    premium,
    date,
    used,
    bonus,
    limit,
    remaining: premium ? null : Math.max(0, limit - used),
    imageUploads: usage?.image_uploads || 0,
    imageLimit: premium ? null : settings.free_image_limit || 3,
    usageId: usage?.id || null,
  };
}

export async function bumpUsage(db, user, { credits = 0, image = false, query = "" }) {
  const date = todayKey();
  const page = await db.asServiceRole.entities.AiUsage.filter({ user_id: user.id, date }, { limit: 1 });
  const usage = page?.items ? page.items[0] : Array.isArray(page) ? page[0] : null;
  if (usage) {
    await db.asServiceRole.entities.AiUsage.update(usage.id, {
      credits_used: (usage.credits_used || 0) + credits,
      image_uploads: (usage.image_uploads || 0) + (image ? 1 : 0),
      last_query: query || usage.last_query,
      plan: isPremium(user) ? "premium" : "free",
    });
  } else {
    await db.asServiceRole.entities.AiUsage.create({
      user_id: user.id,
      date,
      credits_used: credits,
      image_uploads: image ? 1 : 0,
      last_query: query,
      plan: isPremium(user) ? "premium" : "free",
    });
  }
}

export async function notify(db, { user_id, title, body, type = "sistem", link = "" }) {
  if (!user_id) return null;
  return db.asServiceRole.entities.Notification.create({ user_id, title, body, type, link, read: false });
}

export const commissionRateFor = (sellerType, settings) =>
  sellerType === "corporate" ? settings.commission_corporate : settings.commission_merchant;

export function buildReport({ order, settings, orderNo, certificateNo }) {
  const items = Array.isArray(order.items) ? order.items : [];
  let kg = 0;
  let savings = 0;
  const materials = new Set();
  for (const item of items) {
    const gsm = Number(item.gsm || 0);
    const width = Number(item.width_cm || 0) / 100;
    const qty = Number(item.qty || 0);
    kg += (gsm * width * qty) / 1000;
    savings += Math.max(0, qty * (Number(settings.reference_price_per_meter || 0) - Number(item.price || 0)));
    if (item.category) materials.add(item.category);
  }
  const rounded = (v) => Math.round(v * 100) / 100;
  return {
    certificate_no: certificateNo,
    order_id: order.id,
    order_no: orderNo || order.order_no,
    buyer_id: order.buyer_id,
    buyer_name: order.buyer_name,
    seller_id: order.seller_id,
    seller_name: order.seller_name,
    meters: order.meters,
    kilograms: rounded(kg),
    materials: Array.from(materials).join(", "),
    water_liters: Math.round(kg * Number(settings.water_per_kg || 0)),
    co2_kg: rounded(kg * Number(settings.co2_per_kg || 0)),
    waste_kg: rounded(kg * Number(settings.waste_factor || 1)),
    buyer_savings: Math.round(savings),
    seller_revenue: Math.round(order.total - order.commission_amount),
    commission: Math.round(order.commission_amount),
    factors: {
      water_per_kg: settings.water_per_kg,
      co2_per_kg: settings.co2_per_kg,
      waste_factor: settings.waste_factor,
      reference_price_per_meter: settings.reference_price_per_meter,
    },
    method_note: settings.method_note,
  };
}