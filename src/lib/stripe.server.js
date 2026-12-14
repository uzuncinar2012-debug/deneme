// Stripe yardımcıları: Checkout oturumu oluşturma, oturum okuma ve webhook imza doğrulama.
// Yalnızca sunucuda çalışır (src/lib/*.server.js).

import { getRequest } from "@tanstack/react-start/server";

const STRIPE_API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-10-29.clover";

// Dönüş adresleri yalnızca platformun sunucu tarafında set ettiği başlıktan üretilir.
export function appOrigin() {
  const origin = getRequest()?.headers?.get("Base44-Api-Url");
  if (!origin) {
    throw new Error("Ödeme adresi alınamadı. Lütfen sayfayı yenileyip tekrar deneyin.");
  }
  return origin.replace(/\/+$/, "");
}

function encodeParams(value, prefix = "", out = new URLSearchParams()) {
  if (value === undefined || value === null || value === "") return out;
  if (Array.isArray(value)) {
    value.forEach((item, index) => encodeParams(item, `${prefix}[${index}]`, out));
    return out;
  }
  if (typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      encodeParams(inner, prefix ? `${prefix}[${key}]` : key, out);
    }
    return out;
  }
  out.set(prefix, String(value));
  return out;
}

export async function stripeRequest(path, { method = "GET", params } = {}) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Ödeme altyapısı yapılandırılmamış (Stripe anahtarı bulunamadı).");

  const headers = { Authorization: `Bearer ${key}`, "Stripe-Version": STRIPE_VERSION };
  let body;
  if (method === "POST") {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    headers["Idempotency-Key"] = crypto.randomUUID();
    body = encodeParams(params || {}).toString();
  }

  const response = await fetch(`${STRIPE_API}${path}`, { method, headers, body });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.error?.message || "Ödeme sağlayıcısına ulaşılamadı.";
    console.error("stripe_error", path, response.status, message);
    throw new Error(message);
  }
  return payload;
}

export async function createCheckoutSession({ payment, email, origin }) {
  const amount = Math.round(Number(payment.amount || 0) * 100);
  if (!amount || amount < 100) throw new Error("Ödeme tutarı geçersiz.");

  return stripeRequest("/checkout/sessions", {
    method: "POST",
    params: {
      mode: "payment",
      locale: "tr",
      customer_email: email || undefined,
      client_reference_id: payment.id,
      line_items: [
        {
          price_data: {
            currency: "try",
            unit_amount: amount,
            product_data: { name: (payment.description || "Kumaşça ödemesi").slice(0, 250) },
          },
          quantity: 1,
        },
      ],
      metadata: {
        base44_app_id: process.env.BASE44_APP_ID || "",
        payment_id: payment.id,
        payment_type: payment.type || "",
        user_id: payment.user_id || "",
      },
      success_url: `${origin}/odeme-tamam?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/odeme-tamam?iptal=1`,
    },
  });
}

export const retrieveSession = (sessionId) =>
  stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}`);

// Stripe imzası: `t=<zaman>,v1=<imza>`; HMAC-SHA256(secret, `${t}.${body}`)
export async function verifyStripeSignature({ request }) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return null;

  const header = request.headers.get("stripe-signature") || "";
  const payload = await request.text();
  if (!header || !payload) return null;

  let timestamp = null;
  const signatures = [];
  for (const part of header.split(",")) {
    const [key, value] = part.split("=");
    if (key === "t") timestamp = value;
    if (key === "v1" && value) signatures.push(value);
  }
  if (!timestamp || !signatures.length) return null;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return null;

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(`${timestamp}.${payload}`));
  const expected = Array.from(new Uint8Array(mac))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  for (const signature of signatures) {
    if (signature.length !== expected.length) continue;
    let diff = 0;
    for (let i = 0; i < expected.length; i += 1) {
      diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    if (diff === 0) return { payload };
  }
  return null;
}