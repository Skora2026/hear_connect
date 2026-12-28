import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { SiteProvider, useSite } from "../context/SiteContext.jsx";
import { CartProvider } from "../context/CartContext.jsx";
import { whatsappHref } from "../format.js";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import CartDrawer from "./CartDrawer.jsx";
import ConsultationDialog from "./ConsultationDialog.jsx";

export default function SiteLayout() {
  return (
    <SiteProvider>
      <CartProvider>
        <ScrollToTop />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Navbar />
        <main id="main-content" className="site-main">
          <Outlet />
        </main>
        <Footer />
        <WhatsAppButton />
        <CartDrawer />
        <GlobalConsultationDialog />
      </CartProvider>
    </SiteProvider>
  );
}

function GlobalConsultationDialog() {
  const { consultation, closeConsultation } = useSite();
  return (
    <ConsultationDialog
      open={consultation.open}
      initialService={consultation.service}
      initialNote={consultation.note}
      onClose={closeConsultation}
    />
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function WhatsAppButton() {
  const { settings } = useSite();
  if (!settings.whatsapp) return null;

  return (
    <a
      className="whatsapp-float"
      href={whatsappHref(settings.whatsapp, "Hello Hear Connect, I would like to know more about your services.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
    >
      <MessageCircle size={22} strokeWidth={1.8} aria-hidden="true" />
      <span>Chat with us</span>
    </a>
  );
}
