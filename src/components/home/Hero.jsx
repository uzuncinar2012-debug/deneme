import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, Sparkles, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

const HERO_IMAGE =
  "https://media.base44.com/images/public/6b1fd54acb771bfdb826ee06/f59d2b8b90628203101789561349c975_generated_image.png";

export default function Hero({ imageUrl = HERO_IMAGE }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  return (
    <section className="relative overflow-hidden bg-background">
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(circle, #dbe4d2 0%, transparent 70%)" }}
      />
      <div className="wrap relative grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card px-3.5 py-1.5 text-[11.5px] font-medium uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Yapay zekâ destekli pazaryeri
          </span>

          <h1 className="mt-6 font-display text-[40px] leading-[1.04] tracking-tight text-foreground sm:text-[56px] lg:text-[62px]">
            Atıl Kumaşları
            <br />
            <span className="text-primary">Değere Dönüştürüyoruz.</span>
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            Yapay zekâ destekli sürdürülebilir tekstil pazaryeriyle ihtiyacın olan kumaşı keşfet,
            kaynakları koru ve döngüsel ekonomiye katkı sağla.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/pazaryeri", search: { q: q || undefined } });
            }}
            className="mt-8 flex items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-[0_10px_40px_-30px_rgba(20,52,43,0.6)] sm:max-w-lg"
          >
            <Search className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Kumaş, renk veya şehir ara — örn. keten bej"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="sm" className="rounded-full px-5">
              Ara
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button asChild size="lg" className="rounded-full px-6">
              <Link to="/pazaryeri">
                Kumaşları Keşfet <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full border-primary/20 px-6">
              <Link to="/ai-kumas">
                <Sparkles className="mr-2 h-4 w-4" /> Yapay Zekâ ile Kumaş Bul
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="rounded-full px-5 text-primary">
              <Link to="/kayit/kurumsal">
                <Store className="mr-2 h-4 w-4" /> Stoklarını Değerlendir
              </Link>
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Kurumsal üreticiden esnafa
            </span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Numune ile önce dene
            </span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Her satışa etki sertifikası
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[32px] border border-border/60 bg-secondary">
            {imageUrl ? (
              <img src={imageUrl} alt="Kumaş topları" className="h-full w-full object-cover" />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background:
                    "repeating-linear-gradient(102deg, #d7e0cd 0px, #cfdac4 10px, #e4ebdb 20px, #d7e0cd 30px)",
                }}
              />
            )}
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-primary/40 to-transparent" />
          </div>

          <div className="absolute -left-4 bottom-8 w-[210px] rounded-2xl border border-border/70 bg-card p-4 shadow-[0_24px_60px_-30px_rgba(20,52,43,0.45)] sm:-left-8">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Döngüsel etki</p>
            <p className="mt-2 font-display text-2xl text-primary">1 metre = 2.700 litre</p>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
              Yeni pamuk üretimine kıyasla tahmini su tasarrufu. Yöntem sertifikalarda açıklanır.
            </p>
          </div>

          <div className="absolute -right-2 top-8 rounded-2xl border border-border/70 bg-card/95 px-4 py-3 backdrop-blur">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Yeni bir girişim</p>
            <p className="mt-1 text-[12.5px] font-medium text-foreground">Kontenjanlar açık</p>
          </div>
        </div>
      </div>
    </section>
  );
}