import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/kayit/")({
  head: () => ({ meta: [{ title: "Kayıt — Kumaşça" }] }),
  component: SignupChoicePage,
});

const ROLES = [
  {
    to: "/kayit/kurumsal",
    title: "Kurumsal Satıcı",
    subtitle: "Üretici · marka · fabrika",
    text: "Atıl stoklarını listele, esnafa toptan sat. Excel ile toplu yükleme, analiz ve etki raporları.",
  },
  {
    to: "/kayit/esnaf",
    title: "Esnaf / Küçük İşletme",
    subtitle: "Butik · terzi · atölye · tasarımcı",
    text: "Kurumsal stoklardan al, kendi mağazanı aç, tüketiciye sat. Kadın ve genç girişimcilere 2 ay premium ücretsiz.",
  },
  {
    to: "/kayit/musteri",
    title: "Bireysel Müşteri",
    subtitle: "Küçük metrajlı alışveriş",
    text: "Esnaf mağazalarından metre bazında kumaş al, siparişini takip et, mağazaları değerlendir.",
  },
];

function SignupChoicePage() {
  return (
    <div className="wrap py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Kayıt</p>
        <h1 className="mt-3 font-display text-[36px] leading-tight sm:text-[44px]">Hangi hesap türü sana uygun?</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          Hesap türü, pazaryerinde ne görebileceğini ve neleri satabileceğini belirler. Kurumsal stoklar yalnızca
          esnaf hesaplarına açıktır; bireysel müşteriler esnaf mağazalarından alışveriş yapar.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {ROLES.map((role) => (
          <Link
            key={role.to}
            to={role.to}
            className="group flex flex-col rounded-[24px] border border-border/70 bg-card p-7 transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_20px_60px_-34px_rgba(20,52,43,0.45)]"
          >
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">{role.subtitle}</p>
            <h2 className="mt-2 font-display text-[22px]">{role.title}</h2>
            <p className="mt-3 flex-1 text-[13px] leading-relaxed text-muted-foreground">{role.text}</p>
            <span className="mt-6 inline-flex items-center gap-2 text-[13px] text-primary">
              Devam et <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-[13px] text-muted-foreground">
        Zaten hesabın var mı?{" "}
        <Link to="/login" className="text-primary underline-offset-4 hover:underline">Giriş yap</Link>
      </p>
    </div>
  );
}

export function SignupRoleLayout({ title, lead, benefits, type, note }) {
  const start = () => {
    window.localStorage.setItem("kumas_pending_type", type);
    window.location.assign("/register");
  };
  return (
    <div className="wrap grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Başvuru</p>
        <h1 className="mt-3 font-display text-[34px] leading-tight sm:text-[44px]">{title}</h1>
        <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">{lead}</p>
        <ul className="mt-8 space-y-3">
          {benefits.map((b) => (
            <li key={b} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                <Check className="h-3 w-3" />
              </span>
              <span className="text-[13.5px] leading-relaxed">{b}</span>
            </li>
          ))}
        </ul>
        {note && <p className="mt-6 max-w-xl rounded-2xl bg-secondary/40 p-4 text-[12.5px] leading-relaxed text-muted-foreground">{note}</p>}
      </div>
      <div className="h-fit rounded-[26px] border border-border/70 bg-card p-8">
        <h2 className="font-display text-[20px]">Hesabını oluştur</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          E-posta ile kaydol, doğrulama kodunu gir. Ardından birkaç adımda profilini ve mağazanı tamamlarsın.
        </p>
        <Button className="mt-6 w-full rounded-full" size="lg" onClick={start}>
          Kayıt formuna geç <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <p className="mt-3 text-center text-[12px] text-muted-foreground">
          Hesabın var mı? <Link to="/login" className="text-primary hover:underline">Giriş yap</Link>
        </p>
        <div className="hairline mt-6 pt-5 text-[11.5px] leading-relaxed text-muted-foreground">
          Kaydolarak Kullanım Koşulları ve KVKK Aydınlatma Metni'ni kabul etmiş olursun.
        </div>
      </div>
    </div>
  );
}