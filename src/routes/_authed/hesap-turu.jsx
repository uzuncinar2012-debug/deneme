import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Building2, Loader2, ShoppingBag, Store } from "lucide-react";
import { completeOnboarding } from "@/lib/account-fns";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/hesap-turu")({
  head: () => ({ meta: [{ title: "Hesap Kurulumu — Kumaşça" }] }),
  component: OnboardingPage,
});

const inputCls = "mt-1 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

const TYPES = [
  { value: "corporate", label: "Kurumsal Satıcı", icon: Building2, text: "Üretici, marka veya fabrika" },
  { value: "merchant", label: "Esnaf", icon: Store, text: "Butik, terzi, atölye, tasarımcı" },
  { value: "consumer", label: "Bireysel Müşteri", icon: ShoppingBag, text: "Küçük metrajlı alışveriş" },
];

function OnboardingPage() {
  const { user, refresh } = useAuth();
  const save = useServerFn(completeOnboarding);
  const router = useRouter();
  const navigate = useNavigate();

  const [type, setType] = useState(user?.account_type || "merchant");
  const [form, setForm] = useState({
    company_name: user?.company_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    tax_number: "",
    tax_office: "",
    website: "",
    about: "",
    store_description: "",
    entrepreneur_status: "none",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const pending = window.localStorage.getItem("kumas_pending_type");
    if (pending && !user?.account_type) setType(pending);
  }, [user?.account_type]);

  const isSeller = type !== "consumer";

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ data: { account_type: type, ...form } });
      window.localStorage.removeItem("kumas_pending_type");
      await refresh();
      router.invalidate();
      toast.success("Hesabınız hazır");
      navigate({ to: isSeller ? "/panel" : "/hesabim" });
    } catch (error) {
      toast.error(error?.message || "Kurulum tamamlanamadı");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap max-w-3xl py-14">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Hesap kurulumu</p>
      <h1 className="mt-3 font-display text-[32px] leading-tight sm:text-[40px]">
        {user?.account_type ? "Profilini tamamla" : "Nasıl kullanacaksın?"}
      </h1>
      <p className="mt-2 text-[13.5px] text-muted-foreground">
        Hesap türü pazaryeri kurallarını belirler. Bireysel müşteriler yalnızca esnaf mağazalarından alışveriş yapabilir.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        {!user?.account_type && (
          <div className="grid gap-3 sm:grid-cols-3">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`rounded-[20px] border p-5 text-left transition-all ${
                  type === t.value ? "border-primary bg-secondary/50" : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <t.icon className="h-5 w-5 text-primary" />
                <p className="mt-3 font-display text-[16px]">{t.label}</p>
                <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{t.text}</p>
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-3 rounded-[24px] border border-border/70 bg-card p-6 sm:grid-cols-2">
          {isSeller && (
            <div className="sm:col-span-2">
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Firma / Mağaza adı</label>
              <input required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className={inputCls} />
            </div>
          )}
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
          {isSeller && (
            <>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Vergi no</label>
                <input value={form.tax_number} onChange={(e) => setForm({ ...form, tax_number: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Vergi dairesi</label>
                <input value={form.tax_office} onChange={(e) => setForm({ ...form, tax_office: e.target.value })} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Mağaza açıklaması</label>
                <textarea rows={3} value={form.store_description} onChange={(e) => setForm({ ...form, store_description: e.target.value })} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Girişimci desteği</label>
                <select value={form.entrepreneur_status} onChange={(e) => setForm({ ...form, entrepreneur_status: e.target.value })} className={inputCls}>
                  <option value="none">Yararlanmıyorum</option>
                  <option value="woman">Kadın girişimci</option>
                  <option value="young">30 yaş altı genç girişimci</option>
                  <option value="small">Yeni kurulmuş küçük işletme</option>
                </select>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Uygun girişimciler ilk 2 ay premium üyeliği ücretsiz kullanır.
                </p>
              </div>
            </>
          )}
        </div>

        <Button type="submit" size="lg" className="rounded-full px-6" disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
          Kurulumu tamamla
        </Button>
      </form>
    </div>
  );
}