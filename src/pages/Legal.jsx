import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, FileText, HelpCircle, ShieldCheck, Truck } from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import usePageMeta from "../usePageMeta.js";

const PAGES = {
  privacy: {
    eyebrow: "Privacy",
    title: "Your information, handled carefully.",
    intro:
      "We collect only what we need to answer your message, process an order or provide clinic care. We never sell your details.",
    highlights: [
      { label: "Third-party sales", value: "Never sold", note: "Contact & order details stay private" },
      { label: "UPI payment proofs", value: "Verify only", note: "Used solely to confirm transfers" },
      { label: "Audiology records", value: "Confidential", note: "Kept separate from shop orders" },
    ],
    sections: [
      {
        heading: "What we collect",
        body: "When you contact us or place an order we collect your name, phone number, email address, delivery address and the details of your order. Clinic records are kept separately and handled under our clinical confidentiality policy.",
      },
      {
        heading: "How we use it",
        body: "We use your details to reply to enquiries, confirm and deliver orders, arrange fitting appointments and send order updates. We do not use your information for unrelated marketing.",
      },
      {
        heading: "Who we share it with",
        body: "We share only what is necessary with local delivery staff and payment verification. We do not sell, rent or trade personal information with third parties.",
      },
      {
        heading: "Keeping it safe",
        body: "Order and contact records are stored on access-controlled systems. Payment screenshots uploaded at checkout are used strictly to verify the UPI transfer attached to your order.",
      },
      {
        heading: "Your choices",
        body: "You can ask us to correct or delete your contact or website order details by contacting __CLINIC_EMAIL__. Clinical records are retained as required by professional guidelines.",
      },
    ],
  },
  terms: {
    eyebrow: "Terms",
    title: "The simple terms of buying from us.",
    intro:
      "These terms cover online orders, clinic fitting and the limits of what a website can promise about hearing care.",
    highlights: [
      { label: "Legal entity", value: "ACO-3389", note: "HEAR CONNECT LLP · Est. May 2025" },
      { label: "Tax & MSME", value: "GSTIN & Udyam", note: "Invoiced on every clinic order" },
      { label: "UPI checkout", value: "Clinic-verified", note: "Dispatched after transfer check" },
    ],
    sections: [
      {
        heading: "Who we are",
        body: "__LEGAL_NAME__ is a limited liability partnership incorporated on 13 May 2025 in Greater Noida West, Uttar Pradesh (LLPIN ACO-3389), DPIIT Startup India recognised (DIPP217026), Udyam __UDYAM_NO__, GSTIN __GSTIN__. Registered office: 202, Tower Lotus 1, Aimnabad, Greater Noida West, Bisrakh, Gautam Buddha Nagar, Uttar Pradesh 201306.",
      },
      {
        heading: "Orders and pricing",
        body: "Published Phonak and Unitron prices reflect June 2026 starting MRPs in Indian rupees (inclusive of taxes unless stated otherwise); models without published June 2026 MRPs remain quoted at fitting. We confirm technology level, stock and final amount after reviewing your order or audiogram.",
      },
      {
        heading: "Payment",
        body: "Online orders are paid by UPI QR code or clinic transfer. The clinic verifies the payment screenshot and transaction before confirming an order; nothing is dispatched until verification is complete.",
      },
      {
        heading: "Fitting and trials",
        body: "Hearing aids are fitted and programmed in clinic. Selected Unitron models carry a 7 to 14 day Flex:trial. The exact trial, warranty (2 to 4 years depending on technology level) and return terms for the model you choose are confirmed at your appointment.",
      },
      {
        heading: "Medical advice",
        body: "Product pages are general information, not a diagnosis. Hearing and speech concerns should be assessed by a qualified audiologist or clinician before choosing amplification.",
      },
      {
        heading: "Contact",
        body: "Questions about these terms can be sent to __CLINIC_EMAIL__ or discussed directly with our clinic team.",
      },
    ],
  },
  "shipping-returns": {
    eyebrow: "Shipping & returns",
    title: "Pickup, delivery and returns.",
    intro:
      "Most orders are collected from the clinic after fitting, or delivered locally around Greater Noida West. Here is how returns work if something is not right.",
    highlights: [
      { label: "Hearing aid collection", value: "At your fitting", note: "Programmed & balanced to your audiogram" },
      { label: "NCR local delivery", value: "1–2 working days", note: "Greater Noida West & surrounding NCR" },
      { label: "Trials & accessories", value: "7–14 days", note: "Flex:trial on aids · 7-day unused returns" },
    ],
    sections: [
      {
        heading: "Clinic pickup",
        body: "Hearing aids are handed over at your fitting appointment so we can programme the device, verify gain and explain day-to-day care. Accessories can be collected from reception during clinic hours.",
      },
      {
        heading: "Local delivery",
        body: "We arrange local delivery in Greater Noida West and the surrounding NCR after payment is verified. Delivery usually takes 1–2 working days, and we call before dispatch.",
      },
      {
        heading: "Hearing aid trial",
        body: "Selected models carry a 7 to 14 day Flex:trial. If the sound or fit is not right for you, visit or contact the clinic before the trial ends so we can adjust programming or handle a return.",
      },
      {
        heading: "Accessory returns",
        body: "Unused accessories (Roger microphones, TV streamers and sealed consumables) in their original packaging can be returned within 7 days of collection or delivery. Contact the clinic first so we can log the return.",
      },
      {
        heading: "Repairs and servicing",
        body: "Devices fitted through Hear Connect include ongoing in-clinic care. Bring the aid to reception with a note about what you are noticing and we will handle cleaning, servicing or manufacturer warranty coordination.",
      },
    ],
  },
};

const FAQ_HIGHLIGHTS = [
  { label: "First step", value: "30-min assessment", note: "Otoscopy & pure-tone audiometry first" },
  { label: "Home trial", value: "7–14 day Flex:trial", note: "Wear selected Unitron aids before committing" },
  { label: "Pricing clarity", value: "June 2026 MRPs", note: "Transparent starting rates in INR" },
];

const FAQS = [
  {
    q: "Do I need a hearing test before buying a hearing aid?",
    a: "Yes. Hearing aids are fitted to your audiogram, not picked blind off a shelf. Book a 30-minute hearing assessment first so we can match the right style, receiver power and technology tier to your ears.",
  },
  {
    q: "Can I try a hearing aid before I commit?",
    a: "We offer a Flex:trial of 7 to 14 days on selected Unitron models fitted in clinic. You wear the device in your daily routine and return for fine-tuning adjustments during the trial.",
  },
  {
    q: "How does UPI payment work for online orders?",
    a: "Add accessories or clinic items to your bag, submit your details at checkout, pay the exact amount using our clinic UPI ID or QR code, and attach the payment screenshot. Our team verifies the transfer and confirms your order.",
  },
  {
    q: "Do you deliver outside Greater Noida West?",
    a: "Local delivery is available across Greater Noida West and nearby NCR locations. For other cities, contact the clinic first so we can confirm shipping feasibility for the item you need.",
  },
  {
    q: "What is included with the published June 2026 hearing aid prices?",
    a: "Published Phonak and Unitron June 2026 starting MRPs cover the device (including charging case where specified for rechargeable units) inclusive of taxes, with clinic audiogram fitting and follow-up reviews handled by our team.",
  },
  {
    q: "Can I buy Roger microphones or TV streamers without booking a new hearing aid?",
    a: "Yes. Phonak Roger On 3, Roger Select 3 and TV Connector can be ordered directly for compatible hearing aids. Call or message us if you want us to verify compatibility or whether your current aid needs a Roger receiver.",
  },
];

const LEGAL_LINKS = [
  { to: "/shipping-returns", label: "Shipping & returns", icon: Truck },
  { to: "/faq", label: "Frequently asked", icon: HelpCircle },
  { to: "/privacy", label: "Privacy policy", icon: ShieldCheck },
  { to: "/terms", label: "Terms", icon: FileText },
];

export default function Legal({ page = "privacy" }) {
  const { settings } = useSite();
  const clinicEmail = settings.email || "the clinic contact details on our Contact page";
  const legalName = settings.legal_name || "HEAR CONNECT LLP";
  const gstin = settings.gstin || "09AASFH2536A1ZG";
  const udyamNo = settings.udyam_no || "UDYAM-UP-28-0161041";
  const isFaq = page === "faq";
  const content = PAGES[page] || PAGES.privacy;
  const highlights = isFaq ? FAQ_HIGHLIGHTS : content.highlights;

  usePageMeta(
    isFaq ? "Frequently asked questions" : content.eyebrow,
    isFaq
      ? "Answers about hearing tests, hearing aid trials, June 2026 MRPs, UPI payment, delivery and clinic fitting at Hear Connect."
      : content.intro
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
            {isFaq
              ? "Straight answers about hearing assessments, trials, June 2026 MRPs, UPI payment and local delivery."
              : content.intro}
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
                  <Link key={to} to={to} className={to === `/${page}` ? "is-active" : ""}>
                    <Icon size={15} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                ))}
              </nav>
            </div>

            <div className="legal-nav__help">
              <span className="eyebrow eyebrow--light">Talk to the clinic</span>
              <strong>Still have a question?</strong>
              <p>Ask our audiologists about trial eligibility, Roger receivers or NCR delivery.</p>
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
                    <strong>{item.value}</strong>
                    <p>{item.note}</p>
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
                    <p>
                      {section.body
                        .replaceAll("__CLINIC_EMAIL__", clinicEmail)
                        .replaceAll("__LEGAL_NAME__", legalName)
                        .replaceAll("__GSTIN__", gstin)
                        .replaceAll("__UDYAM_NO__", udyamNo)}
                    </p>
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
