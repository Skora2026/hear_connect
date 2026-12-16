import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice } from "../format.js";
import { isOnRequest } from "../catalog.js";
import ProductVisual from "../components/ProductVisual.jsx";
import usePageMeta from "../usePageMeta.js";

export default function Cart() {
  usePageMeta(
    "Cart",
    "Review the items in your Hear Connect cart before paying by UPI QR code.",
    null,
    { noindex: true }
  );

  const { lines, count, subtotal, setQty, removeItem, loading, error, products, addItem, openCart } = useCart();

  const suggestions = products
    .filter(
      (product) =>
        product.category === "Accessories" &&
        product.stock > 0 &&
        !isOnRequest(product) &&
        !lines.some((line) => line.id === product.id)
    )
    .slice(0, 2);

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <p className="notice">Loading your cart…</p>
        </div>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="section">
        <div className="wrap empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <ShoppingBag size={24} strokeWidth={1.6} />
          </span>
          <span className="eyebrow">Cart</span>
          <h1>Your cart is empty.</h1>
          <p>
            Browse hearing aids and the accessories that go with them — or send us a message if you
            would like help choosing.
          </p>
          <div className="empty-state__actions">
            <Link className="button" to="/products">
              Visit the shop
            </Link>
            <Link className="button button--ghost" to="/contact">
              Talk to us
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-hero page-hero--shop">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Cart</span>
          </div>
          <span className="eyebrow">Cart</span>
          <h1>Review your items.</h1>
          <p>
            {count} {count === 1 ? "item" : "items"} ready for checkout. Fitting and programming for
            hearing aids are included.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap cart-layout">
          <div className="cart-items">
            {error && <p className="notice notice--error">{error}</p>}

            {lines.map((line) => (
              <article className="cart-item" key={line.id}>
                <Link className="cart-item__media" to={`/products/${line.product.slug}`} tabIndex={-1}>
                  <ProductVisual product={line.product} />
                </Link>

                <div className="cart-item__info">
                  <span className="product-card__cat">{line.product.category}</span>
                  <h2>
                    <Link to={`/products/${line.product.slug}`}>{line.product.name}</Link>
                  </h2>
                  <span className="cart-item__unit">{formatPrice(line.price)} each</span>
                  <span className="cart-item__stock">
                    {line.product.stock === 0 ? "Out of stock" : `${line.product.stock} available`}
                  </span>
                </div>

                <div className="qty-stepper" aria-label={`Quantity for ${line.product.name}`}>
                  <button
                    type="button"
                    onClick={() => setQty(line.id, line.qty - 1)}
                    disabled={line.qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{line.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(line.id, line.qty + 1)}
                    disabled={line.qty >= Math.min(line.product.stock, 20)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="cart-item__end">
                  <strong>{formatPrice(line.lineTotal)}</strong>
                  <button className="link-button link-button--danger" type="button" onClick={() => removeItem(line.id)}>
                    <Trash2 size={13} aria-hidden="true" /> Remove
                  </button>
                </div>
              </article>
            ))}

            <Link className="text-link" to="/products">
              ← Continue shopping
            </Link>

            {suggestions.length > 0 && (
              <div className="cart-suggestions">
                <div className="cart-suggestions__head">
                  <h2>Complete your setup</h2>
                  <span>Everyday care for your device</span>
                </div>
                {suggestions.map((product) => (
                  <div className="cart-suggestion" key={product.id}>
                    <Link to={`/products/${product.slug}`} tabIndex={-1}>
                      <ProductVisual product={product} className="cart-suggestion__art" />
                    </Link>
                    <div>
                      <Link to={`/products/${product.slug}`}>{product.name}</Link>
                      <span>{formatPrice(Number(product.price) || 0)}</span>
                    </div>
                    <button
                      className="button button--ghost button--sm"
                      type="button"
                      onClick={() => {
                        addItem(product.id, 1);
                        openCart();
                      }}
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="summary-card">
            <h2>Order summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Fitting &amp; programming</span>
              <span>Included</span>
            </div>
            <div className="summary-row">
              <span>Delivery (India only)</span>
              <span>Free (₹0) · Clinic or courier</span>
            </div>
            <div className="summary-row">
              <span>Taxes (GST)</span>
              <span>Included</span>
            </div>
            <div className="summary-row summary-row--total">
              <span>Total (INR)</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <p className="summary-note">
              Prices are in Indian Rupees (INR) inclusive of GST. Covered by our{" "}
              <Link to="/refund-policy">Cancellation &amp; Refund Policy</Link>.
            </p>
            <Link className="button button--block" to="/checkout">
              Proceed to checkout <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="text-link" to="/contact">
              Need help choosing? Talk to us <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <ul className="summary-trust">
              <li>No account needed</li>
              <li>Clinic-verified payments</li>
              <li>Fitting included</li>
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}
