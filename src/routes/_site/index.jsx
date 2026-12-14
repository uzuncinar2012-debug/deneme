import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { getHomeData } from "@/lib/catalog-fns";
import Hero from "@/components/home/Hero";
import StatsSection from "@/components/home/StatsSection";
import HowItWorks from "@/components/home/HowItWorks";
import EntrepreneurSection from "@/components/home/EntrepreneurSection";
import FeaturedStores from "@/components/home/FeaturedStores";
import ProductCard from "@/components/marketplace/ProductCard";
import EmptyState from "@/components/common/EmptyState";

export const Route = createFileRoute("/_site/")({
  loader: () => getHomeData(),
  head: () => ({
    meta: [
      { title: "Kumaşça — Atıl Kumaşları Değere Dönüştürüyoruz" },
      {
        name: "description",
        content:
          "Yapay zekâ destekli sürdürülebilir tekstil pazaryeri. Atıl kumaşları keşfet, numune iste, etki sertifikasıyla döngüsel ekonomiye katkı sağla.",
      },
    ],
  }),
  component: HomePage,
});

function ProductSection({ title, kicker, products, cta }) {
  return (
    <section className="wrap py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{kicker}</p>
          <h2 className="mt-3 font-display text-[30px] leading-tight sm:text-[38px]">{title}</h2>
        </div>
        <Link to="/pazaryeri" className="text-[13px] text-primary underline-offset-4 hover:underline">
          {cta}
        </Link>
      </div>
      {products.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Sparkles}
            title="Bu bölüm ilk ilanlarla dolacak"
            description="Pazaryeri yeni açıldı. Satıcılar stok ekledikçe kumaşlar burada listelenir."
            action={
              <Link to="/kayit" className="rounded-full bg-primary px-5 py-2.5 text-[13px] text-primary-foreground">
                Satıcı olarak katıl
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}

function HomePage() {
  const { featured, fresh, stores, stats, banner } = Route.useLoaderData();
  const hasDemo = [...featured, ...fresh].some((p) => p.is_demo);

  return (
    <>
      <Hero />
      <StatsSection stats={stats} />

      {banner?.text && (
        <div className="wrap pt-10">
          <Link
            to={banner.link || "/premium"}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-primary/15 bg-secondary/40 px-5 py-4 text-[13px] transition-colors hover:bg-secondary/70"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> {banner.text}
            </span>
            <span className="text-primary">Detay →</span>
          </Link>
        </div>
      )}

      <ProductSection title="Öne çıkan kumaşlar" kicker="Pazaryeri" products={featured} cta="Tüm kumaşları gör" />
      {hasDemo && (
        <div className="wrap -mt-8">
          <p className="inline-flex rounded-full bg-secondary/60 px-3 py-1 text-[11px] text-secondary-foreground">
            “Demo” etiketli ilanlar, platformun nasıl çalıştığını göstermek için eklenmiş örnek kayıtlardır.
          </p>
        </div>
      )}
      <ProductSection title="Yeni gelenler" kicker="Son eklenenler" products={fresh.slice(0, 8)} cta="Yenileri gör" />
      <FeaturedStores stores={stores} />
      <HowItWorks />
      <EntrepreneurSection />

      <section className="wrap pb-4">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[32px] border border-border/70 bg-card p-8 sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="font-display text-[26px] leading-tight sm:text-[32px]">Elinde atıl kumaş mı var?</h2>
            <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-muted-foreground">
              Fazla üretim, sezon sonu veya iptal edilen siparişlerden kalan stoklarını listele; küçük atölyelere
              ulaş, depolama maliyetinden kurtul.
            </p>
          </div>
          <Link
            to="/kayit/kurumsal"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm text-primary-foreground transition-opacity hover:opacity-90"
          >
            Kurumsal satıcı başvurusu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}