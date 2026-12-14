import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Droplets, Leaf, TrendingUp } from "lucide-react";
import { getSellerAnalytics } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import EmptyState from "@/components/common/EmptyState";
import { SELLER_NAV } from "@/components/common/navItems";
import { money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/panel/analiz")({
  loader: () => getSellerAnalytics(),
  head: () => ({ meta: [{ title: "Satış Analizi — Kumaşça" }] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { monthly, topProducts, totals } = Route.useLoaderData();
  const chartData = monthly.map((m) => ({ ...m, label: m.month.slice(5) + "/" + m.month.slice(2, 4) }));

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/analiz"
      title="Satış analizi"
      subtitle="Ödemesi onaylanmış siparişler üzerinden hesaplanır"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Net gelir", value: money(totals.revenue) },
          { label: "Komisyon", value: money(totals.commission) },
          { label: "Satılan metre", value: `${n(totals.meters)} m` },
          { label: "Sipariş", value: totals.orders },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border border-border/70 bg-card p-5">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-[22px]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Aylık gelir</h2>
        {chartData.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted-foreground">Henüz onaylanmış satış yok. Grafik satış başladığında oluşur.</p>
        ) : (
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }}
                  formatter={(v, k) => [k === "revenue" ? money(v) : v, k === "revenue" ? "Net gelir" : k]}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="flex items-center gap-2 font-display text-[18px]"><TrendingUp className="h-4 w-4 text-primary" /> En çok satan ürünler</h2>
          {topProducts.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted-foreground">Veri yok.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {topProducts.map((p) => (
                <div key={p.name} className="flex items-center justify-between rounded-xl bg-secondary/30 px-3 py-2 text-[12.5px]">
                  <span className="min-w-0 truncate">{p.name}</span>
                  <span className="ml-3 shrink-0 text-muted-foreground">{n(p.meters)} m · {money(p.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[18px]">Çevresel katkı</h2>
          <div className="mt-3 space-y-3">
            <p className="flex items-center gap-2 text-[13px]"><Droplets className="h-4 w-4 text-primary" /> {n(totals.water)} litre tahmini su tasarrufu</p>
            <p className="flex items-center gap-2 text-[13px]"><Leaf className="h-4 w-4 text-primary" /> {n(totals.co2)} kg tahmini CO₂ azaltımı</p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Değerler tamamlanan siparişlerin etki sertifikalarından toplanır; tahmini hesaplamadır.
            </p>
          </div>
        </div>
      </div>

      {chartData.length === 0 && (
        <EmptyState icon={TrendingUp} title="Analiz için satış bekleniyor" description="Ödemesi onaylanan siparişler burada raporlanır." />
      )}
    </DashboardLayout>
  );
}