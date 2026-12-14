import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { getMyAccount, purchaseCredits } from "@/lib/account-fns";
import { startCardPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/kredi")({
  loader: () => getMyAccount(),
  head: () => ({ meta: [{ title: "Yapay Zekâ Kredisi — Kumaşça" }] }),
  component: CreditsPage,
});

function CreditsPage() {
  const data = Route.useLoaderData();
  const buy = useServerFn(purchaseCredits);
  const startPayment = useServerFn(startCardPayment);
  const router = useRouter();
  const [packs, setPacks] = useState(1);
  const [busy, setBusy] = useState(false);
  const { size, price } = data.settings.creditPack;
  const credits = data.credits;

  const submit = async () => {
    setBusy(true);
    try {
      await beginStripeCheckout(async () => {
        const created = await buy({ data: { packs } });
        return startPayment({ data: { payment_id: created.payment_id } });
      });
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusy(false);
    }
  };

  const history = data.payments.filter((p) => p.type === "kredi");

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/kredi"
      title="Yapay zekâ kredisi"
      subtitle="Günlük krediniz her gün otomatik yenilenir; ek krediler birikir."
      aside={
        <div className="rounded-[22px] bg-primary p-6 text-primary-foreground">
          <p className="text-[11px] uppercase tracking-[0.14em] text-primary-foreground/60">Mevcut durum</p>
          <p className="mt-2 font-display text-[34px] leading-none">{credits.premium ? "∞" : credits.remaining}</p>
          <p className="mt-1 text-[12px] text-primary-foreground/70">
            {credits.premium ? "Premium — sınırsız" : `günlük ${credits.limit} kredi · bugün ${credits.used} kullanıldı`}
          </p>
          {!credits.premium && (
            <p className="mt-3 text-[11.5px] text-primary-foreground/60">Ek kredi bakiyesi: {credits.bonus}</p>
          )}
          <Button asChild variant="secondary" className="mt-4 w-full rounded-full">
            <Link to="/ai-kumas">Kumaş ara</Link>
          </Button>
        </div>
      }
    >
      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Ek kredi satın al</h2>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
          Her paket {size} arama kredisi içerir. Krediler günlük limitin üzerine eklenir ve süresi dolmaz.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[1, 3, 5].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPacks(p)}
              className={`rounded-[18px] border p-5 text-left transition-all ${
                packs === p ? "border-primary bg-secondary/40" : "border-border hover:border-primary/30"
              }`}
            >
              <p className="font-display text-[22px]">{size * p} kredi</p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">{money(price * p)}</p>
              {p === 3 && <p className="mt-1 text-[10.5px] text-primary">En çok tercih edilen</p>}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button className="rounded-full px-6" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {size * packs} kredi al · {money(price * packs)}
          </Button>
          <p className="text-[11.5px] text-muted-foreground">Ödeme alındığında krediler hesabınıza anında yüklenir.</p>
        </div>
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Kredi geçmişi</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Henüz ek kredi satın almadınız.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {history.map((p) => (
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
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-6">
        <h2 className="font-display text-[18px]">Günlük kullanım</h2>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
          Bugün {credits.used} kredi kullandınız, {credits.imageUploads} görsel analiz yaptınız
          {credits.imageLimit ? ` (limit ${credits.imageLimit})` : ""}. Tüm kredi tüketimi sunucu tarafında doğrulanır.
        </p>
      </div>
    </DashboardLayout>
  );
}