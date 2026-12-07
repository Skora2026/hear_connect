import { Link } from "react-router-dom";
import { ArrowUpRight, AtSign, Globe, MapPin, MessageCircle, Phone } from "lucide-react";
import { categoryHref } from "../catalog.js";
import { useSite } from "../context/SiteContext.jsx";
import { directionsHref, telHref, whatsappHref } from "../format.js";
import BrandMark from "./BrandMark.jsx";

export default function Footer() {
  const { settings } = useSite();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="wrap footer__top">
        <div className="footer__brand">
          <Link className="brand brand--footer" to="/" aria-label="Hear Connect home">
            <BrandMark className="brand__logo" />
            <span className="brand__text">
              <strong>Hear Connect</strong>
              <small>Speech &amp; Hearing</small>
            </span>
          </Link>
          <p>
            Clinic-fitted hearing aids, speech therapy and everyday ear care. Chosen by
            audiologists, trialled before you buy, supported for life.
          </p>
          <div className="footer__socials">
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <AtSign size={17} />
              </a>
            )}
            {settings.facebook && (
              <a href={settings.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <Globe size={17} />
              </a>
            )}
            {settings.whatsapp && (
              <a
                href={whatsappHref(settings.whatsapp, "Hello Hear Connect, I would like to know more.")}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
              >
                <MessageCircle size={17} />
              </a>
            )}
          </div>
        </div>

        <div className="footer__col">
          <h4>Shop</h4>
          <Link to={categoryHref("Hearing Aids")}>Hearing aids</Link>
          <Link to={categoryHref("Accessories")}>Accessories</Link>
          <Link to={categoryHref("Speech Therapy")}>Speech therapy</Link>
          <Link to="/products">All products</Link>
        </div>

        <div className="footer__col">
          <h4>Clinic</h4>
          <Link to="/about">About the clinic</Link>
          <Link to="/services">Our services</Link>
          <Link to="/contact">Book a hearing test</Link>
          <Link to="/contact">Contact &amp; directions</Link>
        </div>

        <div className="footer__col">
          <h4>Support</h4>
          <Link to="/shipping-returns">Shipping &amp; returns</Link>
          <Link to="/faq">Frequently asked</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>

        <div className="footer__col footer__visit">
          <h4>Visit</h4>
          {settings.address && (
            <a
              href={directionsHref(settings.map_link, settings.address)}
              target="_blank"
              rel="noreferrer"
              className="footer__address"
            >
              <MapPin size={15} aria-hidden="true" />
              <span>{settings.address}</span>
            </a>
          )}
          {settings.hours && <p>{settings.hours}</p>}
          {settings.phone && (
            <a href={telHref(settings.phone)}>
              <Phone size={15} aria-hidden="true" />
              {settings.phone}
            </a>
          )}
          {settings.email && (
            <a href={`mailto:${settings.email}`}>
              {settings.email}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <div className="wrap footer__bottom">
        <span>© {year} Hear Connect Speech &amp; Hearing Clinic. All rights reserved.</span>
        <div className="footer__payments" aria-label="Payment methods">
          <span>UPI payments</span>
          <span>Verified by the clinic</span>
        </div>
        <div className="footer__legal">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/admin">Clinic login</Link>
        </div>
      </div>
    </footer>
  );
}
