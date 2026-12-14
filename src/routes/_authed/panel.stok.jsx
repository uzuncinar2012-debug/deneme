import { useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { listSellerProducts, updateInventory } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/stok")({
  loader: () => listSellerProducts(),
  head: () => ({ meta: [{ title: "Stok Yönetimi — Kumaşça" }] }),
  component: InventoryPage,
});

function InventoryPage() {
  const { items } = Route.useLoaderData();
  const save = useServerFn(updateInventory);
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRows(items.map((p) => ({ id: p.id, name: p.name, quantity_meters: p.quantity_meters, price_per_meter: p.price_per_meter, status: p.status === "paused" ? "paused" : "active" })));
  }, [items]);

  const update = (id, key, value) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: value === "" ? "" : Number(value) } : r)));

  const submit = async () => {
    setBusy(true);
    try {
      await save({
        data: {
          items: rows.map((r) => ({
            id: r.id,
            quantity_meters: Number(r.quantity_meters || 0),
            price_per_meter: Number(r.price_per_meter || 0),
            status: r.status,
          })),
        },
      });
      toast.success("Stok ve fiyatlar güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/stok"
      title="Stok yönetimi"
      subtitle="Metre ve fiyatları hızlıca güncelleyin. Stok sıfırlanan ürün otomatik olarak satıştan kalkar."
      actions={
        <Button className="rounded-full" onClick={submit} disabled={busy || !rows.length}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Değişiklikleri kaydet
        </Button>
      }
    >
      {rows.length === 0 ? (
        <p className="rounded-[22px] border border-dashed border-border p-8 text-center text-[13px] text-muted-foreground">
          Stok yönetimi için önce ürün ekleyin.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="bg-secondary/40 text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Ürün</th>
                <th className="px-4 py-3 text-left font-medium">Stok (m)</th>
                <th className="px-4 py-3 text-left font-medium">Fiyat (TL/m)</th>
                <th className="px-4 py-3 text-left font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <p className="max-w-[240px] truncate">{r.name}</p>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      step="0.5"
                      value={r.quantity_meters}
                      onChange={(e) => update(r.id, "quantity_meters", e.target.value)}
                      className="w-24 rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={r.price_per_meter}
                      onChange={(e) => update(r.id, "price_per_meter", e.target.value)}
                      className="w-28 rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => update(r.id, "status", e.target.value)}
                      className="rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none"
                    >
                      <option value="active">Yayında</option>
                      <option value="paused">Duraklatıldı</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[11.5px] text-muted-foreground">
        Toplam stok: {n(rows.reduce((s, r) => s + Number(r.quantity_meters || 0), 0))} metre
      </p>
    </DashboardLayout>
  );
}