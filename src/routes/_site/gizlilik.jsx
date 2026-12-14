import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/gizlilik")({
  head: () => ({ meta: [{ title: "Gizlilik ve KVKK — Kumaşça" }] }),
  component: PrivacyPage,
});

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-[20px]">{title}</h2>
      <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function PrivacyPage() {
  return (
    <div className="wrap max-w-3xl py-16">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Hukuki</p>
      <h1 className="mt-3 font-display text-[36px] leading-tight">Gizlilik ve KVKK Aydınlatma Metni</h1>
      <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında kişisel verilerinizin nasıl
        işlendiğini açıklar. Platform yeni kurulduğu için veri sorumlusu iletişim bilgileri yönetici tarafından
        yayınlanacaktır; taleplerinizi İletişim formu üzerinden iletebilirsiniz.
      </p>

      <Section title="1. İşlenen veriler">
        <p>Hesap bilgileri (ad soyad, e-posta, telefon, şehir), firma bilgileri (ünvan, vergi no/dairesi), adres bilgileri (teslimat), sipariş ve ödeme bildirim kayıtları, mesajlaşma içerikleri, yapay zekâ kullanım kayıtları (günlük kredi sayacı, sorgu metni) ve yüklediğiniz görseller.</p>
      </Section>

      <Section title="2. İşleme amaçları ve hukuki sebep">
        <p>Veriler; üyelik sözleşmesinin ifası, sipariş ve numune süreçlerinin yürütülmesi, ödeme doğrulaması, faturalandırma, dolandırıcılığın önlenmesi ve platform güvenliği amaçlarıyla işlenir. Hukuki sebepler KVKK md. 5/2-c (sözleşmenin ifası), md. 5/2-ç (hukuki yükümlülük) ve md. 5/2-f (meşru menfaat) hükümleridir.</p>
      </Section>

      <Section title="3. Yapay zekâ işlemleri">
        <p>Yapay zekâ ile kumaş aramada yazdığınız metin ve yüklediğiniz görsel, eşleştirme sonucu üretmek amacıyla yapay zekâ servisine iletilir. Görseller yalnızca analiz için özel (private) depolamada tutulur ve pazaryerinde herkese açık yayınlanmaz. Görsel analiz sonuçları tahmindir; satıcı beyanı yerine geçmez.</p>
      </Section>

      <Section title="4. Aktarım">
        <p>Veriler; ödeme doğrulaması, barındırma ve yapay zekâ hizmeti sağlayıcıları ile yalnızca hizmetin gerektirdiği ölçüde paylaşılır. Sipariş bilgileri, teslimatın gerçekleşmesi için ilgili satıcı ile paylaşılır. Yurt dışına aktarım yapılması hâlinde KVKK md. 9 kapsamındaki şartlar gözetilir.</p>
      </Section>

      <Section title="5. Saklama süresi">
        <p>Sipariş, ödeme ve sertifika kayıtları yasal saklama yükümlülükleri boyunca; mesajlaşma kayıtları hesabınız aktif olduğu sürece saklanır. Talebiniz üzerine hesabınız kapatılır ve yasal saklama yükümlülüğü bulunmayan veriler silinir.</p>
      </Section>

      <Section title="6. Haklarınız">
        <p>KVKK md. 11 uyarınca; verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini, silinmesini veya anonim hâle getirilmesini isteme, işlemeye itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı İletişim formu üzerinden iletebilirsiniz.</p>
      </Section>

      <Section title="7. Çerezler">
        <p>Platform yalnızca oturum ve sepet işlevi için tarayıcı yerel depolamasını kullanır. Reklam veya izleme çerezi kullanılmamaktadır; ileride eklenmesi hâlinde açık rıza mekanizması devreye alınacaktır.</p>
      </Section>
    </div>
  );
}