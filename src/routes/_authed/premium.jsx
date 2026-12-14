import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Sparkles } from "lucide-react";
import { getMyAccount, purchasePremium } from "@/lib/account-fns";
import { startCardPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/premium")({
  loader: () => getMyAccount(),
  head: () => ({ meta: [{ title: "Premium Üyelik — Kumaşça" }] }),
  component: PremiumPage,
});

const FREE = ["Günde 7 yapay zekâ kredisi", "Günde 3 görsel analizi", "Standart pazaryeri erişimi", "Standart mesajlaşma (10 sohbet)"];
const PREMIUM = ["Sınırsız yapay zekâ araması", "Sınırsız görsel analizi", "Gelişmiş eşleştirme ve alternatifler", "Sınırsız mesajlaşma", "Gelişmiş satış analitiği", "Doğrudan iletişim bilgileri"];

function PremiumPage() {
  const data = Route.useLoaderData();
  const buy = useServerFn(purchasePremium);
  const startPayment = useServerFn(startCardPayment);
  const router = useRouter();
  const [months, setMonths] = useState(1);
  const [busy, setBusy] = useState(false);
  const price = data.settings.premiumPrice;

  const submit = async () => {
    setBusy(true);
    try {
      await beginStripeCheckout(async () => {
        const created = await buy({ data: { months } });
        return startPayment({ data: { payment_id: created.payment_id } });
      });
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusy(false);
    }
  };

  const payments = data.payments.filter((p) => p.type === "premium");

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/premium"
      title="Premium üyelik"
      subtitle="Sınırsız yapay zekâ, sınırsız görsel, gelişmiş eşleştirme"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Ücretsiz plan</p>
          <p className="mt-2 font-display text-[30px]">0 TL</p>
          <ul className="mt-4 space-y-2">
            {FREE.map((f) => (
              <li key={f} className="flex items-start gap-2 text-[12.5px] text-muted-foreground">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[22px] border border-primary/30 bg-primary p-6 text-primary-foreground">
          <p className="text-[11px] uppercase tracking-[0.14em] text-primary-foreground/60">Premium</p>
          <p className="mt-2 font-display text-[30px]">
            {money(price)}<span className="text-[14px] font-normal text-primary-foreground/60"> / ay</span>
          </p>
          <ul className="mt-4 space-y-2">
            {PREMIUM.map((f) => (
              <li key={f} className="flex items-start gap-2 text-[12.5px] text-primary-foreground/85">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {data.subscription && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border/70 bg-card p-5">
          <div>
            <p className="text-[13px] font-medium">Aktif üyelik: Premium</p>
            <p className="text-[11.5px] text-muted-foreground">
              Bitiş: {dateTR(data.subscription.expires_at)}
              {data.subscription.is_free_campaign ? " · Girişimci kampanyası (ücretsiz)" : ""}
            </p>
          </div>
          <StatusBadge label="Aktif" tone="green" />
        </div>
      )}

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Premium'a geç</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Süre</label>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="mt-1 rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none"
            >
              {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} ay</option>)}
            </select>
          </div>
          <p className="text-[13px] text-muted-foreground">
            Toplam: <span className="font-display text-[18px] text-primary">{money(price * months)}</span>
          </p>
          <Button className="ml-auto rounded-full px-6" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Üyeliği başlat
          </Button>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
          Ödeme, Stripe'ın güvenli ödeme sayfasında kart ile alınır. Ödeme alındığında üyeliğiniz anında
          aktifleşir; kart bilgileri bu uygulamada saklanmaz.
        </p>
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Ödeme geçmişi</h2>
        {payments.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Henüz ödeme kaydı yok.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {payments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-4 py-2.5 text-[12.5px]">
                <span>{p.description} · {dateTR(p.created_date)}</span>
                <span className="flex items-center gap-3">
                  {money(p.amount)}
                  <StatusBadge label={p.status} tone={p.status === "onaylandi" ? "green" : p.status === "reddedildi" ? "red" : "yellow"} />
                </span>
              </div>
            ))}
          </div>
        )}
        <Link to="/kredi" className="mt-4 inline-block text-[12.5px] text-primary hover:underline">Ek yapay zekâ kredisi al →</Link>
      </div>
    </DashboardLayout>
  );
}