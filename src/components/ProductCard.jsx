import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice } from "../format.js";
import ProductVisual from "./ProductVisual.jsx";

export default function ProductCard({ product }) {
  const { addItem, openCart } = useCart();
  const [added, setAdded] = useState(false);
  const mrp = Number(product.mrp) || 0;
  const price = Number(product.price) || 0;
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true">
          <ProductVisual product={product} />
        </Link>
        <div className="product-card__badges">
          {off > 0 && <span className="badge badge--dark">Save {off}%</span>}
          {lowStock && <span className="badge badge--amber">Low stock</span>}
          {outOfStock && <span className="badge badge--muted">Sold out</span>}
        </div>
        <button
          className="product-card__quick"
          type="button"
          disabled={outOfStock}
          onClick={() => {
            addItem(product.id, 1);
            setAdded(true);
            openCart();
          }}
        >
          {outOfStock ? "Out of stock" : added ? (
            <>
              <Check size={15} /> Added
            </>
          ) : (
            "Add to cart"
          )}
        </button>
      </div>

      <div className="product-card__body">
        <span className="product-card__cat">{product.category}</span>
        <h3>
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>

        <div className="product-card__price">
          <strong>{formatPrice(price)}</strong>
          {mrp > price && <s>{formatPrice(mrp)}</s>}
          {off > 0 && <span>{off}% off</span>}
        </div>

        <p className="product-card__meta">
          {outOfStock
            ? "Currently unavailable"
            : lowStock
              ? `Only ${product.stock} left · clinic fitted`
              : "In stock · clinic fitted"}
        </p>
      </div>
    </article>
  );
}
