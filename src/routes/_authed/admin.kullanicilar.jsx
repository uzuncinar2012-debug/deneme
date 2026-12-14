import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Loader2 } from "lucide-react";
import { listAdminUsers, updateUserAdmin } from "@/lib/admin-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { ADMIN_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTR } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/admin/kullanicilar")({
  loader: () => listAdminUsers(),
  head: () => ({ meta: [{ title: "Kullanıcılar — Kumaşça" }] }),
  component: AdminUsersPage,
});

const TYPE_LABEL = { corporate: "Kurumsal", merchant: "Esnaf", consumer: "Bireysel" };

function AdminUsersPage() {
  const { items } = Route.useLoaderData();
  const save = useServerFn(updateUserAdmin);
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);

  const apply = async (id, patch) => {
    setBusyId(id);
    try {
      await save({ data: { id, ...patch } });
      toast.success("Kullanıcı güncellendi");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Güncellenemedi");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout nav={ADMIN_NAV} active="/admin/kullanicilar" title="Kullanıcılar" subtitle={`${items.length} kayıtlı kullanıcı`}>
      <div className="space-y-3">
        {items.map((u) => (
          <div key={u.id} className="rounded-[20px] border border-border/70 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 font-display text-[16px]">
                  {u.full_name || "İsimsiz"}
                  {u.verified && <BadgeCheck className="h-4 w-4 text-primary" />}
                  {u.role === "admin" && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">Yönetici</span>}
                </p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {u.email} · {TYPE_LABEL[u.account_type] || "Tür belirlenmedi"} · {u.city || "—"} · kayıt {dateTR(u.created_date)}
                </p>
                {u.company_name && <p className="text-[11.5px] text-muted-foreground">{u.company_name} {u.tax_number ? `· VN ${u.tax_number}` : ""}</p>}
                {u.premium_until && new Date(u.premium_until) > new Date() && (
                  <p className="text-[11.5px] text-primary">Premium: {dateTR(u.premium_until)} tarihine kadar</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={u.account_type || ""}
                  onChange={(e) => apply(u.id, { account_type: e.target.value })}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none"
                >
                  <option value="">Tür seç</option>
                  <option value="corporate">Kurumsal</option>
                  <option value="merchant">Esnaf</option>
                  <option value="consumer">Bireysel</option>
                </select>
                <Button size="sm" variant={u.verified ? "default" : "outline"} className="rounded-full" disabled={busyId === u.id}
                  onClick={() => apply(u.id, { verified: !u.verified })}>
                  {busyId === u.id && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                  {u.verified ? "Doğrulanmış" : "Doğrula"}
                </Button>
                <Button size="sm" variant="outline" className="rounded-full" disabled={busyId === u.id}
                  onClick={() => apply(u.id, { premium_months: 1 })}>
                  +1 ay premium
                </Button>
                <Button size="sm" variant="ghost" className="rounded-full" disabled={busyId === u.id}
                  onClick={() => apply(u.id, { bonus_credits: (u.ai_bonus_credits || 0) + 20 })}>
                  +20 kredi
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11.5px] text-muted-foreground">
        Yöneticiler tüm verilere erişebilir ve kullanıcı rolleri üzerinde yetkilidir. Kurumsal mağaza doğrulaması
        mağaza ayarlarından yapılır.
      </p>
    </DashboardLayout>
  );
}