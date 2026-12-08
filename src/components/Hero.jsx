import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatPrice } from "../format.js";
import ShaderBackground from "./ShaderBackground.jsx";

export default function Hero({ product, fromPrice = 0 }) {
  const price = Number(product?.price) || 0;
  const name = product?.name || "Phonak Audéo Infinio";
  const href = product?.slug ? `/products/${product.slug}` : "/products";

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
            {fromPrice > 0
              ? `Clinic-fitted hearing aids from ${formatPrice(fromPrice)}. Flex:trial on selected models.`
              : "Clinic-fitted hearing aids. Flex:trial on selected models."}
          </p>
          <div className="home-hero__actions">
            <Link className="button button--light" to="/products?category=Hearing%20Aids">
              Shop hearing aids <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="button button--outline-light" to="/contact">
              Book a hearing test
            </Link>
          </div>
        </div>

        <Link className="home-hero__product" to={href} aria-label={`View the ${name}`}>
          <img
            src="/media/hero/phonak-audeo-infinio.webp"
            alt=""
            width={770}
            height={1600}
            fetchPriority="high"
          />
        </Link>

        <p className="home-hero__feature">
          <span aria-hidden="true" />
          {name} · {price > 0 ? formatPrice(price) : "Price on request"}
        </p>
      </div>
    </section>
  );
}
