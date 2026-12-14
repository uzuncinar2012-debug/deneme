import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, FlaskConical, MapPin, Star, Truck } from "lucide-react";
import { getStore } from "@/lib/catalog-fns";
import { submitReview } from "@/lib/account-fns";
import { useAuth } from "@/lib/AuthContext";
import ProductCard from "@/components/marketplace/ProductCard";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { SELLER_TYPE_LABEL, dateTR, money } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_site/magaza/$storeId")({
  loader: async ({ params }) => {
    const data = await getStore({ data: { id: params.storeId } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.store?.name ? `${loaderData.store.name} — Kumaşça` : "Mağaza — Kumaşça" }],
  }),
  component: StoreDetailPage,
});

function StoreDetailPage() {
  const { store, products, reviews, restricted } = Route.useLoaderData();
  const { isAuthenticated, user, navigateToLogin } = useAuth();
  const sendReview = useServerFn(submitReview);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return navigateToLogin();
    setBusy(true);
    try {
      await sendReview({ data: { store_id: store.id, rating: Number(rating), comment } });
      toast.success("Değerlendirmeniz kaydedildi");
      setComment("");
    } catch (error) {
      toast.error(error?.message || "Değerlendirme kaydedilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap py-10">
      <div className="rounded-[28px] border border-border/70 bg-card p-7 sm:p-10">
        <div className="flex flex-wrap items-start gap-5">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-secondary font-display text-2xl text-primary">
            {store.name?.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] leading-tight sm:text-[34px]">{store.name}</h1>
              {store.verified && <BadgeCheck className="h-5 w-5 text-primary" />}
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] text-secondary-foreground">
                {SELLER_TYPE_LABEL[store.type]}
              </span>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {store.city || "Türkiye"}</span>
              <span className="flex items-center gap-1"><Star className="h-3 w-3" /> {store.rating || 0} / 5 ({store.review_count || 0})</span>
              <span className="flex items-center gap-1"><FlaskConical className="h-3 w-3" /> {store.sample_free ? "Numune ücretsiz" : `Numune ${money(store.sample_price)} + kargo ${money(store.shipping_price)}`}</span>
            </p>
            <p className="mt-4 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
              {store.description || "Bu mağaza henüz açıklama eklemedi."}
            </p>
          </div>
        </div>
      </div>

      {restricted ? (
        <div className="mt-8 rounded-[22px] border border-dashed border-primary/30 bg-secondary/30 p-8 text-center">
          <h2 className="font-display text-[20px]">Kurumsal mağaza</h2>
          <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
            Kurumsal satıcıların stokları yalnızca esnaf hesaplarına açıktır. Bireysel müşteriler esnaf mağazalarından
            alışveriş yapabilir.
          </p>
          <Button asChild className="mt-5 rounded-full">
            <Link to="/pazaryeri">Esnaf mağazalarına göz at</Link>
          </Button>
        </div>
      ) : (
        <section className="mt-10">
          <h2 className="font-display text-[22px]">Mağaza ürünleri ({products.length})</h2>
          {products.length ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState icon={Truck} title="Bu mağazada henüz ürün yok" description="Satıcı stok eklediğinde burada listelenir." />
            </div>
          )}
        </section>
      )}

      <section className="mt-14 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="font-display text-[22px]">Değerlendirmeler ({reviews.length})</h2>
          <div className="mt-4 space-y-3">
            {reviews.length === 0 && (
              <p className="rounded-2xl border border-dashed border-border p-6 text-[13px] text-muted-foreground">
                Henüz değerlendirme yok. İlk yorumu siz yazın.
              </p>
            )}
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-medium">{r.buyer_name}</p>
                  <p className="text-[11px] text-muted-foreground">{dateTR(r.created_date)}</p>
                </div>
                <p className="mt-1 text-[12px] text-amber-600">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                {r.comment && <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{r.comment}</p>}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="h-fit rounded-[22px] border border-border/70 bg-card p-6">
          <h3 className="font-display text-[17px]">Mağazayı değerlendir</h3>
          {isAuthenticated ? (
            <>
              <div className="mt-3">
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Puan</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none"
                >
                  {[5, 4, 3, 2, 1].map((v) => <option key={v} value={v}>{v} yıldız</option>)}
                </select>
              </div>
              <div className="mt-3">
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Yorum</label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none"
                  placeholder="Kumaş kalitesi, teslimat, iletişim…"
                />
              </div>
              <Button type="submit" className="mt-4 w-full rounded-full" disabled={busy}>
                {busy ? "Kaydediliyor…" : "Değerlendirmeyi gönder"}
              </Button>
              <p className="mt-2 text-[11px] text-muted-foreground">{user?.email}</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-[12.5px] text-muted-foreground">Değerlendirme yazmak için giriş yapmalısınız.</p>
              <Button className="mt-3 w-full rounded-full" onClick={navigateToLogin}>Giriş yap</Button>
            </>
          )}
        </form>
      </section>
    </div>
  );
}