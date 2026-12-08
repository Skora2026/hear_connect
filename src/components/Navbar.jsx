import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { categoryHref } from "../catalog.js";
import { telHref } from "../format.js";
import BrandLogo from "./BrandLogo.jsx";
import LiquidGlassContourNavigation from "./ui/liquid-glass-contour-navigation.jsx";

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "/" },
  { id: "shop", label: "Shop", href: "/products" },
  { id: "about", label: "About", href: "/about" },
  { id: "services", label: "Services", href: "/services" },
  { id: "contact", label: "Contact", href: "/contact" },
];

const SHOP_LINKS = [
  { label: "Shop all", to: "/products", category: null },
  { label: "Hearing aids", to: categoryHref("Hearing Aids"), category: "Hearing Aids" },
  { label: "Accessories", to: categoryHref("Accessories"), category: "Accessories" },
];

const CLINIC_LINKS = [
  { label: "About the clinic", to: "/about" },
  { label: "Our services", to: "/services" },
  { label: "Hearing aid styles", to: "/hearing-aid-styles" },
  { label: "Book a hearing test", to: "/contact" },
];

export default function Navbar() {
  const { settings } = useSite();
  const { count, openCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(false);
  const [query, setQuery] = useState("");
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const panelRef = useRef(null);

  const headerHeightRef = useRef(76);
  const scrolledRef = useRef(false);
  const overHeroRef = useRef(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let raf = 0;

    function measureHeader() {
      headerHeightRef.current = headerRef.current?.offsetHeight || 76;
    }

    function updateHeaderState() {
      raf = 0;
      const nextScrolled = window.scrollY > 24;
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }

      const hero = document.querySelector(".home-hero, .page-hero");
      const nextOverHero = Boolean(
        hero && hero.getBoundingClientRect().bottom > headerHeightRef.current
      );
      if (nextOverHero !== overHeroRef.current) {
        overHeroRef.current = nextOverHero;
        setOverHero(nextOverHero);
      }
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(updateHeaderState);
    }

    function onResize() {
      measureHeader();
      onScroll();
    }

    measureHeader();
    updateHeaderState();
    raf = requestAnimationFrame(updateHeaderState);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [location.pathname]);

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

  const activeId = (() => {
    const p = location.pathname;
    if (p === "/") return "home";
    if (p.startsWith("/products")) return "shop";
    if (p.startsWith("/services")) return "services";
    if (p.startsWith("/about")) return "about";
    if (p.startsWith("/contact")) return "contact";
    return undefined;
  })();

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/products?q=${encodeURIComponent(value)}` : "/products");
    setOpen(false);
  }

  const headerClasses = [
    "site-header",
    open && "is-menu-open",
    scrolled && "is-scrolled",
    overHero && "is-over-hero",
  ]
    .filter(Boolean)
    .join(" ");

  const cartLabel = count > 0 ? `Cart, ${count} items` : "Cart";

  return (
    <header ref={headerRef} className={headerClasses}>
      {/* Two floating glass pills on desktop; one merged glass pill on mobile. */}
      <div className="wrap header__inner">
        <div className="header__pill header__pill--nav">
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
            <BrandLogo />
            <span className="brand__text">
              <strong>Hear Connect</strong>
              <small>Speech &amp; Hearing</small>
            </span>
          </Link>

          <div className="header__nav header__nav--lgc">
            <LiquidGlassContourNavigation
              items={NAV_ITEMS}
              activeId={activeId}
              label="Primary navigation"
              glass={{ blur: 14, opacity: 0.55, edge: 0.9, distortion: 12 }}
              accent="var(--brand)"
              onNavigate={(item, event) => {
                event.preventDefault();
                navigate(item.href);
              }}
            />
          </div>

          {settings.phone && (
            <a className="header__phone" href={telHref(settings.phone)} aria-label={`Call ${settings.phone}`}>
              {settings.phone}
            </a>
          )}

          <button
            className="header__cart header__cart--mobile"
            type="button"
            onClick={openCart}
            aria-label={cartLabel}
          >
            <ShoppingBag size={19} strokeWidth={1.7} />
            {count > 0 && <span className="header__cart-count">{count}</span>}
          </button>
        </div>

        <div className="header__actions">
          <form className="header__pill header__pill--search header__search" role="search" onSubmit={submitSearch}>
            <Search size={16} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the shop"
              aria-label="Search products"
            />
          </form>

          <button
            className="header__pill header__pill--cart header__cart"
            type="button"
            onClick={openCart}
            aria-label={cartLabel}
          >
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
