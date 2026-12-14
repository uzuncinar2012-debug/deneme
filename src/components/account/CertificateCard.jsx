import { useRef, useState } from "react";
import { Download, Leaf, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateTR, n } from "@/lib/format";
import { toast } from "sonner";

export default function CertificateCard({ report, buyerName }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);

  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const [{ default: html2canvas }, { default: JsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(ref.current, { scale: 2, backgroundColor: "#ffffff" });
      const pdf = new JsPDF({ orientation: "landscape", unit: "px", format: [canvas.width / 2, canvas.height / 2] });
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`etki-sertifikasi-${report.certificate_no}.pdf`);
    } catch {
      toast.error("PDF oluşturulamadı, lütfen tekrar deneyin");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div ref={ref} className="rounded-[22px] border border-primary/20 bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.2em] text-muted-foreground">Sürdürülebilirlik etki sertifikası</p>
            <h2 className="mt-2 font-display text-[24px] leading-tight">Kumaşça · Döngüsel Tekstil</h2>
            <p className="mt-1 text-[11.5px] text-muted-foreground">Sertifika No: {report.certificate_no}</p>
          </div>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-secondary text-primary">
            <Leaf className="h-5 w-5" />
          </span>
        </div>

        <p className="mt-5 text-[12.5px] leading-relaxed text-muted-foreground">
          <span className="text-foreground">{buyerName}</span> tarafından <span className="text-foreground">{report.seller_name}</span>{" "}
          mağazasından satın alınan <span className="text-foreground">{n(report.meters)} metre</span> kumaş
          ({report.materials || "tekstil"}) yeniden kullanıma kazandırılmıştır.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Kumaş", value: `${n(report.kilograms)} kg` },
            { label: "Su tasarrufu", value: `${n(report.water_liters)} L` },
            { label: "CO₂ azaltımı", value: `${n(report.co2_kg)} kg` },
            { label: "Önlenen atık", value: `${n(report.waste_kg)} kg` },
          ].map((m) => (
            <div key={m.label}>
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{m.label}</p>
              <p className="mt-0.5 font-display text-[17px] text-primary">{m.value}</p>
            </div>
          ))}
        </div>

        <div className="hairline mt-5 grid gap-3 pt-4 text-[11.5px] text-muted-foreground sm:grid-cols-2">
          <p>Alıcı tahmini tasarrufu: <span className="text-foreground">{n(report.buyer_savings)} TL</span></p>
          <p>Satıcı geliri: <span className="text-foreground">{n(report.seller_revenue)} TL</span></p>
          <p>Sipariş: {report.order_no}</p>
          <p>Düzenleme tarihi: {dateTR(report.created_date)}</p>
        </div>

        <p className="mt-4 rounded-xl bg-secondary/40 p-3 text-[10.5px] leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Yöntem:</span> {report.method_note} Katsayılar — su:{" "}
          {report.factors?.water_per_kg} L/kg, CO₂: {report.factors?.co2_per_kg} kg/kg, atık: {report.factors?.waste_factor}.
          Bu belge tahmini çevresel katkıyı gösterir; resmi bir doğrulama veya sertifikasyon belgesi değildir.
        </p>
      </div>

      <Button onClick={download} variant="outline" className="mt-3 w-full rounded-full" disabled={busy}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />} PDF olarak indir
      </Button>
    </div>
  );
}