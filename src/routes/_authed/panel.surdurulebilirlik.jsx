import { createFileRoute } from "@tanstack/react-router";
import { Droplets, Leaf, Recycle } from "lucide-react";
import { getSellerAnalytics } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import EmptyState from "@/components/common/EmptyState";
import { SELLER_NAV } from "@/components/common/navItems";
import { dateTR, money, n } from "@/lib/format";

export const Route = createFileRoute("/_authed/panel/surdurulebilirlik")({
  loader: () => getSellerAnalytics(),
  head: () => ({ meta: [{ title: "Sürdürülebilirlik Raporları — Kumaşça" }] }),
  component: SustainabilityPage,
});

function SustainabilityPage() {
  const { reports, totals } = Route.useLoaderData();
  const sum = (key) => reports.reduce((s, r) => s + (r[key] || 0), 0);

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/surdurulebilirlik"
      title="Sürdürülebilirlik etkisi"
      subtitle="Teslim edilen siparişler için otomatik üretilen etki sertifikaları"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Kurtarılan kumaş", value: `${n(sum("kilograms"))} kg`, icon: Recycle },
          { label: "Su tasarrufu", value: `${n(sum("water_liters"))} L`, icon: Droplets },
          { label: "CO₂ azaltımı", value: `${n(sum("co2_kg"))} kg`, icon: Leaf },
          { label: "Önlenen atık", value: `${n(sum("waste_kg"))} kg`, icon: Recycle },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border border-border/70 bg-card p-5">
            <s.icon className="h-4 w-4 text-primary" />
            <p className="mt-3 font-display text-[20px] leading-tight">{s.value}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={Leaf}
          title="Henüz sertifika üretilmedi"
          description="Bir siparişi “teslim edildi” olarak işaretlediğinizde etki sertifikası otomatik oluşur."
        />
      ) : (
        <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
          <table className="w-full min-w-[720px] text-[12.5px]">
            <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Sertifika</th>
                <th className="px-4 py-3 text-left font-medium">Alıcı</th>
                <th className="px-4 py-3 text-right font-medium">Metre</th>
                <th className="px-4 py-3 text-right font-medium">Su (L)</th>
                <th className="px-4 py-3 text-right font-medium">CO₂ (kg)</th>
                <th className="px-4 py-3 text-right font-medium">Gelir</th>
                <th className="px-4 py-3 text-right font-medium">Tarih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">{r.certificate_no}</td>
                  <td className="px-4 py-3">{r.buyer_name}</td>
                  <td className="px-4 py-3 text-right">{n(r.meters)}</td>
                  <td className="px-4 py-3 text-right">{n(r.water_liters)}</td>
                  <td className="px-4 py-3 text-right">{n(r.co2_kg)}</td>
                  <td className="px-4 py-3 text-right">{money(r.seller_revenue)}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">{dateTR(r.created_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="rounded-2xl bg-secondary/40 p-4 text-[11.5px] leading-relaxed text-muted-foreground">
        Toplam alıcı tasarrufu: {money(sum("buyer_savings"))} · Toplam komisyon: {money(totals.commission)}.
        Hesaplama yöntemi: kumaş ağırlığı gramaj × en × metre üzerinden bulunur; su/karbon/atık katsayıları yönetici
        panelinden yapılandırılır. Değerler tahminidir, resmî doğrulama belgesi değildir.
      </p>
    </DashboardLayout>
  );
}