import { Link } from "react-router-dom";
import { ArrowRight, HelpCircle, ShieldCheck, Truck } from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import usePageMeta from "../usePageMeta.js";

const PAGES = {
  privacy: {
    eyebrow: "Privacy",
    title: "Your information, handled carefully.",
    intro:
      "We collect only what we need to answer your message, process an order or provide clinic care. We never sell your details.",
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
        body: "We share only what is necessary with delivery partners and payment verification. We do not sell or rent personal information to third parties.",
      },
      {
        heading: "Keeping it safe",
        body: "Order and contact records are stored on access-controlled systems. Payment screenshots are used only to verify the UPI transfer attached to your order.",
      },
      {
        heading: "Your choices",
        body: "You can ask us to correct or delete your contact details by emailing __CLINIC_EMAIL__. Clinical records are retained as required by professional guidelines.",
      },
    ],
  },
  terms: {
    eyebrow: "Terms",
    title: "The simple terms of buying from us.",
    intro:
      "These terms cover online orders, clinic fitting and the limits of what a website can promise about hearing care.",
    sections: [
      {
        heading: "Orders and pricing",
        body: "Prices are shown in Indian rupees and include applicable taxes unless stated otherwise. We confirm stock and the final amount after reviewing your order. If something is unavailable we will contact you before charging or dispatching anything.",
      },
      {
        heading: "Payment",
        body: "Online orders are paid by UPI QR code. The clinic verifies the payment screenshot before confirming an order. Nothing is dispatched until that verification is complete.",
      },
      {
        heading: "Fitting and trials",
        body: "Hearing aids are fitted and programmed in clinic. A 30-day trial applies to hearing aids purchased with a clinic fitting, subject to the manufacturer and clinic terms explained at your appointment.",
      },
      {
        heading: "Medical advice",
        body: "Product pages are general information, not a diagnosis. Hearing and speech concerns should be assessed by a qualified clinician. Book an appointment before choosing a device if you have not had a recent hearing test.",
      },
      {
        heading: "Contact",
        body: "Questions about these terms can be sent to __CLINIC_EMAIL__ or discussed at the clinic.",
      },
    ],
  },
  "shipping-returns": {
    eyebrow: "Shipping & returns",
    title: "Pickup, delivery and returns.",
    intro:
      "Most orders are collected from the clinic after fitting, or delivered locally in Ahmedabad. Here is how returns work if something is not right.",
    sections: [
      {
        heading: "Clinic pickup",
        body: "Hearing aids are handed over at your fitting appointment so we can programme the device, check the fit and explain care. Accessories can be collected from reception during clinic hours.",
      },
      {
        heading: "Local delivery",
        body: "We arrange local delivery in Ahmedabad after payment is verified. Delivery usually takes 1–2 working days. We will call the number on your order before dispatch.",
      },
      {
        heading: "Hearing aid trial",
        body: "Hearing aids include a 30-day trial. If the device is not right for you, contact the clinic before the trial ends so we can adjust the fitting or discuss the return process.",
      },
      {
        heading: "Accessory returns",
        body: "Unused accessories in their original packaging can be returned within 7 days of collection or delivery. Call or WhatsApp us first so we can confirm the process and arrange the return.",
      },
      {
        heading: "Repairs and servicing",
        body: "Devices bought from Hear Connect include in-clinic servicing. Bring the device to reception with a note about the problem; we will advise on warranty repair or a paid service.",
      },
    ],
  },
};

const FAQS = [
  {
    q: "Do I need a hearing test before buying a hearing aid?",
    a: "Yes. Hearing aids are fitted to an audiogram, not chosen from a product page. Book a hearing assessment and we will explain which styles suit your hearing, lifestyle and budget.",
  },
  {
    q: "Can I try a hearing aid before I buy it?",
    a: "We offer a 30-day trial on hearing aids fitted in clinic. You can test the device in your daily life and come back for adjustments during the trial.",
  },
  {
    q: "How does UPI payment work?",
    a: "Place your order, pay the exact amount to our UPI ID or QR code, upload the payment screenshot and submit. The clinic verifies the payment and confirms your order by email.",
  },
  {
    q: "Do you deliver outside Ahmedabad?",
    a: "Local delivery is available in Ahmedabad. For other locations, call or WhatsApp the clinic and we will confirm whether delivery or courier is possible for the product you need.",
  },
  {
    q: "Is fitting included in the price?",
    a: "Yes. Hearing aid prices include clinic fitting and programming. Reviews, cleaning and repairs are handled by our clinic team.",
  },
  {
    q: "Can I buy accessories without a clinic visit?",
    a: "Yes. Accessories can be ordered online and collected from reception or delivered locally. If you are unsure what fits your device, call us first.",
  },
];

const LEGAL_LINKS = [
  { to: "/shipping-returns", label: "Shipping & returns", icon: Truck },
  { to: "/privacy", label: "Privacy", icon: ShieldCheck },
  { to: "/terms", label: "Terms", icon: HelpCircle },
  { to: "/faq", label: "FAQ", icon: HelpCircle },
];

export default function Legal({ page = "privacy" }) {
  const { settings } = useSite();
  const clinicEmail = settings.email || "the clinic email on our contact page";
  const isFaq = page === "faq";
  const content = PAGES[page] || PAGES.privacy;
  usePageMeta(
    isFaq ? "Frequently asked questions" : content.eyebrow,
    isFaq
      ? "Answers about hearing tests, hearing aid trials, UPI payment, delivery and clinic fitting at Hear Connect."
      : content.intro
  );

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{isFaq ? "FAQ" : content.eyebrow}</span>
          </div>
          <span className="eyebrow">{isFaq ? "Help" : content.eyebrow}</span>
          <h1>{isFaq ? "Questions we hear often." : content.title}</h1>
          <p>{isFaq ? "Straight answers about tests, trials, payment and delivery. If yours is not here, call the clinic." : content.intro}</p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap legal-layout">
          <aside className="legal-nav">
            <span className="eyebrow">Support</span>
            {LEGAL_LINKS.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className={to === `/${page}` ? "is-active" : ""}>
                <Icon size={15} aria-hidden="true" /> {label}
              </Link>
            ))}
            <Link to="/contact" className="legal-nav__contact">
              Still need help? <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </aside>

          <div className="legal-body">
            {isFaq ? (
              <div className="faq-list">
                {FAQS.map((item) => (
                  <details className="faq-item" key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
                <div className="faq-cta">
                  <h2>Still have a question?</h2>
                  <p>Call, WhatsApp or send a message and we will help you choose the right next step.</p>
                  <Link className="button" to="/contact">
                    Contact the clinic <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              content.sections.map((section) => (
                <article className="legal-section" key={section.heading}>
                  <h2>{section.heading}</h2>
                  <p>{section.body.replaceAll("__CLINIC_EMAIL__", clinicEmail)}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
