import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/kullanim-kosullari")({
  head: () => ({ meta: [{ title: "Kullanım Koşulları — Kumaşça" }] }),
  component: TermsPage,
});

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-[20px]">{title}</h2>
      <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function TermsPage() {
  return (
    <div className="wrap max-w-3xl py-16">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Hukuki</p>
      <h1 className="mt-3 font-display text-[36px] leading-tight">Kullanım Koşulları</h1>
      <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
        Kumaşça'yı kullanarak bu koşulları kabul etmiş olursunuz. Koşullar, platformun işleyişine ilişkin kuralları ve
        tarafların sorumluluklarını düzenler.
      </p>

      <Section title="1. Roller ve erişim">
        <p>Platform üç hesap türü tanımlar: kurumsal satıcı, esnaf/küçük işletme ve bireysel müşteri. Kurumsal satıcı stokları yalnızca esnaf hesaplarına açıktır. Bireysel müşteriler kurumsal satıcılardan doğrudan satın alamaz; bu kural hem arayüzde hem sunucu tarafında uygulanır.</p>
        <p>Hesap türü kayıt sırasında belirlenir ve güvenlik nedeniyle kullanıcı tarafından sonradan değiştirilemez.</p>
      </Section>

      <Section title="2. İlanlar ve doğruluk">
        <p>Satıcı, yayınladığı ilanlardaki kumaş türü, gramaj, en, metraj, fiyat ve kusur bilgilerinin doğruluğundan sorumludur. Platform, ilanları yayın öncesi veya sonrasında inceleyebilir, uygun olmayan ilanları kaldırabilir.</p>
        <p>Yapay zekâ tarafından üretilen analiz ve eşleştirmeler tahmindir; kumaş kalitesi garantisi değildir.</p>
      </Section>

      <Section title="3. Sipariş, stok ve ödeme">
        <p>Sipariş oluşturulduğunda ilgili metraj alıcı adına rezerve edilir ve stok düşülür. Ödeme alınmadan sipariş hazırlığa geçmez.</p>
        <p>Ödemeler Stripe'ın güvenli ödeme sayfasında kredi/banka kartı ile alınır. Kart bilgileri platformda toplanmaz ve saklanmaz; ödeme onayı banka ve Stripe tarafından doğrulandığında sipariş otomatik olarak hazırlığa geçer.</p>
      </Section>

      <Section title="4. Komisyon">
        <p>Platform, tamamlanan satışlardan satıcı türüne göre komisyon alır. Oranlar yönetici panelinden yapılandırılır ve her siparişte kayıt altına alınır.</p>
      </Section>

      <Section title="5. Numune">
        <p>Numune talebi satıcının onayına bağlıdır. Satıcı ücretsiz veya ücretli numune seçeneği sunabilir. Numune bedeli ve kargo ücreti onay sonrası alıcıya gösterilir.</p>
      </Section>

      <Section title="6. İptal ve iade">
        <p>Ödeme onayı bekleyen veya hazırlanan siparişler alıcı tarafından iptal edilebilir; iptalde stok geri eklenir. Kargoya verilmiş siparişlerde iade, satıcı ile iletişim kurularak yürütülür.</p>
      </Section>

      <Section title="7. Sürdürülebilirlik sertifikaları">
        <p>Etki sertifikalarındaki su, karbon ve atık değerleri tahmini hesaplamalardır; kullanılan katsayılar ve yöntem belgede açıklanır. Bu belgeler resmî bir doğrulama veya sertifikasyon değildir.</p>
      </Section>

      <Section title="8. Yasak davranışlar">
        <p>Yanıltıcı ilan, stok bulunmayan ürün satışı, platform dışına yönlendirme, kredi limitlerini aşmaya yönelik otomatik kullanım, başka kullanıcıların verilerine erişme girişimi ve mevzuata aykırı içerik yasaktır. İhlal hâlinde hesap askıya alınabilir.</p>
      </Section>

      <Section title="9. Sorumluluk">
        <p>Platform, alıcı ile satıcı arasındaki satış sözleşmesinin tarafı değildir; aracı hizmet sağlayıcı olarak faaliyet gösterir. Kumaşın ayıbına ilişkin talepler öncelikle satıcıya yöneltilir.</p>
      </Section>

      <Section title="10. Değişiklikler">
        <p>Koşullar güncellenebilir. Önemli değişiklikler platform üzerinden duyurulur. Güncelleme sonrası platformu kullanmaya devam etmeniz yeni koşulları kabul ettiğiniz anlamına gelir.</p>
      </Section>
    </div>
  );
}