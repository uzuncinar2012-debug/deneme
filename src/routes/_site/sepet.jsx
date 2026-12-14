import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/lib/useCart";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/common/EmptyState";
import { money, n } from "@/lib/format";

export const Route = createFileRoute("/_site/sepet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sepet — Kumaşça" }] }),
  component: CartPage,
});

function CartPage() {
  const { items, total, meters, setQty, remove } = useCart();
  const { isAuthenticated, navigateToLogin } = useAuth();

  return (
    <div className="wrap py-12">
      <h1 className="font-display text-[34px] sm:text-[42px]">Sepet</h1>
      <p className="mt-2 text-[13.5px] text-muted-foreground">
        {items.length ? `${items.length} kalem · ${n(meters)} metre kumaş` : "Sepetinizde ürün yok"}
      </p>

      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={ShoppingBag}
            title="Sepetiniz boş"
            description="Pazaryerinden kumaş keşfedin veya yapay zekâ ile ihtiyacınızı tarif edin."
            action={
              <Button asChild className="rounded-full">
                <Link to="/pazaryeri">Kumaşları keşfet</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.product_id} className="flex flex-wrap items-center gap-4 rounded-[20px] border border-border/70 bg-card p-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="swatch h-full w-full bg-secondary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to="/urun/$productId" params={{ productId: item.product_id }} className="font-display text-[15px] hover:text-primary">
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {item.seller_name} · {item.category} · {item.color} · {n(item.gsm)} gr
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">{money(item.price)} / metre</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={item.min_qty || 1}
                    max={item.stock}
                    value={item.qty}
                    onChange={(e) => setQty(item.product_id, Number(e.target.value))}
                    className="w-20 rounded-xl border border-border bg-background px-2.5 py-2 text-[13px] outline-none"
                  />
                  <span className="text-[11px] text-muted-foreground">m</span>
                </div>
                <p className="w-24 text-right font-display text-[15px] text-primary">{money(item.price * item.qty)}</p>
                <button onClick={() => remove(item.product_id)} className="rounded-full p-2 text-muted-foreground hover:bg-secondary" aria-label="Kaldır">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-[22px] border border-border/70 bg-card p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-[18px]">Sipariş özeti</h2>
            <dl className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Kumaş</dt>
                <dd>{n(meters)} m</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Ara toplam</dt>
                <dd>{money(total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Kargo</dt>
                <dd>Satıcı ile belirlenir</dd>
              </div>
              <div className="hairline mt-3 flex justify-between pt-3 font-display text-[18px]">
                <dt>Toplam</dt>
                <dd className="text-primary">{money(total)}</dd>
              </div>
            </dl>
            <Button
              size="lg"
              className="mt-5 w-full rounded-full"
              onClick={() => (isAuthenticated ? (window.location.href = "/odeme") : navigateToLogin())}
            >
              Ödemeye geç <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Sipariş oluşturulduğunda stok rezerve edilir. Ödeme onayı sonrası satıcı hazırlığa başlar.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}