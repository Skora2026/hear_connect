import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Check, Heart, ShoppingCart } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useSite } from "../context/SiteContext.jsx";
import { formatPrice } from "../format.js";
import { isOnRequest, indicativePriceLabel } from "../catalog.js";
import ProductVisual from "./ProductVisual.jsx";

const SAVED_KEY = "hc_saved_products";

function readSavedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

function toggleSavedId(id) {
  const saved = readSavedIds();
  const key = String(id);
  const next = !saved.has(key);
  if (next) saved.add(key);
  else saved.delete(key);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
  } catch {
    // Storage can be blocked in private windows; local component state still reflects the click.
  }
  return next;
}

function resolveBadge(product, onRequest, off, outOfStock, lowStock) {
  if (outOfStock) return { label: "Sold out", tone: "muted" };
  if (off > 0) return { label: `Save ${off}%`, tone: "sale" };
  if (lowStock) return { label: "Low stock", tone: "amber" };
  if (!onRequest && product.badge) return { label: product.badge, tone: "sale" };
  return null;
}

function resolveTags(product) {
  const tags = [];
  if (product.category) tags.push(product.category);
  if (product.brand && product.brand !== product.category) tags.push(product.brand);
  return tags;
}

export function ProductCardBadge({ badge }) {
  if (!badge) return null;
  return (
    <div className="product-card__badges">
      <span className={`badge badge--${badge.tone || "sale"}`}>{badge.label}</span>
    </div>
  );
}

export function ProductCardTags({ tags }) {
  if (!tags?.length) return null;
  return (
    <div className="product-card__tags">
      {tags.map((tag) => (
        <span className="product-card__tag" key={tag}>
          {tag}
        </span>
      ))}
    </div>
  );
}

export function ProductCardPrice({ product, price, mrp, onRequest }) {
  if (onRequest) {
    return (
      <div className="product-card__price">
        <strong className="product-card__price-request">{indicativePriceLabel(product)}</strong>
      </div>
    );
  }
  return (
    <div className="product-card__price">
      <strong>{formatPrice(price)}</strong>
      {mrp > price && <s>{formatPrice(mrp)}</s>}
    </div>
  );
}

export function ProductCardActions({ product, onRequest, outOfStock }) {
  const { addItem, openCart } = useCart();
  const { openConsultation } = useSite();
  const [added, setAdded] = useState(false);
  const [saved, setSaved] = useState(() => readSavedIds().has(String(product.id)));

  function handleSave() {
    setSaved(toggleSavedId(product.id));
  }

  function handleAdd() {
    addItem(product.id, 1);
    setAdded(true);
    openCart();
  }

  return (
    <div className="product-card__actions">
      <button
        type="button"
        className={saved ? "product-card__icon-btn is-saved" : "product-card__icon-btn"}
        aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
        aria-pressed={saved}
        title={saved ? "Saved" : "Save"}
        onClick={handleSave}
      >
        <Heart size={18} strokeWidth={1.75} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      </button>

      {onRequest ? (
        <button
          type="button"
          className="product-card__icon-btn"
          aria-label={`Book a fitting for ${product.name}`}
          title="Book a fitting"
          onClick={() =>
            openConsultation({
              service: "Hearing aid fitting & repair",
              note: `Interested in a fitting for ${product.name}.`,
            })
          }
        >
          <CalendarCheck size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          className={added ? "product-card__icon-btn is-added" : "product-card__icon-btn"}
          disabled={outOfStock}
          aria-label={outOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
          title={outOfStock ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
          onClick={handleAdd}
        >
          {added ? (
            <Check size={18} strokeWidth={2} aria-hidden="true" />
          ) : (
            <ShoppingCart size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}

export default function ProductCard({ product, badge, tags }) {
  const mrp = Number(product.mrp) || 0;
  const price = Number(product.price) || 0;
  const onRequest = isOnRequest(product);
  const off = !onRequest && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const outOfStock = !onRequest && product.stock === 0;
  const lowStock = !onRequest && product.stock > 0 && product.stock <= 5;

  const resolvedBadge = badge !== undefined ? badge : resolveBadge(product, onRequest, off, outOfStock, lowStock);
  const resolvedTags = tags !== undefined ? tags : resolveTags(product);

  return (
    <article className="product-card">
      <ProductCardBadge badge={resolvedBadge} />

      <Link className="product-card__media" to={`/products/${product.slug}`} aria-label={product.name}>
        <ProductVisual product={product} />
      </Link>

      <div className="product-card__body">
        <h3 className="product-card__title">
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <ProductCardTags tags={resolvedTags} />
      </div>

      <div className="product-card__footer">
        <ProductCardPrice product={product} price={price} mrp={mrp} onRequest={onRequest} />
        <ProductCardActions product={product} onRequest={onRequest} outOfStock={outOfStock} />
      </div>
    </article>
  );
}
