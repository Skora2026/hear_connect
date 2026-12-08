import { useEffect, useState } from "react";
import WarpCarousel from "./ui/warp-carousel.tsx";

/**
 * The four clinic promises, as cards on the Warp Carousel ring. Copy is trimmed to
 * what fits a card: a two-line title, one short figure and a footer line.
 */
const CARDS = [
  {
    title: "Audiologist\nfitted",
    value: "1:1",
    footer: "Matched to your audiogram",
    detail: "ring",
    numeral: ["#3ad2ff", "#8cf6ff"],
    accent: "#7fe8ff",
    glow: "#12b0e8",
    mesh: ["#022852", "#031e3f", "#031934", "#021831", "#021b36", "#022246", "#022345", "#020e1e", "#01040f", "#000416", "#020b31", "#021c57", "#01172f", "#01010c", "#03001d", "#0a0f4c", "#112383", "#0b36af", "#021142", "#050b47", "#0c2e8f", "#165bd4", "#1675fd", "#167bff", "#03288e", "#0438af", "#0d66e7", "#107eec", "#30afff", "#71dcff", "#0356e8", "#0259ec", "#0945b0", "#001a49", "#3f7c9d", "#d4ffff", "#0365ff", "#0256ea", "#052a87", "#00001f", "#1f4c7b", "#9ee7ff"],
  },
  {
    title: "Flex:trial\nUnitron",
    value: "7–14",
    unit: "days",
    footer: "Wear it before you commit",
    detail: "cross",
    numeral: ["#e2a6ff", "#fff6ff"],
    accent: "#d9a8ff",
    glow: "#62bce8",
    mesh: ["#4c2d5f", "#3b2245", "#3e285b", "#33204f", "#381844", "#572571", "#644096", "#4f3688", "#8358f6", "#8d54f3", "#5e20ac", "#6e24b7", "#482e6d", "#261b48", "#825bf6", "#d48cff", "#d07bff", "#b359ff", "#2d1837", "#140a1b", "#2c1d66", "#3a2383", "#693bca", "#8b42ef", "#411c5b", "#300753", "#3b006e", "#500f79", "#7e31c1", "#9541f3", "#44245a", "#3f0c69", "#6f15b9", "#d17cff", "#e2a3ff", "#a668ff", "#4b2f60", "#4d2172", "#6819aa", "#9b48dc", "#965dc9", "#7745c4"],
  },
  {
    title: "Aftercare\nincluded",
    value: "All",
    footer: "Reviews, cleaning, repairs",
    detail: "wave",
    numeral: ["#f4eeb6", "#c4c688"],
    accent: "#f6efc0",
    glow: "#dacbe9",
    mesh: ["#ff623e", "#f57337", "#e49435", "#fba03f", "#ef6b36", "#f14c36", "#f29a3e", "#a0a92e", "#a2ba36", "#fffe65", "#ffd852", "#f2863b", "#a5b12e", "#46821d", "#6a6127", "#b88b44", "#b6bd41", "#c4b838", "#7e9f27", "#3b5a19", "#412c10", "#0d1700", "#255b0c", "#98ad28", "#a5b232", "#3e7c1e", "#002800", "#00300f", "#5b9745", "#c1b833", "#f3983b", "#b3b431", "#6fa31f", "#9bc976", "#edd896", "#fd8c3d", "#ff5f3b", "#ff7d47", "#ffa880", "#ffc1d8", "#ff8d99", "#ff5438"],
  },
  {
    title: "Pickup or\nlocal delivery",
    value: "2",
    unit: "ways",
    footer: "Greater Noida West clinic",
    detail: "ring",
    numeral: ["#fffdf8", "#e8603f"],
    accent: "#ff6a3d",
    glow: "#6cc0ea",
    mesh: ["#48001c", "#400119", "#41011d", "#4b021e", "#47021a", "#480019", "#7e0036", "#8c0033", "#4b0120", "#10000c", "#1f010b", "#390116", "#e84396", "#ff568c", "#dc433c", "#0e0705", "#090004", "#2f0213", "#ff9fd9", "#ff6f90", "#a53625", "#190d05", "#050002", "#2f0110", "#ff67b5", "#b11348", "#000000", "#11000c", "#3e021b", "#8a0c31", "#e31771", "#5d0027", "#3a0021", "#620030", "#640627", "#dc184a", "#c10b5f", "#920245", "#ab054f", "#910041", "#650226", "#c01240"],
  },
];

export default function TrustWarp() {
  // The canvas paints its own stage colour, so read the band tint instead of
  // repeating the hex: it must match the section exactly to stay seamless.
  const [stage, setStage] = useState("#000000");

  useEffect(() => {
    const value = getComputedStyle(document.documentElement).getPropertyValue("--band-ink").trim();
    if (value) setStage(value);
  }, []);

  return (
    <section className="trust-warp" aria-label="Why buy from Hear Connect">
      {/* Full bleed on purpose: no page gutter, so the ring's outer cards run
          off the screen edge instead of sitting inside a framed card. */}
      <div className="trust-warp__bleed">
        <div className="trust-warp__stage">
          <WarpCarousel
            cards={CARDS}
            ariaLabel="What you get at Hear Connect"
            background={stage}
            font='"Inter", system-ui, sans-serif'
            interval={4.2}
            step={1}
            style={{ minHeight: 0 }}
          />
        </div>
      </div>
    </section>
  );
}
