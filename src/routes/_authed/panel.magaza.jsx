import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { getSellerDashboard, saveStore } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/magaza")({
  loader: () => getSellerDashboard(),
  head: () => ({ meta: [{ title: "Mağaza Ayarları — Kumaşça" }] }),
  component: StoreSettingsPage,
});

const inputCls = "mt-1 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

function StoreSettingsPage() {
  const { store } = Route.useLoaderData();
  const save = useServerFn(saveStore);
  const router = useRouter();
  const [form, setForm] = useState({
    name: store.name || "",
    city: store.city || "",
    description: store.description || "",
    phone: store.phone || "",
    website: store.website || "",
    sample_free: Boolean(store.sample_free),
    sample_price: store.sample_price || 0,
    shipping_price: store.shipping_price || 0,
    min_order_note: store.min_order_note || "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({
        data: {
          ...form,
          sample_price: Number(form.sample_price),
          shipping_price: Number(form.shipping_price),
        },
      });
      toast.success("Mağaza bilgileri güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/magaza"
      title="Mağaza ayarları"
      subtitle={`${store.type === "corporate" ? "Kurumsal satıcı" : "Esnaf"} · durum: ${store.status === "active" ? "yayında" : store.status === "pending" ? "onay bekliyor" : "askıda"}`}
    >
      {store.status === "pending" && (
        <p className="rounded-2xl bg-amber-50 p-4 text-[12.5px] text-amber-800">
          Kurumsal mağazanız yönetici doğrulaması bekliyor. Onaylandığında pazaryerinde görünür.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 rounded-[22px] border border-border/70 bg-card p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Mağaza adı</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Şehir</label>
            <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls}>
              <option value="">Seçiniz</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Telefon</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Açıklama</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Web sitesi</label>
            <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Sipariş notu</label>
            <input value={form.min_order_note} onChange={(e) => setForm({ ...form, min_order_note: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[17px]">Numune ayarları</h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={form.sample_free} onChange={(e) => setForm({ ...form, sample_free: e.target.checked })} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              Numune ücretsiz
            </label>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Numune ücreti (TL)</label>
              <input type="number" value={form.sample_price} disabled={form.sample_free}
                onChange={(e) => setForm({ ...form, sample_price: e.target.value })}
                className={`${inputCls} w-32 disabled:opacity-50`} />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kargo ücreti (TL)</label>
              <input type="number" value={form.shipping_price} onChange={(e) => setForm({ ...form, shipping_price: e.target.value })} className={`${inputCls} w-32`} />
            </div>
          </div>
          <p className="mt-2 text-[11.5px] text-muted-foreground">
            Bu tutarlar alıcıya numune onayı sırasında gösterilir; ödeme onayı sonrası kargoya verirsiniz.
          </p>
        </div>

        <Button type="submit" className="rounded-full px-6" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kaydet
        </Button>
      </form>
    </DashboardLayout>
  );
}