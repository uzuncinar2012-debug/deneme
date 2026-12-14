import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { saveProduct } from "@/lib/seller-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { COLORS, FABRIC_CATEGORIES } from "@/lib/format";
import { toast } from "sonner";

const inputCls = "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-primary/40";

const EMPTY = {
  name: "",
  category: "Pamuk",
  color: "Bej",
  gsm: 160,
  width_cm: 150,
  quantity_meters: 100,
  min_order_meters: 10,
  price_per_meter: 150,
  quality_grade: "A",
  defect_status: "yok",
  sample_available: true,
  composition: "",
  description: "",
  image_url: "",
  status: "active",
};

export default function ProductForm({ open, onOpenChange, product, onSaved }) {
  const save = useServerFn(saveProduct);
  const [form, setForm] = useState(() => (product ? { ...EMPTY, ...product } : EMPTY));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const upload = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      set("image_url", file_url);
    } catch {
      toast.error("Görsel yüklenemedi");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({
        data: {
          id: product?.id,
          name: form.name,
          description: form.description,
          category: form.category,
          color: form.color,
          gsm: Number(form.gsm),
          width_cm: Number(form.width_cm),
          quantity_meters: Number(form.quantity_meters),
          min_order_meters: Number(form.min_order_meters),
          price_per_meter: Number(form.price_per_meter),
          quality_grade: form.quality_grade,
          defect_status: form.defect_status,
          sample_available: Boolean(form.sample_available),
          composition: form.composition,
          image_url: form.image_url,
          status: form.status,
        },
      });
      toast.success(product ? "Ürün güncellendi" : "Ürün eklendi");
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "Ürün kaydedilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{product ? "Ürünü düzenle" : "Yeni ürün"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Ürün adı</label>
            <input required value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kumaş türü</label>
              <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
                {FABRIC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Renk</label>
              <select value={form.color} onChange={(e) => set("color", e.target.value)} className={inputCls}>
                {COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["gsm", "Gramaj (gr/m²)"],
              ["width_cm", "En (cm)"],
              ["quantity_meters", "Stok (metre)"],
              ["min_order_meters", "Min. sipariş (m)"],
              ["price_per_meter", "Metre fiyatı (TL)"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{label}</label>
                <input type="number" step="0.5" required value={form[key]} onChange={(e) => set(key, e.target.value)} className={inputCls} />
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kalite</label>
              <select value={form.quality_grade} onChange={(e) => set("quality_grade", e.target.value)} className={inputCls}>
                <option value="A">A sınıfı</option>
                <option value="B">B sınıfı</option>
                <option value="C">C sınıfı</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kusur</label>
              <select value={form.defect_status} onChange={(e) => set("defect_status", e.target.value)} className={inputCls}>
                <option value="yok">Kusursuz</option>
                <option value="hafif">Hafif kusurlu</option>
                <option value="belirgin">Belirgin kusurlu</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Durum</label>
              <select value={form.status} onChange={(e) => set("status", e.target.value)} className={inputCls}>
                <option value="active">Yayında</option>
                <option value="paused">Duraklatıldı</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Kompozisyon</label>
            <input value={form.composition} onChange={(e) => set("composition", e.target.value)} placeholder="%100 pamuk" className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Açıklama</label>
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} className={inputCls} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-4 py-2.5 text-[12px] text-muted-foreground">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {form.image_url ? "Görseli değiştir" : "Görsel yükle"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
            {form.image_url && <img src={form.image_url} alt="Ürün" className="h-12 w-12 rounded-lg object-cover" />}
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-[12.5px]">
              <input type="checkbox" checked={Boolean(form.sample_available)} onChange={(e) => set("sample_available", e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              Numune verilebilir
            </label>
          </div>
          <Button type="submit" className="w-full rounded-full" disabled={busy || uploading}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kaydet
          </Button>
          <p className="text-[10.5px] text-muted-foreground">Görseller herkese açık depolanır (stored publicly — anyone with the link can open them).</p>
        </form>
      </DialogContent>
    </Dialog>
  );
}