import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, Loader2 } from "lucide-react";
import { confirmSampleDelivered, listMySamples, paySampleRequest } from "@/lib/sample-fns";
import { startCardPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { SAMPLE_STATUS, dateTR, money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/numunelerim")({
  loader: () => listMySamples(),
  head: () => ({ meta: [{ title: "Numune Taleplerim — Kumaşça" }] }),
  component: MySamplesPage,
});

function MySamplesPage() {
  const { items } = Route.useLoaderData();
  const pay = useServerFn(paySampleRequest);
  const startPayment = useServerFn(startCardPayment);
  const confirm = useServerFn(confirmSampleDelivered);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);

  const paySample = async (id) => {
    setBusyId(id);
    try {
      await beginStripeCheckout(async () => {
        const created = await pay({ data: { id } });
        return startPayment({ data: { payment_id: created.payment_id } });
      });
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusyId(null);
    }
  };

  const run = async (id, fn, msg) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(msg);
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "İşlem tamamlanamadı");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout nav={ACCOUNT_NAV} active="/numunelerim" title="Numune Taleplerim" subtitle={`${items.length} talep`}>
      {items.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="Numune talebiniz yok"
          description="Büyük sipariş öncesi kumaşı elinizde görmek için ürün sayfasından numune isteyin."
          action={<Button asChild className="rounded-full"><Link to="/pazaryeri">Kumaşlara göz at</Link></Button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <div key={s.id} className="rounded-[20px] border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link to="/urun/$productId" params={{ productId: s.product_id }} className="font-display text-[16px] hover:text-primary">
                    {s.product_name}
                  </Link>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {s.store_name} · {n(s.quantity_meters)} m · {dateTR(s.created_date)}
                  </p>
                </div>
                <StatusBadge label={SAMPLE_STATUS[s.status]?.label || s.status} tone={s.status === "teslim_edildi" ? "green" : s.status === "reddedildi" ? "red" : s.status === "beklemede" ? "yellow" : "blue"} />
              </div>

              {s.note && <p className="mt-2 rounded-xl bg-secondary/30 px-3 py-2 text-[12px] text-muted-foreground">Notunuz: {s.note}</p>}
              {s.rejection_reason && <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-[12px] text-rose-700">Gerekçe: {s.rejection_reason}</p>}

              {s.status === "onaylandi" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/40 p-3">
                  <p className="text-[12.5px]">
                    Numune: {money(s.sample_price)} · Kargo: {money(s.shipping_price)} ·{" "}
                    <span className="font-medium">Toplam {money(s.total)}</span>
                  </p>
                  <Button size="sm" className="rounded-full" disabled={busyId === s.id} onClick={() => paySample(s.id)}>
                    {busyId === s.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Kart ile öde
                  </Button>
                </div>
              )}

              {s.status === "kargoda" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/40 p-3 text-[12.5px]">
                  <span>{s.cargo_company} — takip no: {s.tracking_no}</span>
                  <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === s.id}
                    onClick={() => run(s.id, () => confirm({ data: { id: s.id } }), "Teslim alındı olarak işaretlendi")}>
                    Teslim aldım
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}