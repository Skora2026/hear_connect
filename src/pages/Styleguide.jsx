import { Link } from "react-router-dom";
import { Check, Clock, X } from "lucide-react";
import ProductCard from "../components/ProductCard.jsx";
import "../styles/styleguide.css";

const BLUES = [
  { token: "--navy-900", label: "Navy 900", use: "Headings, footer, dark CTA bands" },
  { token: "--blue-600", label: "Blue 600", use: "Primary buttons, links, active states" },
  { token: "--blue-700", label: "Blue 700", use: "Primary button hover" },
  { token: "--blue-100", label: "Blue 100", use: "Tinted card borders, badges" },
  { token: "--blue-50", label: "Blue 50", use: "Soft sections, alternate backgrounds" }
];

const ACCENTS = [
  { token: "--orange-500", label: "Orange 500", use: "One accent CTA or highlight per section" },
  { token: "--orange-600", label: "Orange 600", use: "Accent hover, sale tag text" },
  { token: "--orange-50", label: "Orange 50", use: "Sale tag and soft accent backgrounds" }
];

const NEUTRALS = [
  { token: "--ink", label: "Ink", use: "Body text" },
  { token: "--muted", label: "Muted", use: "Secondary text and captions" },
  { token: "--border", label: "Border", use: "Dividers and input borders" },
  { token: "--bg", label: "Page background", use: "Page canvas" },
  { token: "--white", label: "White", use: "Cards, inputs, modals" }
];

const STATUS = [
  { token: "--success", label: "Success", use: "Paid, confirmed, sent" },
  { token: "--danger", label: "Danger", use: "Rejected, failed, validation errors" },
  { token: "--warning", label: "Warning", use: "Pending attention" }
];

const SAMPLE_PRODUCT = {
  id: "styleguide-product",
  slug: "ear-care-cleaning-kit",
  name: "Ear Care Cleaning Kit",
  category: "Accessories",
  price: 650,
  mrp: 850,
  stock: 12,
  image: "https://placehold.co/900x900?text=Cleaning+Kit"
};

function SwatchGroup({ title, description, items }) {
  return (
    <div className="sg-group">
      <div className="sg-group__head">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="sg-swatches">
        {items.map((item) => (
          <article className="sg-swatch" key={item.token}>
            <span className="sg-swatch__chip" style={{ background: `var(${item.token})` }} aria-hidden="true" />
            <div className="sg-swatch__meta">
              <code>{item.token}</code>
              <strong>{item.label}</strong>
              <span>{item.use}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function Styleguide() {
  return (
    <div className="styleguide">
      <header className="page-hero">
        <div className="wrap page-hero__inner">
          <span className="eyebrow">Design system · Dev only</span>
          <h1>Colour with a listening ear.</h1>
          <p>
            Navy for trust, mid blue for action, and warm orange for the human moment. This page
            exists only in development so the palette can be reviewed before it spreads across the site.
          </p>
        </div>
      </header>

      <section className="section">
        <div className="wrap sg-stack">
          <SwatchGroup
            title="Brand blues"
            description="Navy carries authority and calm. Mid blue is the working colour: links, primary actions and focus."
            items={BLUES}
          />
          <SwatchGroup
            title="Warm accent"
            description="Orange is the speech bubble in the logo. Keep it rare: one accent CTA or highlight per section."
            items={ACCENTS}
          />
          <SwatchGroup
            title="Neutrals"
            description="Cool, quiet surfaces with ink text. Every card is white on a soft page, never the other way round."
            items={NEUTRALS}
          />
          <SwatchGroup
            title="Status"
            description="Status is always paired with a word or icon, never colour alone."
            items={STATUS}
          />
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap sg-stack">
          <div className="sg-group__head">
            <h2>Buttons and links</h2>
            <p>Blue for the main action, orange for the one accent action, and a clear disabled state.</p>
          </div>
          <div className="sg-row">
            <button className="button" type="button">Add to cart</button>
            <button className="button button--accent" type="button">Book a test</button>
            <button className="button" type="button" disabled>Disabled</button>
            <Link className="text-link" to="/services">Explore services <span aria-hidden="true">→</span></Link>
          </div>
          <p className="sg-note">
            Primary buttons use <code>--blue-600</code> with white text. Accent buttons use{" "}
            <code>--orange-500</code> with <code>--navy-900</code> text — never white.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap sg-stack">
          <div className="sg-group__head">
            <h2>Forms and messages</h2>
            <p>Inputs sit on white, with blue focus rings and inline errors that explain what to fix.</p>
          </div>
          <div className="sg-form">
            <label className="field">
              <span>Full name</span>
              <input placeholder="Asha Mehta" />
            </label>
            <label className="field">
              <span>Phone number</span>
              <input defaultValue="98" aria-invalid="true" />
              <em className="field__error">Enter a 10-digit mobile number.</em>
            </label>
            <div className="notice notice--success">Your appointment request has been sent. We will call you within one working day.</div>
            <div className="notice notice--error">We could not send your message. Please call the clinic instead.</div>
            <button className="button" type="button">Submit</button>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap sg-stack">
          <div className="sg-group__head">
            <h2>Product card and status</h2>
            <p>Product cards stay white with a blue price and an orange sale label. Status badges carry an icon and a word.</p>
          </div>
          <div className="sg-grid">
            <div className="sg-product">
              <ProductCard product={SAMPLE_PRODUCT} />
            </div>
            <div className="sg-status">
              <span className="sg-badge sg-badge--pending"><Clock size={13} strokeWidth={1.8} aria-hidden="true" /> Pending</span>
              <span className="sg-badge sg-badge--success"><Check size={13} strokeWidth={1.8} aria-hidden="true" /> Paid</span>
              <span className="sg-badge sg-badge--danger"><X size={13} strokeWidth={1.8} aria-hidden="true" /> Rejected</span>
              <span className="sg-badge"><Clock size={13} strokeWidth={1.8} aria-hidden="true" /> New</span>
            </div>
          </div>
          <p className="sg-note">
            At body sizes, use <code>--ink</code> or <code>--muted</code>. Orange text is reserved for small
            labels on <code>--orange-50</code>, never for body copy on white.
          </p>
        </div>
      </section>
    </div>
  );
}
