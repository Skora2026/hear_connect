import { Star } from "lucide-react";
import { TestimonialDeck } from "./ui/prestige-testimonial-deck.tsx";
import { CLINIC_TESTIMONIALS } from "../clinicContent.js";

export default function TestimonialsBand() {
  return (
    <section className="section section--paper" aria-labelledby="testimonials-title">
      <div className="wrap testimonials-band">
        <header className="testimonials-band__head">
          <span className="eyebrow">Patient reviews</span>
          <h2 id="testimonials-title">What families say after visiting the clinic.</h2>
          <div className="testimonials-band__score">
            <span className="testimonials-band__stars" aria-label="5 out of 5 stars on Google">
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} size={15} fill="currentColor" aria-hidden="true" />
              ))}
            </span>
            <strong>5.0 / 5</strong>
            <span>Verified Google Maps reviews</span>
          </div>
        </header>

        <div className="testimonials-band__deck">
          <TestimonialDeck
            items={CLINIC_TESTIMONIALS}
            autoPlayMs={3000}
            label="Patient testimonials from Google"
          />
        </div>
      </div>
    </section>
  );
}
