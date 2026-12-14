import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2, MapPin, Truck } from "lucide-react";
import { cancelOrder, getOrder } from "@/lib/order-fns";
import { startOrderPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import CertificateCard from "@/components/account/CertificateCard";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS, dateTimeTR, money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/siparislerim/$orderId")({
  loader: ({ params }) => getOrder({ data: { id: params.orderId } }),
  head: () => ({ meta: [{ title: "Sipariş Detayı — Kumaşça" }] }),
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { order, report } = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  const cancel = useServerFn(cancelOrder);
  const startPayment = useServerFn(startOrderPayment);
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const payNow = async () => {
    setBusy(true);
    try {
      await beginStripeCheckout(() => startPayment({ data: { order_id: order.id } }));
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusy(false);
    }
  };

  const run = async (fn, okMessage) => {
    setBusy(true);
    try {
      await fn();
      toast.success(okMessage);
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "İşlem tamamlanamadı");
    } finally {
      setBusy(false);
    }
  };

  const address = order.shipping_address || {};

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/siparislerim"
      title={order.order_no}
      subtitle={`${order.seller_name} · ${dateTimeTR(order.created_date)}`}
      actions={
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/siparislerim"><ArrowLeft className="mr-2 h-4 w-4" /> Siparişler</Link>
        </Button>
      }
      aside={
        report ? (
          <CertificateCard report={report} buyerName={order.buyer_name} />
        ) : (
          <div className="rounded-[22px] border border-dashed border-border p-5 text-[12px] leading-relaxed text-muted-foreground">
            Etki sertifikası, sipariş teslim edildi olarak işaretlendiğinde otomatik oluşturulur.
          </div>
        )
      }
    >
      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge label={ORDER_STATUS[order.status]?.label || order.status} tone={order.status === "teslim_edildi" ? "green" : order.status === "iptal" ? "red" : "yellow"} />
          <span className="text-[12px] text-muted-foreground">
            Ödeme: {order.payment_status === "odendi" ? "Onaylandı" : order.payment_status === "bildirildi" ? "Bildirildi, onay bekliyor" : order.payment_status === "iade" ? "İade edildi" : "Bekliyor"}
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {(order.items || []).map((item) => (
            <div key={item.product_id} className="flex items-center gap-3 rounded-xl bg-secondary/30 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-card">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="swatch h-full w-full" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link to="/urun/$productId" params={{ productId: item.product_id }} className="text-[13px] font-medium hover:text-primary">
                  {item.name}
                </Link>
                <p className="text-[11.5px] text-muted-foreground">{item.category} · {item.color} · {n(item.gsm)} gr · {n(item.qty)} m</p>
              </div>
              <span className="text-[13px]">{money(item.line_total)}</span>
            </div>
          ))}
        </div>

        <dl className="hairline mt-5 space-y-2 pt-4 text-[13px]">
          <div className="flex justify-between"><dt className="text-muted-foreground">Ara toplam</dt><dd>{money(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Komisyon (platform)</dt><dd>{money(order.commission_amount)}</dd></div>
          <div className="flex justify-between font-display text-[17px]"><dt>Toplam</dt><dd className="text-primary">{money(order.total)}</dd></div>
        </dl>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[22px] border border-border/70 bg-card p-5">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" /> Teslimat
          </p>
          <p className="mt-2 text-[13px]">{address.full_name}</p>
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            {address.address}<br />
            {address.district} {address.city} {address.postal_code}<br />
            {address.phone}
          </p>
        </div>
        <div className="rounded-[22px] border border-border/70 bg-card p-5">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            <Truck className="h-3.5 w-3.5" /> Kargo
          </p>
          <p className="mt-2 text-[13px]">{order.cargo_company || "Henüz kargoya verilmedi"}</p>
          <p className="text-[12.5px] text-muted-foreground">{order.tracking_no ? `Takip no: ${order.tracking_no}` : "Satıcı kargoya verdiğinde takip numarası burada görünür."}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {order.payment_status !== "odendi" && order.status !== "iptal" && (
          <Button className="rounded-full" disabled={busy} onClick={payNow}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kart ile öde
          </Button>
        )}
        {["odeme_bekliyor", "hazirlaniyor"].includes(order.status) && (
          <Button variant="outline" className="rounded-full" disabled={busy} onClick={() => run(() => cancel({ data: { id: order.id } }), "Sipariş iptal edildi, stok geri eklendi")}>
            Siparişi iptal et
          </Button>
        )}
        <Button asChild variant="ghost" className="rounded-full">
          <Link to="/mesajlar">Satıcıyla iletişime geç</Link>
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">Alıcı: {user?.email}</p>
    </DashboardLayout>
  );
}