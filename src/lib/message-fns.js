import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getSettings, isPremium, notify } from "@/lib/platform.server";

export const startConversation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      store_id: z.string(),
      product_id: z.string().optional(),
      product_name: z.string().max(160).optional(),
      subject: z.string().max(160).optional(),
      message: z.string().min(1).max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const store = await db.asServiceRole.entities.Store.get(data.store_id);
    if (!store) throw new Error("Mağaza bulunamadı.");
    if (store.created_by_id === user.id) throw new Error("Kendi mağazanıza mesaj gönderemezsiniz.");

    const settings = await getSettings(db);
    const fresh = await db.asServiceRole.entities.User.get(user.id).catch(() => user);
    if (!isPremium(fresh)) {
      const existing = await db.entities.Conversation.filter({ buyer_id: user.id }, { limit: 20 });
      if ((existing.items || []).length >= 10) {
        throw new Error("Ücretsiz planda en fazla 10 sohbet açabilirsiniz. Premium ile sınırsız mesajlaşın.");
      }
    }
    void settings;

    const existing = await db.entities.Conversation.filter(
      { buyer_id: user.id, store_id: store.id, product_id: data.product_id || "" },
      { limit: 1 },
    );
    let conversation = existing.items?.[0];
    if (!conversation) {
      conversation = await db.asServiceRole.entities.Conversation.create({
        participants: [user.id, store.created_by_id],
        buyer_id: user.id,
        seller_id: store.created_by_id,
        store_id: store.id,
        store_name: store.name,
        buyer_name: user.full_name || user.email,
        product_id: data.product_id || "",
        product_name: data.product_name || "",
        subject: data.subject || "Ürün hakkında",
        last_message: data.message.slice(0, 120),
        last_message_at: new Date().toISOString(),
      });
    }

    await db.asServiceRole.entities.Message.create({
      conversation_id: conversation.id,
      participants: conversation.participants,
      sender_id: user.id,
      sender_name: user.full_name || user.email,
      body: data.message,
      read: false,
    });
    await db.asServiceRole.entities.Conversation.update(conversation.id, {
      last_message: data.message.slice(0, 120),
      last_message_at: new Date().toISOString(),
    });
    await notify(db, {
      user_id: store.created_by_id,
      title: "Yeni mesaj",
      body: `${user.full_name || user.email}: ${data.message.slice(0, 90)}`,
      type: "mesaj",
      link: `/mesajlar/${conversation.id}`,
    });
    return { id: conversation.id };
  });

export const listConversations = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const page = await db.entities.Conversation.filter({ participants: context.user.id }, { limit: 60, sort: "-last_message_at" });
    return { items: page.items || [] };
  });

export const getConversation = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const conversation = await db.entities.Conversation.get(data.id);
    const messages = await db.entities.Message.filter({ conversation_id: data.id }, { limit: 200, sort: "created_date" });
    return { conversation, messages: messages.items || [] };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ conversation_id: z.string(), body: z.string().min(1).max(2000) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const user = context.user;
    const conversation = await db.entities.Conversation.get(data.conversation_id);
    if (!(conversation.participants || []).includes(user.id)) throw new Error("Bu sohbete erişiminiz yok.");
    await db.asServiceRole.entities.Message.create({
      conversation_id: conversation.id,
      participants: conversation.participants,
      sender_id: user.id,
      sender_name: user.full_name || user.email,
      body: data.body,
      read: false,
    });
    await db.asServiceRole.entities.Conversation.update(conversation.id, {
      last_message: data.body.slice(0, 120),
      last_message_at: new Date().toISOString(),
    });
    const other = (conversation.participants || []).find((id) => id !== user.id);
    await notify(db, {
      user_id: other,
      title: "Yeni mesaj",
      body: `${user.full_name || user.email}: ${data.body.slice(0, 90)}`,
      type: "mesaj",
      link: `/mesajlar/${conversation.id}`,
    });
    return { ok: true };
  });

export const markConversationRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    await db.entities.Message.updateMany(
      { conversation_id: data.id, sender_id: { $ne: context.user.id }, read: false },
      { $set: { read: true } },
    );
    return { ok: true };
  });