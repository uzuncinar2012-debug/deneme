import { Droplets, Leaf, Recycle, Store } from "lucide-react";
import { n } from "@/lib/format";

export default function StatsSection({ stats }) {
  const items = [
    { icon: Recycle, value: `${n(stats?.meters || 0)} m`, label: "Yeniden kullanıma kazandırılan kumaş" },
    { icon: Droplets, value: `${n(stats?.water || 0)} L`, label: "Tahmini su tasarrufu" },
    { icon: Leaf, value: `${n(stats?.co2 || 0)} kg`, label: "Tahmini CO₂ azaltımı" },
    { icon: Store, value: n(stats?.stores || 0), label: "Kayıtlı mağaza" },
  ];

  return (
    <section className="border-y border-border/70 bg-secondary/30">
      <div className="wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-primary">
              <item.icon className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="font-display text-[22px] leading-none text-primary">{item.value}</p>
              <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">{item.label}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="wrap pb-6 text-center text-[11px] text-muted-foreground">
        Rakamlar platformdaki gerçek kayıtlardan hesaplanır; çevresel etki değerleri tahmini katsayılarla üretilir.
      </div>
    </section>
  );
}