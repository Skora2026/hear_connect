import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORY_ORDER, styleFamily } from "../catalog.js";
import { useCart } from "../context/CartContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import usePageMeta from "../usePageMeta.js";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
];

// Hearing aids in this range run from roughly ₹45,000 to ₹6,00,000, so the bands follow
// device pricing rather than accessory pricing.
const PRICE_BANDS = [
  { value: "all", label: "All prices" },
  { value: "under-50000", label: "Under ₹50,000" },
  { value: "50000-100000", label: "₹50,000 – ₹1,00,000" },
  { value: "100000-200000", label: "₹1,00,000 – ₹2,00,000" },
  { value: "200000-plus", label: "₹2,00,000 and above" },
];

function inPriceBand(price, band) {
  if (band === "all") return true;
  // Products quoted at the fitting carry no price and belong in no band.
  if (!(price > 0)) return false;
  if (band === "under-50000") return price < 50000;
  if (band === "50000-100000") return price >= 50000 && price < 100000;
  if (band === "100000-200000") return price >= 100000 && price < 200000;
  if (band === "200000-plus") return price >= 200000;
  return true;
}

export default function Products() {
  usePageMeta(
    "Shop",
    "Hearing aids plus wireless microphones and TV streamers, fitted and programmed at Hear Connect Speech & Hearing Clinic."
  );

  const { products, loading, error } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sort, setSort] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setFiltersOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [filtersOpen]);

  const category = searchParams.get("category") || "All";
  const query = searchParams.get("q") || "";
  const band = searchParams.get("price") || "all";
  const inStockOnly = searchParams.get("stock") === "1";
  const brand = searchParams.get("brand") || "All";
  const style = searchParams.get("style") || "All";

  const categories = useMemo(() => {
    const unique = [...CATEGORY_ORDER];
    for (const product of products) {
      if (product.category && !unique.includes(product.category)) unique.push(product.category);
    }
    return ["All", ...unique];
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts = { All: products.length };
    for (const product of products) {
      if (product.category) counts[product.category] = (counts[product.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const brands = useMemo(() => {
    const unique = [];
    for (const product of products) {
      if (product.brand && !unique.includes(product.brand)) unique.push(product.brand);
    }
    return unique.sort();
  }, [products]);

  const styles = useMemo(() => {
    const found = new Set();
    for (const product of products) {
      const family = styleFamily(product.style);
      if (family) found.add(family);
    }
    return [...found].sort();
  }, [products]);

  // Price bands only make sense once at least one product carries a price.
  const hasPrices = useMemo(
    () => products.some((product) => Number(product.price) > 0),
    [products]
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (brand !== "All" && product.brand !== brand) return false;
      if (style !== "All" && styleFamily(product.style) !== style) return false;
      if (!inPriceBand(Number(product.price) || 0, band)) return false;
      if (inStockOnly && Number(product.stock) <= 0) return false;
      if (!needle) return true;
      return `${product.name} ${product.category} ${product.brand || ""} ${product.style || ""} ${
        product.description || ""
      }`
        .toLowerCase()
        .includes(needle);
    });

    if (sort === "price-asc") return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [band, brand, category, inStockOnly, products, query, sort, style]);

  const activeFilters = [
    category !== "All" && { key: "category", label: category },
    brand !== "All" && { key: "brand", label: brand },
    style !== "All" && { key: "style", label: style },
    query && { key: "q", label: `“${query}”` },
    band !== "all" && { key: "price", label: PRICE_BANDS.find((item) => item.value === band)?.label },
    inStockOnly && { key: "stock", label: "In stock" },
  ].filter(Boolean);

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "All" || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true });
    setSort("featured");
  }

  return (
    <>
      <section className="page-hero page-hero--shop">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Shop</span>
          </div>
          <span className="eyebrow">Shop all</span>
          <h1>Hearing care, chosen by our clinic.</h1>
          <p>
            Hearing aids in receiver-in-canal, behind-the-ear and custom styles, plus the wireless
            microphones and TV streamers that go with them. Models publish June 2026 starting MRPs,
            with exact technology levels confirmed against your audiogram at fitting.
          </p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="shop-cats">
            <div className="shop-cats__tabs" role="tablist" aria-label="Product categories">
              {categories.map((item) => {
                const count = categoryCounts[item] || 0;
                const active = item === category;
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={active ? "shop-cats__tab is-active" : "shop-cats__tab"}
                    onClick={() => setParam("category", item)}
                  >
                    <span>{item === "All" ? "All products" : item}</span>
                    {!loading && <small>{count}</small>}
                  </button>
                );
              })}
            </div>

            <Link className="text-link shop-cats__link" to="/hearing-aid-styles">
              Compare hearing aid styles <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="shop-layout">
            {filtersOpen && (
              <button
                className="shop-filters__overlay"
                type="button"
                aria-label="Close filters"
                onClick={() => setFiltersOpen(false)}
              />
            )}

            <aside
              className={filtersOpen ? "shop-filters is-open" : "shop-filters"}
              aria-label="Product filters"
            >
              <div className="shop-filters__panel">
                <div className="shop-filters__head">
                  <div>
                    <span className="eyebrow">Refine</span>
                    <h2>Filters</h2>
                  </div>
                  <div className="shop-filters__head-actions">
                    {activeFilters.length > 0 && (
                      <button className="shop-filters__reset" type="button" onClick={clearFilters}>
                        Reset
                      </button>
                    )}
                    <button
                      className="shop-filters__close"
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      aria-label="Close filters"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="filter-group">
                  <h3>Category</h3>
                  <div className="filter-options">
                    {categories.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={item === category ? "filter-option is-active" : "filter-option"}
                        onClick={() => setParam("category", item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                {brands.length > 1 && (
                  <div className="filter-group">
                    <h3>Brand</h3>
                    <div className="filter-options">
                      {["All", ...brands].map((item) => (
                        <button
                          key={item}
                          type="button"
                          className={item === brand ? "filter-option is-active" : "filter-option"}
                          onClick={() => setParam("brand", item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {styles.length > 1 && (
                  <div className="filter-group">
                    <h3>Style</h3>
                    <div className="filter-options">
                      {["All", ...styles].map((item) => (
                        <button
                          key={item}
                          type="button"
                          className={item === style ? "filter-option is-active" : "filter-option"}
                          onClick={() => setParam("style", item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasPrices && (
                  <div className="filter-group">
                    <h3>Price</h3>
                    <div className="filter-options">
                      {PRICE_BANDS.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={item.value === band ? "filter-option is-active" : "filter-option"}
                          onClick={() => setParam("price", item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasPrices && (
                  <div className="filter-group">
                    <h3>Availability</h3>
                    <label className="filter-check">
                      <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(event) => setParam("stock", event.target.checked ? "1" : "")}
                      />
                      <span>In stock only</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="shop-filters__guide">
                <span className="eyebrow eyebrow--light">Style guide</span>
                <strong>Not sure which shell fits best?</strong>
                <p>Compare RIC, behind-the-ear and custom in-ear styles side by side.</p>
                <Link to="/hearing-aid-styles" className="legal-nav__btn">
                  Hearing aid styles <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </aside>

            <div className="shop-results">
              <div className="shop-toolbar">
                <button
                  className="shop-filter-button"
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                >
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  Filters {activeFilters.length > 0 && <span>{activeFilters.length}</span>}
                </button>

                <label className="shop-search">
                  <Search size={16} strokeWidth={1.8} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setParam("q", event.target.value)}
                    placeholder="Search hearing aids, styles, accessories…"
                    aria-label="Search products"
                  />
                </label>

                <label className="shop-sort">
                  <span>Sort</span>
                  <select value={sort} onChange={(event) => setSort(event.target.value)}>
                    {SORTS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="shop-meta">
                <span className="shop-meta__count" aria-live="polite">
                  {loading
                    ? "Loading…"
                    : `${visible.length} ${visible.length === 1 ? "product" : "products"}`}
                </span>
                {activeFilters.length > 0 && (
                  <div className="active-filters">
                    {activeFilters.map((filter) => (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => setParam(filter.key, "")}
                      >
                        {filter.label} <X size={12} aria-hidden="true" />
                      </button>
                    ))}
                    <button
                      className="active-filters__clear"
                      type="button"
                      onClick={clearFilters}
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </div>

              {error && <p className="notice notice--error">{error}</p>}
              {loading && <p className="notice">Loading products…</p>}

              {!loading && !error && visible.length === 0 && (
                <div className="empty-state">
                  <span className="empty-state__icon" aria-hidden="true">
                    <PackageSearch size={24} strokeWidth={1.6} />
                  </span>
                  <h2>No products match these filters.</h2>
                  <p>Try a different search, category or price range. We are restocking regularly.</p>
                  <button className="button button--ghost" type="button" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              )}

              {!loading && !error && visible.length > 0 && (
                <div className="product-grid product-grid--listing">
                  {visible.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
