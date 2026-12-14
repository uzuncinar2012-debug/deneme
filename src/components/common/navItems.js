import {
  Bell,
  Boxes,
  CreditCard,
  FlaskConical,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  Store,
  User,
} from "lucide-react";

export const ACCOUNT_NAV = [
  { to: "/hesabim", label: "Hesabım", icon: LayoutDashboard },
  { to: "/siparislerim", label: "Siparişlerim", icon: Package },
  { to: "/numunelerim", label: "Numune Taleplerim", icon: FlaskConical },
  { to: "/mesajlar", label: "Mesajlar", icon: MessageSquare },
  { to: "/bildirimler", label: "Bildirimler", icon: Bell },
  { to: "/kredi", label: "AI Kredisi", icon: Sparkles },
  { to: "/premium", label: "Premium", icon: CreditCard },
  { to: "/profil", label: "Profil", icon: User },
];

export const SELLER_NAV = [
  { to: "/panel", label: "Panel", icon: LayoutDashboard },
  { to: "/panel/urunler", label: "Ürünler", icon: Boxes },
  { to: "/panel/stok", label: "Stok", icon: Package },
  { to: "/panel/siparisler", label: "Siparişler", icon: Package },
  { to: "/panel/numuneler", label: "Numuneler", icon: FlaskConical },
  { to: "/panel/analiz", label: "Satış Analizi", icon: Sparkles },
  { to: "/panel/surdurulebilirlik", label: "Etki Raporları", icon: ShieldCheck },
  { to: "/panel/magaza", label: "Mağaza Ayarları", icon: Store },
  { to: "/panel/promosyon", label: "Vitrin", icon: CreditCard },
  { to: "/panel/toplu-yukle", label: "Toplu Yükleme", icon: Boxes },
  { to: "/mesajlar", label: "Mesajlar", icon: MessageSquare },
];

export const ADMIN_NAV = [
  { to: "/admin", label: "Genel Bakış", icon: LayoutDashboard },
  { to: "/admin/kullanicilar", label: "Kullanıcılar", icon: User },
  { to: "/admin/urunler", label: "Ürünler", icon: Boxes },
  { to: "/admin/siparisler", label: "Sipariş & Numune", icon: Package },
  { to: "/admin/odemeler", label: "Ödemeler", icon: CreditCard },
  { to: "/admin/promosyonlar", label: "Promosyon & Talep", icon: ShieldCheck },
  { to: "/admin/ayarlar", label: "Sistem Ayarları", icon: Sparkles },
];