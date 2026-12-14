import { createFileRoute } from "@tanstack/react-router";
import { SignupRoleLayout } from "./kayit.index";

export const Route = createFileRoute("/_site/kayit/kurumsal")({
  head: () => ({ meta: [{ title: "Kurumsal Satıcı Başvurusu — Kumaşça" }] }),
  component: () => (
    <SignupRoleLayout
      type="corporate"
      title="Atıl stoklarını değere dönüştür."
      lead="Fazla üretim, sezon sonu ve iptal edilen siparişlerden kalan kumaşları esnafa ulaştır; depolama maliyetinden kurtul, döngüsel ekonomiye katkı sağla."
      benefits={[
        "Excel/CSV ile toplu ürün yükleme",
        "Esnafa toptan satış ve numune yönetimi",
        "Sipariş, stok ve komisyon raporları",
        "Her satışa otomatik sürdürülebilirlik etki sertifikası",
        "Kurumsal mağaza doğrulaması (yönetici onayı ile)",
      ]}
      note="Kurumsal mağazalar yönetici doğrulamasından sonra yayına alınır. Vergi bilgileri doğrulama sürecinde kullanılır."
    />
  ),
});