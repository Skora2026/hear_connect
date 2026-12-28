import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatPrice } from "../format.js";
import { useSite } from "../context/SiteContext.jsx";
import ShaderBackground from "./ShaderBackground.jsx";

// Cut-outs in public/media/hero/. The generated ones sit on a 900 x 1400 canvas
// with the product base at the same line, so the picture does not jump.
// The ?v= suffix busts the one-day cache on the old cut-out files.
const SLIDES = [
  { slug: "phonak-audeo-infinio", image: "/media/hero/phonak-audeo-infinio.webp?v=6", width: 770, height: 1600 },
  { slug: "phonak-naida-l-pr", image: "/media/hero/phonak-naida-l-pr.webp?v=7", width: 900, height: 1400 },
  { slug: "unitron-stride-v-pr", image: "/media/hero/unitron-stride-v-pr.webp?v=6", width: 900, height: 1400 },
  { slug: "unitron-moxi-s-r", image: "/media/hero/unitron-moxi-s-r.webp?v=6", width: 900, height: 1400 },
  { slug: "phonak-naida-l-up", image: "/media/hero/phonak-naida-l-up.webp?v=7", width: 900, height: 1400 },
];

const HOLD_MS = 4500;

export default function Hero({ product, products = [] }) {
  const { openConsultation } = useSite();
  const slides = useMemo(() => {
    const safeProducts = Array.isArray(products) ? products : [];
    const bySlug = new Map(safeProducts.map((item) => [item.slug, item]));
    const list = SLIDES.map((slide) => ({ ...slide, product: bySlug.get(slide.slug) })).filter(
      (slide) => slide.product,
    );
    if (list.length) return list;
    return product ? [{ ...SLIDES[0], product }] : [];
  }, [products, product]);

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let timer = 0;
    const start = () => {
      timer = window.setInterval(() => {
        setIndex((current) => (current + 1) % slides.length);
      }, HOLD_MS);
    };
    const onVisibility = () => {
      window.clearInterval(timer);
      if (!document.hidden) start();
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [slides.length]);

  const active = slides[index] || slides[0];
  const activeProduct = active?.product;
  const price = Number(activeProduct?.price) || 0;
  const name = activeProduct?.name || "Phonak Audéo Infinio";
  const href = activeProduct?.slug ? `/products/${activeProduct.slug}` : "/products";

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero__canvas" aria-hidden="true">
        <ShaderBackground />
      </div>
      <div className="home-hero__bg" aria-hidden="true">
        <span className="home-hero__glow" />
      </div>

      <h1 id="home-hero-title" className="home-hero__display" aria-label="HEAR CONNECT.">
        HEAR CONNECT
      </h1>

      <div className="wrap home-hero__inner">
        <div className="home-hero__copy">
          <p>
            An audiologist-led hearing clinic in Greater Noida West. Hearing tests, speech and
            language therapy, and hearing aid fitting in one place.
          </p>
          <div className="home-hero__actions">
            <Link className="button button--light" to="/services">
              Clinic services <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              className="button button--outline-light"
              type="button"
              onClick={() => openConsultation("Hearing assessment & audiometry")}
            >
              Book a hearing test
            </button>
          </div>
        </div>

        <Link className="home-hero__product" to={href} aria-label={`View the ${name}`}>
          {slides.map((slide, slideIndex) => (
            <img
              key={slide.slug}
              className={slideIndex === index ? "is-active" : ""}
              src={slide.image}
              alt=""
              width={slide.width}
              height={slide.height}
              loading={slideIndex === 0 ? "eager" : "lazy"}
              fetchPriority={slideIndex === 0 ? "high" : "low"}
            />
          ))}
        </Link>

        <p className="home-hero__feature" key={active?.slug}>
          <span aria-hidden="true" />
          {name} · {price > 0 ? formatPrice(price) : "Price on request"}
        </p>
      </div>
    </section>
  );
}
