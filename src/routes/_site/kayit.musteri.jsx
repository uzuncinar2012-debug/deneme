import { createFileRoute } from "@tanstack/react-router";
import { SignupRoleLayout } from "./kayit.index";

export const Route = createFileRoute("/_site/kayit/musteri")({
  head: () => ({ meta: [{ title: "Bireysel Müşteri Kaydı — Kumaşça" }] }),
  component: () => (
    <SignupRoleLayout
      type="consumer"
      title="Metre metre kumaş, sürdürülebilir tedarik."
      lead="Küçük metrajlı alışveriş için esnaf mağazalarından kumaş al. Kurumsal satıcı stokları bireysel müşterilere kapalıdır."
      benefits={[
        "Esnaf mağazalarından metre bazında alışveriş",
        "Sipariş takibi ve mağaza değerlendirmesi",
        "Yapay zekâ ile kumaş arama (günlük 7 kredi)",
        "Satın aldığın her kumaş için etki sertifikası",
      ]}
      note="Bireysel hesaplar kurumsal satıcılardan doğrudan satın alamaz; bu kural hem arayüzde hem sunucuda uygulanır."
    />
  ),
});