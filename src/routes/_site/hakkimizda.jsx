import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Leaf, Loader2, Recycle, Droplets } from "lucide-react";
import { submitContactMessage } from "@/lib/account-fns";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_site/hakkimizda")({
  head: () => ({
    meta: [
      { title: "Hakkımızda — Kumaşça" },
      { name: "description", content: "Kumaşça, atıl tekstil stoklarını döngüsel ekonomiye kazandıran yapay zekâ destekli pazaryeridir." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="wrap py-16">
      <div className="max-w-3xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Hakkımızda</p>
        <h1 className="mt-3 font-display text-[38px] leading-[1.08] sm:text-[52px]">
          Tekstilde israfı <span className="text-primary">tedarik zincirinin</span> içinde çözüyoruz.
        </h1>
        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
          Kumaşça; fazla üretim, sezon sonu ve iptal edilen siparişlerden kalan kumaşları kaynağında toplayıp
          küçük işletmelere ve bireysel alıcılara ulaştıran bir pazaryeridir. Amacımız yeni üretim yerine mevcut
          stoğu kullanmak: daha az su, daha az karbon, daha az atık.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-3">
        {[
          { icon: Recycle, title: "Kaynağında topla", text: "Üreticinin deposunda bekleyen stok, ihtiyacı olan atölyeye doğrudan ulaşır." },
          { icon: Droplets, title: "Etkiyi belgele", text: "Her tamamlanan satışta su, karbon ve atık tahmini hesaplanır; sertifika üretilir." },
          { icon: Leaf, title: "Şeffaf ol", text: "Çevresel değerler tahminidir; kullanılan katsayılar ve yöntem her sertifikada açıklanır." },
        ].map((c) => (
          <div key={c.title} className="rounded-[22px] border border-border/70 bg-card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-primary">
              <c.icon className="h-[18px] w-[18px]" />
            </span>
            <h2 className="mt-4 font-display text-[18px]">{c.title}</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{c.text}</p>
          </div>
        ))}
      </div>

      <section className="mt-14 rounded-[26px] border border-border/70 bg-card p-8">
        <h2 className="font-display text-[22px]">Etki hesaplama yöntemi</h2>
        <div className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          <p>Kumaş ağırlığı: <span className="text-foreground">gramaj (gr/m²) × en (m) × metre ÷ 1.000</span>.</p>
          <p>Su tasarrufu: ağırlık × varsayılan su katsayısı (L/kg). Karbon: ağırlık × varsayılan CO₂e katsayısı. Atık: ağırlık × atık katsayısı.</p>
          <p>
            Katsayılar yönetici panelinden güncellenebilir. Varsayılan değerler yeni pamuk üretimi için yaygın olarak
            referans verilen aralıklardan seçilmiştir; sonuçlar <span className="text-foreground">tahmindir</span> ve
            resmi bir doğrulama belgesi değildir.
          </p>
          <p>
            Alıcı tasarrufu, referans yeni kumaş fiyatı ile ödenen fiyat arasındaki fark üzerinden hesaplanır; referans
            fiyat yönetici tarafından belirlenir.
          </p>
        </div>
      </section>

      <ContactBlock />
    </div>
  );
}

function ContactBlock() {
  const send = useServerFn(submitContactMessage);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await send({ data: form });
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      toast.success("Mesajınız iletildi");
    } catch (error) {
      toast.error(error?.message || "Mesaj gönderilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-14 grid gap-8 rounded-[26px] bg-primary p-8 text-primary-foreground sm:p-10 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <h2 className="font-display text-[26px] leading-tight">Bize yazın</h2>
        <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-primary-foreground/70">
          Tedarik, iş birliği veya platform hakkında sorularınız için formu doldurun. Talebiniz yönetici paneline düşer.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input required placeholder="Ad Soyad" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl bg-primary-foreground/10 px-3 py-2.5 text-[13px] text-primary-foreground placeholder:text-primary-foreground/50 outline-none" />
          <input required type="email" placeholder="E-posta" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-xl bg-primary-foreground/10 px-3 py-2.5 text-[13px] text-primary-foreground placeholder:text-primary-foreground/50 outline-none" />
        </div>
        <input placeholder="Konu" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="w-full rounded-xl bg-primary-foreground/10 px-3 py-2.5 text-[13px] text-primary-foreground placeholder:text-primary-foreground/50 outline-none" />
        <textarea required rows={4} placeholder="Mesajınız" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full rounded-xl bg-primary-foreground/10 px-3 py-2.5 text-[13px] text-primary-foreground placeholder:text-primary-foreground/50 outline-none" />
        <Button type="submit" variant="secondary" className="w-full rounded-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {sent ? "Mesaj gönderildi" : "Gönder"}
        </Button>
      </form>
    </section>
  );
}