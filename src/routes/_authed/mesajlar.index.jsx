import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { listConversations } from "@/lib/message-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import EmptyState from "@/components/common/EmptyState";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { dateTimeTR } from "@/lib/format";

export const Route = createFileRoute("/_authed/mesajlar/")({
  loader: () => listConversations(),
  head: () => ({ meta: [{ title: "Mesajlar — Kumaşça" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  const { items } = Route.useLoaderData();
  return (
    <DashboardLayout nav={ACCOUNT_NAV} active="/mesajlar" title="Mesajlar" subtitle={`${items.length} sohbet`}>
      {items.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="Henüz mesajınız yok"
          description="Ürün sayfasındaki “Mesaj” butonu ile satıcıya soru sorabilirsiniz."
        />
      ) : (
        <div className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border/70 bg-card">
          {items.map((c) => (
            <Link
              key={c.id}
              to="/mesajlar/$conversationId"
              params={{ conversationId: c.id }}
              className="flex items-start gap-3 p-4 transition-colors hover:bg-secondary/40"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary font-display text-sm text-primary">
                {(c.store_name || c.buyer_name || "?").charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13.5px] font-medium">{c.store_name || c.buyer_name}</p>
                  <span className="shrink-0 text-[10.5px] text-muted-foreground">{dateTimeTR(c.last_message_at)}</span>
                </div>
                {c.product_name && <p className="text-[11px] text-muted-foreground">{c.product_name}</p>}
                <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{c.last_message}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}