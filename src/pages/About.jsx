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
import VideoBand from "../components/VideoBand.jsx";
import usePageMeta from "../usePageMeta.js";

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Plain language, diagnostic first",
    text: "Every audiogram comes with a written explanation in words you can use at home, at work and at school — no device recommended without testing first.",
  },
  {
    icon: HeartHandshake,
    title: "Transparent pricing & ongoing care",
    text: "Published Phonak and Unitron June 2026 starting MRPs, Flex:trial on selected models, plus reviews, cleaning and repairs handled in clinic.",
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
  const { settings } = useSite();
  const legalName = settings.legal_name || "HEAR CONNECT LLP";
  const udyamNo = settings.udyam_no || "UDYAM-UP-28-0161041";

  usePageMeta(
    "About the clinic",
    "Hear Connect LLP is a speech and hearing clinic in Greater Noida West founded by Abhishek, offering diagnostic audiology, Unitron and Phonak hearing aid fitting, speech therapy and ear care."
  );

  const facts = [
    { label: "Incorporated", value: "13 May 2025" },
    { label: "LLPIN", value: "ACO-3389" },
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
      title: "Incorporated LLP",
      text: "Registered with the Ministry of Corporate Affairs (LLPIN ACO-3389) under the LLP Act, 2008.",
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
            {legalName} is a speech and hearing clinic registered in Greater Noida West. We fit a
            focused range of Unitron and Phonak devices — and service every one of them ourselves,
            so nobody is left to work a hearing aid out alone.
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
              {legalName} was incorporated on 13 May 2025. That is recent, and we would rather say
              so plainly than borrow a history we do not have. What we built from day one is a
              clinical sequence: test first, explain the audiogram, then compare devices honestly.
            </p>
            <p>
              Every Unitron and Phonak range on our site publishes its June 2026 starting MRP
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
              alt="Abhishek, Founder of Hear Connect"
              width={960}
              height={1280}
              loading="lazy"
            />
            <div className="founder-band__caption">
              <strong>Abhishek</strong>
              <span>Founder · {legalName}</span>
            </div>
          </div>

          <div className="founder-band__copy">
            <span className="eyebrow">About the founder</span>
            <h2>Meet Abhishek, the founder behind Hear Connect.</h2>
            <p>
              Abhishek started Hear Connect in May 2025 in Greater Noida West to bridge an everyday
              gap patients run into: hearing aid retail moving faster than diagnostic care. Rather
              than shipping boxes without follow-up, the clinic pairs audiometry, speech therapy
              and device fitting as one continuous practice.
            </p>
            <p>
              Under DPIIT Startup India recognition (DIPP217026 in Healthcare &amp; Lifesciences and
              Biomedical Medical Devices) and Udyam registration ({udyamNo}), Hear Connect works
              directly with Sonova&apos;s Phonak and Unitron lines so every fitting stays accountable
              long after day one.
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
                <strong>Unitron &amp; Phonak</strong>
                <span>Clinic-fitted &amp; serviced</span>
              </div>
            </div>
            <Link className="button button--ghost" to="/contact">
              Book a clinic visit <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--ink section--beam-glass">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow--light">Registered and recognised</span>
              <h2>Credentials you can check.</h2>
            </div>
          </div>
          <div className="clinic-values">
            {credentials.map((item) => (
              <article key={item.title}>
                <BadgeCheck size={22} aria-hidden="true" />
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
          <p className="credentials-note">
            Registered office:{" "}
            {settings.address ||
              "202, Tower Lotus 1, Aimnabad Greater Noida West, Gautam Buddha Nagar, UP 201306"}
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap brand-band">
          <div>
            <span className="eyebrow">What we fit</span>
            <h2>Authorised dealer for Unitron and Phonak.</h2>
            <p className="brand-band__text">
              Both ranges come from Sonova, and both are fitted and programmed here rather than
              shipped blind out of a warehouse. Your hearing aid is programmed directly to your
              audiogram — and serviced by the same clinic whenever it needs a review or repair.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Unitron Vivante and Smile platforms
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Phonak Audéo Infinio, Naída Lumity and Virto Paradise
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Phonak Roger microphones and TV Connector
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
                <span className="eyebrow eyebrow--light">Sonova clinic partner</span>
                <strong>Hear Connect</strong>
              </div>
            </div>
            <p className="brand-band__panel-copy">
              Authorised in-clinic fitting, transparent June 2026 MRPs, and 2–4 year manufacturer
              warranties across every Phonak and Unitron tier.
            </p>
            <div className="brand-band__tags">
              <span>Unitron</span>
              <span>Phonak</span>
              <span>Roger Systems</span>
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
