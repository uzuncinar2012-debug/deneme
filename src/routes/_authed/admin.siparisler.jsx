import { createFileRoute } from "@tanstack/react-router";
import { listAdminOrders } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ADMIN_NAV } from "@/components/common/navItems";
import { ORDER_STATUS, SAMPLE_STATUS, dateTR, money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/siparisler")({
  loader: () => listAdminOrders(),
  head: () => ({ meta: [{ title: "Siparişler — Kumaşça" }] }),
  component: AdminOrdersPage,
});

function AdminOrdersPage() {
  const { orders, samples } = Route.useLoaderData();

  return (
    <DashboardLayout
      nav={ADMIN_NAV}
      active="/admin/siparisler"
      title="Sipariş ve numune takibi"
      subtitle={`${orders.length} sipariş · ${samples.length} numune talebi`}
    >
      <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
        <table className="w-full min-w-[860px] text-[12.5px]">
          <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Sipariş</th>
              <th className="px-4 py-3 text-left font-medium">Alıcı → Satıcı</th>
              <th className="px-4 py-3 text-right font-medium">Metre</th>
              <th className="px-4 py-3 text-right font-medium">Tutar</th>
              <th className="px-4 py-3 text-right font-medium">Komisyon</th>
              <th className="px-4 py-3 text-left font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">
                  {o.order_no}
                  <p className="text-[11px] text-muted-foreground">{dateTR(o.created_date)}</p>
                </td>
                <td className="px-4 py-3">{o.buyer_name} → {o.seller_name}</td>
                <td className="px-4 py-3 text-right">{n(o.meters)}</td>
                <td className="px-4 py-3 text-right">{money(o.total)}</td>
                <td className="px-4 py-3 text-right">{money(o.commission_amount)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <StatusBadge label={ORDER_STATUS[o.status]?.label || o.status} tone={o.status === "teslim_edildi" ? "green" : o.status === "iptal" ? "red" : "yellow"} />
                    <span className="text-[10.5px] text-muted-foreground">ödeme: {o.payment_status}</span>
                  </div>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Sipariş yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
        <table className="w-full min-w-[720px] text-[12.5px]">
          <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Numune</th>
              <th className="px-4 py-3 text-left font-medium">Alıcı</th>
              <th className="px-4 py-3 text-right font-medium">Metre</th>
              <th className="px-4 py-3 text-right font-medium">Tutar</th>
              <th className="px-4 py-3 text-left font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {samples.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">
                  {s.product_name}
                  <p className="text-[11px] text-muted-foreground">{s.store_name} · {dateTR(s.created_date)}</p>
                </td>
                <td className="px-4 py-3">{s.buyer_name}</td>
                <td className="px-4 py-3 text-right">{n(s.quantity_meters)}</td>
                <td className="px-4 py-3 text-right">{money(s.total)}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={SAMPLE_STATUS[s.status]?.label || s.status} tone={s.status === "reddedildi" ? "red" : s.status === "teslim_edildi" ? "green" : "blue"} />
                </td>
              </tr>
            ))}
            {samples.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Numune talebi yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}