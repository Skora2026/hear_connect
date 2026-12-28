import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";
import usePageMeta from "../usePageMeta.js";

const PAGES = {
  privacy: {
    eyebrow: "Privacy Policy (DPDP Notice)",
    title: "Your personal data & DPDP Notice.",
    intro:
      "DRAFT — For client and legal counsel review. __LEGAL_NAME__ (operating __CLINIC_NAME__) issues this standalone Privacy Notice under India's Digital Personal Data Protection Act, 2023 (DPDP Act) and DPDP Rules, 2025.",
    highlights: [
      { label: "DPDP Notice (Rule 3)", value: "Itemised & plain", note: "Consent recorded with timestamp (v2026-12)" },
      { label: "Consent & rights", value: "Withdraw anytime", note: "Access, correction, erasure & nomination" },
      { label: "Grievance SLA", value: "Within 48 hours", note: "Escalation & breach notice protocol" },
    ],
    sections: [
      {
        heading: "Standalone notice: personal data collected & purpose (DPDP Rule 3)",
        body: "We collect only what is strictly required for each request: (1) Contact & Consultation forms collect your full name, phone number, optional email, preferred appointment slot and care enquiry note to schedule and respond to your visit (consent timestamps are logged); (2) Guest Checkout collects your full name, phone number, email, delivery address, UPI reference and payment screenshot to verify payment, issue GST invoices and deliver orders within India. Audiograms and clinical files are maintained confidentially at the clinic.",
      },
      {
        heading: "Withdrawing consent & Data Principal rights (DPDP s.11–14)",
        body: "Where processing relies on consent, you may withdraw consent at any time without affecting prior lawful processing by emailing __CLINIC_EMAIL__ or calling __CLINIC_PHONE__. Under the DPDP Act 2023, you also have the right to request a summary of your personal data held, correct inaccurate details, request erasure (subject to Indian statutory tax/clinical retention laws), nominate another individual to exercise rights in case of incapacity, and file a complaint with our Grievance Officer or the Data Protection Board of India (DPBI).",
      },
      {
        heading: "Children's & minor data (DPDP s.9 & Rules)",
        body: "Paediatric services (newborn screening, paediatric audiometry and child speech therapy) are booked and provided strictly with verifiable consent confirmed by a parent or lawful guardian at form submission and in clinic. We do not conduct behavioural tracking, profiling or targeted advertising directed at children under 18.",
      },
      {
        heading: "Browser storage & third-party services",
        body: "We set zero analytics or advertising cookies. The site uses essential browser storage (localStorage and sessionStorage) for your shopping cart, saved wishlist and recent order summary; admin sessions use strictly necessary HTTP-only security cookies. Pages load fonts from Google Fonts and the Contact page embeds Google Maps, which transmit standard IP/browser headers to Google LLC.",
      },
      {
        heading: "Online payment security & data retention",
        body: "Online payments processed through authorised Indian payment gateways execute on encrypted gateway infrastructure; __LEGAL_NAME__ never stores card numbers, CVVs or bank PINs. Uploaded UPI screenshots are restricted to payment verification. Financial and GST invoice records are retained for 8 financial years under Indian law; clinical records are retained per professional guidelines.",
      },
      {
        heading: "Personal data breach notification (DPDP Rule 7)",
        body: "In the unlikely event of a personal data breach likely to cause harm, __LEGAL_NAME__ will promptly notify affected individuals in plain language — explaining the nature of the incident, potential impact, steps taken to mitigate risk and support contacts — and report the incident to the Data Protection Board of India in accordance with Rule 7.",
      },
      {
        heading: "Grievance Redressal Officer",
        body: "Designated Grievance Officer: __CONTACT_NAME__ (Partner, __LEGAL_NAME__). Email: __CLINIC_EMAIL__ · Phone: __CLINIC_PHONE__ · Clinic Address: __CLINIC_ADDRESS__ (Registered Office: __REG_ADDRESS__). Written grievances are acknowledged within 48 hours and addressed within 15 working days.",
      },
    ],
  },
  terms: {
    eyebrow: "Terms of Service",
    title: "Terms of service & clinic ordering.",
    intro:
      "DRAFT — For client and legal counsel review. These terms govern website use, product orders, advance bookings, clinical appointments and statutory disclosures for __LEGAL_NAME__.",
    highlights: [
      { label: "Legal entity", value: "__LEGAL_NAME__", note: "LLPIN __LLPIN__ · Est. __INCORPORATED_ON__" },
      { label: "Currency & GST", value: "INR (₹) incl. GST", note: "GSTIN __GSTIN__ · Udyam __UDYAM_NO__" },
      { label: "Clinical oversight", value: "RCI & UPISHA", note: "Reg. __RCI_NO__ · __UPISHA_NO__" },
    ],
    sections: [
      {
        heading: "Business identity & addresses",
        body: "__LEGAL_NAME__ (operating as __CLINIC_NAME__) is a limited liability partnership incorporated on __INCORPORATED_ON__ (LLPIN __LLPIN__), DPIIT Startup India recognised (__DPIIT_NO__), Udyam __UDYAM_NO__, GSTIN __GSTIN__. Clinic Address: __CLINIC_ADDRESS__. Registered Office: __REG_ADDRESS__.",
      },
      {
        heading: "Pricing & Indian Rupee (INR) currency",
        body: "All product and service prices are listed and billed in Indian Rupees (INR), inclusive of applicable taxes/GST unless stated otherwise. Standard accessories and listed fixed-price models may be ordered online; audiogram-dependent hearing aids display published INR starting MRPs or indicative INR price bands, with final tier pricing confirmed in writing before fitting.",
      },
      {
        heading: "Payment methods, advances & Flex:trial deposits",
        body: "Orders and clinic invoices may be paid via authorised online payment gateway modes (UPI, debit/credit cards, netbanking) or verified clinic UPI/bank transfer. Where an advance booking payment, partial payment or refundable Flex:trial security deposit is collected for device trials or custom-ordered equipment, exact adjustment or refund terms are issued in writing on your clinic receipt prior to payment.",
      },
      {
        heading: "Custom orders, trials & manufacturer warranty",
        body: "Hearing aids are fitted and programmed to your audiogram at our clinic. Selected models include a 7 to 14 day Flex:trial and a 2 to 4 year manufacturer warranty depending on technology tier. Custom in-the-ear shells (ITE/CIC/IIC) manufactured from ear impressions enter non-cancellable fabrication once ordered; full cancellation and refund rules are set out in our Cancellation & Refund Policy.",
      },
      {
        heading: "Healthcare compliance, age & emergency disclaimer",
        body: "Clinical assessments, speech therapy and hearing aid dispensing are supervised by Rehabilitation Council of India (RCI Reg. __RCI_NO__) and UPISHA (Reg. __UPISHA_NO__) registered specialists, sourcing authorised medical devices (Phonak & Unitron). Appointments, ear impressions and amplification decisions for patients under 18 years require verifiable parent or legal guardian consent. Website content is informational and not a diagnosis; for sudden hearing loss, ear trauma, bleeding or acute medical emergencies, seek immediate hospital/ENT emergency care.",
      },
      {
        heading: "Customer support & governing law",
        body: "These terms are governed by the laws of India with jurisdiction in Gautam Buddha Nagar, Uttar Pradesh. For billing, order or compliance support contact __CLINIC_EMAIL__ or __CLINIC_PHONE__.",
      },
    ],
  },
  "refund-policy": {
    eyebrow: "Cancellation & Refund Policy",
    title: "Cancellations, replacements & refunds.",
    intro:
      "DRAFT — For client and legal counsel review. Clear rules for cancelling orders or clinic bookings, replacing damaged or defective items, handling medical-hygiene exclusions, and receiving refunds.",
    highlights: [
      { label: "Refund timeline", value: "5–7 working days", note: "Credited to original payment source" },
      { label: "Damaged / wrong item", value: "Free replacement", note: "Report within 48 hours of delivery" },
      { label: "Sealed accessories", value: "7-day return", note: "Unused & sealed · Trials 7–14 days" },
    ],
    sections: [
      {
        heading: "Order & appointment cancellations",
        body: "Online accessory and standard device orders may be cancelled without charge at any time before dispatch by calling __CLINIC_PHONE__ or emailing __CLINIC_EMAIL__ with your order number. Scheduled hearing assessments or therapy appointments may be cancelled or rescheduled free of cost by notifying the clinic prior to the slot; any pre-paid appointment fee is refunded in full or adjusted toward the rescheduled visit. Custom-moulded hearing aids (ITE, CIC, IIC) and custom ear moulds cannot be cancelled once ear-impression fabrication has started at the manufacturer lab.",
      },
      {
        heading: "Return & replacement policy for products",
        body: "Unused accessories (wireless microphones, TV streamers and unopened consumables) in original sealed packaging may be returned within 7 days of delivery or collection. If any product arrives physically damaged, defective on arrival (DOA) or incorrect, notify us within 48 hours of delivery with photos and your order number — after inspection we provide a free replacement (subject to stock, within 5–7 working days) or a full refund. Returns can be dropped off at our Greater Noida West clinic or collected via local reverse pickup in NCR.",
      },
      {
        heading: "Flex:trial returns & hygiene exclusions",
        body: "Hearing aids placed under a 7 to 14 day clinic Flex:trial may be returned undamaged in complete original kit before the trial period expires for programming changes, model swap or trial closure as recorded on your fitting receipt. For medical safety and hygiene reasons, custom-made ear shells, ear moulds and unsealed ear-tip domes, wax guards or battery packs are non-returnable once opened unless verified defective on arrival.",
      },
      {
        heading: "Refund timeline & method",
        body: "Once a cancellation is confirmed, a trial is closed or a returned item passes clinic inspection, approved refunds are initiated within 2 working days and credited within 5 to 7 working days to your original payment method (UPI, card, netbanking or bank transfer). Pre-paid payment gateway charges, if deducted by third-party processors, are never charged back to customers on verified defective or cancelled-before-dispatch orders.",
      },
    ],
  },
  "shipping-returns": {
    eyebrow: "Shipping & Delivery Policy",
    title: "Clinic pickup, delivery & domestic fulfillment.",
    intro:
      "DRAFT — For client and legal counsel review. Most hearing aids are collected in clinic at your fitting so programming and verification happen in person. Accessories and clinic orders are fulfilled strictly within India.",
    highlights: [
      { label: "Local NCR shipping", value: "Free (₹0)", note: "Dispatched in 1–2 working days" },
      { label: "Pan-India courier", value: "3–7 working days", note: "Insured tracking shared on dispatch" },
      { label: "Service territory", value: "India only", note: "No international export under FEMA" },
    ],
    sections: [
      {
        heading: "Clinic pickup & fitting collection",
        body: "Hearing aids are handed over at your fitting appointment at __CLINIC_ADDRESS__ so an audiologist can verify gain, comfort and Bluetooth setup. Accessories and consumables can also be collected directly from reception at zero delivery fee.",
      },
      {
        heading: "Local NCR & domestic India delivery",
        body: "After payment confirmation, accessory and standard orders ship at no extra delivery charge within 1–2 working days across Greater Noida West and Delhi-NCR, and within 3–7 working days to other serviceable Indian PIN codes via insured courier with phone/email tracking updates.",
      },
      {
        heading: "Domestic India-only fulfillment (FEMA notice)",
        body: "All products, accessories, trials and clinical services offered by __LEGAL_NAME__ are billed in INR and fulfilled strictly within India. We do not ship orders internationally or facilitate cross-border export.",
      },
      {
        heading: "Warranty servicing & linked refund terms",
        body: "Hearing aids fitted through Hear Connect include ongoing in-clinic servicing, cleaning and manufacturer warranty coordination (2–4 years by model). For order cancellations, replacements and 5–7 working day refund timelines, please read our Cancellation & Refund Policy.",
      },
    ],
  },
};

const FAQ_HIGHLIGHTS = [
  { label: "First step", value: "INR transparent quote", note: "Testing & written audiogram before buying" },
  { label: "Home trial", value: "7–14 day Flex:trial", note: "Wear selected aids before committing" },
  { label: "Refunds", value: "5–7 working days", note: "Clear cancellation & replacement rules" },
];

const FAQS = [
  {
    q: "Do I need a hearing test before buying a hearing aid?",
    a: "Yes. Hearing aids are fitted to your audiogram, not picked blind off a shelf. Book a 30-minute hearing assessment first so we can match the right style, receiver power and technology tier to your ears.",
  },
  {
    q: "Are all prices listed in Indian Rupees (INR) and inclusive of taxes?",
    a: "Yes. Every published product price and indicative range is in Indian Rupees (INR), inclusive of applicable GST unless stated otherwise. For clinical assessments, therapy sessions and audiogram-quoted models, exact INR charges are confirmed in writing before any payment or procedure.",
  },
  {
    q: "What payment methods do you accept?",
    a: "Orders and clinic invoices can be paid in INR via authorised online payment modes (UPI, debit/credit cards and netbanking) or clinic-verified UPI QR/bank transfer, with a GST-compliant invoice issued for every purchase.",
  },
  {
    q: "How do cancellations, returns and refunds work?",
    a: "Standard orders can be cancelled in full before dispatch, sealed unused accessories can be returned within 7 days, and damaged or defective items reported within 48 hours receive a free replacement or full refund. Approved refunds are credited within 5–7 working days to the original payment method. See our Cancellation & Refund Policy for full details.",
  },
  {
    q: "Can I try a hearing aid before I commit?",
    a: "Yes. We offer a Flex:trial of 7 to 14 days on selected models fitted in clinic so you can test speech clarity in your own routine, with any advance or security deposit terms documented on your fitting receipt.",
  },
  {
    q: "Where do you deliver and how long does shipping take?",
    a: "We deliver strictly within India — Free local NCR delivery takes 1–2 working days after payment confirmation, and pan-India courier delivery takes 3–7 working days. Hearing aids are normally collected at your fitting appointment.",
  },
];

const LEGAL_LINKS = [
  { to: "/refund-policy", label: "Cancellation & refund", icon: RotateCcw },
  { to: "/shipping-returns", label: "Shipping & delivery", icon: Truck },
  { to: "/privacy", label: "Privacy policy", icon: ShieldCheck },
  { to: "/terms", label: "Terms of service", icon: FileText },
  { to: "/faq", label: "Frequently asked", icon: HelpCircle },
];

function applyTokens(text, tokens) {
  let out = String(text || "");
  for (const [key, value] of Object.entries(tokens)) {
    out = out.replaceAll(key, value);
  }
  return out;
}

export default function Legal({ page = "privacy" }) {
  const { settings } = useSite();
  const contact = resolveClinicContact(settings);
  const tokens = {
    __CLINIC_EMAIL__: contact.email,
    __CLINIC_PHONE__: contact.phone,
    __CLINIC_ADDRESS__: contact.address,
    __REG_ADDRESS__: contact.registeredAddress,
    __CLINIC_NAME__: contact.clinicName,
    __LEGAL_NAME__: contact.legalName,
    __CONTACT_NAME__: contact.contactName,
    __GSTIN__: contact.gstin,
    __UDYAM_NO__: contact.udyamNo,
    __RCI_NO__: contact.rciRegNo,
    __UPISHA_NO__: contact.upishaRegNo,
    __LLPIN__: contact.llpin,
    __INCORPORATED_ON__: contact.incorporatedOn,
    __DPIIT_NO__: contact.dpiitNo,
  };

  const isFaq = page === "faq";
  const content = PAGES[page] || PAGES.privacy;
  const highlights = isFaq ? FAQ_HIGHLIGHTS : content.highlights;
  const activeRoute = `/${page === "cancellation-refund" ? "refund-policy" : page}`;

  usePageMeta(
    isFaq ? "Frequently asked questions" : content.eyebrow,
    applyTokens(
      isFaq
        ? "Answers about hearing tests, INR pricing, online payments, cancellations, refunds and domestic delivery at Hear Connect."
        : content.intro,
      tokens
    )
  );

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{isFaq ? "Frequently asked" : content.eyebrow}</span>
          </div>
          <span className="eyebrow">{isFaq ? "Help & answers" : content.eyebrow}</span>
          <h1>{isFaq ? "Questions we hear often." : content.title}</h1>
          <p>
            {applyTokens(
              isFaq
                ? "Straight answers about hearing assessments, INR pricing, trials, online payments, refunds and India delivery."
                : content.intro,
              tokens
            )}
          </p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap legal-layout">
          <aside className="legal-nav" aria-label="Support navigation">
            <div className="legal-nav__panel">
              <span className="eyebrow">Support &amp; policies</span>
              <nav className="legal-nav__list">
                {LEGAL_LINKS.map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} className={to === activeRoute ? "is-active" : ""}>
                    <Icon size={15} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                ))}
              </nav>
            </div>

            <div className="legal-nav__help">
              <span className="eyebrow eyebrow--light">Talk to the clinic</span>
              <strong>Need billing or policy help?</strong>
              <p>
                Contact {contact.contactName} or reception on {contact.phone} or {contact.email}.
              </p>
              <Link to="/contact" className="legal-nav__btn">
                Contact clinic <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>

          <div className="legal-body">
            {highlights?.length > 0 && (
              <div className="legal-highlights">
                {highlights.map((item) => (
                  <article className="legal-highlight" key={item.label}>
                    <span className="legal-highlight__label">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {item.label}
                    </span>
                    <strong>{applyTokens(item.value, tokens)}</strong>
                    <p>{applyTokens(item.note, tokens)}</p>
                  </article>
                ))}
              </div>
            )}

            {isFaq ? (
              <div className="faq-list">
                {FAQS.map((item, index) => (
                  <details className="faq-item" key={item.q} open={index === 0}>
                    <summary>
                      <span className="faq-item__q">
                        <span className="faq-item__num">{String(index + 1).padStart(2, "0")}</span>
                        <span>{item.q}</span>
                      </span>
                    </summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            ) : (
              <div className="legal-sections">
                {content.sections.map((section, index) => (
                  <article className="legal-section" key={section.heading}>
                    <div className="legal-section__head">
                      <span className="legal-section__num">{String(index + 1).padStart(2, "0")}</span>
                      <h2>{section.heading}</h2>
                    </div>
                    <p>{applyTokens(section.body, tokens)}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
