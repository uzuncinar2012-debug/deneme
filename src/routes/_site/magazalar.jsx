import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, MapPin, Search, Store } from "lucide-react";
import { listStores } from "@/lib/catalog-fns";
import { SELLER_TYPE_LABEL } from "@/lib/format";
import EmptyState from "@/components/common/EmptyState";

export const Route = createFileRoute("/_site/magazalar")({
  head: () => ({
    meta: [
      { title: "Mağazalar — Kumaşça" },
      { name: "description", content: "Sürdürülebilir kumaş tedarik eden kurumsal üreticiler ve esnaf mağazaları." },
    ],
  }),
  component: StoresPage,
});

function StoresPage() {
  const fetchStores = useServerFn(listStores);
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      fetchStores({ data: { q: q || undefined } })
        .then((res) => alive && setItems(res.items || []))
        .catch(() => alive && setItems([]))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [fetchStores, q]);

  return (
    <div className="wrap py-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Mağazalar</p>
          <h1 className="mt-2 font-display text-[34px] sm:text-[42px]">Kumaş tedarikçileri</h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2.5 sm:w-72">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mağaza ara…" className="w-full bg-transparent text-[13px] outline-none" />
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-[22px] bg-secondary/50" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={Store}
            title="Henüz mağaza yok"
            description="İlk mağazayı sen aç: esnaf veya kurumsal satıcı olarak stoklarını listele."
            action={
              <Link to="/kayit" className="rounded-full bg-primary px-5 py-2.5 text-[13px] text-primary-foreground">
                Satıcı ol
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((store) => (
            <Link
              key={store.id}
              to="/magaza/$storeId"
              params={{ storeId: store.id }}
              className="group rounded-[22px] border border-border/70 bg-card p-6 transition-all hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_18px_50px_-30px_rgba(20,52,43,0.4)]"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-secondary font-display text-lg text-primary">
                  {store.name?.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate font-display text-[16px]">
                    {store.name}
                    {store.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />}
                  </p>
                  <p className="text-[11.5px] text-muted-foreground">{SELLER_TYPE_LABEL[store.type]}</p>
                </div>
              </div>
              <p className="mt-4 line-clamp-2 min-h-[38px] text-[12.5px] leading-relaxed text-muted-foreground">
                {store.description || "Sürdürülebilir kumaş tedarikçisi."}
              </p>
              <div className="mt-4 flex items-center justify-between text-[11.5px] text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {store.city || "Türkiye"}</span>
                <span>{store.review_count ? `${store.rating} / 5 · ${store.review_count} yorum` : "Yeni mağaza"}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}