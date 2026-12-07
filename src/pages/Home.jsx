import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Ear,
  HeartHandshake,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Truck,
} from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice } from "../format.js";
import ProductCard from "../components/ProductCard.jsx";
import ProductVisual from "../components/ProductVisual.jsx";
import Hero from "../components/Hero.jsx";
import { CATEGORY_ORDER, categoryHref, categoryMeta } from "../catalog.js";
import usePageMeta from "../usePageMeta.js";

const CATEGORY_ICONS = {
  ear: Ear,
  battery: PackageCheck,
  speech: Stethoscope,
  package: Sparkles,
};

const TRUST = [
  { icon: Ear, title: "Audiologist fitted", text: "Every aid is matched and programmed to your audiogram in clinic." },
  { icon: ShieldCheck, title: "30-day trial", text: "Try your device in real life before you commit to keeping it." },
  { icon: HeartHandshake, title: "Aftercare included", text: "Reviews, cleaning, repairs and upgrades stay with our clinic." },
  { icon: Truck, title: "Pickup or delivery", text: "Collect from the clinic or arrange local delivery in Ahmedabad." },
];

const STEPS = [
  { title: "Browse the range", text: "Compare styles, features and prices upfront." },
  { title: "Book a hearing test", text: "A 30-minute assessment tells us what your ears need." },
  { title: "Trial in clinic", text: "Try the devices that suit your audiogram and lifestyle." },
  { title: "Fitted & supported", text: "We programme the aid, then handle reviews and repairs." },
];

export default function Home() {
  usePageMeta(
    "Hearing aids, tests & speech therapy in Ahmedabad",
    "Audiologist-led hearing tests, digital hearing aids, speech therapy and ear care in Ahmedabad. Trial devices before you buy — fitting and aftercare included."
  );

  const { products, loading, error } = useCart();

  const featured = products.slice(0, 4);
  const spotlight =
    products.find((product) => product.category === "Hearing Aids" && product.stock > 0) || products[0];

  const categories = CATEGORY_ORDER.map((name) => {
    const items = products.filter((product) => product.category === name);
    return {
      name,
      count: items.length,
      product: items[0] || null,
      meta: categoryMeta(name),
    };
  }).filter((category) => category.count > 0);

  const hearingAidPrices = products
    .filter((product) => product.category === "Hearing Aids")
    .map((product) => Number(product.price) || 0)
    .filter((price) => price > 0);
  const fromPrice = hearingAidPrices.length ? Math.min(...hearingAidPrices) : 0;

  const spotlightPrice = Number(spotlight?.price) || 0;
  const spotlightMrp = Number(spotlight?.mrp) || 0;
  const spotlightOff =
    spotlightMrp > spotlightPrice ? Math.round(((spotlightMrp - spotlightPrice) / spotlightMrp) * 100) : 0;

  return (
    <>
      <Hero spotlight={spotlight} fromPrice={fromPrice} />

      <section className="trust-strip" aria-label="Why buy from Hear Connect">
        <div className="wrap trust-strip__inner">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div className="trust-strip__item" key={title}>
              <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
              <div>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Shop by category</span>
              <h2>Start with what you need.</h2>
            </div>
            <Link className="text-link" to="/products">
              All products <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {error && <p className="notice notice--error">{error}</p>}
          {loading && !error && <p className="notice">Loading the shop…</p>}

          {!loading && !error && (
            <div className="collection-grid">
              {categories.map(({ name, count, product, meta }, index) => {
                const Icon = CATEGORY_ICONS[meta.icon] || Sparkles;
                return (
                  <Link
                    className={index === 0 ? "collection-card collection-card--lead" : "collection-card"}
                    key={name}
                    to={categoryHref(name)}
                  >
                    <span className="collection-card__art">
                      {product ? (
                        <ProductVisual product={product} />
                      ) : (
                        <Icon size={54} strokeWidth={1.2} aria-hidden="true" />
                      )}
                    </span>
                    <span className="collection-card__body">
                      <span className="collection-card__count">
                        {count} {count === 1 ? "product" : "products"}
                      </span>
                      <h3>{name}</h3>
                      <p>{meta.blurb}</p>
                      <span className="collection-card__more">
                        Shop {name} <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">New arrivals</span>
              <h2>Devices and tools chosen by our audiologists.</h2>
            </div>
            <Link className="text-link" to="/products">
              Shop everything <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {loading && !error && <p className="notice">Loading products…</p>}

          {!loading && !error && (
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap split-promo">
          <div className="split-promo__main">
            <span className="eyebrow">A better way to choose</span>
            <h2>From browsing to better hearing.</h2>
            <ol className="step-list">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link className="button button--ghost" to="/contact">
              Book a hearing test <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <aside className="clinic-card">
            <span className="clinic-card__icon" aria-hidden="true">
              <CalendarCheck size={24} strokeWidth={1.6} />
            </span>
            <span className="eyebrow eyebrow--light">The clinic visit</span>
            <h2>Not sure which device is right?</h2>
            <p>
              Book a 30-minute assessment. We will explain your audiogram, talk through options and
              let you trial devices before you decide.
            </p>
            <ul>
              <li>
                <Check size={15} aria-hidden="true" /> Same-week appointments
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Saturday mornings available
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Written report after every visit
              </li>
            </ul>
            <Link className="button button--light button--block" to="/contact">
              Book an appointment
            </Link>
            <Link className="clinic-card__link" to="/services">
              Explore clinic services <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      {spotlight && (
        <section className="section section--flush">
          <div className="wrap">
            <div className="flagship">
              <div className="flagship__media">
                <ProductVisual product={spotlight} loading="eager" />
              </div>
              <div className="flagship__copy">
                <span className="eyebrow eyebrow--light">Clinic favourite</span>
                <h2>{spotlight.name}</h2>
                <p>
                  {spotlight.description ||
                    "A clinic-fitted hearing aid chosen for clear speech, comfortable wear and straightforward charging."}
                </p>
                <ul className="flagship__specs">
                  <li>
                    <strong>Programmed</strong>
                    <span>Matched to your audiogram in clinic</span>
                  </li>
                  <li>
                    <strong>Trialled</strong>
                    <span>30 days to test it in real life</span>
                  </li>
                  <li>
                    <strong>Supported</strong>
                    <span>Reviews, cleaning and repairs included</span>
                  </li>
                </ul>
                <div className="flagship__buy">
                  <div>
                    <strong>{formatPrice(spotlightPrice)}</strong>
                    {spotlightMrp > spotlightPrice && <s>{formatPrice(spotlightMrp)}</s>}
                    {spotlightOff > 0 && <span>{spotlightOff}% off</span>}
                  </div>
                  <Link className="button button--light" to={`/products/${spotlight.slug}`}>
                    View this device <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap clinic-band">
          <div className="clinic-band__panel">
            <span className="eyebrow eyebrow--light">Since 2010</span>
            <p className="clinic-band__quote">
              &ldquo;Nobody leaves without knowing what happens next.&rdquo;
            </p>
            <div className="clinic-band__stats">
              <div>
                <strong>15</strong>
                <span>years in Ahmedabad</span>
              </div>
              <div>
                <strong>3</strong>
                <span>full-time specialists</span>
              </div>
              <div>
                <strong>4</strong>
                <span>sound-treated rooms</span>
              </div>
            </div>
          </div>
          <div className="clinic-band__copy">
            <span className="eyebrow">The clinic behind the shop</span>
            <h2>Audiologist-led care, from first test to aftercare.</h2>
            <p>
              Hear Connect is a speech and hearing clinic in Ahmedabad. Every product we sell is one
              we fit, programme and service ourselves — so you are never left to figure a device out
              alone.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Audiologists and speech-language pathologists in one team
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Same-week appointments, including Saturday mornings
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Written reports and home plans after every visit
              </li>
            </ul>
            <Link className="button button--ghost" to="/about">
              Meet the clinic <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <span className="eyebrow eyebrow--light">Ready when you are</span>
              <h2>Let&apos;s find the right device for your ears.</h2>
              <p>
                Book a hearing test, or shop the range online and book your fitting when you are ready.
                We will help you compare options before you commit.
              </p>
            </div>
            <div className="cta-band__actions">
              <Link className="button button--light" to="/contact">
                Book a hearing test
              </Link>
              <Link className="button button--outline-light" to="/products">
                Shop the range
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
