import { createFileRoute, Link } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { listMyOrders } from "@/lib/order-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { ORDER_STATUS, dateTR, money, n } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/siparislerim/")({
  loader: () => listMyOrders(),
  head: () => ({ meta: [{ title: "Siparişlerim — Kumaşça" }] }),
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const { items } = Route.useLoaderData();
  return (
    <DashboardLayout nav={ACCOUNT_NAV} active="/siparislerim" title="Siparişlerim" subtitle={`${items.length} sipariş`}>
      {items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Henüz siparişiniz yok"
          description="Pazaryerinden kumaş seçip sepete ekleyerek ilk siparişinizi oluşturabilirsiniz."
          action={<Button asChild className="rounded-full"><Link to="/pazaryeri">Kumaşları keşfet</Link></Button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((o) => (
            <Link
              key={o.id}
              to="/siparislerim/$orderId"
              params={{ orderId: o.id }}
              className="block rounded-[20px] border border-border/70 bg-card p-5 transition-colors hover:border-primary/25"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[16px]">{o.order_no}</p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {o.seller_name} · {dateTR(o.created_date)} · {n(o.meters)} m
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge label={ORDER_STATUS[o.status]?.label || o.status} tone={o.status === "teslim_edildi" ? "green" : o.status === "iptal" ? "red" : "yellow"} />
                  <span className="font-display text-[16px] text-primary">{money(o.total)}</span>
                </div>
              </div>
              <p className="mt-2 line-clamp-1 text-[12px] text-muted-foreground">
                {(o.items || []).map((i) => `${i.name} (${n(i.qty)} m)`).join(", ")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}