import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ClipboardList,
  Clock,
  Ear,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useSite } from "../context/SiteContext.jsx";
import { CLINIC_NAME, formatPrice, resolveClinicContact } from "../format.js";
import ProductVisual from "../components/ProductVisual.jsx";
import RangeCarousel from "../components/RangeCarousel.jsx";
import Hero from "../components/Hero.jsx";
import TrustWarp from "../components/TrustWarp.jsx";
import VideoBand from "../components/VideoBand.jsx";
import ClinicServices from "../components/ClinicServices.jsx";
import TestimonialsBand from "../components/TestimonialsBand.jsx";
import { CredentialsBand, SpeechTherapyBand, StyleStrip } from "../components/ClinicSections.jsx";
import Timeline from "../components/ui/Timeline.jsx";
import { VISIT_STEPS } from "../clinicContent.js";
import { categoryHref, isOnRequest } from "../catalog.js";
import usePageMeta from "../usePageMeta.js";

// One icon per visit step, in the same order as VISIT_STEPS.
const VISIT_ICONS = [MessageCircle, Ear, FileText, CalendarCheck];

// The clinic's own order of work, in the words the About page already uses.
const CLINIC_RULES = [
  {
    title: "We test before we recommend",
    text: "No device is suggested until an audiogram is in front of us.",
  },
  {
    title: "The audiogram picks the model",
    text: "Style, gain and technology level follow your hearing, not the shelf.",
  },
  {
    title: "You try it before you buy it",
    text: "Flex:trial on selected models, worn through your own day.",
  },
  {
    title: "Reviews and repairs stay here",
    text: "Cleaning, programming and servicing happen in the same clinic.",
  },
];

export default function Home() {
  usePageMeta(
    "Hearing tests, speech therapy & hearing aids in Greater Noida West",
    "Audiologist-led hearing tests, speech and language therapy, ear care and hearing aid fitting at Hear Connect Speech & Hearing Clinic, Greater Noida West."
  );

  const { products, loading, error } = useCart();
  const { settings, openConsultation } = useSite();
  const contact = resolveClinicContact(settings);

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

  const spotlightPrice = Number(spotlight?.price) || 0;
  const spotlightMrp = Number(spotlight?.mrp) || 0;
  const spotlightOff =
    spotlightMrp > spotlightPrice ? Math.round(((spotlightMrp - spotlightPrice) / spotlightMrp) * 100) : 0;

  return (
    <>
      <Hero product={heroProduct} products={products} />

      <TrustWarp />

      <ClinicServices />

      <Timeline
        eyebrow="Your first visit"
        title="What happens when you come in."
        action={
          <Link className="text-link" to="/services">
            All clinic services <ArrowRight size={15} aria-hidden="true" />
          </Link>
        }
        items={VISIT_STEPS.map((step, index) => ({
          key: step.title,
          title: step.title,
          meta: step.time,
          text: step.text,
          icon: VISIT_ICONS[index],
        }))}
        foot={
          <div className="visit-foot">
            <div className="visit-foot__bring">
              <span className="visit-foot__label">Bring with you</span>
              <ul>
                <li>
                  <FileText size={15} aria-hidden="true" /> Previous hearing reports or ENT notes
                </li>
                <li>
                  <ClipboardList size={15} aria-hidden="true" /> A list of the medicines you take
                </li>
                <li>
                  <Clock size={15} aria-hidden="true" /> About an hour for the visit
                </li>
              </ul>
            </div>
            <div className="visit-foot__actions">
              <button
                className="button button--light"
                type="button"
                onClick={() => openConsultation("Hearing assessment & audiometry")}
              >
                Book a hearing test <ArrowRight size={16} aria-hidden="true" />
              </button>
              <Link className="button button--outline-light" to="/services">
                See all services
              </Link>
            </div>
          </div>
        }
      />

      <section className="section">
        <div className="wrap founder-band">
          <div className="founder-band__media">
            <img
              src="/media/brand/founder-abhishek.webp"
              alt="Abhishek Kumar Mishra, founder of Hear Connect"
              width={960}
              height={1280}
              loading="lazy"
            />
            <div className="founder-band__caption">
              <strong>{settings.contact_name || "Abhishek Kumar Mishra"}</strong>
              <span>{settings.contact_title || "Audiologist & Speech Language Pathologist"}</span>
            </div>
          </div>

          <div className="founder-band__copy">
            <span className="eyebrow">About the founder</span>
            <h2>Abhishek Kumar Mishra started Hear Connect to keep testing and fitting in one place.</h2>
            <p>
              Abhishek started the clinic in May 2025 in Greater Noida West to close a gap patients
              run into: hearing aid retail moving faster than diagnostic care. The clinic pairs
              audiometry, speech therapy and device fitting as one practice.
            </p>
            <p>
              A BASLP graduate of DSMNRU, he is registered with the Rehabilitation Council of India
              (RCI Reg. No. {settings.rci_reg_no || "A87754"}) and UPISHA (Reg. No.{" "}
              {settings.upisha_reg_no || "UP018"}). Audiologists and speech-language pathologists
              work from one set of notes, so a hearing test, a fitting and a therapy plan stay in the
              same hands.
            </p>
            <figure className="founder-quote">
              <blockquote>
                &ldquo;Diagnose clearly first, then fit and support the right aid for life.&rdquo;
              </blockquote>
              <figcaption>The rule the clinic runs on</figcaption>
            </figure>
            <div className="founder-band__facts">
              <div>
                <strong>May 2025</strong>
                <span>Founded in Greater Noida West</span>
              </div>
              <div>
                <strong>One team</strong>
                <span>Audiologists and speech therapists</span>
              </div>
              <div>
                <strong>In house</strong>
                <span>Fitting, programming and repairs</span>
              </div>
            </div>
            <div className="brand-band__tags founder-band__tags">
              <span>DPIIT DIPP217026</span>
              <span>Udyam {settings.udyam_no || "UDYAM-UP-28-0161041"}</span>
              <span>GSTIN {settings.gstin || "09AASFH2536A1ZG"}</span>
            </div>
            <div className="founder-band__actions">
              <Link className="button button--ghost" to="/about">
                About the clinic <ArrowRight size={16} aria-hidden="true" />
              </Link>

            </div>
          </div>
        </div>
      </section>

      <SpeechTherapyBand />

      <VideoBand />

      <section className="section">
        <div className="wrap split-promo">
          <div className="split-promo__main">
            <span className="eyebrow">How we work</span>
            <h2>Test first. Then the device.</h2>
            <ol className="step-list">
              {CLINIC_RULES.map((rule, index) => (
                <li key={rule.title}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{rule.title}</h3>
                    <p>{rule.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link className="button button--ghost" to="/services">
              See how a visit works <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <aside className="clinic-card">
            <span className="clinic-card__icon" aria-hidden="true">
              <CalendarCheck size={24} strokeWidth={1.6} />
            </span>
            <span className="eyebrow eyebrow--light">The clinic visit</span>
            <h2>Start with a hearing test.</h2>
            <p>
              Book a 30-minute assessment. We will explain your audiogram, talk through the styles
              that suit it, and let you try devices before you decide.
            </p>
            <ul>
              <li>
                <Check size={15} aria-hidden="true" /> Audiologists, not salespeople
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Fitting, programming and servicing in house
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Written report after every visit
              </li>
            </ul>
            <button
              className="button button--light button--block"
              type="button"
              onClick={() => openConsultation("Hearing assessment & audiometry")}
            >
              Book an appointment
            </button>
            <Link className="clinic-card__link" to="/services">
              Explore clinic services <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      <section className="section section--ink">
        <div className="wrap">
          <div className="footer-cta-card visit-cta">
            <div className="footer-cta-card__copy">
              <span className="footer-cta-card__eyebrow">Visit the clinic</span>
              <h2>Come in for a hearing test.</h2>
              <p>
                Book a 30-minute assessment. We test first, explain the audiogram in plain words,
                and only then talk about devices.
              </p>
              <ul className="visit-cta__list">
                <li>
                  <MapPin size={16} aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
                <li>
                  <Phone size={16} aria-hidden="true" />
                  <a href={contact.telUrl}>{contact.phone}</a>
                </li>
                {contact.hours && (
                  <li>
                    <Clock size={16} aria-hidden="true" />
                    <span>{contact.hours}</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="footer-cta-card__actions visit-cta__actions">
              <button
                className="footer-cta-card__btn footer-cta-card__btn--primary"
                type="button"
                onClick={() => openConsultation("Hearing assessment & audiometry")}
              >
                Book a hearing test <ArrowRight size={15} aria-hidden="true" />
              </button>
              <a
                className="footer-cta-card__btn footer-cta-card__btn--secondary"
                href={contact.directionsUrl}
                target="_blank"
                rel="noreferrer"
              >
                Get directions
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">The range</span>
              <h2>The range our audiologists fit.</h2>
            </div>
            <Link className="text-link" to="/products">
              Shop everything <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {loading && !error && <p className="notice">Loading products…</p>}
          {error && <p className="notice notice--error">{error}</p>}

          {!loading && !error && <RangeCarousel products={featured} />}

          <div className="range-links">
            <Link className="text-link" to={categoryHref("Hearing Aids")}>
              Hearing aids <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link className="text-link" to={categoryHref("Accessories")}>
              Accessories <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <StyleStrip />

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
                  <button
                    className="button button--outline-light"
                    type="button"
                    onClick={() =>
                      openConsultation({
                        service: "Hearing aid fitting & repair",
                        note: `Interested in a fitting for ${spotlight.name}.`,
                      })
                    }
                  >
                    Book a fitting
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <CredentialsBand settings={settings} />

      <TestimonialsBand />

      <section className="section">
        <div className="wrap clinic-band">
          <div className="clinic-band__panel">
            <span className="eyebrow eyebrow--light">Speech and hearing care</span>
            <p className="clinic-band__quote">
              Speech and language therapy, with audiology behind every plan.
            </p>
            <div className="clinic-band__stats">
              <div>
                <strong>Therapy</strong>
                <span>Speech &amp; language, all ages</span>
              </div>
              <div>
                <strong>2025</strong>
                <span>Clinic opened</span>
              </div>
              <div>
                <strong>1 team</strong>
                <span>Audiologist &amp; speech therapist</span>
              </div>
            </div>
          </div>
          <div className="clinic-band__copy">
            <span className="eyebrow">What the clinic is for</span>
            <h2>A young clinic built around speech and language therapy.</h2>
            <p>
              Hear Connect Speech &amp; Hearing Clinic opened in May 2025 in Greater Noida West. Speech
              and language therapy sits at the centre of the clinic: helping a child speak clearly,
              and helping adults speak and listen with less strain. Audiometry stays part of every
              plan, because a hearing test comes before the therapy plan — and before any hearing
              aid.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> One-to-one speech and language therapy for
                children and adults
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Hearing assessment and a written audiogram
                that guides the therapy plan
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Hearing aids offered only when the audiogram
                calls for them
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
