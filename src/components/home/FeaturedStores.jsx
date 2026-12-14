import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, ArrowUpRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import { SELLER_TYPE_LABEL } from "@/lib/format";

export default function FeaturedStores({ stores = [] }) {
  if (!stores.length) return null;
  return (
    <section className="wrap pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Mağazalar</p>
          <h2 className="mt-3 font-display text-[32px] leading-tight sm:text-[40px]">Öne çıkan mağazalar</h2>
        </div>
        <Link to="/magazalar" className="text-[13px] text-primary underline-offset-4 hover:underline">
          Tüm mağazalar
        </Link>
      </div>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stores.map((store) => (
          <Link
            key={store.id}
            to="/magaza/$storeId"
            params={{ storeId: store.id }}
            className="group rounded-[22px] border border-border/70 bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_18px_50px_-30px_rgba(20,52,43,0.4)]"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-full bg-secondary">
                {store.logo_url ? (
                  <Image src={store.logo_url} alt={store.name} className="h-full w-full" />
                ) : (
                  <div className="grid h-full w-full place-items-center font-display text-lg text-primary">
                    {store.name?.charAt(0)}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate font-display text-[15px]">
                  {store.name}
                  {store.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </p>
                <p className="text-[11px] text-muted-foreground">{SELLER_TYPE_LABEL[store.type] || "Mağaza"}</p>
              </div>
            </div>
            <p className="mt-3 line-clamp-2 min-h-[34px] text-[12.5px] leading-snug text-muted-foreground">
              {store.description || "Sürdürülebilir kumaş tedarikçisi."}
            </p>
            <div className="mt-4 flex items-center justify-between text-[11.5px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {store.city || "Türkiye"}
              </span>
              <ArrowUpRight className="h-4 w-4 text-primary opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}