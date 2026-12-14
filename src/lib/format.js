const tl = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const tlCents = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const num = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export const money = (v) => tl.format(Number(v || 0));
export const moneyExact = (v) => tlCents.format(Number(v || 0));
export const n = (v) => num.format(Number(v || 0));
export const n1 = (v) => num1.format(Number(v || 0));

export const dateTR = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
};

export const dateTimeTR = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
};

export const SELLER_TYPE_LABEL = {
  corporate: "Kurumsal Satıcı",
  merchant: "Esnaf",
};

export const ORDER_STATUS = {
  odeme_bekliyor: { label: "Ödeme Bekliyor", tone: "bg-amber-100 text-amber-800" },
  hazirlaniyor: { label: "Hazırlanıyor", tone: "bg-sky-100 text-sky-800" },
  kargoda: { label: "Kargoda", tone: "bg-indigo-100 text-indigo-800" },
  teslim_edildi: { label: "Teslim Edildi", tone: "bg-emerald-100 text-emerald-800" },
  iptal: { label: "İptal Edildi", tone: "bg-rose-100 text-rose-800" },
};

export const SAMPLE_STATUS = {
  beklemede: { label: "Satıcı Yanıtı Bekleniyor", tone: "bg-amber-100 text-amber-800" },
  onaylandi: { label: "Onaylandı — Ödeme Bekliyor", tone: "bg-sky-100 text-sky-800" },
  reddedildi: { label: "Reddedildi", tone: "bg-rose-100 text-rose-800" },
  odendi: { label: "Ödendi — Kargo Bekliyor", tone: "bg-indigo-100 text-indigo-800" },
  kargoda: { label: "Kargoda", tone: "bg-indigo-100 text-indigo-800" },
  teslim_edildi: { label: "Teslim Edildi", tone: "bg-emerald-100 text-emerald-800" },
};

export const FABRIC_CATEGORIES = [
  "Pamuk",
  "Keten",
  "Yün",
  "İpek",
  "Viskoz",
  "Polyester",
  "Karışım",
  "Denim",
  "Örme",
  "Kadife",
];

export const COLORS = [
  "Siyah",
  "Beyaz",
  "Krem",
  "Bej",
  "Gri",
  "Lacivert",
  "Mavi",
  "Yeşil",
  "Bordo",
  "Kırmızı",
  "Sarı",
  "Kahverengi",
  "Desenli",
];

export const CITIES = [
  "İstanbul",
  "Bursa",
  "Denizli",
  "İzmir",
  "Kahramanmaraş",
  "Gaziantep",
  "Adana",
  "Kayseri",
  "Tekirdağ",
  "Ankara",
  "Konya",
  "Diğer",
];