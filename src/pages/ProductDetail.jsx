import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  HeartHandshake,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import api, { apiError, mediaUrl, sizedMedia } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice, telHref } from "../format.js";
import { isOnRequest, indicativePriceLabel, SPEC_ROWS } from "../catalog.js";
import ProductCard from "../components/ProductCard.jsx";
import ProductVisual, { hasRealImage } from "../components/ProductVisual.jsx";
import usePageMeta from "../usePageMeta.js";

const BOX_BY_CATEGORY = {
  "Hearing Aids": [
    "Hearing aids (a pair unless you order otherwise)",
    "Charging case or a pack of batteries, depending on the model",
    "Domes, receivers and the cleaning tool",
    "Manufacturer user guide",
  ],
  Accessories: ["Product", "Charging dock and cable where supplied", "Quick start guide"],
};

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings, openConsultation } = useSite();
  const { addItem, openCart, products } = useCart();

  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [qty, setQty] = useState(1);

  const related = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(
      (item) => item.id !== product.id && item.category === product.category
    );
    const others = products.filter(
      (item) => item.id !== product.id && item.category !== product.category
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [product, products]);

  usePageMeta(
    product ? product.name : "Product",
    product
      ? String(product.description || "").replace(/\s+/g, " ").slice(0, 155) ||
          `${product.name} from Hear Connect Speech & Hearing Clinic.`
      : "Product details from Hear Connect Speech & Hearing Clinic.",
    product && hasRealImage(product) ? mediaUrl(product.image) : null,
    { noindex: !loading && !product }
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setProduct(null);
    setActiveImage(0);
    setAdded(false);
    setQty(1);

    api
      .get(`/products/${slug}`)
      .then(({ data }) => {
        if (!cancelled) setProduct(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this product."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return undefined;
    const priced = Number(product.price) > 0;
    const payload = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description || product.name,
      sku: String(product.id),
      category: product.category,
      brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
      image: hasRealImage(product) ? mediaUrl(product.image) : `${window.location.origin}/og-hero.jpg`,
      // Devices are quoted at the fitting, so there is no price to publish for them.
      offers: priced
        ? {
            "@type": "Offer",
            priceCurrency: "INR",
            price: Number(product.price),
            availability:
              product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          }
        : undefined,
    };
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
    return () => script.remove();
  }, [product]);

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <p className="notice">Loading product…</p>
        </div>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="section">
        <div className="wrap empty-state">
          <h1>We could not find that product.</h1>
          <p>{error || "It may have been removed from the shop."}</p>
          <Link className="button" to="/products">
            Back to the shop
          </Link>
        </div>
      </section>
    );
  }

  const images = product.images?.length ? product.images : [];
  const main = images[activeImage] || images[0];
  const useRealGallery = hasRealImage(product) || images.some((image) => !String(image).includes("placehold.co"));
  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || 0;
  const onRequest = isOnRequest(product);
  const off = !onRequest && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const outOfStock = !onRequest && product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const paragraphs = String(product.description || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const boxItems = BOX_BY_CATEGORY[product.category] || ["Product", "Care guide"];

  function addAndOpen() {
    addItem(product.id, qty);
    setAdded(true);
    openCart();
  }

  function buyNow() {
    addItem(product.id, qty);
    navigate("/checkout");
  }

  return (
    <>
      <div className="wrap breadcrumbs">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/products">Shop</Link>
        <span aria-hidden="true">/</span>
        <span>{product.name}</span>
      </div>

      <section className="section section--flush">
        <div className="wrap product-detail">
          <div className="gallery">
            <div className="gallery__main">
              {useRealGallery && main ? (
                <img src={mediaUrl(main)} alt={product.name} width={1400} height={1400} />
              ) : (
                <ProductVisual product={product} loading="eager" />
              )}
            </div>
            {useRealGallery && images.length > 1 && (
              <div className="gallery__thumbs">
                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    className={index === activeImage ? "gallery__thumb is-active" : "gallery__thumb"}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show image ${index + 1}`}
                  >
                    <img src={sizedMedia(image, 160)} alt="" loading="lazy" width={160} height={160} />
                  </button>
                ))}
              </div>
            )}
            <div className="gallery__support">
              <div>
                <ShieldCheck size={19} aria-hidden="true" />
                <span>
                  <strong>Clinic fitted</strong>
                  Programmed to your audiogram
                </span>
              </div>
              <div>
                <HeartHandshake size={19} aria-hidden="true" />
                <span>
                  <strong>Aftercare included</strong>
                  Reviews, cleaning and repairs
                </span>
              </div>
            </div>
          </div>

          <div className="product-info">
            <div className="product-info__top">
              <span className="eyebrow">{product.category}</span>
              <span className={outOfStock ? "stock-pill stock-pill--out" : "stock-pill"}>
                {onRequest
                  ? "Quoted at fitting"
                  : outOfStock
                    ? "Out of stock"
                    : lowStock
                      ? `Only ${product.stock} left`
                      : "In stock"}
              </span>
            </div>

            <h1>{product.name}</h1>

            {onRequest ? (
              <div className="product-info__price">
                <strong>{indicativePriceLabel(product)}</strong>
              </div>
            ) : (
              <div className="product-info__price">
                <strong>{formatPrice(price)}</strong>
                {mrp > price && <s>{formatPrice(mrp)}</s>}
                {off > 0 && <span className="product-info__off">{off}% off</span>}
              </div>
            )}
            <p className="product-info__tax">
              {onRequest
                ? "Billed in Indian Rupees (INR), inclusive of applicable taxes. Exact technology tier & final quote confirmed in writing at fitting."
                : product.category === "Hearing Aids"
                  ? "Starting MRP in INR per unit, inclusive of taxes. Exact technology level is matched to your audiogram."
                  : "MRP in INR per unit, inclusive of all taxes."}
            </p>

            {paragraphs.length > 0 && (
              <div className="product-info__body">
                {paragraphs.slice(0, 2).map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            )}

            <div className="buy-box">
              {!onRequest && (
              <div className="buy-box__qty">
                <span>Quantity</span>
                <div className="qty-stepper" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.max(1, value - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} />
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((value) => Math.min(Math.min(product.stock, 20), value + 1))}
                    disabled={outOfStock || qty >= Math.min(product.stock, 20)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
              )}

              <div className="buy-box__actions">
                {onRequest ? (
                  <button
                    className="button button--block"
                    type="button"
                    onClick={() =>
                      openConsultation({
                        service: "Hearing aid fitting & repair",
                        note: `Interested in a fitting for ${product.name}.`,
                      })
                    }
                  >
                    Book a fitting <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    <button className="button button--block" type="button" disabled={outOfStock} onClick={addAndOpen}>
                      <ShoppingBag size={17} aria-hidden="true" />
                      {outOfStock ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
                    </button>
                    <button className="button button--ghost button--block" type="button" disabled={outOfStock} onClick={buyNow}>
                      Buy now
                    </button>
                  </>
                )}
              </div>

              {settings.phone && (
                <a className="buy-box__call" href={telHref(settings.phone)}>
                  Questions? Call {settings.phone}
                </a>
              )}
            </div>

            <p className="product-info__tax">
              Fitted and programmed at our Greater Noida West clinic.
            </p>

            {added && (
              <p className="notice notice--success">
                Added to your cart.{" "}
                <Link className="text-link" to="/cart">
                  View cart <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
            )}

            <ul className="product-info__perks">
              <li>
                <Truck size={17} aria-hidden="true" />
                <span>
                  <strong>Clinic pickup or local delivery</strong>
                  Ready in 1–2 working days after fitting
                </span>
              </li>
              <li>
                <ShieldCheck size={17} aria-hidden="true" />
                <span>
                  <strong>Manufacturer warranty</strong>
                  Plus in-clinic servicing
                </span>
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                <span>
                  <strong>Flex:trial on selected models</strong>
                  Wear it in your own life for 7 to 14 days first
                </span>
              </li>
            </ul>

            <div className="product-accordions">
              <details open>
                <summary>
                  What&apos;s in the box <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <ul>
                  {boxItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
              <details>
                <summary>
                  Fitting &amp; specifications <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <dl>
                  {SPEC_ROWS.filter((row) => product[row.key]).map((row) => (
                    <div key={row.key}>
                      <dt>{row.label}</dt>
                      <dd>{product[row.key]}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>Fitting</dt>
                    <dd>Programmed in clinic after your hearing assessment</dd>
                  </div>
                  <div>
                    <dt>Warranty</dt>
                    <dd>Manufacturer warranty plus in-clinic servicing</dd>
                  </div>
                  <div>
                    <dt>Collection</dt>
                    <dd>Collect from the clinic, or ask us about local delivery</dd>
                  </div>
                </dl>
                {product.features && <p className="product-info__features">{product.features}</p>}
              </details>
              <details>
                <summary>
                  Warranty &amp; returns <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <p>
                  Selected models carry a 7 to 14 day Flex:trial, and every hearing aid has
                  its manufacturer warranty. Ask us to explain the trial, warranty and return terms
                  for the exact model before you buy.
                </p>
                <Link className="text-link" to="/shipping-returns">
                  Read the full policy <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </details>
            </div>
          </div>
        </div>
      </section>

      {!onRequest && (
        <div className="sticky-buy" aria-label="Quick purchase">
          <div>
            <strong>{formatPrice(price)}</strong>
            <span>{product.name}</span>
          </div>
          <button className="button button--sm" type="button" disabled={outOfStock} onClick={addAndOpen}>
            {outOfStock ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      )}

      {related.length > 0 && (
        <section className="section section--ink">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">More from the clinic</span>
                <h2>You may also want to look at these.</h2>
              </div>
              <Link className="text-link" to="/products">
                All products <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
