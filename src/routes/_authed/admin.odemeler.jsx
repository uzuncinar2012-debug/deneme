import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { approvePayment, listAdminPayments } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/admin/odemeler")({
  loader: () => listAdminPayments(),
  head: () => ({ meta: [{ title: "Ödemeler — Kumaşça" }] }),
  component: AdminPaymentsPage,
});

const TYPE_LABEL = { siparis: "Sipariş", premium: "Premium", kredi: "Kredi", promosyon: "Vitrin", numune: "Numune" };

function AdminPaymentsPage() {
  const { items } = Route.useLoaderData();
  const decide = useServerFn(approvePayment);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);

  const run = async (id, approve) => {
    setBusyId(id);
    try {
      await decide({ data: { id, approve } });
      toast.success(approve ? "Ödeme onaylandı" : "Ödeme reddedildi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "İşlem tamamlanamadı");
    } finally {
      setBusyId(null);
    }
  };

  const pending = items.filter((p) => ["beklemede", "bildirildi"].includes(p.status));
  const history = items.filter((p) => !["beklemede", "bildirildi"].includes(p.status));

  return (
    <DashboardLayout
      nav={ADMIN_NAV}
      active="/admin/odemeler"
      title="Ödemeler"
      subtitle={`${pending.length} bekleyen ödeme`}
    >
      <div className="space-y-3">
        {pending.length === 0 && (
          <p className="rounded-[22px] border border-dashed border-border p-8 text-center text-[13px] text-muted-foreground">
            Onay bekleyen ödeme yok.
          </p>
        )}
        {pending.map((p) => (
          <div key={p.id} className="rounded-[20px] border border-border/70 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-[16px]">{p.user_name || p.user_id}</p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {TYPE_LABEL[p.type] || p.type} · {p.description} · {dateTR(p.created_date)}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-display text-[17px] text-primary">{money(p.amount)}</span>
                <StatusBadge label={p.status} tone={p.status === "bildirildi" ? "blue" : "yellow"} />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="rounded-full" disabled={busyId === p.id} onClick={() => run(p.id, true)}>
                {busyId === p.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Onayla
              </Button>
              <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === p.id} onClick={() => run(p.id, false)}>
                Reddet
              </Button>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Onay; sipariş → hazırlanıyor, premium → üyelik aktif, kredi → bakiye yükleme, vitrin → yayına alma işlemini tetikler.
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
        <table className="w-full min-w-[640px] text-[12.5px]">
          <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Kullanıcı</th>
              <th className="px-4 py-3 text-left font-medium">Tür</th>
              <th className="px-4 py-3 text-right font-medium">Tutar</th>
              <th className="px-4 py-3 text-left font-medium">Durum</th>
              <th className="px-4 py-3 text-right font-medium">Tarih</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {history.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">{p.user_name || p.user_id}</td>
                <td className="px-4 py-3">{TYPE_LABEL[p.type] || p.type}</td>
                <td className="px-4 py-3 text-right">{money(p.amount)}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={p.status} tone={p.status === "onaylandi" ? "green" : p.status === "reddedildi" ? "red" : "gray"} />
                </td>
                <td className="px-4 py-3 text-right text-muted-foreground">{dateTR(p.created_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}