import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Check } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { formatPrice } from "../format.js";
import ProductVisual from "../components/ProductVisual.jsx";
import RangeCarousel from "../components/RangeCarousel.jsx";
import Hero from "../components/Hero.jsx";
import TrustWarp from "../components/TrustWarp.jsx";
import VideoBand from "../components/VideoBand.jsx";
import { CATEGORY_ORDER, categoryHref, categoryMeta, isOnRequest } from "../catalog.js";
import usePageMeta from "../usePageMeta.js";

const STEPS = [
  { title: "Browse the range", text: "Compare brands, styles, technology levels and published June 2026 MRPs." },
  { title: "Book a hearing test", text: "A 30-minute assessment tells us what your ears need." },
  { title: "Trial in clinic", text: "Try the devices that suit your audiogram and lifestyle." },
  { title: "Fitted & supported", text: "We programme the aid, then handle reviews and repairs." },
];

export default function Home() {
  usePageMeta(
    "Hearing aids, tests & speech therapy in Greater Noida West",
    "Audiologist-led hearing tests, Unitron and Phonak hearing aids, speech therapy and ear care at Hear Connect LLP, Greater Noida West."
  );

  const { products, loading, error } = useCart();

  // Lead with devices; accessories fill the rest of the row.
  const featured = [
    ...products.filter((product) => product.category === "Hearing Aids"),
    ...products.filter((product) => product.category !== "Hearing Aids"),
  ];
  const spotlight =
    products.find((product) => product.category === "Hearing Aids" && !isOnRequest(product)) ||
    products.find((product) => product.category === "Hearing Aids") ||
    products[0];
  // The hero art is cut from this exact product photo.
  const heroProduct =
    products.find((product) => product.slug === "phonak-audeo-infinio") || spotlight;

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
      <Hero product={heroProduct} fromPrice={fromPrice} />

      <TrustWarp />

      <section className="section section--paper section--connected-top">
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
              {categories.map(({ name, count, product, meta }) => (
                <Link className="collection-card" key={name} to={categoryHref(name)}>
                  {meta.image ? (
                    <img
                      className="collection-card__bg"
                      src={meta.image}
                      alt=""
                      loading="lazy"
                      width={960}
                      height={960}
                    />
                  ) : (
                    product && (
                      <div className="collection-card__bg collection-card__bg--art" aria-hidden="true">
                        <ProductVisual product={product} />
                      </div>
                    )
                  )}

                  <div className="collection-card__scrim" aria-hidden="true" />
                  <div className="collection-card__hover-grad" aria-hidden="true" />

                  <div className="collection-card__top">
                    <h3>{name}</h3>
                  </div>

                  <div className="collection-card__panel">
                    <span className="collection-card__kicker">
                      ← {name.toUpperCase()} · {count} {count === 1 ? "MODEL" : "MODELS"}
                    </span>
                    <div className="collection-card__summary">
                      <strong>{meta.highlight || name}</strong>
                      <p>{meta.blurb}</p>
                    </div>
                    <div className="collection-card__foot">
                      <span className="collection-card__meta">{meta.metaLine || "Fitted in clinic"}</span>
                      <span className="collection-card__more">
                        Shop {name} <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--paper section--connected-bottom">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">The range</span>
              <h2>Devices and tools chosen by our audiologists.</h2>
            </div>
            <Link className="text-link" to="/products">
              Shop everything <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {loading && !error && <p className="notice">Loading products…</p>}

          {!loading && !error && <RangeCarousel products={featured} />}
        </div>
      </section>

      <VideoBand />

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
              Book a 30-minute assessment. We will explain your audiogram, talk through the styles
              that suit it, and let you try devices before you decide.
            </p>
            <ul>
              <li>
                <Check size={15} aria-hidden="true" /> Audiologists, not salespeople
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Unitron and Phonak, serviced in house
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
        <section className="section section--ink section--beam-glass">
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
                    <strong>{spotlight.brand || "Fitted"}</strong>
                    <span>{spotlight.style || "Matched to your audiogram in clinic"}</span>
                  </li>
                  <li>
                    <strong>Trialled</strong>
                    <span>Flex:trial on selected models</span>
                  </li>
                  <li>
                    <strong>Supported</strong>
                    <span>Reviews, cleaning and repairs included</span>
                  </li>
                </ul>
                <div className="flagship__buy">
                  <div>
                    {isOnRequest(spotlight) ? (
                      <strong>Price on request</strong>
                    ) : (
                      <>
                        <strong>{formatPrice(spotlightPrice)}</strong>
                        {spotlightMrp > spotlightPrice && <s>{formatPrice(spotlightMrp)}</s>}
                        {spotlightOff > 0 && <span>{spotlightOff}% off</span>}
                      </>
                    )}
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
            <span className="eyebrow eyebrow--light">Authorised dealer</span>
            <p className="clinic-band__quote">
              Unitron and Phonak, fitted by the clinic that also services them.
            </p>
            <div className="clinic-band__stats">
              <div>
                <strong>2</strong>
                <span>manufacturer ranges</span>
              </div>
              <div>
                <strong>2025</strong>
                <span>LLP incorporated</span>
              </div>
              <div>
                <strong>1</strong>
                <span>clinic, one team</span>
              </div>
            </div>
          </div>
          <div className="clinic-band__copy">
            <span className="eyebrow">The clinic behind the shop</span>
            <h2>A young clinic with a deliberately narrow range.</h2>
            <p>
              Hear Connect LLP was incorporated in May 2025 and is registered in Greater Noida West.
              We fit Unitron and Phonak devices, so the shop only lists equipment our own
              audiologists work with every day — not a catalogue of everything on the market.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Audiologists and speech-language pathologists in one team
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Exact technology level and gain matched to your audiogram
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
    </>
  );
}
