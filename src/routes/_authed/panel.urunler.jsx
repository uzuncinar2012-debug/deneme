import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Boxes, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteProduct, listSellerProducts } from "@/lib/seller-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import ProductForm from "@/components/panel/ProductForm";
import { SELLER_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { money, n } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/panel/urunler")({
  loader: () => listSellerProducts(),
  head: () => ({ meta: [{ title: "Ürün Yönetimi — Kumaşça" }] }),
  component: ProductsPage,
});

function ProductsPage() {
  const { items } = Route.useLoaderData();
  const remove = useServerFn(deleteProduct);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (product) => {
    setEditing(product);
    setOpen(true);
  };

  const del = async (id) => {
    if (!window.confirm("Bu ürünü silmek istediğinize emin misiniz?")) return;
    try {
      await remove({ data: { id } });
      toast.success("Ürün silindi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Ürün silinemedi");
    }
  };

  return (
    <DashboardLayout
      nav={SELLER_NAV}
      active="/panel/urunler"
      title="Ürünler"
      subtitle={`${items.length} ürün · yayında olanlar pazaryerinde listelenir`}
      actions={
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Yeni ürün
        </Button>
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Henüz ürün eklemediniz"
          description="İlk kumaşınızı ekleyin; pazaryerinde görünmeye başlayın."
          action={<Button className="rounded-full" onClick={openNew}>Ürün ekle</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-[22px] border border-border/70 bg-card">
          <div className="divide-y divide-border/70">
            {items.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="swatch h-full w-full" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-medium">{p.name}</p>
                    <StatusBadge
                      label={p.status === "active" ? "Yayında" : p.status === "sold_out" ? "Stok bitti" : p.status === "paused" ? "Duraklatıldı" : p.status}
                      tone={p.status === "active" ? "green" : p.status === "sold_out" ? "gray" : "yellow"}
                    />
                    {p.featured && <StatusBadge label="Öne çıkan" tone="purple" />}
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {p.category} · {p.color} · {n(p.gsm)} gr · {n(p.width_cm)} cm · {n(p.quantity_meters)} m stok · min {n(p.min_order_meters)} m
                  </p>
                </div>
                <p className="font-display text-[15px] text-primary">{money(p.price_per_meter)}</p>
                <div className="flex gap-1">
                  <Link to="/urun/$productId" params={{ productId: p.id }} className="rounded-full p-2 text-muted-foreground hover:bg-secondary" aria-label="Görüntüle">
                    <Boxes className="h-4 w-4" />
                  </Link>
                  <button onClick={() => openEdit(p)} className="rounded-full p-2 text-muted-foreground hover:bg-secondary" aria-label="Düzenle">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => del(p.id)} className="rounded-full p-2 text-muted-foreground hover:bg-secondary" aria-label="Sil">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {open && (
        <ProductForm open={open} onOpenChange={setOpen} product={editing} onSaved={() => router.invalidate()} />
      )}
    </DashboardLayout>
  );
}