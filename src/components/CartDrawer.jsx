import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice } from "../format.js";
import ProductVisual from "./ProductVisual.jsx";

export default function CartDrawer() {
  const { drawerOpen, closeCart, lines, count, subtotal, setQty, removeItem, loading } = useCart();
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!drawerOpen) return undefined;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") {
        closeCart();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, closeCart]);

  if (!drawerOpen) return null;

  return (
    <div className="cart-drawer" role="presentation">
      <button className="cart-drawer__overlay" type="button" aria-label="Close cart" onClick={closeCart} />
      <aside className="cart-drawer__panel" role="dialog" aria-modal="true" aria-label="Shopping cart" ref={panelRef}>
        <header className="cart-drawer__head">
          <div>
            <span className="eyebrow">Your cart</span>
            <h2>
              {count} {count === 1 ? "item" : "items"}
            </h2>
          </div>
          <button className="cart-drawer__close" type="button" onClick={closeCart} ref={closeRef} aria-label="Close cart">
            <X size={20} />
          </button>
        </header>

        {loading ? (
          <div className="cart-drawer__empty">
            <p>Loading your cart…</p>
          </div>
        ) : lines.length === 0 ? (
          <div className="cart-drawer__empty">
            <span className="cart-drawer__empty-icon" aria-hidden="true">
              <ShoppingBag size={26} strokeWidth={1.5} />
            </span>
            <h3>Your cart is empty.</h3>
            <p>Browse hearing aids, accessories and therapy tools selected by our clinic team.</p>
            <Link className="button button--block" to="/products" onClick={closeCart}>
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {lines.map((line) => (
                <article className="cart-drawer__item" key={line.id}>
                  <Link to={`/products/${line.product.slug}`} onClick={closeCart} tabIndex={-1}>
                    <ProductVisual product={line.product} className="cart-drawer__art" />
                  </Link>
                  <div className="cart-drawer__info">
                    <span className="cart-drawer__category">{line.product.category}</span>
                    <h3>
                      <Link to={`/products/${line.product.slug}`} onClick={closeCart}>
                        {line.product.name}
                      </Link>
                    </h3>
                    <span className="cart-drawer__price">{formatPrice(line.price)}</span>
                    <div className="cart-drawer__controls">
                      <div className="qty-stepper qty-stepper--sm" aria-label={`Quantity for ${line.product.name}`}>
                        <button
                          type="button"
                          onClick={() => setQty(line.id, line.qty - 1)}
                          disabled={line.qty <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{line.qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(line.id, line.qty + 1)}
                          disabled={line.qty >= Math.min(line.product.stock, 20)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button className="link-button link-button--danger" type="button" onClick={() => removeItem(line.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-drawer__total">{formatPrice(line.lineTotal)}</strong>
                </article>
              ))}
            </div>

            <footer className="cart-drawer__foot">
              <div className="cart-drawer__row">
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <p className="cart-drawer__note">Fitting and programming for hearing aids are included.</p>
              <Link className="button button--block" to="/checkout" onClick={closeCart}>
                Checkout · {formatPrice(subtotal)}
              </Link>
              <Link className="cart-drawer__link" to="/cart" onClick={closeCart}>
                View full cart
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
