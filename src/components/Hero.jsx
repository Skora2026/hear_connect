import { Link } from "react-router-dom";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import heroBanner from "../assets/hero-banner.jpg";
import { formatPrice } from "../format.js";

export default function Hero({ spotlight, fromPrice = 0 }) {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="wrap home-hero__inner">
        <div className="home-hero__copy">
          <span className="eyebrow">Audiologist-led · Ahmedabad</span>
          <h1 id="home-hero-title">Hear every conversation again.</h1>
          <p>
            Digital hearing aids fitted and programmed by audiologists, with a 30-day trial and
            aftercare included. Shop the range online or start with a hearing test.
          </p>
          <div className="home-hero__actions">
            <Link className="button" to="/products?category=Hearing%20Aids">
              Shop hearing aids <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="button button--ghost" to="/contact">
              Book a hearing test
            </Link>
          </div>
          <ul className="home-hero__proof">
            <li>
              <ShieldCheck size={16} aria-hidden="true" />
              30-day device trial
            </li>
            <li>
              <Check size={16} aria-hidden="true" />
              Fitting included
            </li>
            <li>
              <Sparkles size={16} aria-hidden="true" />
              {fromPrice > 0 ? `Hearing aids from ${formatPrice(fromPrice)}` : "Clinic-selected range"}
            </li>
          </ul>
        </div>

        <div className="home-hero__visual">
          <div className="home-hero__image">
            <img
              src={heroBanner}
              alt="A pair of rechargeable digital hearing aids beside their charging case"
              width={1264}
              height={790}
            />
          </div>
          {spotlight && (
            <Link className="home-hero__card" to={`/products/${spotlight.slug}`}>
              <span className="home-hero__card-label">Clinic favourite</span>
              <strong>{spotlight.name}</strong>
              <span className="home-hero__card-price">{formatPrice(Number(spotlight.price) || 0)}</span>
              <span className="home-hero__card-link">
                View product <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
