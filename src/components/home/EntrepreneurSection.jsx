import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const BENEFITS = [
  "İlk 2 ay premium üyelik ücretsiz",
  "Sınırsız yapay zekâ kumaş araması",
  "Kendi mağazanı dakikalar içinde aç",
  "Numune ve sipariş yönetimi tek panelde",
];

export default function EntrepreneurSection() {
  return (
    <section className="wrap pb-20">
      <div className="overflow-hidden rounded-[32px] bg-primary text-primary-foreground">
        <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_0.9fr] lg:p-16">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-primary-foreground/50">
              Kadın ve genç girişimci desteği
            </p>
            <h2 className="mt-4 font-display text-[32px] leading-tight sm:text-[42px]">
              Küçük atölyeler için büyük bir başlangıç.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-primary-foreground/70">
              Kadın girişimciler, 30 yaş altı genç girişimciler ve yeni kurulmuş küçük işletmeler için
              iki ay boyunca premium üyelik ücretsiz. Komisyon ve limitler aynı, avantaj senden yana.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary" className="rounded-full px-6">
                <Link to="/kayit/esnaf">
                  Esnaf olarak başvur <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="rounded-full px-5 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/premium">Üyelikleri karşılaştır</Link>
              </Button>
            </div>
          </div>
          <ul className="space-y-3.5 self-center">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-3 rounded-2xl bg-primary-foreground/[0.06] p-4">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary-foreground/15">
                  <Check className="h-3 w-3" />
                </span>
                <span className="text-[13.5px] leading-snug text-primary-foreground/85">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}