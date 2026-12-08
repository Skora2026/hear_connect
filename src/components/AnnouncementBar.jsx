import { Link } from "react-router-dom";

export default function AnnouncementBar() {
  return (
    <div className="announcement">
      <div className="wrap announcement__inner">
        <p>
          <span>Fitting &amp; programming included</span>
          <span>Flex:trial on selected models</span>
          <span>Clinic pickup in Greater Noida West</span>
        </p>
        <Link to="/contact">
          Book a hearing test <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
