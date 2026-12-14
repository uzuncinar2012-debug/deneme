import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Package } from "lucide-react";
import { listSellerOrders, updateOrderStatus } from "@/lib/order-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS, dateTR, money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/siparisler")({
  loader: () => listSellerOrders(),
  head: () => ({ meta: [{ title: "Siparişler — Kumaşça" }] }),
  component: SellerOrdersPage,
});

function SellerOrdersPage() {
  const { items } = Route.useLoaderData();
  const update = useServerFn(updateOrderStatus);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);
  const [cargo, setCargo] = useState({});

  const run = async (order, status) => {
    setBusyId(order.id);
    try {
      await update({
        data: {
          id: order.id,
          status,
          cargo_company: cargo[order.id]?.company,
          tracking_no: cargo[order.id]?.tracking,
        },
      });
      toast.success("Sipariş durumu güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout nav={SELLER_NAV} active="/panel/siparisler" title="Siparişler" subtitle={`${items.length} sipariş`}>
      {items.length === 0 ? (
        <EmptyState icon={Package} title="Sipariş yok" description="Ürünleriniz satıldığında siparişler burada görünür." />
      ) : (
        <div className="space-y-3">
          {items.map((o) => (
            <div key={o.id} className="rounded-[20px] border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[16px]">{o.order_no}</p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {o.buyer_name} · {dateTR(o.created_date)} · {n(o.meters)} m
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge label={ORDER_STATUS[o.status]?.label || o.status} tone={o.status === "teslim_edildi" ? "green" : o.status === "iptal" ? "red" : "yellow"} />
                  <span className="font-display text-[16px] text-primary">{money(o.total)}</span>
                </div>
              </div>

              <div className="mt-2 text-[12px] text-muted-foreground">
                {(o.items || []).map((i) => `${i.name} (${n(i.qty)} m)`).join(", ")}
              </div>
              <div className="mt-2 text-[11.5px] text-muted-foreground">
                Ödeme: {o.payment_status === "odendi" ? "onaylandı" : o.payment_status === "bildirildi" ? "bildirildi — onay bekliyor" : "bekliyor"} ·
                Komisyon: {money(o.commission_amount)} · Net: {money(o.total - o.commission_amount)}
              </div>
              <div className="mt-2 text-[11.5px] text-muted-foreground">
                Teslimat: {o.shipping_address?.full_name} — {o.shipping_address?.address}, {o.shipping_address?.district} {o.shipping_address?.city} · {o.shipping_address?.phone}
              </div>

              {o.status !== "iptal" && o.status !== "teslim_edildi" && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-secondary/30 p-3">
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Kargo</label>
                    <input
                      placeholder="Aras, Yurtiçi…"
                      value={cargo[o.id]?.company || ""}
                      onChange={(e) => setCargo({ ...cargo, [o.id]: { ...cargo[o.id], company: e.target.value } })}
                      className="mt-1 w-32 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Takip no</label>
                    <input
                      value={cargo[o.id]?.tracking || ""}
                      onChange={(e) => setCargo({ ...cargo, [o.id]: { ...cargo[o.id], tracking: e.target.value } })}
                      className="mt-1 w-36 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none"
                    />
                  </div>
                  {o.status === "hazirlaniyor" && (
                    <Button size="sm" className="rounded-full" disabled={busyId === o.id} onClick={() => run(o, "kargoda")}>
                      {busyId === o.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Kargoya ver
                    </Button>
                  )}
                  {o.status === "kargoda" && (
                    <Button size="sm" className="rounded-full" disabled={busyId === o.id} onClick={() => run(o, "teslim_edildi")}>
                      Teslim edildi
                    </Button>
                  )}
                </div>
              )}
              {o.status === "teslim_edildi" && o.report_id && (
                <p className="mt-2 text-[11.5px] text-primary">Etki sertifikası oluşturuldu.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}