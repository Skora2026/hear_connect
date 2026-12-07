import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORY_ORDER } from "../catalog.js";
import { useCart } from "../context/CartContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import usePageMeta from "../usePageMeta.js";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
];

const PRICE_BANDS = [
  { value: "all", label: "All prices" },
  { value: "under-1000", label: "Under ₹1,000" },
  { value: "1000-5000", label: "₹1,000 – ₹5,000" },
  { value: "5000-15000", label: "₹5,000 – ₹15,000" },
  { value: "15000-plus", label: "₹15,000 and above" },
];

function inPriceBand(price, band) {
  if (band === "under-1000") return price < 1000;
  if (band === "1000-5000") return price >= 1000 && price < 5000;
  if (band === "5000-15000") return price >= 5000 && price < 15000;
  if (band === "15000-plus") return price >= 15000;
  return true;
}

export default function Products() {
  usePageMeta(
    "Shop",
    "Hearing aids, speech therapy practice kits and ear-care accessories from Hear Connect, with clinic fitting and aftercare included."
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

  const categories = useMemo(() => {
    const unique = [...CATEGORY_ORDER];
    for (const product of products) {
      if (product.category && !unique.includes(product.category)) unique.push(product.category);
    }
    return ["All", ...unique];
  }, [products]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (!inPriceBand(Number(product.price) || 0, band)) return false;
      if (inStockOnly && Number(product.stock) <= 0) return false;
      if (!needle) return true;
      return `${product.name} ${product.category} ${product.description || ""}`
        .toLowerCase()
        .includes(needle);
    });

    if (sort === "price-asc") return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [band, category, inStockOnly, products, query, sort]);

  const activeFilters = [
    category !== "All" && { key: "category", label: category },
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
            A focused range of hearing aids, accessories and therapy tools — everything here is used
            in the clinic. Every hearing aid includes fitting and programming.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap shop-layout">
          {filtersOpen && (
            <button
              className="shop-filters__overlay"
              type="button"
              aria-label="Close filters"
              onClick={() => setFiltersOpen(false)}
            />
          )}
          <aside className={filtersOpen ? "shop-filters is-open" : "shop-filters"} aria-label="Product filters">
            <div className="shop-filters__head">
              <h2>Filters</h2>
              <button className="shop-filters__close" type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <X size={18} />
              </button>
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

            <button className="button button--ghost button--block button--sm" type="button" onClick={clearFilters}>
              Clear all filters
            </button>
          </aside>

          <div className="shop-results">
            <div className="shop-toolbar">
              <button className="shop-filter-button" type="button" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal size={16} aria-hidden="true" />
                Filters {activeFilters.length > 0 && <span>{activeFilters.length}</span>}
              </button>

              <label className="shop-search">
                <Search size={16} strokeWidth={1.8} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setParam("q", event.target.value)}
                  placeholder="Search the shop"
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
              <span aria-live="polite">
                {loading ? "Loading…" : `${visible.length} ${visible.length === 1 ? "product" : "products"}`}
              </span>
              {activeFilters.length > 0 && (
                <div className="active-filters">
                  {activeFilters.map((filter) => (
                    <button key={filter.key} type="button" onClick={() => setParam(filter.key, "")}>
                      {filter.label} <X size={12} aria-hidden="true" />
                    </button>
                  ))}
                  <button className="active-filters__clear" type="button" onClick={clearFilters}>
                    Clear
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

            <div className="shop-help">
              <div>
                <span className="eyebrow">Need help choosing?</span>
                <h2>Hearing aids should be matched to your audiogram, not picked from a page.</h2>
                <p>Book a fitting first — we trial devices before you decide.</p>
              </div>
              <Link className="button" to="/contact">
                Book a fitting <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
