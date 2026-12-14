import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY = "kumas_cart_v1";
const CartContext = createContext(null);

const read = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(read());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback((item) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === item.product_id);
      if (existing) {
        const nextQty = Math.min(existing.qty + item.qty, item.stock);
        return prev.map((i) => (i.product_id === item.product_id ? { ...i, ...item, qty: nextQty } : i));
      }
      return [...prev, item];
    });
  }, []);

  const setQty = useCallback((productId, qty) => {
    setItems((prev) =>
      prev.map((i) => (i.product_id === productId ? { ...i, qty: Math.min(Math.max(qty, i.min_qty || 1), i.stock) } : i)),
    );
  }, []);

  const remove = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.length;
    const total = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.qty || 0), 0);
    const meters = items.reduce((sum, i) => sum + Number(i.qty || 0), 0);
    return { items, count, total, meters, add, setQty, remove, clear, ready };
  }, [items, add, setQty, remove, clear, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart bir CartProvider içinde kullanılmalı");
  return ctx;
}