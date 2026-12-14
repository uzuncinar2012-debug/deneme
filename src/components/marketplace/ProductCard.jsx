import { Link } from "@tanstack/react-router";
import { MapPin, Ruler, Layers, Package } from "lucide-react";
import { Image } from "@/components/ui/image";
import { money, n, SELLER_TYPE_LABEL } from "@/lib/format";

const COLOR_HEX = {
  Siyah: "#23262b",
  Beyaz: "#f6f4ee",
  Krem: "#e9dfc9",
  Bej: "#d9c8ad",
  Gri: "#9aa0a3",
  Lacivert: "#22304f",
  Mavi: "#4d7ea8",
  Yeşil: "#4a6b4f",
  Bordo: "#6d2733",
  Kırmızı: "#a8382f",
  Sarı: "#d7b34c",
  Kahverengi: "#7a5a41",
  Desenli: "#8d8f7a",
};

export default function ProductCard({ product }) {
  const hex = COLOR_HEX[product.color] || "#8d8f7a";
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-border/70 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_18px_50px_-24px_rgba(20,52,43,0.35)]">
      <Link to="/urun/$productId" params={{ productId: product.id }} className="relative block aspect-[4/3] overflow-hidden">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fittingType="fill"
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="swatch h-full w-full" style={{ backgroundColor: hex }} />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.sample_available && (
            <span className="rounded-full bg-background/90 px-2.5 py-1 text-[10.5px] font-medium text-primary backdrop-blur">
              Numune var
            </span>
          )}
          {product.featured && (
            <span className="rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-medium text-primary-foreground">
              Öne çıkan
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to="/urun/$productId" params={{ productId: product.id }} className="min-w-0">
            <h3 className="truncate font-display text-[16px] leading-tight text-foreground">{product.name}</h3>
          </Link>
          <span className="shrink-0 rounded-full bg-secondary/70 px-2 py-0.5 text-[10.5px] text-secondary-foreground">
            {product.category}
          </span>
        </div>

        <p className="mt-1.5 flex items-center gap-1 truncate text-[12px] text-muted-foreground">
          <span>{product.seller_name}</span>
          <span className="text-border">·</span>
          <span>{SELLER_TYPE_LABEL[product.seller_type] || "Satıcı"}</span>
        </p>

        <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Layers className="h-3 w-3" /> {product.gsm ? `${n(product.gsm)} gr` : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Ruler className="h-3 w-3" /> {product.width_cm ? `${n(product.width_cm)} cm` : "—"}
          </span>
          <span className="flex items-center gap-1 truncate">
            <Package className="h-3 w-3" /> {n(product.quantity_meters)} m
          </span>
        </div>

        <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3" /> {product.city || "Türkiye"} · {product.color}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <p className="font-display text-[17px] text-primary">{money(product.price_per_meter)}</p>
            <p className="text-[10.5px] text-muted-foreground">metre başına</p>
          </div>
          <span className="text-[10.5px] text-muted-foreground">
            min. {n(product.min_order_meters)} m
          </span>
        </div>
      </div>
    </article>
  );
}