import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Boxes, CreditCard, Package, Store, Users } from "lucide-react";
import { getAdminOverview } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/")({
  loader: () => getAdminOverview(),
  head: () => ({ meta: [{ title: "Yönetim Paneli — Kumaşça" }] }),
  component: AdminHome,
});

function AdminHome() {
  const { counts, revenue, monthly, pendingPayments, recentContacts } = Route.useLoaderData();
  const chart = monthly.map((m) => ({ ...m, label: m.month.slice(5) + "/" + m.month.slice(2, 4) }));

  return (
    <DashboardLayout
      nav={ADMIN_NAV}
      active="/admin"
      title="Yönetim paneli"
      subtitle="Platform sağlığı, gelir kırılımı ve bekleyen işlemler"
      actions={
        <Button asChild className="rounded-full">
          <Link to="/admin/odemeler">Bekleyen ödemeler ({counts.pendingPayments})</Link>
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Kullanıcı", value: counts.users, icon: Users },
          { label: "Mağaza", value: counts.stores, icon: Store },
          { label: "Ürün", value: counts.products, icon: Boxes },
          { label: "Sipariş", value: counts.orders, icon: Package },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border border-border/70 bg-card p-5">
            <s.icon className="h-4 w-4 text-primary" />
            <p className="mt-3 font-display text-[24px] leading-none">{s.value}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[18px]">Aylık işlem hacmi</h2>
          {chart.length === 0 ? (
            <p className="mt-4 text-[13px] text-muted-foreground">Ödemesi onaylanmış sipariş yok.</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} formatter={(v) => money(v)} />
                  <Bar dataKey="commission" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[18px]">Gelir kırılımı</h2>
          <dl className="mt-3 space-y-2 text-[12.5px]">
            {[
              ["İşlem komisyonu", revenue.commission],
              ["Premium üyelik", revenue.premium],
              ["AI kredisi", revenue.credits],
              ["Vitrin paketleri", revenue.promotion],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
            <div className="hairline flex justify-between pt-2 font-display text-[16px]">
              <dt>Toplam gelir</dt>
              <dd className="text-primary">{money(revenue.total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] text-muted-foreground">İşlem hacmi (GMV): {money(revenue.gmv)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px]">Bekleyen ödemeler</h2>
            <Link to="/admin/odemeler" className="text-[12px] text-primary hover:underline">Tümü</Link>
          </div>
          {pendingPayments.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted-foreground">Bekleyen ödeme yok.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {pendingPayments.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-secondary/30 px-3 py-2 text-[12.5px]">
                  <span className="min-w-0 truncate">{p.user_name} · {p.description}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {money(p.amount)}
                    <StatusBadge label={p.status} tone={p.status === "bildirildi" ? "blue" : "yellow"} />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px]">Son talepler</h2>
            <Link to="/admin/promosyonlar" className="text-[12px] text-primary hover:underline">Tümü</Link>
          </div>
          {recentContacts.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted-foreground">Yeni iletişim talebi yok.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {recentContacts.map((c) => (
                <div key={c.id} className="rounded-xl bg-secondary/30 px-3 py-2 text-[12.5px]">
                  <p className="font-medium">{c.name} · {c.subject}</p>
                  <p className="line-clamp-2 text-muted-foreground">{c.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="text-[11.5px] text-muted-foreground">
        {counts.openSamples} açık numune talebi · {counts.certificates} etki sertifikası · {n(counts.products)} ilan
      </p>
    </DashboardLayout>
  );
}