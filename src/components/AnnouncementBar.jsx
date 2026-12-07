import { Link } from "react-router-dom";

export default function AnnouncementBar() {
  return (
    <div className="announcement">
      <div className="wrap announcement__inner">
        <p>
          <span>Free in-clinic fitting</span>
          <span>30-day hearing aid trial</span>
          <span>Clinic pickup in Ahmedabad</span>
        </p>
        <Link to="/contact">
          Book a hearing test <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
