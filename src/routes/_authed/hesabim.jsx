import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell, FlaskConical, Package, Sparkles, Store } from "lucide-react";
import { getMyAccount } from "@/lib/account-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS, SAMPLE_STATUS, dateTR, money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/hesabim")({
  loader: () => getMyAccount(),
  head: () => ({ meta: [{ title: "Hesabım — Kumaşça" }] }),
  component: AccountHome,
});

function AccountHome() {
  const data = Route.useLoaderData();
  const { user, credits, orders, samples, notifications, unread, store, subscription } = data;
  const openOrders = orders.filter((o) => ["odeme_bekliyor", "hazirlaniyor", "kargoda"].includes(o.status));

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/hesabim"
      title={`Merhaba, ${(user.full_name || "hoş geldin").split(" ")[0]}`}
      subtitle={`${user.account_type === "consumer" ? "Bireysel müşteri" : user.account_type === "corporate" ? "Kurumsal satıcı" : "Esnaf"} hesabı · ${user.email}`}
      actions={
        <div className="flex gap-2">
          {store && (
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/panel"><Store className="mr-2 h-4 w-4" /> Satıcı paneli</Link>
            </Button>
          )}
          <Button asChild className="rounded-full">
            <Link to="/pazaryeri">Kumaş keşfet</Link>
          </Button>
        </div>
      }
      aside={
        <>
          <div className="rounded-[22px] border border-border/70 bg-card p-5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Yapay zekâ kredisi</p>
            <p className="mt-2 font-display text-[32px] leading-none text-primary">{credits.premium ? "∞" : credits.remaining}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {credits.premium ? "Premium — sınırsız arama" : `günlük ${credits.limit} kredi`}
            </p>
            <Button asChild variant="outline" className="mt-3 w-full rounded-full">
              <Link to="/ai-kumas"><Sparkles className="mr-2 h-4 w-4" /> Kumaş ara</Link>
            </Button>
          </div>
          <div className="rounded-[22px] border border-border/70 bg-card p-5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Üyelik</p>
            <p className="mt-2 font-display text-[18px]">{credits.premium ? "Premium" : "Ücretsiz plan"}</p>
            {subscription?.expires_at && (
              <p className="mt-1 text-[11.5px] text-muted-foreground">Bitiş: {dateTR(subscription.expires_at)}</p>
            )}
            <Button asChild variant="ghost" className="mt-2 w-full rounded-full text-primary">
              <Link to="/premium">Planı yönet</Link>
            </Button>
          </div>
          <div className="rounded-[22px] border border-border/70 bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Bildirimler</p>
              <Bell className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <p className="mt-2 font-display text-[24px] text-primary">{unread}</p>
            <p className="text-[11.5px] text-muted-foreground">okunmamış bildirim</p>
            <Button asChild variant="ghost" className="mt-1 w-full rounded-full text-primary">
              <Link to="/bildirimler">Tümünü gör</Link>
            </Button>
          </div>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Açık sipariş", value: openOrders.length, icon: Package },
          { label: "Numune talebi", value: samples.length, icon: FlaskConical },
          { label: "Toplam sipariş", value: orders.length, icon: Package },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border border-border/70 bg-card p-5">
            <s.icon className="h-4 w-4 text-primary" />
            <p className="mt-3 font-display text-[26px] leading-none">{s.value}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="rounded-[22px] border border-border/70 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px]">Son siparişler</h2>
          <Link to="/siparislerim" className="text-[12px] text-primary hover:underline">Tümü</Link>
        </div>
        {orders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-[13px] text-muted-foreground">
            Henüz siparişiniz yok. Pazaryerinden kumaş keşfederek başlayın.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {orders.slice(0, 4).map((o) => (
              <Link key={o.id} to="/siparislerim/$orderId" params={{ orderId: o.id }}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-3 hover:bg-secondary/60">
                <div>
                  <p className="text-[13px] font-medium">{o.order_no}</p>
                  <p className="text-[11.5px] text-muted-foreground">{o.seller_name} · {n(o.meters)} m · {dateTR(o.created_date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[13px]">{money(o.total)}</span>
                  <StatusBadge label={ORDER_STATUS[o.status]?.label || o.status} tone={o.status === "teslim_edildi" ? "green" : o.status === "iptal" ? "red" : "yellow"} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[22px] border border-border/70 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px]">Numune talepleri</h2>
          <Link to="/numunelerim" className="text-[12px] text-primary hover:underline">Tümü</Link>
        </div>
        {samples.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-[13px] text-muted-foreground">
            Numune talep ederek büyük sipariş öncesi kumaşı test edebilirsiniz.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {samples.slice(0, 3).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-3">
                <div>
                  <p className="text-[13px] font-medium">{s.product_name}</p>
                  <p className="text-[11.5px] text-muted-foreground">{s.store_name} · {n(s.quantity_meters)} m · {dateTR(s.created_date)}</p>
                </div>
                <StatusBadge label={SAMPLE_STATUS[s.status]?.label || s.status} tone={s.status === "teslim_edildi" ? "green" : s.status === "reddedildi" ? "red" : "blue"} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Son bildirimler</h2>
        <div className="mt-3 space-y-2">
          {notifications.slice(0, 4).map((nt) => (
            <div key={nt.id} className="flex items-start gap-3 rounded-xl px-1 py-1.5">
              <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${nt.read ? "bg-border" : "bg-primary"}`} />
              <div>
                <p className="text-[12.5px] font-medium">{nt.title}</p>
                <p className="text-[11.5px] text-muted-foreground">{nt.body}</p>
              </div>
            </div>
          ))}
          {notifications.length === 0 && <p className="text-[13px] text-muted-foreground">Bildirim yok.</p>}
        </div>
      </section>
    </DashboardLayout>
  );
}