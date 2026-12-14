import { useEffect, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { getConversation, markConversationRead, sendMessage } from "@/lib/message-fns";
import DashboardLayout from "@/components/common/DashboardLayout";
import { ACCOUNT_NAV } from "@/components/common/navItems";
import { Button } from "@/components/ui/button";
import { dateTimeTR } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/mesajlar/$conversationId")({
  loader: ({ params }) => getConversation({ data: { id: params.conversationId } }),
  head: () => ({ meta: [{ title: "Sohbet — Kumaşça" }] }),
  component: ConversationPage,
});

function ConversationPage() {
  const { conversation, messages } = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  const send = useServerFn(sendMessage);
  const markRead = useServerFn(markConversationRead);
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    markRead({ data: { id: conversation.id } }).catch(() => {});
  }, [conversation.id, markRead]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await send({ data: { conversation_id: conversation.id, body } });
      setBody("");
      router.invalidate();
    } catch (error) {
      toast.error(error?.message || "Mesaj gönderilemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      nav={ACCOUNT_NAV}
      active="/mesajlar"
      title={conversation.store_name || conversation.buyer_name}
      subtitle={conversation.product_name ? `Konu: ${conversation.product_name}` : conversation.subject}
      actions={
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/mesajlar"><ArrowLeft className="mr-2 h-4 w-4" /> Mesajlar</Link>
        </Button>
      }
    >
      <div className="flex min-h-[420px] flex-col rounded-[22px] border border-border/70 bg-card">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.length === 0 && <p className="text-[13px] text-muted-foreground">Henüz mesaj yok.</p>}
          {messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? "bg-primary text-primary-foreground" : "bg-secondary/60"}`}>
                  <p className="text-[10.5px] opacity-70">{mine ? "Siz" : m.sender_name} · {dateTimeTR(m.created_date)}</p>
                  <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed">{m.body}</p>
                </div>
              </div>
            );
          })}
        </div>
        <form onSubmit={submit} className="flex items-end gap-2 border-t border-border/70 p-4">
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Mesajınızı yazın…"
            className="min-h-[46px] flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] outline-none focus:border-primary/40"
          />
          <Button type="submit" className="rounded-full" disabled={busy || !body.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
}