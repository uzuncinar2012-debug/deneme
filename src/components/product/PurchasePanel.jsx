import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, FlaskConical, Loader2, MessageCircle, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/useCart";
import { createSampleRequest } from "@/lib/sample-fns";
import { startConversation } from "@/lib/message-fns";
import { money } from "@/lib/format";
import { toast } from "sonner";

export default function PurchasePanel({ product, store }) {
  const { isAuthenticated, user, navigateToLogin } = useAuth();
  const { add } = useCart();
  const [qty, setQty] = useState(product.min_order_meters || 1);
  const [added, setAdded] = useState(false);

  const [sampleOpen, setSampleOpen] = useState(false);
  const [msgOpen, setMsgOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sampleForm, setSampleForm] = useState({
    quantity_meters: 1,
    note: "",
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    address: "",
  });
  const [message, setMessage] = useState("");

  const sendSample = useServerFn(createSampleRequest);
  const sendMessageFn = useServerFn(startConversation);

  const requireAuth = () => {
    if (!isAuthenticated) {
      navigateToLogin();
      return false;
    }
    return true;
  };

  const addToCart = () => {
    if (!requireAuth()) return;
    add({
      product_id: product.id,
      store_id: product.store_id,
      seller_id: product.created_by_id,
      seller_name: product.seller_name,
      seller_type: product.seller_type,
      name: product.name,
      category: product.category,
      color: product.color,
      gsm: product.gsm,
      width_cm: product.width_cm,
      image_url: product.image_url,
      price: product.price_per_meter,
      qty: Math.max(qty, product.min_order_meters || 1),
      min_qty: product.min_order_meters || 1,
      stock: product.quantity_meters,
    });
    setAdded(true);
    toast.success("Sepete eklendi");
    setTimeout(() => setAdded(false), 2000);
  };

  const submitSample = async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setBusy(true);
    try {
      await sendSample({ data: { product_id: product.id, ...sampleForm, quantity_meters: Number(sampleForm.quantity_meters) } });
      toast.success("Numune talebiniz satıcıya iletildi");
      setSampleOpen(false);
    } catch (error) {
      toast.error(error?.message || "Talep oluşturulamadı");
    } finally {
      setBusy(false);
    }
  };

  const submitMessage = async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const res = await sendMessageFn({
        data: {
          store_id: store?.id || product.store_id,
          product_id: product.id,
          product_name: product.name,
          subject: `${product.name} hakkında`,
          message,
        },
      });
      toast.success("Mesajınız gönderildi");
      setMsgOpen(false);
      setMessage("");
      if (res?.id) window.location.assign(`/mesajlar/${res.id}`);
    } catch (error) {
      toast.error(error?.message || "Mesaj gönderilemedi");
    } finally {
      setBusy(false);
    }
  };

  const disabled = product.status !== "active" || product.quantity_meters <= 0;
  const total = Number(qty) * product.price_per_meter;

  return (
    <div className="rounded-[22px] border border-border/70 bg-card p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display text-[26px] leading-none text-primary">{money(product.price_per_meter)}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">metre başına · KDV hariç</p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1 text-[11.5px] text-secondary-foreground">
          {product.quantity_meters > 0 ? `${product.quantity_meters} m stok` : "Stokta yok"}
        </span>
      </div>

      <div className="mt-5">
        <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Metre</label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            type="number"
            min={product.min_order_meters || 1}
            max={product.quantity_meters}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary/40"
          />
          <span className="whitespace-nowrap text-[12px] text-muted-foreground">min. {product.min_order_meters} m</span>
        </div>
        <p className="mt-2 text-[12px] text-muted-foreground">
          Toplam: <span className="font-medium text-foreground">{money(total)}</span>
        </p>
      </div>

      <Button className="mt-4 w-full rounded-full" size="lg" onClick={addToCart} disabled={disabled}>
        {added ? <Check className="mr-2 h-4 w-4" /> : <ShoppingBag className="mr-2 h-4 w-4" />}
        {disabled ? "Satışta değil" : added ? "Sepete eklendi" : "Sepete ekle"}
      </Button>

      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-full" disabled={!product.sample_available}>
              <FlaskConical className="mr-1.5 h-4 w-4" /> Numune
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">Numune talep et</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitSample} className="space-y-3">
              <p className="text-[12.5px] text-muted-foreground">
                Satıcı talebinizi onayladıktan sonra numune ve kargo ücreti görüntülenir.
                {store?.sample_free ? " Bu mağaza numuneyi ücretsiz gönderiyor." : ""}
              </p>
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Numune metresi</label>
                <input
                  type="number"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={sampleForm.quantity_meters}
                  onChange={(e) => setSampleForm({ ...sampleForm, quantity_meters: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
                />
              </div>
              {["full_name", "phone", "city", "address"].map((field) => (
                <div key={field}>
                  <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    {{ full_name: "Ad Soyad", phone: "Telefon", city: "Şehir", address: "Adres" }[field]}
                  </label>
                  <input
                    required={field !== "city"}
                    value={sampleForm[field]}
                    onChange={(e) => setSampleForm({ ...sampleForm, [field]: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Not</label>
                <textarea
                  rows={2}
                  value={sampleForm.note}
                  onChange={(e) => setSampleForm({ ...sampleForm, note: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
                />
              </div>
              <Button type="submit" className="w-full rounded-full" disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Talebi gönder
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={msgOpen} onOpenChange={setMsgOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-full">
              <MessageCircle className="mr-1.5 h-4 w-4" /> Mesaj
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display">Satıcıya mesaj</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitMessage} className="space-y-3">
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Kumaş hakkında sorunuz…"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
              />
              <Button type="submit" className="w-full rounded-full" disabled={busy || !message.trim()}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Gönder
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {store && (
        <Link
          to="/magaza/$storeId"
          params={{ storeId: store.id }}
          className="mt-5 flex items-center gap-3 rounded-2xl bg-secondary/40 p-3 transition-colors hover:bg-secondary/70"
        >
          <div className="grid h-10 w-10 place-items-center rounded-full bg-card font-display text-sm text-primary">
            {store.name?.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{store.name}</p>
            <p className="text-[11px] text-muted-foreground">{store.city} · mağazayı gör</p>
          </div>
        </Link>
      )}
    </div>
  );
}