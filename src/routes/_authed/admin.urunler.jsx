import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Star } from "lucide-react";
import { listAdminProducts, updateProductAdmin } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/admin/urunler")({
  loader: () => listAdminProducts(),
  head: () => ({ meta: [{ title: "Ürün Yönetimi — Kumaşça" }] }),
  component: AdminProductsPage,
});

function AdminProductsPage() {
  const { items } = Route.useLoaderData();
  const save = useServerFn(updateProductAdmin);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);

  const apply = async (id, patch) => {
    setBusyId(id);
    try {
      await save({ data: { id, ...patch } });
      toast.success("Ürün güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout nav={ADMIN_NAV} active="/admin/urunler" title="Ürünler" subtitle={`${items.length} ilan · onay ve öne çıkarma`}>
      <div className="overflow-x-auto rounded-[22px] border border-border/70 bg-card">
        <table className="w-full min-w-[820px] text-[12.5px]">
          <thead className="bg-secondary/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Ürün</th>
              <th className="px-4 py-3 text-left font-medium">Satıcı</th>
              <th className="px-4 py-3 text-right font-medium">Stok</th>
              <th className="px-4 py-3 text-right font-medium">Fiyat</th>
              <th className="px-4 py-3 text-left font-medium">Durum</th>
              <th className="px-4 py-3 text-right font-medium">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {items.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <Link to="/urun/$productId" params={{ productId: p.id }} className="hover:text-primary">{p.name}</Link>
                  <p className="text-[11px] text-muted-foreground">{p.category} · {p.color} · {n(p.gsm)} gr</p>
                </td>
                <td className="px-4 py-3">
                  {p.seller_name}
                  <p className="text-[11px] text-muted-foreground">{p.seller_type === "corporate" ? "Kurumsal" : "Esnaf"}</p>
                </td>
                <td className="px-4 py-3 text-right">{n(p.quantity_meters)} m</td>
                <td className="px-4 py-3 text-right">{money(p.price_per_meter)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      label={p.status === "active" ? "Yayında" : p.status === "pending" ? "Onay bekliyor" : p.status === "rejected" ? "Reddedildi" : p.status === "sold_out" ? "Stok bitti" : "Duraklatıldı"}
                      tone={p.status === "active" ? "green" : p.status === "rejected" ? "red" : "yellow"}
                    />
                    {p.is_demo && <StatusBadge label="Demo" tone="gray" />}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <select
                      value={p.status}
                      onChange={(e) => apply(p.id, { status: e.target.value })}
                      className="rounded-lg border border-border bg-background px-2 py-1 text-[11.5px] outline-none"
                    >
                      <option value="active">Yayınla</option>
                      <option value="paused">Duraklat</option>
                      <option value="pending">Onay bekle</option>
                      <option value="rejected">Reddet</option>
                    </select>
                    <Button size="sm" variant={p.featured ? "default" : "outline"} className="rounded-full px-2.5" disabled={busyId === p.id}
                      onClick={() => apply(p.id, { featured: !p.featured })}>
                      {busyId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}