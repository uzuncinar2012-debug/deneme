import { Link } from "@tanstack/react-router";
import { Leaf } from "lucide-react";

const COLS = [
  {
    title: "Pazaryeri",
    links: [
      { to: "/pazaryeri", label: "Tüm kumaşlar" },
      { to: "/magazalar", label: "Mağazalar" },
      { to: "/ai-kumas", label: "Yapay zekâ ile kumaş bul" },
      { to: "/premium", label: "Premium üyelik" },
    ],
  },
  {
    title: "Satıcılar",
    links: [
      { to: "/kayit/kurumsal", label: "Kurumsal satıcı ol" },
      { to: "/kayit/esnaf", label: "Esnaf olarak sat" },
      { to: "/panel", label: "Satıcı paneli" },
    ],
  },
  {
    title: "Kurumsal",
    links: [
      { to: "/hakkimizda", label: "Hakkımızda" },
      { to: "/iletisim", label: "İletişim" },
      { to: "/gizlilik", label: "Gizlilik ve KVKK" },
      { to: "/kullanim-kosullari", label: "Kullanım koşulları" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/70 bg-primary text-primary-foreground">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-foreground/10">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="font-display text-xl">Kumaşça</span>
          </div>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-primary-foreground/70">
            Atıl kumaşları değere dönüştüren yapay zekâ destekli tekstil pazaryeri. Üreticiden esnafa,
            esnaftan tüketiciye; döngüsel bir tedarik zinciri.
          </p>
          <p className="mt-6 text-xs text-primary-foreground/50">
            Çevresel etki değerleri tahmini hesaplamalardır; yöntem her sertifikada açıklanır.
          </p>
        </div>
        {COLS.map((col) => (
          <div key={col.title}>
            <h4 className="font-body text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground/50">
              {col.title}
            </h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.to + l.label}>
                  <Link
                    to={l.to}
                    className="text-sm text-primary-foreground/75 transition-colors hover:text-primary-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="wrap flex flex-col gap-2 py-6 text-xs text-primary-foreground/50 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Kumaşça. Tüm hakları saklıdır.</span>
          <span>KVKK uyumlu · İstanbul, Türkiye</span>
        </div>
      </div>
    </footer>
  );
}