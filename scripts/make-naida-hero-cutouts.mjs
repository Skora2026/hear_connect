/**
 * Builds the two Naída hero cut-outs from the client's transparent packshots.
 *
 * make-hero-cutouts.mjs removes a white studio background with a flood fill.
 * That works for most catalogue photos, but the Naída earhook is made of clear
 * plastic: the fill eats through it, which leaves dashes and stair-stepped
 * edges in the hero. The client packshots for these two models already carry a
 * real alpha channel, so they only need cropping and scaling.
 *
 * Output matches every other slide: same 900 x 1400 canvas, same fit box and
 * the same 31 px base line, so the picture does not jump when the hero rotates.
 *
 * Run: node scripts/make-naida-hero-cutouts.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(ROOT, "Hear Connect Client Files", "Packshots_Naida_L", "Packshots Naida L");
const OUT = path.join(ROOT, "public", "media", "hero");

const CANVAS_W = 900;
const CANVAS_H = 1400;
const FIT_W = 840;
const FIT_H = 1355;
const BOTTOM = 31;

// Ignore the faintest anti-aliasing when measuring the product.
const ALPHA_MIN = 8;

const SLIDES = [
  { slug: "phonak-naida-l-pr", model: "L-PR", colour: "P5" },
  { slug: "phonak-naida-l-up", model: "L-UP", colour: "P5" },
];

function sourceFile(model, colour) {
  const match = fs
    .readdirSync(SOURCE_DIR)
    .find((file) => file.includes(`_${model}_`) && file.endsWith(`-${colour}.png`));
  if (!match) throw new Error(`No ${model} ${colour} packshot in ${SOURCE_DIR}`);
  return path.join(SOURCE_DIR, match);
}

function alphaBounds(data, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < ALPHA_MIN) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < 0) throw new Error("Packshot is fully transparent");
  return { minX, minY, maxX, maxY };
}

async function build({ slug, model, colour }) {
  const src = sourceFile(model, colour);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const { minX, minY, maxX, maxY } = alphaBounds(data, width, height);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const rgba = Buffer.alloc(cropW * cropH * 4);

  for (let y = 0; y < cropH; y += 1) {
    for (let x = 0; x < cropW; x += 1) {
      const from = ((y + minY) * width + (x + minX)) * 4;
      const to = (y * cropW + x) * 4;
      rgba[to] = data[from];
      rgba[to + 1] = data[from + 1];
      rgba[to + 2] = data[from + 2];
      rgba[to + 3] = data[from + 3];
    }
  }

  const scale = Math.min(FIT_W / cropW, FIT_H / cropH);
  const w = Math.max(1, Math.round(cropW * scale));
  const h = Math.max(1, Math.round(cropH * scale));

  // Sharp's resize handles the alpha channel, so no premultiply step is needed.
  const product = await sharp(rgba, { raw: { width: cropW, height: cropH, channels: 4 } })
    .resize({ width: w, height: h, fit: "fill", kernel: "lanczos3" })
    .png()
    .toBuffer();

  const left = Math.round((CANVAS_W - w) / 2);
  const top = CANVAS_H - BOTTOM - h;

  await sharp({
    create: {
      width: CANVAS_W,
      height: CANVAS_H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: product, left: Math.max(0, left), top: Math.max(0, top) }])
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(path.join(OUT, `${slug}.webp`));

  console.log(`${slug}: product ${w}x${h} at ${Math.max(0, left)},${Math.max(0, top)}`);
}

for (const slide of SLIDES) {
  await build(slide);
}
