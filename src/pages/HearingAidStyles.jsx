import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useSite } from "../context/SiteContext.jsx";
import usePageMeta from "../usePageMeta.js";

// Written from the client's style guide, but in our own words and without any manufacturer
// claims we cannot stand behind. The PDF itself is third-party marketing and is not republished.
const STYLES = [
  {
    name: "Behind-the-ear (BTE)",
    tag: "Most power, easiest to handle",
    text: "The aid sits behind your ear and sends sound through a tube into a custom earmould. It is the largest option, which also makes it the easiest to put on, adjust and clean — and it holds the most amplification.",
    suits: "Moderate to profound loss, children, and anyone who finds small devices fiddly.",
  },
  {
    name: "Power and ultra-power BTE",
    tag: "For severe to profound loss",
    text: "A bigger behind-the-ear housing with a higher-output receiver and a size 13 or 675 battery. These are the devices we reach for when a slim aid simply cannot deliver enough gain.",
    suits: "Severe to profound loss, where maximum output matters more than size.",
  },
  {
    name: "Receiver-in-canal (RIC)",
    tag: "The most common choice today",
    text: "Only the body of the aid sits behind the ear; a thin wire carries a small receiver into your ear canal. It leaves the ear more open than a BTE, so your own voice sounds less hollow, and most models are rechargeable.",
    suits: "Mild to profound loss, and most first-time wearers.",
  },
  {
    name: "Slim RIC",
    tag: "The discreet behind-the-ear choice",
    text: "The same receiver-in-canal idea in a slimmer body and tube. It hides more of the device behind the ear, though the smaller housing means a smaller battery.",
    suits: "Mild to moderate loss, and anyone who wants the device to disappear.",
  },
  {
    name: "In-the-ear (ITE)",
    tag: "Custom-made, easier to grip",
    text: "A shell moulded to your ear sits in the bowl of the ear. Because it is bigger than the canal-fit options it is easier to insert and has room for a volume control, at the cost of being more visible.",
    suits: "Mild to severe loss, and anyone who wants a custom fit they can still handle easily.",
  },
  {
    name: "In-the-canal (ITC)",
    tag: "Custom, part-hidden",
    text: "A smaller custom shell that sits partly in the canal. Noticeably less visible than an ITE, with a smaller battery and fewer manual controls.",
    suits: "Mild to moderately severe loss, with good dexterity.",
  },
  {
    name: "Completely-in-canal (CIC) and invisible (IIC)",
    tag: "As hidden as it gets",
    text: "These sit deep in the canal and are all but invisible from the front. The trade-off is real: the smallest batteries, no manual controls, and more careful cleaning. Some custom ranges also offer a titanium shell for a very slim canal fit.",
    suits: "Mild to moderate loss, in an ear canal that can take the shell.",
  },
];

const CHOOSING = [
  "Your audiogram decides most of it — a CIC cannot deliver the gain a severe-to-profound loss needs.",
  "Your hands decide the rest. If small batteries and tiny shells are hard to handle, a BTE or ITE will be worn more often.",
  "Battery or charger: rechargeable aids need a nightly routine; disposables need a spare pack in your bag.",
  "How visible do you want it to be? That is a real preference, and worth saying out loud at the fitting.",
];

export default function HearingAidStyles() {
  const { openConsultation } = useSite();
  usePageMeta(
    "Hearing aid styles explained",
    "Behind-the-ear, receiver-in-canal and custom in-the-ear hearing aids compared — what each style suits, and how we choose between them at Hear Connect Speech & Hearing Clinic."
  );

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Hearing aid styles</span>
          </div>
          <span className="eyebrow">Choosing a device</span>
          <h1>Six shapes, one decision.</h1>
          <p>
            Every hearing aid is one of a handful of shapes, and the shape decides more than the
            brand does: how much amplification it can give, how visible it is, and whether you can
            handle its battery. Here is the honest version of the trade-offs.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <div className="value-list">
            {STYLES.map((style, index) => (
              <article className="value-row" key={style.name}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{style.name}</h3>
                <p>
                  <strong>{style.tag}.</strong> {style.text}
                </p>
                <p>
                  <em>Suits: {style.suits}</em>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ink">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">How we choose</span>
              <h2>Four things that settle it at the fitting.</h2>
            </div>
            <button
              className="text-link"
              type="button"
              onClick={() => openConsultation("Hearing assessment & audiometry")}
            >
              Book a hearing test <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <ul className="check-list">
            {CHOOSING.map((item) => (
              <li key={item}>
                <Check size={15} aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
