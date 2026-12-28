/**
 * Imports the curated images from "Hear Connect Client Files" into public/media.
 *
 * The client pack is print-grade: TIFF, CMYK, AVIF and up to 14,800 px. Browsers (and the
 * admin upload middleware) do not accept most of that, so this script converts the handful of
 * files the shop actually uses into three sRGB WebP sizes:
 *
 *   <name>.webp      1400 px  product page gallery
 *   <name>-800.webp   800 px  listing cards and cart lines
 *   <name>-160.webp   160 px  gallery thumbnails
 *
 * Run with:  npm run media:import
 * Source files stay untracked; only the converted output is committed.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SOURCE = path.join(ROOT, "Hear Connect Client Files");
const OUT = path.join(ROOT, "public", "media");

const SIZES = [
  { suffix: "", width: 1400, quality: 78 },
  { suffix: "-800", width: 800, quality: 76 },
  { suffix: "-160", width: 160, quality: 72 },
];

/** Curated picks from the pack. Everything else (34 TIFFs, duplicates, print masters) is skipped. */
const MANIFEST = [
  // ---- Unitron Vivante: Moxi V-R ----
  ["Vivante product images/UH_Packshot_VivanteMoxiV-RLeftLeftReceiverP6Platinum_RBG7850x7850.jpg", "products/unitron-moxi-v-r/01-front.webp"],
  ["Vivante product images/UH_Packshot_VivanteMoxiV-RLeftLeftReceiverP7Pewter_CMYK7850x7850.jpg", "products/unitron-moxi-v-r/02-pewter.webp"],
  ["Vivante product images/UH_Packshot_V-R-RT_ChargerOpenedWithHIs_075-5874-P6.jpg", "products/unitron-moxi-v-r/03-charger.webp"],
  ["Vivante product images/UH_Pic_VivanteEcommFamilyPackshot_900x560_EN.jpg", "products/unitron-moxi-v-r/04-family.webp"],

  // ---- Unitron Vivante: Moxi V-312 ----
  ["Moxi V-312 Product Images/2024-02-04_22-09-13/UH_Packshot_VivanteMoxi-V-312Left_RightReceiverP7PewterActualSize-RGB_050-6824-P7.png", "products/unitron-moxi-v-312/01-front.webp"],
  ["Moxi V-312 Product Images/2024-02-04_22-09-13/UH_Packshot_VivanteMoxi-V-312Left_RightReceiverP4EspressoActualSize-RGB_050-6824-P4.png", "products/unitron-moxi-v-312/02-espresso.webp"],
  ["Moxi V-312 Product Images/2024-02-04_22-09-13/UH_Packshot_VivanteMoxi-V-312Left_RightReceiverR8SandActualSize-RGB_050-6824-R8.png", "products/unitron-moxi-v-312/03-sand.webp"],

  // ---- Unitron Smile: Moxi S-R ----
  ["Smile Product Imagery/UH_Packshot_Moxi-S-R-LeftLeftReceiverP6Platinum_RGB7850x7850.jpg", "products/unitron-moxi-s-r/01-front.webp"],
  ["Smile Product Imagery/UH_Pic_ChargerG0-RIC-S-Empty-075-5889.jpg", "products/unitron-moxi-s-r/02-chargergo.webp"],
  ["Smile Product Imagery/UH_Pic_Charger-RIC-S-Empty-075-5888.jpg", "products/unitron-moxi-s-r/03-charger.webp"],

  // ---- Unitron Vivante: Stride V-PR ----
  ["Product images for Vivante Extension/UH_Packshot_Stride-V-PR_Left-Hook-7850x7850px_050-6830-P4 (1).png", "products/unitron-stride-v-pr/01-front.webp"],
  ["Product images for Vivante Extension/UH_Packshot_Stride-V-PR_Left-Hook-7850x7850px_050-6830-P6 (1).png", "products/unitron-stride-v-pr/02-graphite.webp"],
  ["Product images for Vivante Extension/UH_Packshot_Stride-V-PR_Left-Hook-7850x7850px_050-6830-R8 (2).png", "products/unitron-stride-v-pr/03-sand.webp"],

  // ---- Unitron Vivante: Moxi V-RT ----
  ["Vivante product images/UH_Packshot_VivanteMoxiV-RTLeftLRightReceiverP8Charcoal_CMYK7850x7850.jpg", "products/unitron-moxi-v-rt/01-front.webp"],
  ["Vivante product images/UH_Packshot_VivanteMoxiV-RTLeftLRightReceiverR8Sand_CMYK7850x7850.jpg", "products/unitron-moxi-v-rt/02-sand.webp"],
  ["Vivante product images/UH_Packshot_V-R-RT_ChargerOpenedWithHIs_075-5874-P6.jpg", "products/unitron-moxi-v-rt/03-charger.webp"],

  // ---- Unitron Vivante: Moxi V-RS ----
  ["Vivante RS Product Images/UH_Packshot_MoxiV-RSLeftLeftReceiveractualsizeRGB_850x850px_050-6478-P8.png", "products/unitron-moxi-v-rs/01-front.webp"],
  ["Vivante RS Product Images/UH_Packshot_MoxiV-RSLeftLeftReceiveractualsizeCMYK_850x850px_050-6478-P6.png", "products/unitron-moxi-v-rs/02-platinum.webp"],
  ["Vivante RS Product Images/UH_Packshot_MoxiV-RSChargerOpenHearingAidsCMYK_5000x5000_050-6478-P8.png", "products/unitron-moxi-v-rs/03-charger-open.webp"],
  ["Vivante RS Product Images/UH_Packshot_MoxiV-RSChargerClosedactualsizeRGB_2500x2500.png", "products/unitron-moxi-v-rs/04-charger-closed.webp"],

  // ---- Unitron Smile: Moxi S-RT ----
  ["Smile Product Imagery/UH_Packshot_Moxi-S-R-LeftLeftReceiverP6Platinum_RGB7850x7850.jpg", "products/unitron-moxi-s-rt/01-front.webp"],
  ["Smile Product Imagery/UH_Pic_ChargerG0-RIC-S-Empty-075-5889.jpg", "products/unitron-moxi-s-rt/02-chargergo.webp"],
  ["Vivante product images/UH_Packshot_V-R-RT_ChargerOpenedWithHIs_075-5874-P6.jpg", "products/unitron-moxi-s-rt/03-charger.webp"],

  // ---- Unitron Vivante: Stride V-M, V-SP & V-UP ----
  ["Product images for Vivante Extension/UH_Packshot_Vivante-RIC-BTE-P6-CMYK-actualsize_1250x850px.jpg", "products/unitron-stride-v-m/01-front.webp"],
  ["Vivante product images/UH_Packshot_VivanteFamily_1700x850.jpg", "products/unitron-stride-v-m/02-lineup.webp"],
  ["Product images for Vivante Extension/UH_Packshot_Vivante-RIC-BTE-RGB_12000x7850.jpg", "products/unitron-stride-v-sp/01-front.webp"],
  ["Vivante RS Product Images/UH_Packshot_VivanteMoxi-BluBTE-ITE-RGB_14800x7850.jpg", "products/unitron-stride-v-sp/02-bte-family.webp"],
  ["Product images for Vivante Extension/UH_Packshot_Vivante-RIC-BTE-RGB_12000x7850.jpg", "products/unitron-stride-v-up/01-front.webp"],
  ["Vivante product images/UH_Pic_VivanteEcommFamilyPackshot_900x560_EN.jpg", "products/unitron-stride-v-up/02-family.webp"],

  // ---- Phonak Audeo Infinio ----
  ["ph-packshot-audeo-i-r-x-receiver-050-1050-p1-1920x1920.avif", "products/phonak-audeo-infinio/01-front.webp"],
  ["ph-pic-audeo-infinio-beautyshot-p3-ne-1920x1920.avif", "products/phonak-audeo-infinio/02-lifestyle.webp"],
  ["phonak-infinio-ultra-sphere-contents.jpg.jpeg", "products/phonak-audeo-infinio/03-box-contents.webp"],

  // ---- Phonak Audeo Lumity ----
  ["download (1).jpg.jpeg", "products/phonak-audeo-lumity/01-front.webp"],
  ["images.jpg.jpeg", "products/phonak-audeo-lumity/02-pair.webp"],
  ["Phonak-Audeo-Lumity-image-1200-x-800-1024x683.jpg.jpeg", "products/phonak-audeo-lumity/03-charger.webp"],

  // ---- Phonak Virto P-Titanium (custom IIC) ----
  ["packshots_virto_p/packshots_virto_p/PH_Packshot_Virto_P_-Titanium_IIC_10_Omni_F22_SU0_left.tif", "products/phonak-virto-p-titanium/01-front.webp"],
  ["packshots_virto_p/packshots_virto_p/PH_Packshot_Virto_P_-Titanium_IIC_10_Omni_F22_SU0_right.tif", "products/phonak-virto-p-titanium/02-right.webp"],

  // ---- Phonak Naida L-PR ----
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-PR_050-1069-P5.png", "products/phonak-naida-l-pr/01-front.webp"],
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-PR_050-1069-P6.png", "products/phonak-naida-l-pr/02-graphite.webp"],
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-PR_050-1069-P8.png", "products/phonak-naida-l-pr/03-black.webp"],

  // ---- Phonak Naida L-UP ----
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-UP_050-1074-P5.png", "products/phonak-naida-l-up/01-front.webp"],
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-UP_050-1074-P1.png", "products/phonak-naida-l-up/02-beige.webp"],
  ["Packshots_Naida_L/Packshots Naida L/PH_Packshot_Naída_L-UP_050-1074-P6.png", "products/phonak-naida-l-up/03-graphite.webp"],

  // ---- Phonak Virto P (custom fit) ----
  ["packshots_virto_p/packshots_virto_p/PH_Packshot_Virto_P_ITC_312_DIR_pair_F06_S06_PB.tif", "products/phonak-virto-p/01-front.webp"],
  ["packshots_virto_p/packshots_virto_p/PH_Packshot_Virto_P_CIC_10_Omni_F06_S14_left.tif", "products/phonak-virto-p/02-cic.webp"],
  ["packshots_virto_p/packshots_virto_p/PH_Packshot_Virto_P_MC_10_Omni_F06_S14_right_VC.tif", "products/phonak-virto-p/03-mc.webp"],

  // ---- Accessories ----
  ["roger_on/roger_on/PH_Packshot_Roger_On_front_perspective_056-3010-P5.png", "products/phonak-roger-on/01-front.webp"],
  ["roger_on/roger_on/PH_Packshot_Roger_On_front_056-3010-P5.png", "products/phonak-roger-on/02-top.webp"],
  ["roger_on/roger_on/PH_Packshot_Roger_On_in_docking_station_056-3010-P5.png", "products/phonak-roger-on/03-dock.webp"],

  ["RogerSelectZIP/Roger Select/Packshot_Roger_Select_front_052-3471-000P5.jpg", "products/phonak-roger-select/01-front.webp"],
  ["RogerSelectZIP/Roger Select/Packshot_Roger_Select_lying_052-3471-000P5.jpg", "products/phonak-roger-select/02-angle.webp"],
  ["RogerSelectZIP/Roger Select/Packshot_Roger_Select_P5_with_docking_station.jpg", "products/phonak-roger-select/03-dock.webp"],

  ["TV-Connector/TV-Connector/Packshot_TV_Connector_perspective1_076-3002.jpg", "products/phonak-tv-connector/01-front.webp"],
  ["TV-Connector/TV-Connector/Packshot_TV_Connector_perspective2_076-3002.jpg", "products/phonak-tv-connector/02-angle.webp"],

  // ---- Brand assets ----
  ["hear_connect_logo_transparent-1.png", "brand/hear-connect-logo.webp"],
  ["download (1).jpg.jpeg", "brand/phonak-authorised-dealer.webp"],
];

const VIDEO = ["linkedin-video.mp4", "video/hear-connect-intro.mp4"];

let written = 0;
let skipped = 0;
const failures = [];

for (const [from, to] of MANIFEST) {
  const source = path.join(SOURCE, from);
  if (!fs.existsSync(source)) {
    skipped += 1;
    failures.push(`missing source: ${from}`);
    continue;
  }

  const target = path.join(OUT, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });

  try {
    for (const size of SIZES) {
      const outPath = size.suffix
        ? target.replace(/\.webp$/, `${size.suffix}.webp`)
        : target;

      await sharp(source, { failOn: "none" })
        .rotate()
        .flatten({ background: "#ffffff" })
        .resize({ width: size.width, withoutEnlargement: true, fit: "inside" })
        .toColourspace("srgb")
        .webp({ quality: size.quality, effort: 5 })
        .toFile(outPath);

      written += 1;
    }
  } catch (error) {
    const hint = /channel limit/i.test(error.message)
      ? " (CMYK print master with a spot channel - convert it in Photoshop or use a PNG export)"
      : "";
    failures.push(`${from}: ${error.message}${hint}`);
  }
}

const videoSource = path.join(SOURCE, VIDEO[0]);
if (fs.existsSync(videoSource)) {
  const videoTarget = path.join(OUT, VIDEO[1]);
  fs.mkdirSync(path.dirname(videoTarget), { recursive: true });
  fs.copyFileSync(videoSource, videoTarget);
  written += 1;
}

function folderSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? folderSize(full) : fs.statSync(full).size;
  }
  return total;
}

console.log(`wrote ${written} files, skipped ${skipped} sources`);
if (failures.length) console.log(failures.join("\n"));
if (fs.existsSync(OUT)) {
  console.log(`public/media is ${(folderSize(OUT) / 1024 / 1024).toFixed(2)} MB`);
}
