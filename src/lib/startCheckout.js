// Stripe Checkout her zaman tam sayfa açılır. Uygulama iframe içinde (builder önizlemesi)
// çalışıyorsa sekmeyi tıklama anında açarız; açılır pencere engelleyicisi kullanıcı
// etkileşimini kaybetmesin diye await'lerden önce çağrılır.
export async function beginStripeCheckout(prepare) {
  const isFramed = typeof window !== "undefined" && window.self !== window.top;
  const tab = isFramed ? window.open("", "_blank") : null;
  if (isFramed && !tab) {
    throw new Error("Ödemeye devam etmek için tarayıcınızda açılır pencerelere izin verin.");
  }
  if (tab) tab.opener = null;

  try {
    const session = await prepare();
    if (!session?.url) throw new Error("Ödeme oturumu oluşturulamadı.");
    if (tab) {
      tab.location.replace(session.url);
      return { framed: true };
    }
    window.location.assign(session.url);
    return { framed: false };
  } catch (error) {
    tab?.close();
    throw error;
  }
}