import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Globe, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { categoryHref } from "../catalog.js";
import { useSite } from "../context/SiteContext.jsx";
import { CLINIC_NAME, resolveClinicContact, whatsappHref } from "../format.js";
import BeamWordmarkFooter from "@/components/ui/beam-wordmark-footer";

export default function Footer() {
  const { settings, openConsultation } = useSite();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  const footerCta = (
    <div className="footer-cta-card">
      <div className="footer-cta-card__copy">
        <span className="footer-cta-card__eyebrow">Ready when you are</span>
        <h2>Let&apos;s find the right device for your ears.</h2>
        <p>
          Book a hearing test, or browse the range first and book your fitting when you are ready.
          We will help you compare options before you commit.
        </p>
      </div>
      <div className="footer-cta-card__actions">
        <button
          className="footer-cta-card__btn footer-cta-card__btn--primary"
          type="button"
          onClick={() => openConsultation("Hearing assessment & audiometry")}
        >
          Book a hearing test <ArrowRight size={15} aria-hidden="true" />
        </button>
        <Link className="footer-cta-card__btn footer-cta-card__btn--secondary" to="/products">
          Shop the range
        </Link>
      </div>
    </div>
  );

  const contact = resolveClinicContact(settings);

  const socials = [
    settings.instagram && {
      label: "Instagram",
      href: settings.instagram,
      icon: "instagram",
    },
    settings.facebook && {
      label: "Facebook",
      href: settings.facebook,
      icon: <Globe strokeWidth={1.6} aria-hidden="true" />,
    },
    settings.whatsapp && {
      label: "WhatsApp",
      href: whatsappHref(settings.whatsapp, "Hello Hear Connect, I would like to know more."),
      icon: <MessageCircle strokeWidth={1.6} aria-hidden="true" />,
    },
    {
      label: `Call ${contact.phone}`,
      href: contact.telUrl,
      icon: <Phone strokeWidth={1.6} aria-hidden="true" />,
    },
    {
      label: "Directions",
      href: contact.directionsUrl,
      icon: <MapPin strokeWidth={1.6} aria-hidden="true" />,
    },
    settings.email && {
      label: settings.email,
      href: `mailto:${settings.email}`,
      icon: <Mail strokeWidth={1.6} aria-hidden="true" />,
    },
  ].filter(Boolean);

  const credits = [
    {
      lead: `${contact.legalName} · LLPIN ${contact.llpin} · `,
      label: `GSTIN ${contact.gstin}`,
      tail: " · All prices in INR",
    },
    {
      lead: "Hours & bookings: ",
      label: contact.phone,
      href: contact.telUrl,
      tail: ` · ${contact.hoursDisplay}`,
    },
    {
      lead: "Clinic & Registered Office: ",
      label: "Greater Noida West, UP",
      href: contact.directionsUrl,
    },
    {
      lead: "Created by ",
      label: "SkoraInfotech",
    },
  ];

  const columns = [
    {
      title: "Shop",
      links: [
        { label: "Hearing aids", href: categoryHref("Hearing Aids") },
        { label: "Accessories", href: categoryHref("Accessories") },
        { label: "Hearing aid styles", href: "/hearing-aid-styles" },
        { label: "All products", href: "/products" },
      ],
    },
    {
      title: "Clinic",
      links: [
        { label: "About the clinic", href: "/about" },
        { label: "Our services", href: "/services" },
        { label: "Blog", href: "/blogs" },
        { label: "Clinic gallery", href: "/gallery" },
        { label: "Book a hearing test", href: "/contact" },
        { label: "Contact & directions", href: "/contact" },
      ],
    },
    {
      title: "Support",
      links: [
        { label: "Cancellation & refund policy", href: "/refund-policy" },
        { label: "Shipping & delivery", href: "/shipping-returns" },
        { label: "Privacy policy", href: "/privacy" },
        { label: "Terms of service", href: "/terms" },
        { label: "Frequently asked", href: "/faq" },
      ],
    },
  ];

  return (
    <BeamWordmarkFooter
      brand="Hear Connect"
      wordmark="Hear Connect"
      company={`${contact.legalName} (${CLINIC_NAME})`}
      year={year}
      socials={socials}
      credits={credits}
      columns={columns}
      background="#020813"
      ink="#eef3fa"
      muted="#8ea4be"
      accent="#2b8fd9"
      wordTop="#1b6db0"
      wordFoot="#041124"
      fontSans="var(--sans)"
      wordWeight={600}
      topContent={footerCta}
      onLinkClick={(_, href) => {
        if (href && href.startsWith("/")) navigate(href);
      }}
    />
  );
}
