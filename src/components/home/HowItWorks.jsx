import { Sparkles, PackageSearch, FlaskConical, Leaf } from "lucide-react";

const STEPS = [
  {
    icon: Sparkles,
    title: "Kumaşı tanımla",
    text: "Görsel yükle veya “160 gr siyah pamuk, en az 100 metre” gibi doğal dille yaz. Yapay zekâ stokları tarar.",
  },
  {
    icon: FlaskConical,
    title: "Numune iste",
    text: "Büyük sipariş öncesi satıcıdan numune talep et; kumaşı elinde gör, dokusunu test et.",
  },
  {
    icon: PackageSearch,
    title: "Sipariş ver",
    text: "Sepete ekle, ödemeyi tamamla. Stok anında düşer, sipariş takibi panelinde görünür.",
  },
  {
    icon: Leaf,
    title: "Etkini belgele",
    text: "Tamamlanan her satış için su, karbon ve atık tasarrufunu gösteren etki sertifikası oluşur.",
  },
];

export default function HowItWorks() {
  return (
    <section className="wrap py-20">
      <div className="max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Nasıl çalışır</p>
        <h2 className="mt-3 font-display text-[32px] leading-tight sm:text-[40px]">
          Dört adımda atıl kumaştan üretime
        </h2>
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div key={s.title} className="rounded-[22px] border border-border/70 bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-primary">
                <s.icon className="h-[18px] w-[18px]" />
              </span>
              <span className="font-display text-2xl text-border">0{i + 1}</span>
            </div>
            <h3 className="mt-5 font-display text-[17px]">{s.title}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}