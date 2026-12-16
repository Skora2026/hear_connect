import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import { CLINIC_NAME, resolveClinicContact } from "../format.js";
import VideoBand from "../components/VideoBand.jsx";
import { FeatureSectionWithCardGradient } from "../components/ui/FeatureSectionWithCardGradient.jsx";
import { GALLERY } from "../gallery.js";
import GalleryCarousel from "../components/GalleryCarousel.jsx";
import usePageMeta from "../usePageMeta.js";

const CLINIC_PHOTOS = GALLERY.filter((item) => item.category !== "Our team");

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Plain language, diagnostic first",
    text: "Every audiogram comes with a written explanation in words you can use at home, at work and at school — no device recommended without testing first.",
  },
  {
    icon: HeartHandshake,
    title: "Transparent pricing & ongoing care",
    text: "Published June 2026 starting MRPs, Flex:trial on selected models, plus reviews, cleaning and repairs handled in clinic.",
  },
  {
    icon: Users,
    title: "Children & family included",
    text: "Gentle pacing and play-based sessions for our youngest patients, with parents and family members kept in the room and in the care plan.",
  },
  {
    icon: Stethoscope,
    title: "One shared clinical team",
    text: "Audiologists, speech-language pathologists and your family doctor work from one set of notes and the same long-term goals.",
  },
];

export default function About() {
  const { settings, openConsultation } = useSite();
  const clinicName = CLINIC_NAME;
  const contact = resolveClinicContact(settings);
  const udyamNo = settings.udyam_no || "UDYAM-UP-28-0161041";

  usePageMeta(
    "About the clinic",
    "Hear Connect Speech & Hearing Clinic is a speech and hearing clinic in Greater Noida West led by Abhishek Kumar Mishra, offering diagnostic audiology, hearing aid fitting, speech therapy and ear care."
  );

  const facts = [
    { label: "Incorporated", value: "13 May 2025" },
    { label: "Registration", value: "ACO-3389" },
    { label: "GSTIN", value: settings.gstin || "09AASFH2536A1ZG" },
    { label: "Udyam / MSME", value: udyamNo },
  ];

  const credentials = [
    {
      title: "GST registered",
      text: `GSTIN ${settings.gstin || "09AASFH2536A1ZG"} — every device and accessory invoice carries it.`,
    },
    {
      title: "Startup India recognised",
      text: "DPIIT certificate DIPP217026 in Healthcare & Lifesciences and Biomedical Medical Devices, valid to May 2035.",
    },
    {
      title: "Udyam / MSME registered",
      text: `Enterprise registration ${udyamNo} under Healthcare & Hospital Activities in Gautam Buddha Nagar, UP.`,
    },
    {
      title: "Registered entity",
      text: "Registered with the Ministry of Corporate Affairs under registration ACO-3389.",
    },
  ];

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>About</span>
          </div>
          <span className="eyebrow">About us</span>
          <h1>A clinic built around the audiogram, not the shelf.</h1>
          <p>
            {clinicName} is a speech and hearing clinic in Greater Noida West. We fit hearing aids
            around the audiogram — and service every one of them ourselves, so nobody is left to
            work a hearing aid out alone.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap story">
          <div className="story__panel">
            <span className="eyebrow eyebrow--light">How we work</span>
            <p>&ldquo;Diagnose clearly first, then fit and support the right aid for life.&rdquo;</p>
            <div className="story__panel-stats">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <strong>{fact.value}</strong>
                  <span>{fact.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="story__copy">
            <span className="eyebrow">Our story</span>
            <h2>New clinic, old-fashioned rule.</h2>
            <p>
              The clinic opened on 13 May 2025. That is recent, and we would rather say
              so plainly than borrow a history we do not have. What we built from day one is a
              clinical sequence: test first, explain the audiogram, then compare devices honestly.
            </p>
            <p>
              Every hearing aid range on our site publishes its June 2026 starting MRP
              upfront, while exact technology levels, receivers and earmould couplings are tuned to
              your ears in clinic — backed by long-term servicing, cleaning and repairs under one
              roof.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Diagnostic audiology and hearing aid fitting
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Paediatric and adult speech therapy
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Ear care, tinnitus support and repairs
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap founder-band">
          <div className="founder-band__media">
            <img
              src="/media/brand/founder-abhishek.webp"
              alt="Abhishek Kumar Mishra, Founder of Hear Connect"
              width={960}
              height={1280}
              loading="lazy"
            />
            <div className="founder-band__caption">
              <strong>Abhishek Kumar Mishra</strong>
              <span>Audiologist &amp; Speech Language Pathologist</span>
            </div>
          </div>

          <div className="founder-band__copy">
            <span className="eyebrow">About the founder</span>
            <h2>Meet Abhishek Kumar Mishra, the clinician behind Hear Connect.</h2>
            <p>
              Abhishek started Hear Connect in May 2025 in Greater Noida West to bridge an everyday
              gap patients run into: hearing aid retail moving faster than diagnostic care. Rather
              than shipping boxes without follow-up, the clinic pairs audiometry, speech therapy
              and device fitting as one continuous practice.
            </p>
            <p>
              He holds a BASLP from DSMNRU and is registered with the Rehabilitation Council of India
              (RCI Reg. No. {contact.rciRegNo}) and UPISHA (Reg. No. {contact.upishaRegNo}). Under
              DPIIT Startup India recognition (DIPP217026 in Healthcare &amp; Lifesciences and
              Biomedical Medical Devices) and Udyam registration ({udyamNo}), every fitting is
              trialled, documented and followed up inside the same clinic.
            </p>
            <div className="founder-band__facts">
              <div>
                <strong>May 2025</strong>
                <span>Founded in Greater Noida West</span>
              </div>
              <div>
                <strong>DIPP217026</strong>
                <span>Startup India recognised</span>
              </div>
              <div>
                <strong>In house</strong>
                <span>Fitting &amp; servicing</span>
              </div>
            </div>
            <div className="founder-band__actions">
              <button
                className="button button--ghost"
                type="button"
                onClick={() => openConsultation()}
              >
                Book a clinic visit <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <GalleryCarousel id="about-gallery" items={CLINIC_PHOTOS} />

      <section className="section section--ink section--beam-glass">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow--light">Registered and recognised</span>
              <h2>Credentials you can check.</h2>
            </div>
          </div>
          <FeatureSectionWithCardGradient
            columns={4}
            items={credentials.map((item, index) => ({
              key: item.title,
              eyebrow: (
                <>
                  <BadgeCheck size={13} aria-hidden="true" /> {String(index + 1).padStart(2, "0")}
                </>
              ),
              title: item.title,
              description: item.text,
            }))}
          />
          <p className="credentials-note">
            Registered office:{" "}
            {settings.address ||
              "Shop No. 26, MB Plaza, Bisrakh, Near ACE Divino, Greater Noida West, Sector-1, Gautam Buddh Nagar (U.P.)"}
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap brand-band">
          <div>
            <span className="eyebrow">What we fit</span>
            <h2>Hearing aids we fit and stand behind.</h2>
            <p className="brand-band__text">
              Every aid is fitted and programmed here rather than shipped blind out of a warehouse.
              Your hearing aid is programmed directly to your audiogram — and serviced by the same
              clinic whenever it needs a review or repair.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Receiver-in-canal, behind-the-ear and custom
                in-the-ear styles
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Rechargeable and battery options across the
                range
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Wireless microphones, TV streamers and
                everyday accessories
              </li>
            </ul>
            <Link className="button button--ghost" to="/products">
              See the range <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="brand-band__spotlight">
            <div className="brand-band__mark">
              <img
                src="/media/brand/hear-connect-emblem.webp"
                alt="Hear Connect emblem"
                width={337}
                height={320}
                decoding="async"
              />
              <div>
                <span className="eyebrow eyebrow--light">In-clinic fitting</span>
                <strong>Hear Connect</strong>
              </div>
            </div>
            <p className="brand-band__panel-copy">
              Every aid is fitted to the audiogram in clinic, at a published June 2026 starting MRP,
              with a manufacturer warranty on every model we fit.
            </p>
            <div className="brand-band__tags">
              <span>RIC &amp; BTE</span>
              <span>Custom shells</span>
              <span>Accessories</span>
            </div>
          </div>
        </div>
      </section>

      <VideoBand
        eyebrow="In their own words"
        title="Meet Hear Connect in under a minute."
        copy="A short introduction from the clinic. If you would rather talk to someone, send us a message and we will call you back."
      />

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">What guides us</span>
              <h2>Four promises we keep at every appointment.</h2>
            </div>
          </div>
          <div className="value-list">
            {VALUES.map((value, index) => {
              const Icon = value.icon;
              return (
                <article className="value-row" key={value.title}>
                  <span className="value-row__badge">
                    <Icon size={17} aria-hidden="true" />
                    <small>{String(index + 1).padStart(2, "0")}</small>
                  </span>
                  <h3>{value.title}</h3>
                  <p>{value.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
