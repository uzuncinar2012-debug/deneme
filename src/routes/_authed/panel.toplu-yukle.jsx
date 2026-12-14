import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { importProductsFromFile } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/toplu-yukle")({
  head: () => ({ meta: [{ title: "Toplu Ürün Yükleme — Kumaşça" }] }),
  component: BulkUploadPage,
});

function BulkUploadPage() {
  const upload = useServerFn(importProductsFromFile);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const handleFile = async (file) => {
    if (!file) return;
    setBusy(true);
    setResult(null);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await upload({ data: { file_uri } });
      setResult(res);
      toast.success(`${res.created} ürün içe aktarıldı`);
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Dosya işlenemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/toplu-yukle"
      title="Toplu ürün yükleme"
      subtitle="Excel veya CSV ile yüzlerce kumaşı tek seferde listeleyin"
    >
      <div className="rounded-[22px] border border-dashed border-border bg-card p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileSpreadsheet className="h-5 w-5" />}
        </span>
        <h2 className="mt-4 font-display text-[19px]">Dosyanızı yükleyin</h2>
        <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
          Sütunlar: <span className="text-foreground">name, category, color, gsm, width_cm, quantity_meters,
          min_order_meters, price_per_meter, composition, description</span>. Zorunlu alanlar: name, price_per_meter,
          quantity_meters. En fazla 200 satır işlenir.
        </p>
        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] text-primary-foreground">
          <Upload className="h-4 w-4" /> Dosya seç
          <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
        <p className="mt-2 text-[10.5px] text-muted-foreground">Dosyalar özel olarak saklanır (stored privately), herkese açık yayınlanmaz.</p>
      </div>

      {result && (
        <div className="rounded-[22px] border border-border/70 bg-card p-6">
          <p className="flex items-center gap-2 text-[13px] text-primary">
            <CheckCircle2 className="h-4 w-4" /> {result.created} ürün oluşturuldu
          </p>
          {result.skipped > 0 && (
            <p className="mt-1 text-[12px] text-muted-foreground">{result.skipped} satır limit nedeniyle atlandı.</p>
          )}
          <Button asChild variant="outline" className="mt-3 rounded-full">
            <a href="/panel/urunler">Ürünleri görüntüle</a>
          </Button>
        </div>
      )}

      <div className="rounded-[22px] border border-border/70 bg-card p-6 text-[12.5px] leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">İpucu</p>
        <p className="mt-1">
          Yüklenen ürünler “A sınıfı / kusursuz / numune verilebilir” varsayılanlarıyla oluşturulur. Yükleme sonrası
          ürünler sayfasından kalite, kusur ve görselleri düzenleyebilirsiniz.
        </p>
      </div>
    </DashboardLayout>
  );
}