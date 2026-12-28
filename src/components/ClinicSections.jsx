import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";
import { FeatureSectionWithCardGradient } from "./ui/FeatureSectionWithCardGradient.jsx";

/* ---------- Speech & language therapy ---------- */

const THERAPY_POINTS = [
  {
    title: "Children",
    text: "Delayed first words, unclear sounds and language delay. Sessions for young children are play-based.",
  },
  {
    title: "Adults",
    text: "Articulation, fluency and language work, one to one with a speech-language pathologist.",
  },
  {
    title: "Home practice",
    text: "Every session ends with a plan for the days between visits.",
  },
  {
    title: "One file",
    text: "The therapist and the audiologist work from the same notes.",
  },
];

export function SpeechTherapyBand() {
  const { openConsultation } = useSite();
  return (
    <section className="section section--paper" aria-labelledby="therapy-band-title">
      <div className="wrap speech-band">
        <div className="speech-band__media">
          <img
            src="/media/services/service-therapy.webp"
            alt="Speech and language therapy session at the clinic"
            width={960}
            height={720}
            loading="lazy"
          />
        </div>

        <div className="speech-band__copy">
          <span className="eyebrow">Speech &amp; language therapy</span>
          <h2 id="therapy-band-title">When the problem is speech, not volume.</h2>
          <p>
            Hearing and speech are assessed by one team in one building. A child who is not talking
            yet, a school-goer whose words are unclear, or an adult who has begun to stammer — each
            one starts with an assessment, not a device.
          </p>

          <ul className="speech-band__points">
            {THERAPY_POINTS.map((point) => (
              <li key={point.title}>
                <strong>{point.title}</strong>
                <span>{point.text}</span>
              </li>
            ))}
          </ul>

          <div className="speech-band__actions">
            <Link className="button button--ghost" to="/services">
              See therapy services <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              className="text-link"
              type="button"
              onClick={() => openConsultation("Speech & language therapy")}
            >
              Book an appointment <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- The six shapes ---------- */

const SHAPES = [
  { name: "Behind-the-ear (BTE)", text: "Most power, easiest to handle." },
  { name: "Power BTE", text: "For severe to profound loss." },
  { name: "Receiver-in-canal (RIC)", text: "The common first choice." },
  { name: "Slim RIC", text: "The discreet behind-the-ear." },
  { name: "In-the-ear (ITE)", text: "Custom-made, easier to grip." },
  { name: "In-the-canal (ITC, CIC)", text: "As hidden as it gets." },
];

export function StyleStrip() {
  return (
    <section className="section section--tight" aria-labelledby="shape-strip-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">The shapes</span>
            <h2 id="shape-strip-title">Six shapes. The audiogram picks one.</h2>
            <p>
              The shape decides how much gain a hearing aid can give, how visible it is and whether
              the battery is easy to handle.
            </p>
          </div>
          <Link className="text-link" to="/hearing-aid-styles">
            Compare the styles <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <FeatureSectionWithCardGradient
          columns={3}
          items={SHAPES.map((shape, index) => ({
            key: shape.name,
            eyebrow: String(index + 1).padStart(2, "0"),
            title: shape.name,
            description: shape.text,
            to: "/hearing-aid-styles",
          }))}
        />
      </div>
    </section>
  );
}

/* ---------- Registrations ---------- */

export function CredentialsBand({ settings }) {
  const contact = resolveClinicContact(settings);
  const credentials = [
    {
      label: "Incorporated",
      date: contact.incorporatedOn,
      code: contact.llpin ? `LLPIN ${contact.llpin}` : "",
    },
    { label: "DPIIT startup", date: contact.dpiitRegisteredOn, code: contact.dpiitNo },
    { label: "GST registered", date: contact.gstRegisteredOn, code: contact.gstin },
    {
      label: "Udyam registered",
      date: "MSME, Government of India",
      code: contact.udyamNo,
    },
  ];

  return (
    <section className="section section--paper" aria-labelledby="credentials-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">Registrations</span>
            <h2 id="credentials-title">Registered, and happy to show it.</h2>
            <p>
              The clinic buys and fits devices as a registered business, not an informal seller.
              The originals of these certificates are kept at the desk — ask and we will show you.
            </p>
          </div>
        </div>

        <FeatureSectionWithCardGradient
          columns={4}
          items={credentials.map((item) => ({
            key: item.label,
            eyebrow: (
              <>
                <Check size={13} aria-hidden="true" /> {item.label}
              </>
            ),
            title: item.date,
            meta: item.code,
          }))}
        />
      </div>
    </section>
  );
}
