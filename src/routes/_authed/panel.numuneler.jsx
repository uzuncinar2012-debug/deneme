import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, Loader2 } from "lucide-react";
import { listSellerSamples, respondSampleRequest, shipSampleRequest } from "@/lib/sample-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { SAMPLE_STATUS, dateTR, money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/numuneler")({
  loader: () => listSellerSamples(),
  head: () => ({ meta: [{ title: "Numune Talepleri — Kumaşça" }] }),
  component: SellerSamplesPage,
});

function SellerSamplesPage() {
  const { items } = Route.useLoaderData();
  const respond = useServerFn(respondSampleRequest);
  const ship = useServerFn(shipSampleRequest);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);
  const [prices, setPrices] = useState({});
  const [shipping, setShipping] = useState({});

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
    <DashboardLayout nav={SELLER_NAV} active="/panel/numuneler" title="Numune talepleri" subtitle={`${items.length} talep`}>
      {items.length === 0 ? (
        <EmptyState icon={FlaskConical} title="Numune talebi yok" description="Alıcılar numune istediğinde burada listelenir." />
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <div key={s.id} className="rounded-[20px] border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[16px]">{s.product_name}</p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {s.buyer_name} · {n(s.quantity_meters)} m · {dateTR(s.created_date)}
                  </p>
                </div>
                <StatusBadge label={SAMPLE_STATUS[s.status]?.label || s.status} tone={s.status === "beklemede" ? "yellow" : s.status === "reddedildi" ? "red" : s.status === "teslim_edildi" ? "green" : "blue"} />
              </div>

              {s.note && <p className="mt-2 rounded-xl bg-secondary/30 px-3 py-2 text-[12px] text-muted-foreground">Alıcı notu: {s.note}</p>}
              <p className="mt-2 text-[11.5px] text-muted-foreground">
                Adres: {s.address?.full_name} — {s.address?.address}, {s.address?.city} · {s.address?.phone}
              </p>

              {s.status === "beklemede" && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-secondary/30 p-3">
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Numune ücreti</label>
                    <input type="number" value={prices[s.id] ?? 0}
                      onChange={(e) => setPrices({ ...prices, [s.id]: Number(e.target.value) })}
                      className="mt-1 w-24 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Kargo</label>
                    <input type="number" value={shipping[s.id] ?? 0}
                      onChange={(e) => setShipping({ ...shipping, [s.id]: Number(e.target.value) })}
                      className="mt-1 w-24 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none" />
                  </div>
                  <Button size="sm" className="rounded-full" disabled={busyId === s.id}
                    onClick={() => run(s.id, () => respond({ data: { id: s.id, accept: true, sample_price: prices[s.id] ?? 0, shipping_price: shipping[s.id] ?? 0 } }), "Numune talebi onaylandı")}>
                    {busyId === s.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Onayla
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === s.id}
                    onClick={() => run(s.id, () => respond({ data: { id: s.id, accept: false, rejection_reason: "Stok uygun değil" } }), "Talep reddedildi")}>
                    Reddet
                  </Button>
                </div>
              )}

              {s.status === "onaylandi" && (
                <p className="mt-2 text-[12px] text-muted-foreground">Alıcının ödemesi bekleniyor · Toplam {money(s.total)}</p>
              )}

              {(s.status === "odendi" || s.status === "onaylandi") && (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-secondary/30 p-3">
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Kargo firması</label>
                    <input value={shipping[`c${s.id}`] || ""} onChange={(e) => setShipping({ ...shipping, [`c${s.id}`]: e.target.value })}
                      className="mt-1 w-32 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none" />
                  </div>
                  <div>
                    <label className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Takip no</label>
                    <input value={shipping[`t${s.id}`] || ""} onChange={(e) => setShipping({ ...shipping, [`t${s.id}`]: e.target.value })}
                      className="mt-1 w-36 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none" />
                  </div>
                  <Button size="sm" className="rounded-full" disabled={busyId === s.id || !shipping[`c${s.id}`] || !shipping[`t${s.id}`]}
                    onClick={() => run(s.id, () => ship({ data: { id: s.id, cargo_company: shipping[`c${s.id}`], tracking_no: shipping[`t${s.id}`] } }), "Numune kargoya verildi")}>
                    Kargoya ver
                  </Button>
                </div>
              )}

              {s.status === "kargoda" && (
                <p className="mt-2 text-[12px] text-muted-foreground">{s.cargo_company} · takip: {s.tracking_no}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}