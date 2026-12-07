import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { categoryHref } from "../catalog.js";
import { telHref } from "../format.js";
import BrandMark from "./BrandMark.jsx";

const SHOP_LINKS = [
  { label: "Shop all", to: "/products", category: null },
  { label: "Hearing aids", to: categoryHref("Hearing Aids"), category: "Hearing Aids" },
  { label: "Accessories", to: categoryHref("Accessories"), category: "Accessories" },
  { label: "Speech therapy", to: categoryHref("Speech Therapy"), category: "Speech Therapy" },
];

const CLINIC_LINKS = [
  { label: "About the clinic", to: "/about" },
  { label: "Our services", to: "/services" },
  { label: "Book a hearing test", to: "/contact" },
];

export default function Navbar() {
  const { settings } = useSite();
  const { count, openCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [clinicOpen, setClinicOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuButtonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    setOpen(false);
    setClinicOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return undefined;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const focusable = panel?.querySelectorAll(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.[0]?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !focusable?.length) return;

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
  }, [open]);

  const activeCategory = searchParams.get("category") || null;
  const isProducts = location.pathname.startsWith("/products");

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/products?q=${encodeURIComponent(value)}` : "/products");
    setOpen(false);
  }

  return (
    <header className={open ? "site-header is-menu-open" : "site-header"}>
      <div className="wrap header__inner">
        <button
          ref={menuButtonRef}
          className="header__menu-button"
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>

        <Link className="brand" to="/" aria-label="Hear Connect home">
          <BrandMark className="brand__logo" />
          <span className="brand__text">
            <strong>Hear Connect</strong>
            <small>Speech &amp; Hearing</small>
          </span>
        </Link>

        <nav className="header__nav" aria-label="Main">
          {SHOP_LINKS.map((link) => {
            const active = link.category
              ? isProducts && activeCategory === link.category
              : isProducts && !activeCategory && !searchParams.get("q");
            return (
              <Link
                key={link.label}
                to={link.to}
                className={active ? "header__link is-active" : "header__link"}
              >
                {link.label}
              </Link>
            );
          })}

          <div
            className={clinicOpen ? "header__dropdown is-open" : "header__dropdown"}
            onMouseEnter={() => setClinicOpen(true)}
            onMouseLeave={() => setClinicOpen(false)}
          >
            <button
              type="button"
              className={location.pathname === "/about" || location.pathname === "/services" || location.pathname === "/contact" ? "header__link is-active" : "header__link"}
              aria-expanded={clinicOpen}
              onClick={() => setClinicOpen((value) => !value)}
            >
              Clinic <ChevronDown size={14} aria-hidden="true" />
            </button>
            <div className="header__dropdown-panel">
              {CLINIC_LINKS.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </nav>

        <div className="header__actions">
          <form className="header__search" role="search" onSubmit={submitSearch}>
            <Search size={16} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the shop"
              aria-label="Search products"
            />
          </form>

          {settings.phone && (
            <a className="header__phone" href={telHref(settings.phone)} aria-label={`Call ${settings.phone}`}>
              {settings.phone}
            </a>
          )}

          <Link className="button button--sm header__book" to="/contact">
            Book a test
          </Link>

          <button className="header__cart" type="button" onClick={openCart} aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}>
            <ShoppingBag size={19} strokeWidth={1.7} />
            {count > 0 && <span className="header__cart-count">{count}</span>}
          </button>
        </div>
      </div>

      <div className={open ? "mobile-nav is-open" : "mobile-nav"} ref={panelRef}>
        <div className="wrap mobile-nav__inner">
          <form className="mobile-nav__search" role="search" onSubmit={submitSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search hearing aids, accessories…"
              aria-label="Search products"
            />
          </form>

          <div className="mobile-nav__group">
            <span className="mobile-nav__label">Shop</span>
            {SHOP_LINKS.map((link) => (
              <Link key={link.label} to={link.to}>
                {link.label}
              </Link>
            ))}
          </div>

          <div className="mobile-nav__group">
            <span className="mobile-nav__label">Clinic</span>
            {CLINIC_LINKS.map((link) => (
              <Link key={link.to} to={link.to}>
                {link.label}
              </Link>
            ))}
          </div>

          {settings.phone && (
            <a className="mobile-nav__phone" href={telHref(settings.phone)}>
              Call {settings.phone}
            </a>
          )}

          <Link className="button button--block" to="/contact">
            Book a hearing test
          </Link>
        </div>
      </div>
    </header>
  );
}
