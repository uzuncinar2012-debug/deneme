import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LayoutGrid, List, Loader2, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { listProducts, getFacets } from "@/lib/catalog-fns";
import Filters from "@/components/marketplace/Filters";
import ProductCard from "@/components/marketplace/ProductCard";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { money, n, SELLER_TYPE_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_site/pazaryeri")({
  validateSearch: (search) => ({ q: search.q || undefined }),
  head: () => ({
    meta: [
      { title: "Pazaryeri — Kumaşça" },
      { name: "description", content: "Atıl kumaş stoklarını keşfet: filtrele, numune iste, metre metre satın al." },
    ],
  }),
  component: MarketplacePage,
});

const SORTS = [
  { value: "newest", label: "En yeni" },
  { value: "price_asc", label: "Fiyat: artan" },
  { value: "price_desc", label: "Fiyat: azalan" },
  { value: "gsm_asc", label: "Gramaj: artan" },
  { value: "qty_desc", label: "Stok: çoktan aza" },
];

function MarketplacePage() {
  const { q: initialQ } = Route.useSearch();
  const navigate = useNavigate();
  const fetchProducts = useServerFn(listProducts);
  const fetchFacets = useServerFn(getFacets);

  const [filters, setFilters] = useState({});
  const [q, setQ] = useState(initialQ || "");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [total, setTotal] = useState(0);
  const [corporateVisible, setCorporateVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [facets, setFacets] = useState({ categories: [], colors: [], cities: [] });

  useEffect(() => {
    fetchFacets().then(setFacets).catch(() => {});
  }, [fetchFacets]);

  const payload = useMemo(
    () => ({ ...filters, q: q || undefined, sort, sellerType: filters.sellerType || undefined }),
    [filters, q, sort],
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      fetchProducts({ data: payload })
        .then((res) => {
          if (!alive) return;
          setItems(res.items || []);
          setCursor(res.next_cursor);
          setTotal(res.total || 0);
          setCorporateVisible(Boolean(res.corporateVisible));
        })
        .catch(() => alive && setItems([]))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [fetchProducts, payload]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await fetchProducts({ data: { ...payload, cursor } });
      setItems((prev) => [...prev, ...(res.items || [])]);
      setCursor(res.next_cursor);
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    navigate({ to: "/pazaryeri", search: { q: q || undefined } });
  };

  return (
    <div className="wrap py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Pazaryeri</p>
          <h1 className="mt-2 font-display text-[34px] leading-tight sm:text-[42px]">Kumaş pazarı</h1>
          <p className="mt-2 max-w-xl text-[13.5px] text-muted-foreground">
            {n(total)} aktif ilan · fiyatlar metre başınadır · numune ile önce deneyin
          </p>
        </div>
        <form onSubmit={submit} className="flex w-full max-w-md items-center gap-2 rounded-full border border-border bg-card p-1.5">
          <Search className="ml-3 h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Kumaş, renk, satıcı ara…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
          />
          <Button type="submit" size="sm" className="rounded-full px-4">Ara</Button>
        </form>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        <Button variant="outline" size="sm" className="rounded-full lg:hidden" onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal className="mr-1.5 h-4 w-4" /> Filtreler
        </Button>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-full border border-border bg-card px-3.5 py-2 text-[12.5px] outline-none"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <div className="ml-auto flex items-center gap-1 rounded-full border border-border bg-card p-1">
          <button
            onClick={() => setView("grid")}
            className={`grid h-8 w-8 place-items-center rounded-full ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            aria-label="Izgara görünüm"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`grid h-8 w-8 place-items-center rounded-full ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            aria-label="Liste görünüm"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className={`${showFilters ? "block" : "hidden"} lg:block`}>
          <div className="sticky top-24 rounded-[22px] border border-border/70 bg-card/70 p-5">
            <Filters
              value={filters}
              onChange={setFilters}
              onReset={() => setFilters({})}
              categories={facets.categories}
              colors={facets.colors}
              cities={facets.cities}
              corporateVisible={corporateVisible}
            />
          </div>
        </aside>

        <div>
          {!corporateVisible && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-secondary/50 px-4 py-3 text-[12px] text-secondary-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Bireysel alışverişte yalnızca esnaf mağazaları listelenir. Kurumsal satıcı stokları esnaf hesaplarına açıktır.
            </div>
          )}

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-[340px] animate-pulse rounded-[22px] bg-secondary/50" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Bu filtrelerle kumaş bulunamadı"
              description="Filtreleri sadeleştirin veya yapay zekâ ile ihtiyacınızı tarif edin."
              action={
                <Button asChild className="rounded-full">
                  <a href="/ai-kumas">Yapay zekâ ile ara</a>
                </Button>
              }
            />
          ) : view === "grid" ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((p) => (
                <div key={p.id} className="flex gap-4 rounded-[20px] border border-border/70 bg-card p-4">
                  <a href={`/urun/${p.id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="swatch h-full w-full bg-secondary" />
                    )}
                  </a>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <a href={`/urun/${p.id}`} className="font-display text-[16px] hover:text-primary">{p.name}</a>
                      <span className="font-display text-[16px] text-primary">{money(p.price_per_meter)}/m</span>
                    </div>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {p.category} · {p.color} · {n(p.gsm)} gr · {n(p.width_cm)} cm · {n(p.quantity_meters)} m stok
                    </p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {p.seller_name} · {SELLER_TYPE_LABEL[p.seller_type]} · {p.city} · min. {n(p.min_order_meters)} m
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cursor && !loading && (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" className="rounded-full px-6" onClick={loadMore} disabled={loadingMore}>
                {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Daha fazla göster
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}