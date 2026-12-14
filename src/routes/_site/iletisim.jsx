import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, MapPin, MessageSquare } from "lucide-react";
import { submitContactMessage } from "@/lib/account-fns";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_site/iletisim")({
  head: () => ({
    meta: [
      { title: "İletişim — Kumaşça" },
      { name: "description", content: "Kumaşça ekibine ulaşın: tedarik, satıcı başvurusu ve destek talepleri." },
    ],
  }),
  component: ContactPage,
});

const inputCls = "mt-1 w-full rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

function ContactPage() {
  const send = useServerFn(submitContactMessage);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "", account_type: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await send({ data: form });
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "", account_type: "" });
      toast.success("Mesajınız iletildi, en kısa sürede dönüş yapılacak");
    } catch (error) {
      toast.error(error?.message || "Mesaj gönderilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap py-16">
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">İletişim</p>
          <h1 className="mt-3 font-display text-[36px] leading-tight sm:text-[44px]">Size nasıl yardımcı olabiliriz?</h1>
          <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
            Satıcı başvurusu, tedarik iş birliği, teknik destek veya KVKK talepleri için formu kullanın.
            Talebiniz yönetici paneline kaydedilir.
          </p>
          <div className="mt-8 space-y-4 text-[13.5px]">
            <p className="flex items-center gap-3"><Mail className="h-4 w-4 text-primary" /> Destek talepleri: platform içi form</p>
            <p className="flex items-center gap-3"><MapPin className="h-4 w-4 text-primary" /> İstanbul, Türkiye</p>
            <p className="flex items-center gap-3"><MessageSquare className="h-4 w-4 text-primary" /> Satıcılarla iletişim: ürün sayfasından mesaj</p>
          </div>
          <div className="mt-8 rounded-2xl bg-secondary/40 p-5 text-[12.5px] leading-relaxed text-muted-foreground">
            Platform yeni kuruldu. Gerçek bir destek e-posta adresi ve telefon numarası yönetici panelinden
            yayınlanacak; o zamana kadar tüm talepler bu form üzerinden toplanır.
          </div>
        </div>

        <form onSubmit={submit} className="rounded-[26px] border border-border/70 bg-card p-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Ad Soyad</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">E-posta</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Konu</label>
              <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kullanıcı türü</label>
              <select value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })} className={inputCls}>
                <option value="">Seçiniz</option>
                <option value="corporate">Kurumsal satıcı</option>
                <option value="merchant">Esnaf</option>
                <option value="consumer">Bireysel müşteri</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Mesaj</label>
            <textarea required rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputCls} />
          </div>
          <Button type="submit" size="lg" className="mt-4 w-full rounded-full" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {sent ? "Mesaj gönderildi" : "Mesajı gönder"}
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Gönderdiğiniz bilgiler yalnızca talebinizi yanıtlamak için işlenir (KVKK md. 5/2-c).
          </p>
        </form>
      </div>
    </div>
  );
}