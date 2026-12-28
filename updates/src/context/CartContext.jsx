import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import api, { apiError, toArray } from "../api";

const CART_KEY = "hc_cart";
const STALE_MS = 30000;
const CartContext = createContext(null);

function readStoredCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => ({ id: Number(entry?.id), qty: Number(entry?.qty) }))
      .filter((entry) => Number.isInteger(entry.id) && entry.id > 0 && Number.isInteger(entry.qty) && entry.qty > 0);
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const lastFetchedAt = useRef(0);
  const inFlight = useRef(null);

  const refreshProducts = useCallback(() => {
    if (inFlight.current) return inFlight.current;

    const promise = api
      .get("/products")
      .then(({ data }) => {
        const list = toArray(data);
        setProducts(list);
        if (list.length > 0) {
          const byId = new Map(list.map((product) => [product.id, product]));
          setItems((current) =>
            current
              .map((item) => {
                const product = byId.get(item.id);
                if (!product || product.stock < 1 || !(Number(product.price) > 0)) return null;
                return { ...item, qty: Math.min(item.qty, product.stock, 20) };
              })
              .filter(Boolean)
          );
        }
        setError(
          Array.isArray(data) || Array.isArray(data?.data)
            ? ""
            : "Could not load shop prices."
        );
        lastFetchedAt.current = Date.now();
      })
      .catch((requestError) => {
        setError(apiError(requestError, "Could not load shop prices."));
      })
      .finally(() => {
        setLoading(false);
        inFlight.current = null;
      });

    inFlight.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    refreshProducts();

    function handleFocus() {
      if (Date.now() - lastFetchedAt.current > STALE_MS) {
        refreshProducts();
      }
    }

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshProducts]);

  // Only ids and quantities are persisted — prices always come from the API.
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items.map(({ id, qty }) => ({ id, qty }))));
  }, [items]);

  const productById = useMemo(
    () => new Map((Array.isArray(products) ? products : []).map((product) => [product.id, product])),
    [products]
  );

  const lines = useMemo(() => {
    const result = [];
    for (const item of items) {
      const product = productById.get(item.id);
      if (!product) continue;
      const price = Number(product.price) || 0;
      const qty = Math.min(item.qty, Math.max(product.stock, 0));
      if (qty < 1 || price <= 0) continue;
      result.push({ ...item, qty, product, price, lineTotal: price * qty });
    }
    return result;
  }, [items, productById]);

  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

  function addItem(productId, quantity = 1) {
    const id = Number(productId);
    const product = productById.get(id);
    if (!product) refreshProducts();
    if (product && (product.stock < 1 || !(Number(product.price) > 0))) return;
    const requestedQty = Math.max(1, Number(quantity) || 1);
    setItems((current) => {
      const limit = product ? Math.min(product.stock, 20) : 20;
      const existing = current.find((item) => item.id === id);
      if (existing) {
        return current.map((item) =>
          item.id === id
            ? { ...item, qty: Math.min(item.qty + requestedQty, limit) }
            : item
        );
      }
      return [...current, { id, qty: Math.min(requestedQty, limit) }];
    });
  }

  function setQty(productId, quantity) {
    const product = productById.get(Number(productId));
    const limit = product ? Math.max(1, product.stock) : 99;
    const qty = Math.max(1, Math.min(Number(quantity) || 1, limit, 20));
    setItems((current) =>
      current.map((item) => (item.id === Number(productId) ? { ...item, qty } : item))
    );
  }

  function removeItem(productId) {
    setItems((current) => current.filter((item) => item.id !== Number(productId)));
  }

  function clear() {
    setItems([]);
  }

  const openCart = useCallback(() => setDrawerOpen(true), []);
  const closeCart = useCallback(() => setDrawerOpen(false), []);

  const value = {
    items,
    lines,
    products,
    loading,
    error,
    count,
    subtotal,
    addItem,
    setQty,
    removeItem,
    clear,
    refreshProducts,
    drawerOpen,
    openCart,
    closeCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
