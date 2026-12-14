import { useState } from "react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { createOrder } from "@/lib/order-fns";
import { startCardPayment } from "@/lib/payment-fns";
import { beginStripeCheckout } from "@/lib/startCheckout";
import { useCart } from "@/lib/useCart";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/odeme")({
  head: () => ({ meta: [{ title: "Ödeme — Kumaşça" }] }),
  component: CheckoutPage,
});

const inputCls = "mt-1 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

function CheckoutPage() {
  const { user } = useAuth();
  const { items, total, meters, clear } = useCart();
  const placeOrder = useServerFn(createOrder);
  const startPayment = useServerFn(startCardPayment);
  const router = useRouter();

  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    district: "",
    address: "",
    postal_code: "",
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    let created = null;
    try {
      const result = await beginStripeCheckout(async () => {
        created = await placeOrder({
          data: {
            items: items.map((i) => ({ product_id: i.product_id, qty: Number(i.qty) })),
            address: form,
            note,
            method: "kart",
          },
        });
        return startPayment({ data: { payment_id: created.payment_id } });
      });
      clear();
      router.invalidate();
      if (result.framed) setDone(created);
    } catch (error) {
      toast.error(error?.message || "Ödeme başlatılamadı");
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="wrap max-w-2xl py-16">
        <div className="rounded-[26px] border border-border/70 bg-card p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
          <h1 className="mt-4 font-display text-[26px]">Ödeme sayfası yeni sekmede açıldı</h1>
          <p className="mt-2 text-[13.5px] text-muted-foreground">
            Kart ödemenizi tamamladığınızda siparişiniz otomatik olarak hazırlığa geçer.
          </p>
          <div className="mt-5 space-y-2 rounded-2xl bg-secondary/40 p-4 text-left text-[13px]">
            {done.orders.map((o) => (
              <div key={o.id} className="flex justify-between">
                <span>{o.order_no}</span>
                <span className="font-medium">{money(o.total)}</span>
              </div>
            ))}
            <div className="hairline flex justify-between pt-2 font-display text-[16px]">
              <span>Toplam</span>
              <span className="text-primary">{money(done.total)}</span>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button asChild className="rounded-full">
              <Link to="/siparislerim">Siparişlerim</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/pazaryeri">Alışverişe devam</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="wrap max-w-lg py-20 text-center">
        <h1 className="font-display text-[26px]">Sepetiniz boş</h1>
        <p className="mt-2 text-[13.5px] text-muted-foreground">Ödeme yapmak için önce sepete kumaş ekleyin.</p>
        <Button asChild className="mt-5 rounded-full">
          <Link to="/pazaryeri">Pazaryerine git</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="wrap py-12">
      <h1 className="font-display text-[32px] sm:text-[38px]">Ödeme</h1>
      <p className="mt-1.5 text-[13px] text-muted-foreground">Teslimat bilgilerinizi girin, kart ile güvenle ödeyin.</p>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4 rounded-[24px] border border-border/70 bg-card p-6">
          <h2 className="font-display text-[18px]">Teslimat adresi</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["full_name", "Ad Soyad", true],
              ["phone", "Telefon", true],
              ["city", "Şehir", true],
              ["district", "İlçe", false],
              ["address", "Açık adres", true],
              ["postal_code", "Posta kodu", false],
            ].map(([field, label, required]) => (
              <div key={field} className={field === "address" ? "sm:col-span-2" : ""}>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{label}</label>
                <input
                  required={required}
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Sipariş notu</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
          </div>
          <div className="flex items-start gap-2.5 rounded-xl bg-secondary/40 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Ödeme, Stripe'ın güvenli ödeme sayfasında kart ile alınır. Kart bilgileri bu uygulamada toplanmaz
            veya saklanmaz.
          </div>
        </div>

        <aside className="h-fit rounded-[24px] border border-border/70 bg-card p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-[18px]">Sipariş özeti</h2>
          <div className="mt-3 space-y-2.5">
            {items.map((i) => (
              <div key={i.product_id} className="flex justify-between gap-3 text-[12.5px]">
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{i.name} · {n(i.qty)} m</span>
                <span>{money(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <div className="hairline mt-3 space-y-2 pt-3 text-[13px]">
            <div className="flex justify-between"><span className="text-muted-foreground">Toplam metre</span><span>{n(meters)} m</span></div>
            <div className="flex justify-between font-display text-[18px]"><span>Toplam</span><span className="text-primary">{money(total)}</span></div>
          </div>
          <Button type="submit" size="lg" className="mt-5 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kart ile öde
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Satıcı başına ayrı sipariş oluşturulur. Stoklar ödeme sırasında adınıza rezerve edilir; ödeme
            tamamlanmazsa rezervasyon sipariş iptalinde serbest kalır.
          </p>
        </aside>
      </form>
    </div>
  );
}