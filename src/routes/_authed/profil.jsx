import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Loader2, ShieldCheck } from "lucide-react";
import DashboardLayout from "@/components/common/DashboardLayout";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/profil")({
  head: () => ({ meta: [{ title: "Profil — Kumaşça" }] }),
  component: ProfilePage,
});

const inputCls = "mt-1 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

const TYPE_LABEL = { corporate: "Kurumsal Satıcı", merchant: "Esnaf", consumer: "Bireysel Müşteri" };

function ProfilePage() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    company_name: user?.company_name || "",
    website: user?.website || "",
    about: user?.about || "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await base44.auth.updateMe(form);
      await refresh();
      toast.success("Profiliniz güncellendi");
    } catch (error) {
      toast.error(error?.message || "Profil güncellenemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/profil"
      title="Profil"
      subtitle="İletişim ve firma bilgileriniz"
      aside={
        <div className="rounded-[22px] border border-border/70 bg-card p-5 text-[12px] leading-relaxed text-muted-foreground">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> KVKK
          </p>
          <p className="mt-2">
            Verileriniz yalnızca pazaryeri hizmetini sunmak için işlenir. Hesabınızın silinmesini veya verilerinizin
            dışa aktarılmasını talep etmek için İletişim formunu kullanabilirsiniz.
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-3 rounded-[22px] border border-border/70 bg-card p-6 sm:grid-cols-2">
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Ad Soyad</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">E-posta</label>
            <input disabled value={user?.email || ""} className={`${inputCls} opacity-60`} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Telefon</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Şehir</label>
            <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls}>
              <option value="">Seçiniz</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Firma / Mağaza</label>
            <input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Web sitesi</label>
            <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Hakkında</label>
            <textarea rows={4} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" className="rounded-full px-6" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kaydet
          </Button>
          <span className="rounded-full bg-secondary px-3 py-1.5 text-[11.5px] text-secondary-foreground">
            Hesap türü: {TYPE_LABEL[user?.account_type] || "Belirlenmedi"}
          </span>
          {user?.verified && (
            <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[11.5px] text-emerald-800">Doğrulanmış hesap</span>
          )}
        </div>
        <p className="text-[11.5px] text-muted-foreground">
          Hesap türü değişikliği güvenlik nedeniyle yalnızca yönetici tarafından yapılabilir.
        </p>
      </form>
    </DashboardLayout>
  );
}