import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { createPromotionRequest } from "@/lib/seller-fns";
import { startCardPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/promosyon")({
  loader: async () => {
    const [settingsPage, promotions] = await Promise.all([
      base44.entities.PlatformSetting.filter({ key: "main" }, { limit: 1 }),
      base44.entities.Promotion.filter({}, { limit: 50, sort: "-created_date" }),
    ]);
    return { settings: settingsPage.items?.[0] || null, promotions: promotions.items || [] };
  },
  head: () => ({ meta: [{ title: "Vitrin Paketleri — Kumaşça" }] }),
  component: PromotionPage,
});

const PACKAGES = [
  { type: "featured_product", title: "Öne çıkan ürün", text: "Ürününüz pazaryerinde ve ana sayfada öne çıkar.", key: "featured_product_price" },
  { type: "featured_store", title: "Öne çıkan mağaza", text: "Mağazanız öne çıkan mağazalar arasında listelenir.", key: "featured_store_price" },
  { type: "homepage", title: "Ana sayfa vitrini", text: "Ana sayfada mağaza kartınız gösterilir.", key: "featured_store_price" },
  { type: "spotlight", title: "Pazaryeri vitrini", text: "Pazaryeri üst alanında dönüşümlü vitrin.", key: "spotlight_price" },
];

function PromotionPage() {
  const { settings, promotions } = Route.useLoaderData();
  const request = useServerFn(createPromotionRequest);
  const startPayment = useServerFn(startCardPayment);
  const router = useRouter();
  const [days, setDays] = useState(30);
  const [busyType, setBusyType] = useState(null);

  const prices = {
    featured_product_price: settings?.featured_product_price ?? 249,
    featured_store_price: settings?.featured_store_price ?? 799,
    spotlight_price: settings?.spotlight_price ?? 1299,
  };

  const buy = async (type) => {
    setBusyType(type);
    try {
      await beginStripeCheckout(async () => {
        const created = await request({ data: { type, days } });
        return startPayment({ data: { payment_id: created.payment_id } });
      });
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusyType(null);
    }
  };

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/promosyon"
      title="Vitrin paketleri"
      subtitle="Öne çıkma süresi ve fiyatlar yönetici tarafından belirlenir"
      actions={
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-full border border-border bg-card px-4 py-2 text-[12.5px] outline-none">
          {[7, 15, 30, 60, 90].map((d) => <option key={d} value={d}>{d} gün</option>)}
        </select>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {PACKAGES.map((p) => {
          const monthly = prices[p.key] || 0;
          const price = Math.round(monthly * (days / 30));
          return (
            <div key={p.type} className="rounded-[22px] border border-border/70 bg-card p-6">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="mt-3 font-display text-[18px]">{p.title}</h2>
              <p className="mt-1.5 min-h-[36px] text-[12.5px] leading-relaxed text-muted-foreground">{p.text}</p>
              <p className="mt-3 font-display text-[22px] text-primary">{money(price)}</p>
              <p className="text-[11px] text-muted-foreground">{days} gün · aylık {money(monthly)}</p>
              <Button className="mt-4 w-full rounded-full" variant="outline" disabled={busyType === p.type} onClick={() => buy(p.type)}>
                {busyType === p.type && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Talep et
              </Button>
            </div>
          );
        })}
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Vitrin taleplerim</h2>
        {promotions.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Henüz vitrin talebiniz yok.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {promotions.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-2.5 text-[12.5px]">
                <span>{PACKAGES.find((x) => x.type === p.type)?.title || p.type} · {p.days} gün · {dateTR(p.created_date)}</span>
                <span className="flex items-center gap-3">
                  {money(p.price)}
                  <StatusBadge label={p.status} tone={p.status === "aktif" ? "green" : p.status === "beklemede" ? "yellow" : "gray"} />
                </span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
          Ödeme, Stripe'ın güvenli ödeme sayfasında kart ile alınır. Ödeme alındığında vitrininiz otomatik yayına alınır.
        </p>
      </div>
    </DashboardLayout>
  );
}