import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BadgeCheck, Layers, Leaf, Lock, Ruler, ShieldCheck, Sparkles } from "lucide-react";
import { getProduct } from "@/lib/catalog-fns";
import { Image } from "@/components/ui/image";
import PurchasePanel from "@/components/product/PurchasePanel";
import ProductCard from "@/components/marketplace/ProductCard";
import { SELLER_TYPE_LABEL, n } from "@/lib/format";

export const Route = createFileRoute("/_site/urun/$productId")({
  loader: async ({ params }) => {
    const data = await getProduct({ data: { id: params.productId } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.product?.name ? `${loaderData.product.name} — Kumaşça` : "Kumaş — Kumaşça" },
      { name: "description", content: "Kumaş detayları, satıcı bilgisi, numune talebi ve stok durumu." },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const data = Route.useLoaderData();
  const { product, store, similar, restricted } = data;

  if (restricted) {
    return (
      <div className="wrap py-20">
        <div className="mx-auto max-w-lg rounded-[26px] border border-border bg-card p-10 text-center">
          <Lock className="mx-auto h-6 w-6 text-primary" />
          <h1 className="mt-4 font-display text-[24px]">Bu ilan esnaf hesaplarına açık</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
            Bireysel müşteriler kurumsal satıcılardan doğrudan alışveriş yapamaz. Esnaf hesabıyla giriş yaparak
            kurumsal stokları görebilir, kendi mağazanızdan tüketicilere satış yapabilirsiniz.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link to="/login" className="rounded-full bg-primary px-5 py-2.5 text-[13px] text-primary-foreground">
              Esnaf girişi
            </Link>
            <Link to="/kayit/esnaf" className="rounded-full border border-border px-5 py-2.5 text-[13px]">
              Esnaf olarak kaydol
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const images = [product.image_url, ...(product.image_urls || [])].filter(Boolean);
  const attributes = [
    { label: "Kumaş türü", value: product.category },
    { label: "Renk", value: product.color },
    { label: "Gramaj", value: product.gsm ? `${n(product.gsm)} gr/m²` : "—" },
    { label: "En", value: product.width_cm ? `${n(product.width_cm)} cm` : "—" },
    { label: "Kompozisyon", value: product.composition || "—" },
    { label: "Kalite", value: `${product.quality_grade || "A"} sınıfı` },
    { label: "Kusur", value: product.defect_status === "yok" ? "Kusursuz" : product.defect_status },
    { label: "Min. sipariş", value: `${n(product.min_order_meters)} m` },
    { label: "Stok", value: `${n(product.quantity_meters)} m` },
    { label: "Şehir", value: product.city || "—" },
  ];

  return (
    <div className="wrap py-10">
      <nav className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <Link to="/pazaryeri" className="hover:text-foreground">Pazaryeri</Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span className="truncate text-foreground">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="overflow-hidden rounded-[26px] border border-border/70 bg-secondary">
            <div className="aspect-[4/3]">
              {images[0] ? (
                <Image src={images[0]} alt={product.name} fittingType="fill" className="h-full w-full" />
              ) : (
                <div className="swatch h-full w-full bg-secondary" />
              )}
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {images.slice(1, 5).map((src, i) => (
                <div key={i} className="aspect-square overflow-hidden rounded-xl border border-border/70">
                  <Image src={src} alt={`${product.name} ${i + 2}`} fittingType="fill" className="h-full w-full" />
                </div>
              ))}
            </div>
          )}

          <div className="mt-8">
            <h2 className="font-display text-[20px]">Ürün açıklaması</h2>
            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-muted-foreground">
              {product.description || "Satıcı bu ürün için açıklama eklemedi."}
            </p>
          </div>

          <div className="mt-8">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h2 className="font-display text-[20px]">Satıcı doğrulanmış teknik bilgiler</h2>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 rounded-[20px] border border-border/70 bg-card p-5 sm:grid-cols-3">
              {attributes.map((a) => (
                <div key={a.label}>
                  <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">{a.label}</dt>
                  <dd className="mt-0.5 text-[13.5px]">{a.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {product.ai_attributes && Object.keys(product.ai_attributes).length > 0 && (
            <div className="mt-5 rounded-[20px] border border-dashed border-primary/30 bg-secondary/30 p-5">
              <p className="flex items-center gap-2 text-[12px] font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Yapay zekâ tahmini (satıcı doğrulaması değildir)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[12.5px] text-muted-foreground sm:grid-cols-4">
                {Object.entries(product.ai_attributes).map(([k, v]) => (
                  <span key={k}>{k}: {String(v)}</span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-start gap-3 rounded-[20px] bg-secondary/40 p-5 text-[12.5px] leading-relaxed text-muted-foreground">
            <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            Bu kumaş ikinci el döngüye kazandırılan bir stoktur. Satın alma tamamlandığında tahmini su, karbon ve
            atık tasarrufunu gösteren etki sertifikası otomatik oluşturulur. Değerler tahminidir.
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] text-secondary-foreground">
              {SELLER_TYPE_LABEL[product.seller_type]}
            </span>
            {product.sample_available && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] text-emerald-800">Numune verilebilir</span>
            )}
            {product.is_demo && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] text-amber-800">Demo ilan</span>
            )}
          </div>
          <h1 className="mt-3 font-display text-[30px] leading-tight sm:text-[36px]">{product.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
            <span className="flex items-center gap-1">
              {product.seller_name}
              {store?.verified && <BadgeCheck className="h-3.5 w-3.5 text-primary" />}
            </span>
            <span className="flex items-center gap-1"><Ruler className="h-3 w-3" /> {n(product.width_cm)} cm</span>
            <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> {n(product.gsm)} gr</span>
          </p>

          <div className="mt-6">
            <PurchasePanel product={product} store={store} />
          </div>
        </div>
      </div>

      {similar?.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-[24px]">Benzer kumaşlar</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}