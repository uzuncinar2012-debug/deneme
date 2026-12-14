import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES, COLORS, FABRIC_CATEGORIES } from "@/lib/format";

const inputCls =
  "w-full rounded-xl border border-border bg-card px-3 py-2 text-[13px] outline-none transition-colors focus:border-primary/40";

function Label({ children }) {
  return <span className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{children}</span>;
}

export default function Filters({ value, onChange, onReset, categories, colors, cities, corporateVisible }) {
  const set = (key, v) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[15px]">Filtreler</h2>
        <button onClick={onReset} className="flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground">
          <X className="h-3 w-3" /> Temizle
        </button>
      </div>

      <div>
        <Label>Kumaş türü</Label>
        <select className={inputCls} value={value.category || ""} onChange={(e) => set("category", e.target.value)}>
          <option value="">Tümü</option>
          {(categories.length ? categories : FABRIC_CATEGORIES).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Renk</Label>
          <select className={inputCls} value={value.color || ""} onChange={(e) => set("color", e.target.value)}>
            <option value="">Tümü</option>
            {(colors.length ? colors : COLORS).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Şehir</Label>
          <select className={inputCls} value={value.city || ""} onChange={(e) => set("city", e.target.value)}>
            <option value="">Tümü</option>
            {(cities.length ? cities : CITIES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label>Gramaj (gr/m²)</Label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="min"
            className={inputCls}
            value={value.gsmMin || ""}
            onChange={(e) => set("gsmMin", e.target.value ? Number(e.target.value) : undefined)}
          />
          <input
            type="number"
            placeholder="max"
            className={inputCls}
            value={value.gsmMax || ""}
            onChange={(e) => set("gsmMax", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>

      <div>
        <Label>En (cm)</Label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="min"
            className={inputCls}
            value={value.widthMin || ""}
            onChange={(e) => set("widthMin", e.target.value ? Number(e.target.value) : undefined)}
          />
          <input
            type="number"
            placeholder="max"
            className={inputCls}
            value={value.widthMax || ""}
            onChange={(e) => set("widthMax", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>

      <div>
        <Label>Metre fiyatı (TL)</Label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="min"
            className={inputCls}
            value={value.priceMin || ""}
            onChange={(e) => set("priceMin", e.target.value ? Number(e.target.value) : undefined)}
          />
          <input
            type="number"
            placeholder="max"
            className={inputCls}
            value={value.priceMax || ""}
            onChange={(e) => set("priceMax", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Min. stok (m)</Label>
          <input
            type="number"
            className={inputCls}
            value={value.qtyMin || ""}
            onChange={(e) => set("qtyMin", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
        <div>
          <Label>Maks. min. sipariş</Label>
          <input
            type="number"
            className={inputCls}
            value={value.minOrderMax || ""}
            onChange={(e) => set("minOrderMax", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>

      {corporateVisible && (
        <div>
          <Label>Satıcı türü</Label>
          <select className={inputCls} value={value.sellerType || ""} onChange={(e) => set("sellerType", e.target.value)}>
            <option value="">Tümü</option>
            <option value="corporate">Kurumsal satıcı</option>
            <option value="merchant">Esnaf</option>
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Kalite</Label>
          <select className={inputCls} value={value.quality || ""} onChange={(e) => set("quality", e.target.value)}>
            <option value="">Tümü</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </div>
        <div>
          <Label>Kusur</Label>
          <select className={inputCls} value={value.defect || ""} onChange={(e) => set("defect", e.target.value)}>
            <option value="">Tümü</option>
            <option value="yok">Kusursuz</option>
            <option value="hafif">Hafif kusurlu</option>
            <option value="belirgin">Belirgin kusurlu</option>
          </select>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5">
        <input
          type="checkbox"
          checked={Boolean(value.sampleOnly)}
          onChange={(e) => set("sampleOnly", e.target.checked)}
          className="h-4 w-4 accent-[hsl(var(--primary))]"
        />
        <span className="text-[12.5px]">Yalnızca numune verenler</span>
      </label>

      <Button variant="outline" className="w-full rounded-full" onClick={onReset}>
        Filtreleri sıfırla
      </Button>
    </div>
  );
}