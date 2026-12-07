import { useId } from "react";
import { mediaUrl } from "../api";

const ART_BY_SLUG = {
  "behind-the-ear-digital-hearing-aid": "bte",
  "rechargeable-ric-hearing-aid": "ric",
  "speech-therapy-home-practice-kit": "speech",
  "hearing-aid-drying-storage-box": "drybox",
  "ear-care-cleaning-kit": "cleaning",
};

const ART_BY_CATEGORY = {
  "Hearing Aids": "bte",
  Accessories: "drybox",
  "Speech Therapy": "speech",
};

export function hasRealImage(product) {
  const image = product?.image;
  if (!image) return false;
  return !String(image).includes("placehold.co") && !String(image).includes("placehold.it");
}

export default function ProductVisual({ product, className = "", loading = "lazy" }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const label = product?.name || "Hear Connect product";

  if (hasRealImage(product)) {
    return (
      <div className={`product-art ${className}`.trim()}>
        <img src={mediaUrl(product.image)} alt={product.name} loading={loading} />
      </div>
    );
  }

  const kind = ART_BY_SLUG[product?.slug] || ART_BY_CATEGORY[product?.category] || "generic";

  return (
    <div className={`product-art product-art--${kind} ${className}`.trim()} role="img" aria-label={label}>
      <svg viewBox="0 0 480 600" aria-hidden="true" focusable="false">
        <Defs uid={uid} />
        <rect width="480" height="600" fill="#edf3f6" />
        <ellipse cx="240" cy="210" rx="250" ry="230" fill={`url(#${uid}-glow)`} />
        <ellipse cx="240" cy="520" rx="152" ry="24" fill="#0c1b26" opacity="0.07" />
        {kind === "bte" && <Bte uid={uid} />}
        {kind === "ric" && <Ric uid={uid} />}
        {kind === "speech" && <Speech uid={uid} />}
        {kind === "drybox" && <DryBox uid={uid} />}
        {kind === "cleaning" && <Cleaning uid={uid} />}
        {kind === "generic" && <Generic uid={uid} />}
      </svg>
    </div>
  );
}

function Defs({ uid }) {
  return (
    <defs>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="38%" r="62%">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.98" />
        <stop offset="0.72" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fefefe" />
        <stop offset="0.32" stopColor="#dce0e5" />
        <stop offset="0.58" stopColor="#aeb6c0" />
        <stop offset="0.82" stopColor="#e6e9ed" />
        <stop offset="1" stopColor="#b7bec7" />
      </linearGradient>
      <linearGradient id={`${uid}-metal2`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f4f6" />
        <stop offset="1" stopColor="#9aa2ac" />
      </linearGradient>
      <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3d444d" />
        <stop offset="0.5" stopColor="#1d2127" />
        <stop offset="1" stopColor="#0c1b26" />
      </linearGradient>
      <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3f8fbe" />
        <stop offset="1" stopColor="#1a6398" />
      </linearGradient>
      <linearGradient id={`${uid}-white`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#eef0f2" />
      </linearGradient>
    </defs>
  );
}

function Bte({ uid }) {
  return (
    <g transform="rotate(-13 240 300)">
      <path
        d="M208 208C180 176 174 148 196 131c17-13 41-6 48 15"
        fill="none"
        stroke={`url(#${uid}-dark)`}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <rect
        x="204"
        y="158"
        width="98"
        height="196"
        rx="49"
        fill={`url(#${uid}-metal)`}
        stroke="#b9c0c8"
        strokeWidth="1.2"
      />
      <rect x="220" y="178" width="66" height="154" rx="33" fill={`url(#${uid}-metal2)`} opacity="0.48" />
      <circle cx="253" cy="206" r="5.5" fill={`url(#${uid}-blue)`} />
      <rect x="231" y="220" width="44" height="9" rx="4.5" fill="#0c1b26" opacity="0.16" />
      <rect x="238" y="242" width="30" height="5" rx="2.5" fill="#ffffff" opacity="0.75" />
      <path
        d="M252 352c3 48 28 68 52 84"
        fill="none"
        stroke="#d8dce1"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse cx="311" cy="449" rx="21" ry="27" fill="#eef0f2" stroke="#c3c9d1" strokeWidth="1.6" />
      <ellipse cx="311" cy="449" rx="10" ry="13" fill="#b7bec7" opacity="0.45" />
    </g>
  );
}

function Ric({ uid }) {
  return (
    <g>
      <rect x="118" y="300" width="244" height="158" rx="42" fill={`url(#${uid}-dark)`} />
      <rect x="130" y="312" width="220" height="134" rx="32" fill="#1a1e24" stroke="#3d434b" strokeWidth="1.2" />
      <ellipse cx="240" cy="385" rx="86" ry="44" fill="#0c1b26" opacity="0.55" />
      <rect x="172" y="322" width="48" height="104" rx="24" fill={`url(#${uid}-metal)`} stroke="#c0c6ce" />
      <circle cx="196" cy="344" r="4.5" fill={`url(#${uid}-blue)`} />
      <rect x="260" y="322" width="48" height="104" rx="24" fill={`url(#${uid}-metal)`} stroke="#c0c6ce" />
      <circle cx="284" cy="344" r="4.5" fill={`url(#${uid}-blue)`} />
      <rect
        x="134"
        y="244"
        width="212"
        height="66"
        rx="30"
        fill={`url(#${uid}-dark)`}
        stroke="#474e57"
        transform="rotate(-7 240 277)"
      />
      <rect
        x="154"
        y="258"
        width="172"
        height="38"
        rx="19"
        fill="#2a3037"
        opacity="0.7"
        transform="rotate(-7 240 277)"
      />
      <g transform="rotate(14 344 462)">
        <rect x="330" y="424" width="29" height="70" rx="14.5" fill={`url(#${uid}-metal)`} stroke="#c0c6ce" />
        <circle cx="344.5" cy="440" r="3.5" fill={`url(#${uid}-blue)`} />
        <path d="M344 494c2 21 14 29 24 35" fill="none" stroke="#d8dce1" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="370" cy="532" rx="9" ry="12" fill="#eef0f2" stroke="#c3c9d1" />
      </g>
    </g>
  );
}

function Speech({ uid }) {
  return (
    <g>
      <g transform="rotate(-7 240 300)">
        <rect x="92" y="208" width="224" height="282" rx="18" fill="#e9ebe7" stroke="#d6d9d4" />
        <rect x="112" y="194" width="224" height="282" rx="18" fill="#f5f6f3" stroke="#dfe2dd" />
        <rect x="134" y="178" width="224" height="284" rx="18" fill="#ffffff" stroke="#e0e3e6" />
        <rect x="158" y="206" width="176" height="78" rx="14" fill={`url(#${uid}-blue)`} opacity="0.12" />
        <path
          d="M186 232h74a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-34l-18 15v-15h-22a12 12 0 0 1-12-12v-22a12 12 0 0 1 12-12Z"
          fill={`url(#${uid}-blue)`}
        />
        <circle cx="208" cy="255" r="3.2" fill="#fff" />
        <circle cx="223" cy="255" r="3.2" fill="#fff" />
        <circle cx="238" cy="255" r="3.2" fill="#fff" />
        <text
          x="284"
          y="258"
          fill="#0c1b26"
          fontFamily="Instrument Sans, sans-serif"
          fontSize="34"
          fontWeight="600"
          letterSpacing="-1"
        >
          Aa
        </text>
        <rect x="158" y="306" width="176" height="9" rx="4.5" fill="#e3e6ea" />
        <rect x="158" y="328" width="138" height="9" rx="4.5" fill="#e3e6ea" />
        <rect x="158" y="350" width="158" height="9" rx="4.5" fill="#eceef0" />
        <rect x="158" y="386" width="70" height="40" rx="10" fill="#eff7fb" />
        <rect x="240" y="386" width="94" height="40" rx="10" fill="#eff7fb" />
      </g>
      <g transform="rotate(9 360 480)">
        <rect x="330" y="438" width="62" height="62" rx="12" fill={`url(#${uid}-metal)`} stroke="#c0c6ce" />
        <text
          x="361"
          y="481"
          textAnchor="middle"
          fill="#0c1b26"
          fontFamily="Instrument Sans, sans-serif"
          fontSize="24"
          fontWeight="600"
        >
          B
        </text>
      </g>
      <g transform="rotate(-12 120 476)">
        <rect x="88" y="440" width="56" height="56" rx="11" fill={`url(#${uid}-dark)`} />
        <text
          x="116"
          y="478"
          textAnchor="middle"
          fill="#ffffff"
          fontFamily="Instrument Sans, sans-serif"
          fontSize="21"
          fontWeight="600"
        >
          C
        </text>
      </g>
    </g>
  );
}

function DryBox({ uid }) {
  return (
    <g>
      <rect
        x="120"
        y="228"
        width="240"
        height="72"
        rx="20"
        fill={`url(#${uid}-dark)`}
        transform="rotate(-8 240 264)"
      />
      <rect
        x="130"
        y="238"
        width="220"
        height="52"
        rx="14"
        fill="#2a3037"
        opacity="0.75"
        transform="rotate(-8 240 264)"
      />
      <rect x="112" y="300" width="256" height="158" rx="32" fill={`url(#${uid}-metal)`} stroke="#b9c0c8" />
      <rect x="128" y="316" width="224" height="126" rx="22" fill="#f7f8f8" stroke="#e1e4e7" />
      <rect x="146" y="334" width="86" height="90" rx="14" fill="#e9ecef" />
      <rect x="160" y="350" width="26" height="58" rx="13" fill={`url(#${uid}-metal2)`} stroke="#c0c6ce" />
      <circle cx="173" cy="364" r="3" fill={`url(#${uid}-blue)`} />
      <circle cx="300" cy="374" r="26" fill="#ffffff" stroke="#d5d9de" strokeWidth="1.4" />
      <circle cx="300" cy="374" r="18" fill="#eff7fb" />
      <path d="M300 363v11l7 5" fill="none" stroke={`url(#${uid}-blue)`} strokeWidth="3" strokeLinecap="round" />
      <circle cx="288" cy="420" r="4.5" fill={`url(#${uid}-blue)`} />
      <rect x="250" y="340" width="28" height="10" rx="5" fill="#dde1e4" />
    </g>
  );
}

function Cleaning({ uid }) {
  return (
    <g>
      <rect x="100" y="252" width="280" height="206" rx="36" fill={`url(#${uid}-dark)`} />
      <rect x="118" y="270" width="244" height="170" rx="26" fill="#1b1f26" stroke="#3a4048" strokeWidth="1.2" />
      <path d="M170 252c18 14 122 14 140 0" fill="none" stroke="#8d949d" strokeWidth="2.5" strokeDasharray="5 5" />
      <circle cx="240" cy="252" r="11" fill="#3a4048" stroke="#6b727b" />
      <g transform="rotate(-16 190 360)">
        <rect x="180" y="318" width="15" height="104" rx="7.5" fill={`url(#${uid}-metal)`} stroke="#c0c6ce" />
        <path d="M187.5 318l-11-20h22z" fill={`url(#${uid}-blue)`} />
      </g>
      <g transform="rotate(12 296 360)">
        <rect x="288" y="330" width="14" height="82" rx="7" fill={`url(#${uid}-metal2)`} stroke="#c0c6ce" />
        <circle cx="295" cy="322" r="12" fill="none" stroke={`url(#${uid}-blue)`} strokeWidth="5" />
      </g>
      <rect x="214" y="360" width="62" height="46" rx="10" fill="#eef0f2" stroke="#cfd4d9" />
      <path d="M222 372h46M222 384h34M222 396h42" stroke="#b9c0c8" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function Generic({ uid }) {
  return (
    <g>
      <path
        d="M270 168c45 0 78 34 78 82 0 58-38 88-62 118-19 24-26 46-26 72"
        fill="none"
        stroke={`url(#${uid}-dark)`}
        strokeWidth="20"
        strokeLinecap="round"
      />
      <path
        d="M250 254c14-2 31 10 31 30 0 22-15 29-15 48 0 12 8 20 20 20"
        fill="none"
        stroke={`url(#${uid}-metal2)`}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M120 236c-18 32-18 96 0 128" fill="none" stroke={`url(#${uid}-blue)`} strokeWidth="7" strokeLinecap="round" />
      <path d="M92 214c-28 46-28 126 0 172" fill="none" stroke={`url(#${uid}-blue)`} strokeWidth="6" strokeLinecap="round" opacity="0.45" />
    </g>
  );
}
