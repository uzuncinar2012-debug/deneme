import { createFileRoute, Link } from "@tanstack/react-router";
import { Boxes, FlaskConical, Package, Store, TrendingUp } from "lucide-react";
import { getSellerDashboard } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS, SAMPLE_STATUS, dateTR, money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/panel/")({
  loader: async () => {
    try {
      return { data: await getSellerDashboard(), noStore: false };
    } catch (error) {
      return { data: null, noStore: true, message: error?.message };
    }
  },
  head: () => ({ meta: [{ title: "Satıcı Paneli — Kumaşça" }] }),
  component: SellerDashboard,
});

function SellerDashboard() {
  const { data, noStore, message } = Route.useLoaderData();

  if (noStore) {
    return (
      <div className="wrap max-w-lg py-20 text-center">
        <Store className="mx-auto h-8 w-8 text-primary" />
        <h1 className="mt-4 font-display text-[26px]">Mağazanız henüz yok</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
          {message || "Satıcı olarak ürün yayınlamak için mağaza kurulumunuzu tamamlayın."}
        </p>
        <Button asChild className="mt-5 rounded-full">
          <Link to="/hesap-turu">Kurulumu tamamla</Link>
        </Button>
      </div>
    );
  }

  const { store, counts, recentOrders, recentSamples, settings } = data;

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel"
      title={store.name}
      subtitle={`${store.type === "corporate" ? "Kurumsal satıcı" : "Esnaf"} · komisyon %${Math.round((settings.commission || 0) * 100)} · ${store.city || "Türkiye"}`}
      actions={
        <Button asChild className="rounded-full">
          <Link to="/panel/urunler">Ürün ekle</Link>
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Net gelir", value: money(counts.revenue), icon: TrendingUp },
          { label: "Satılan metre", value: `${n(counts.metersSold)} m`, icon: Boxes },
          { label: "Açık sipariş", value: counts.openOrders, icon: Package },
          { label: "Bekleyen numune", value: counts.pendingSamples, icon: FlaskConical },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border border-border/70 bg-card p-5">
            <s.icon className="h-4 w-4 text-primary" />
            <p className="mt-3 font-display text-[24px] leading-none">{s.value}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[20px] border border-border/70 bg-card p-5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Ürünler</p>
          <p className="mt-2 font-display text-[20px]">{counts.activeProducts} yayında / {counts.products} toplam</p>
          <Link to="/panel/urunler" className="mt-2 inline-block text-[12px] text-primary hover:underline">Ürünleri yönet →</Link>
        </div>
        <div className="rounded-[20px] border border-border/70 bg-card p-5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kritik stok</p>
          <p className="mt-2 font-display text-[20px]">{counts.lowStock} ürün 50 m altı</p>
          <Link to="/panel/stok" className="mt-2 inline-block text-[12px] text-primary hover:underline">Stok güncelle →</Link>
        </div>
        <div className="rounded-[20px] border border-border/70 bg-card p-5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Komisyon</p>
          <p className="mt-2 font-display text-[20px]">{money(counts.commissionPaid)}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{counts.certificates} etki sertifikası üretildi</p>
        </div>
      </div>

      <section className="rounded-[22px] border border-border/70 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px]">Son siparişler</h2>
          <Link to="/panel/siparisler" className="text-[12px] text-primary hover:underline">Tümü</Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-[13px] text-muted-foreground">
            Henüz sipariş yok. Ürünleriniz yayında olduğunda alıcılar sipariş verebilir.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {recentOrders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-2.5">
                <div>
                  <p className="text-[13px] font-medium">{o.order_no}</p>
                  <p className="text-[11.5px] text-muted-foreground">{o.buyer_name} · {n(o.meters)} m · {dateTR(o.created_date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[13px]">{money(o.total)}</span>
                  <StatusBadge label={ORDER_STATUS[o.status]?.label || o.status} tone={o.status === "teslim_edildi" ? "green" : "yellow"} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[22px] border border-border/70 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px]">Numune talepleri</h2>
          <Link to="/panel/numuneler" className="text-[12px] text-primary hover:underline">Tümü</Link>
        </div>
        {recentSamples.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted-foreground">Bekleyen numune talebi yok.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {recentSamples.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-2.5">
                <div>
                  <p className="text-[13px]">{s.product_name}</p>
                  <p className="text-[11.5px] text-muted-foreground">{s.buyer_name} · {n(s.quantity_meters)} m</p>
                </div>
                <StatusBadge label={SAMPLE_STATUS[s.status]?.label || s.status} tone="blue" />
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}