import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Loader2 } from "lucide-react";
import { listAdminPromotions, setContactStatus } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/admin/promosyonlar")({
  loader: () => listAdminPromotions(),
  head: () => ({ meta: [{ title: "Promosyonlar — Kumaşça" }] }),
  component: AdminPromotionsPage,
});

const PACKAGE_LABEL = {
  featured_product: "Öne çıkan ürün",
  featured_store: "Öne çıkan mağaza",
  homepage: "Ana sayfa vitrini",
  spotlight: "Pazaryeri vitrini",
};

function AdminPromotionsPage() {
  const { promotions, contacts } = Route.useLoaderData();
  const mark = useServerFn(setContactStatus);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);

  const run = async (id, status) => {
    setBusyId(id);
    try {
      await mark({ data: { id, status } });
      toast.success("Talep güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout
      nav={ADMIN_NAV}
      active="/admin/promosyonlar"
      title="Promosyon ve talepler"
      subtitle={`${promotions.length} vitrin talebi · ${contacts.length} iletişim mesajı`}
    >
      <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
        <table className="w-full min-w-[720px] text-[12.5px]">
          <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Satıcı</th>
              <th className="px-4 py-3 text-left font-medium">Paket</th>
              <th className="px-4 py-3 text-right font-medium">Gün</th>
              <th className="px-4 py-3 text-right font-medium">Ücret</th>
              <th className="px-4 py-3 text-left font-medium">Durum</th>
              <th className="px-4 py-3 text-right font-medium">Tarih</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {promotions.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">{p.seller_name}</td>
                <td className="px-4 py-3">{PACKAGE_LABEL[p.type] || p.type}</td>
                <td className="px-4 py-3 text-right">{p.days}</td>
                <td className="px-4 py-3 text-right">{money(p.price)}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={p.status} tone={p.status === "aktif" ? "green" : p.status === "beklemede" ? "yellow" : "gray"} />
                </td>
                <td className="px-4 py-3 text-right text-muted-foreground">{dateTR(p.created_date)}</td>
              </tr>
            ))}
            {promotions.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Vitrin talebi yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3">
        {contacts.map((c) => (
          <div key={c.id} className="rounded-[20px] border border-border/70 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-display text-[15px]"><Mail className="h-3.5 w-3.5 text-primary" /> {c.subject || "Genel"}</p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{c.name} · {c.email} · {dateTR(c.created_date)}</p>
              </div>
              <StatusBadge label={c.status} tone={c.status === "yeni" ? "yellow" : c.status === "yanitlandi" ? "green" : "gray"} />
            </div>
            <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-muted-foreground">{c.message}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === c.id} onClick={() => run(c.id, "okundu")}>Okundu</Button>
              <Button size="sm" className="rounded-full" disabled={busyId === c.id} onClick={() => run(c.id, "yanitlandi")}>
                {busyId === c.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />} Yanıtlandı
              </Button>
            </div>
          </div>
        ))}
        {contacts.length === 0 && (
          <p className="rounded-[22px] border border-dashed border-border p-8 text-center text-[13px] text-muted-foreground">
            İletişim mesajı yok.
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}