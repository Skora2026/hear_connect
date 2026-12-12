import { useSite } from "../context/SiteContext.jsx";

export default function AnnouncementBar() {
  const { openConsultation } = useSite();

  return (
    <div className="announcement">
      <div className="wrap announcement__inner">
        <p>
          <span>Hearing tests, speech therapy &amp; ear care</span>
          <span>Audiologists in Greater Noida West</span>
          <span>Fitting &amp; programming included</span>
        </p>
        <button type="button" onClick={() => openConsultation("Hearing assessment & audiometry")}>
          Book a hearing test <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
