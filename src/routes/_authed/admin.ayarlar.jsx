import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { getAdminSettings, saveAdminSettings } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/admin/ayarlar")({
  loader: () => getAdminSettings(),
  head: () => ({ meta: [{ title: "Sistem Ayarları — Kumaşça" }] }),
  component: AdminSettingsPage,
});

const GROUPS = [
  {
    title: "Yapay zekâ limitleri",
    fields: [
      ["free_daily_credits", "Ücretsiz günlük kredi", "adet"],
      ["free_image_limit", "Ücretsiz günlük görsel", "adet"],
      ["credit_pack_size", "Kredi paketi boyutu", "kredi"],
      ["credit_pack_price", "Kredi paketi fiyatı", "TL"],
    ],
  },
  {
    title: "Üyelik ve komisyon",
    fields: [
      ["premium_price_monthly", "Premium aylık ücret", "TL"],
      ["support_campaign_months", "Girişimci kampanyası", "ay"],
      ["commission_corporate", "Kurumsal komisyon (0-0.5)", "oran"],
      ["commission_merchant", "Esnaf komisyon (0-0.5)", "oran"],
    ],
  },
  {
    title: "Vitrin paketleri",
    fields: [
      ["featured_product_price", "Öne çıkan ürün (aylık)", "TL"],
      ["featured_store_price", "Öne çıkan mağaza (aylık)", "TL"],
      ["spotlight_price", "Pazaryeri vitrini (aylık)", "TL"],
    ],
  },
  {
    title: "Etki hesaplama katsayıları",
    fields: [
      ["water_per_kg", "Su katsayısı", "L/kg"],
      ["co2_per_kg", "CO₂ katsayısı", "kg/kg"],
      ["waste_factor", "Atık katsayısı", "oran"],
      ["reference_price_per_meter", "Referans yeni kumaş fiyatı", "TL/m"],
    ],
  },
];

function AdminSettingsPage() {
  const { settings } = Route.useLoaderData();
  const save = useServerFn(saveAdminSettings);
  const router = useRouter();
  const [form, setForm] = useState({
    ...Object.fromEntries(
      GROUPS.flatMap((g) => g.fields.map(([key]) => [key, settings[key] ?? 0])),
    ),
    banner_text: settings.banner_text || "",
    banner_link: settings.banner_link || "",
    method_note: settings.method_note || "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({
        data: Object.fromEntries(
          Object.entries(form).map(([k, v]) =>
            ["banner_text", "banner_link", "method_note"].includes(k) ? [k, v] : [k, Number(v)],
          ),
        ),
      });
      toast.success("Ayarlar kaydedildi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ayarlar kaydedilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={ADMIN_NAV}
      active="/admin/ayarlar"
      title="Sistem ayarları"
      subtitle="Tüm limit, fiyat ve katsayılar buradan yönetilir; değişiklikler anında geçerli olur"
      actions={
        <Button className="rounded-full" onClick={submit} disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Kaydet
        </Button>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {GROUPS.map((group) => (
          <div key={group.title} className="rounded-[22px] border border-border/70 bg-card p-6">
            <h2 className="font-display text-[17px]">{group.title}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {group.fields.map(([key, label, unit]) => (
                <div key={key}>
                  <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{label}</label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-primary/40"
                    />
                    <span className="whitespace-nowrap text-[10.5px] text-muted-foreground">{unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[17px]">Duyuru ve yöntem metni</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Duyuru metni</label>
              <input value={form.banner_text} onChange={(e) => setForm({ ...form, banner_text: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-[13px] outline-none" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Duyuru bağlantısı</label>
              <input value={form.banner_link} onChange={(e) => setForm({ ...form, banner_link: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-[13px] outline-none" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Etki hesaplama açıklaması</label>
              <textarea rows={4} value={form.method_note} onChange={(e) => setForm({ ...form, method_note: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-[13px] outline-none" />
            </div>
          </div>
        </div>
      </form>
    </DashboardLayout>
  );
}