import { createFileRoute } from "@tanstack/react-router";
import { SignupRoleLayout } from "./kayit.index";

export const Route = createFileRoute("/_site/kayit/esnaf")({
  head: () => ({ meta: [{ title: "Esnaf Kaydı — Kumaşça" }] }),
  component: () => (
    <SignupRoleLayout
      type="merchant"
      title="Küçük işletmeler için büyük bir başlangıç."
      lead="Butik, terzi, atölye veya bağımsız tasarımcıysan kurumsal stoklara eriş, kendi mağazanı aç ve tüketiciye sat."
      benefits={[
        "Kurumsal üreticilerden toptan kumaş alışı",
        "Kendi mağazanı açıp ürün yükleme",
        "Yapay zekâ ile kumaş eşleştirme",
        "Numune talebi ve sipariş yönetimi",
        "Kadın, genç girişimci ve yeni küçük işletmelere ilk 2 ay premium ücretsiz",
      ]}
      note="Girişimci desteğinden yararlanmak için kayıt sonrası profil adımında girişimci türünü seçmen yeterli."
    />
  ),
});