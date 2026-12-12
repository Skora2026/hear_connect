import { Link } from "react-router-dom";

export default function AnnouncementBar() {
  return (
    <div className="announcement">
      <div className="wrap announcement__inner">
        <p>
          <span>Hearing tests, speech therapy &amp; ear care</span>
          <span>Audiologists in Greater Noida West</span>
          <span>Fitting &amp; programming included</span>
        </p>
        <Link to="/contact">
          Book a hearing test <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
