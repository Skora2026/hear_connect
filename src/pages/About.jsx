import { Link } from "react-router-dom";
import { ArrowRight, Check, HeartHandshake, ShieldCheck, Stethoscope, Users } from "lucide-react";
import usePageMeta from "../usePageMeta.js";

const VALUES = [
  {
    title: "Plain language",
    text: "Every audiogram comes with a written explanation in words you can use at home, at work and at school.",
  },
  {
    title: "No pressure",
    text: "We recommend what your hearing needs, not what the shelf needs to move. Trials are always offered first.",
  },
  {
    title: "Children first",
    text: "Sound-treated rooms, gentle pacing and play-based sessions for our youngest patients.",
  },
  {
    title: "One shared plan",
    text: "Audiologists, speech therapists and your family doctor work from the same notes and the same goals.",
  },
];

export default function About() {
  usePageMeta(
    "About the clinic",
    "Hear Connect is a speech and hearing clinic in Ahmedabad offering diagnostic audiology, hearing aid fitting, speech therapy and ear care under one roof."
  );

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>About</span>
          </div>
          <span className="eyebrow">About us</span>
          <h1>A clinic built around the conversation, not the queue.</h1>
          <p>
            Hear Connect started in a two-room clinic in 2010 with one audiometer and a waiting list
            that kept growing. Fifteen years later we are a full speech and hearing team — and the
            visits are still unhurried.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap story">
          <div className="story__panel">
            <span className="eyebrow eyebrow--light">Since 2010</span>
            <p>&ldquo;Nobody leaves without knowing what happens next.&rdquo;</p>
            <div className="story__panel-stats">
              <div>
                <strong>2010</strong>
                <span>Opened on Station Road</span>
              </div>
              <div>
                <strong>3</strong>
                <span>Full-time specialists</span>
              </div>
              <div>
                <strong>4</strong>
                <span>Sound-treated rooms</span>
              </div>
            </div>
          </div>

          <div className="story__copy">
            <span className="eyebrow">Our story</span>
            <h2>One family, then another, then a city.</h2>
            <p>
              Our first patient was a six-year-old who had been labelled &ldquo;difficult&rdquo; at
              school. His hearing was fine; his speech needed help, and nobody had joined the dots.
              That is still the work: listening long enough to find what is actually going on, then
              building a plan the whole family understands.
            </p>
            <p>
              Today the clinic runs diagnostic audiology, hearing aid fitting, paediatric and adult
              speech therapy and routine ear care. We still keep the same rule from that first
              consultation — nobody leaves without knowing what happens next.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Diagnostic audiology and hearing aid fitting
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Paediatric and adult speech therapy
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Ear care, tinnitus support and repairs
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">What guides us</span>
              <h2>Four promises we keep at every appointment.</h2>
            </div>
          </div>
          <div className="value-list">
            {VALUES.map((value, index) => (
              <article className="value-row" key={value.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--paper section--tight">
        <div className="wrap">
          <div className="clinic-values">
            <article>
              <ShieldCheck size={22} aria-hidden="true" />
              <h3>Diagnostic first</h3>
              <p>We test before we recommend. No device is sold without an audiogram and a conversation.</p>
            </article>
            <article>
              <Stethoscope size={22} aria-hidden="true" />
              <h3>One team</h3>
              <p>Audiology, speech therapy and ear care share one plan and one set of notes.</p>
            </article>
            <article>
              <HeartHandshake size={22} aria-hidden="true" />
              <h3>Here after the sale</h3>
              <p>Reviews, cleaning, repairs and upgrades stay with the clinic that fitted you.</p>
            </article>
            <article>
              <Users size={22} aria-hidden="true" />
              <h3>Family included</h3>
              <p>We explain the plan to the people who will help you at home, not just the patient.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <span className="eyebrow eyebrow--light">Come see us</span>
              <h2>A first visit is just a conversation.</h2>
              <p>Walk in for a screening or book a full assessment — either way, we start by listening.</p>
            </div>
            <div className="cta-band__actions">
              <Link className="button button--light" to="/contact">
                Book an appointment
              </Link>
              <Link className="button button--outline-light" to="/services">
                See our services
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
