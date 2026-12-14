import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { confirmCheckout } from "@/lib/payment-fns";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authed/odeme-tamam")({
  validateSearch: (search) => ({ session_id: search.session_id, iptal: search.iptal }),
  head: () => ({ meta: [{ title: "Ödeme Sonucu — Kumaşça" }] }),
  component: PaymentResultPage,
});

const RESULT_LINKS = {
  siparis: { to: "/siparislerim", label: "Siparişlerim" },
  premium: { to: "/premium", label: "Premium üyeliğim" },
  kredi: { to: "/kredi", label: "Kredilerim" },
  promosyon: { to: "/panel/promosyon", label: "Vitrin paketlerim" },
  numune: { to: "/numunelerim", label: "Numune taleplerim" },
};

function PaymentResultPage() {
  const { session_id: sessionId, iptal } = Route.useSearch();
  const confirm = useServerFn(confirmCheckout);
  const [state, setState] = useState({ loading: Boolean(sessionId) && !iptal, result: null, error: null });

  useEffect(() => {
    if (!sessionId || iptal) return undefined;
    let alive = true;
    confirm({ data: { session_id: sessionId } })
      .then((result) => {
        if (alive) setState({ loading: false, result, error: null });
      })
      .catch((error) => {
        if (alive) setState({ loading: false, result: null, error: error?.message || "Ödeme doğrulanamadı." });
      });
    return () => {
      alive = false;
    };
  }, [sessionId, iptal, confirm]);

  const shell = (icon, title, text, children) => (
    <div className="wrap max-w-xl py-20">
      <div className="rounded-[26px] border border-border/70 bg-card p-8 text-center">
        {icon}
        <h1 className="mt-4 font-display text-[26px]">{title}</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{text}</p>
        {children}
      </div>
    </div>
  );

  if (iptal) {
    return shell(
      <XCircle className="mx-auto h-10 w-10 text-muted-foreground" />,
      "Ödeme tamamlanmadı",
      "Kart ödemesi iptal edildi. Siparişleriniz ödeme bekliyor olarak durur; dilediğiniz zaman tekrar deneyebilirsiniz.",
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Button asChild className="rounded-full"><Link to="/sepet">Sepete dön</Link></Button>
        <Button asChild variant="outline" className="rounded-full"><Link to="/siparislerim">Siparişlerim</Link></Button>
      </div>,
    );
  }

  if (state.loading) {
    return shell(
      <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />,
      "Ödemeniz doğrulanıyor",
      "Bu işlem birkaç saniye sürebilir, lütfen sayfayı kapatmayın.",
      null,
    );
  }

  if (state.error) {
    return shell(
      <XCircle className="mx-auto h-10 w-10 text-rose-500" />,
      "Ödeme doğrulanamadı",
      state.error,
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Button asChild className="rounded-full"><Link to="/siparislerim">Siparişlerim</Link></Button>
        <Button asChild variant="outline" className="rounded-full"><Link to="/iletisim">Destek</Link></Button>
      </div>,
    );
  }

  const result = state.result;
  const link = RESULT_LINKS[result?.type] || RESULT_LINKS.siparis;

  if (!result?.paid) {
    return shell(
      <Clock className="mx-auto h-10 w-10 text-muted-foreground" />,
      "Ödeme henüz onaylanmadı",
      "Kart ödemesi bankanız tarafından onaylanmadı. Birkaç dakika içinde tekrar kontrol edin veya ödemeyi yeniden deneyin.",
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Button asChild className="rounded-full"><Link to={link.to}>{link.label}</Link></Button>
        <Button asChild variant="outline" className="rounded-full"><Link to="/sepet">Sepete dön</Link></Button>
      </div>,
    );
  }

  return shell(
    <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />,
    "Ödeme alındı",
    `${result.description || "Ödemeniz"} tamamlandı. ${money(result.amount)} tutarındaki işlem onaylandı.`,
    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
      <Button asChild className="rounded-full"><Link to={link.to}>{link.label}</Link></Button>
      <Button asChild variant="outline" className="rounded-full"><Link to="/pazaryeri">Alışverişe devam</Link></Button>
    </div>,
  );
}