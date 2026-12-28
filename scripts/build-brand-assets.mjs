/**
 * Brand asset builder.
 *
 * Takes the client's background-removed lockup (the supplied artwork, untouched
 * apart from trimming) and produces:
 *
 *   public/media/brand/hear-connect-logo.webp     full stacked lockup, transparent
 *   public/media/brand/hear-connect-emblem.webp   the emblem alone, transparent (header/footer)
 *   public/favicon.ico                            16 / 32 / 48 px, on white
 *   public/favicon-48x48.png                      48 px   (Google search needs a multiple of 48)
 *   public/favicon-96x96.png                      96 px
 *   public/favicon-192x192.png                    192 px
 *   public/apple-touch-icon.png                   180 px, opaque
 *
 * Usage: node scripts/build-brand-assets.mjs <source.webp>
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) {
  console.error("Pass the source artwork: node scripts/build-brand-assets.mjs <source.webp>");
  process.exit(1);
}

const OUT_BRAND = "public/media/brand";
const OUT_ROOT = "public";

await mkdir(OUT_BRAND, { recursive: true });

const { width, height } = await sharp(src).metadata();
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const channels = info.channels;
const alphaAt = (x, y) => data[(y * width + x) * channels + (channels - 1)];
const px = (x, y) => [0, 1, 2].map((c) => data[(y * width + x) * channels + c]);

/* ---------- split the lockup into bands (emblem / wordmark / tagline) ---------- */

const rowCounts = [];
for (let y = 0; y < height; y++) {
  let n = 0;
  for (let x = 0; x < width; x++) if (alphaAt(x, y) > 24) n++;
  rowCounts.push(n);
}

const bands = [];
let start = -1;
for (let y = 0; y < height; y++) {
  const filled = rowCounts[y] > 0;
  if (filled && start === -1) start = y;
  if (!filled && start !== -1) {
    bands.push([start, y - 1]);
    start = -1;
  }
}
if (start !== -1) bands.push([start, height - 1]);

function bounds([top, bottom]) {
  let minX = width;
  let maxX = 0;
  for (let y = top; y <= bottom; y++) {
    for (let x = 0; x < width; x++) {
      if (alphaAt(x, y) <= 24) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  return { left: minX, top, width: maxX - minX + 1, height: bottom - top + 1 };
}

const boxes = bands.map(bounds);
console.log("source", width + "x" + height, "channels", channels);
boxes.forEach((b, i) => console.log(" band", i, JSON.stringify(b)));

const emblemBox = boxes[0];
const pad = Math.round(Math.min(emblemBox.width, emblemBox.height) * 0.05);
const crop = {
  left: Math.max(0, emblemBox.left - pad),
  top: Math.max(0, emblemBox.top - pad),
  width: Math.min(width - Math.max(0, emblemBox.left - pad), emblemBox.width + pad * 2),
  height: Math.min(height - Math.max(0, emblemBox.top - pad), emblemBox.height + pad * 2),
};
console.log("emblem crop", JSON.stringify(crop));

/* ---------- colour sample ---------- */

const hexOf = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function dominant(box, { minAlpha = 240 } = {}) {
  const tally = new Map();
  for (let y = box.top; y < box.top + box.height; y++) {
    for (let x = box.left; x < box.left + box.width; x++) {
      if (alphaAt(x, y) < minAlpha) continue;
      const [r, g, b] = px(x, y);
      const key = `${r >> 3},${g >> 3},${b >> 3}`;
      const entry = tally.get(key) || [0, 0, 0, 0];
      entry[0] += r;
      entry[1] += g;
      entry[2] += b;
      entry[3] += 1;
      tally.set(key, entry);
    }
  }
  const best = [...tally.values()].sort((a, b) => b[3] - a[3])[0];
  if (!best) return null;
  return { hex: hexOf(best[0] / best[3], best[1] / best[3], best[2] / best[3]), count: best[3] };
}

function dominantFamily(box, test) {
  const tally = new Map();
  for (let y = box.top; y < box.top + box.height; y++) {
    for (let x = box.left; x < box.left + box.width; x++) {
      if (alphaAt(x, y) < 250) continue;
      const c = px(x, y);
      if (!test(c[0], c[1], c[2])) continue;
      const key = `${c[0] >> 2},${c[1] >> 2},${c[2] >> 2}`;
      const entry = tally.get(key) || [0, 0, 0, 0];
      entry[0] += c[0];
      entry[1] += c[1];
      entry[2] += c[2];
      entry[3] += 1;
      tally.set(key, entry);
    }
  }
  const best = [...tally.values()].sort((a, b) => b[3] - a[3])[0];
  if (!best) return null;
  return { hex: hexOf(best[0] / best[3], best[1] / best[3], best[2] / best[3]), count: best[3], hexes: [...tally.values()].sort((a, b) => b[3] - a[3]).slice(0, 4).map((e) => hexOf(e[0] / e[3], e[1] / e[3], e[2] / e[3])) };
}

const all = { left: 0, top: 0, width, height };
const blueish = (r, g, b) => b > 90 && b > r + 40 && g < b;
const orangeish = (r, g, b) => r > 170 && g > 90 && g < 190 && b < 90;

console.log("emblem dominant", dominant(emblemBox)?.hex);
console.log("emblem blue", JSON.stringify(dominantFamily(emblemBox, blueish)));
console.log("emblem orange", JSON.stringify(dominantFamily(emblemBox, orangeish)));
if (boxes[1]) console.log("wordmark dominant", dominant(boxes[1])?.hex, "blue", JSON.stringify(dominantFamily(boxes[1], blueish)));
console.log("whole-lockup blue", dominantFamily(all, blueish)?.hex);

/* ---------- full lockup, transparent, trimmed ---------- */

const trimmed = await sharp(src).ensureAlpha().trim({ threshold: 6 }).toBuffer({ resolveWithObject: true });
await sharp(trimmed.data)
  .resize({ width: 1200, withoutEnlargement: true })
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(path.join(OUT_BRAND, "hear-connect-logo.webp"));

/* ---------- emblem for the header / footer ---------- */

const emblem = await sharp(src)
  .ensureAlpha()
  .extract(crop)
  .resize({ height: 320, withoutEnlargement: true })
  .toBuffer({ resolveWithObject: true });

await sharp(emblem.data)
  .webp({ quality: 92, alphaQuality: 100 })
  .toFile(path.join(OUT_BRAND, "hear-connect-emblem.webp"));
console.log("emblem", emblem.info.width + "x" + emblem.info.height);

/* ---------- favicons: the emblem, padded on a white tile ---------- */

async function tile(size) {
  const inner = Math.round(size * 0.86);
  const icon = await sharp(src)
    .ensureAlpha()
    .extract(crop)
    .resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
    .composite([{ input: icon, gravity: "centre" }])
    .png()
    .toBuffer();
}

const png16 = await tile(16);
const png32 = await tile(32);
const png48 = await tile(48);
const png96 = await tile(96);
const png192 = await tile(192);
const apple = await tile(180);

await writeFile(path.join(OUT_ROOT, "favicon-48x48.png"), png48);
await writeFile(path.join(OUT_ROOT, "favicon-96x96.png"), png96);
await writeFile(path.join(OUT_ROOT, "favicon-192x192.png"), png192);
await writeFile(path.join(OUT_ROOT, "apple-touch-icon.png"), apple);

/* A real multi-resolution .ico (PNG-compressed entries, valid in Chrome/Edge/Firefox). */
const icoSizes = [16, 32, 48];
const icoImages = [png16, png32, png48];
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoSizes.length, 4);
const entries = [];
let offset = 6 + 16 * icoSizes.length;
for (let i = 0; i < icoSizes.length; i++) {
  const entry = Buffer.alloc(16);
  const size = icoSizes[i];
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(icoImages[i].length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += icoImages[i].length;
  entries.push(entry);
}
await writeFile(path.join(OUT_ROOT, "favicon.ico"), Buffer.concat([header, ...entries, ...icoImages]));

console.log("wrote logo, emblem, favicon.ico, 48/96/192 png and apple-touch-icon");
