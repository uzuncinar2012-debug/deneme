import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell } from "lucide-react";
import { getMyAccount, markNotificationsRead } from "@/lib/account-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import EmptyState from "@/components/common/EmptyState";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTimeTR } from "@/lib/format";

export const Route = createFileRoute("/_authed/bildirimler")({
  loader: () => getMyAccount(),
  head: () => ({ meta: [{ title: "Bildirimler — Kumaşça" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { notifications, unread } = Route.useLoaderData();
  const markAll = useServerFn(markNotificationsRead);
  const router = useRouter();

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/bildirimler"
      title="Bildirimler"
      subtitle={`${unread} okunmamış`}
      actions={
        <Button
          variant="outline"
          className="rounded-full"
          onClick={async () => {
            await markAll();
            router.invalidate();
          }}
          disabled={unread === 0}
        >
          Tümünü okundu işaretle
        </Button>
      }
    >
      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Bildirim yok" description="Sipariş, numune ve mesaj hareketleri burada görünür." />
      ) : (
        <div className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border/70 bg-card">
          {notifications.map((n) => (
            <div key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? "" : "bg-secondary/25"}`}>
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-border" : "bg-primary"}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-medium">{n.title}</p>
                  <span className="text-[10.5px] text-muted-foreground">{dateTimeTR(n.created_date)}</span>
                </div>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{n.body}</p>
                {n.link && (
                  <Link to={n.link} className="mt-1.5 inline-block text-[11.5px] text-primary hover:underline">
                    Görüntüle →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}