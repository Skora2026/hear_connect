/**
 * Builds the transparent hero cut-outs.
 *
 * Every slide is laid on the same 900 x 1400 transparent canvas, so the products
 * change without the picture jumping. The layout copies the shipped Infinio
 * cut-out (770 x 1600): its base sits 31 px above the frame edge and the product
 * nearly fills the frame, so the other slides get the same line and the same fill.
 *
 * The catalogue photos are products on pure white with a soft table shadow and,
 * on two of them, a mirror reflection. The script finds the product's base row,
 * flood-fills the white background from the border, fades the alpha out over the
 * last stretch of white, clears the shadow and the reflection under the product,
 * then scales and places the product.
 *
 * The two Naída slides are not built here: their clear earhook loses chunks to
 * the flood fill, so they come from the client's transparent packshots through
 * make-naida-hero-cutouts.mjs instead.
 *
 * Run: node scripts/make-hero-cutouts.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "media", "hero");

const CANVAS_W = 900;
const CANVAS_H = 1400;
// The Infinio base is at 97.8% of its frame; these values copy that.
const FIT_W = 840;
const FIT_H = 1355;
const BOTTOM = 31;

// The photo background is pure white, so only white pixels count as background.
const LIGHT = 255;
const NEUTRAL = 0;
const FRINGE_LIGHT = 253;
const FRINGE_NEUTRAL = 3;
const FRINGE_PASSES = 2;
// Alpha fades out over the last stretch of white, which keeps clear plastic clear.
const SOFT_WHITE = 252;
const SOFT_RAMP = 12;
// Near the base, a pixel lighter than this is the soft contact shadow.
const SHADE_MAX = 145;
// The contact shadow lies in a flat band this tall, right at the base.
const BAND = 26;
const BAND_LIGHT = 158;
const BAND_NEUTRAL = 45;
// Smaller specks are dust from the photo, not product.
const ISLAND_MIN = 300;
// A row of product carries this many dark pixels; the pale reflection carries none.
const DARK = 120;
const DARK_MIN = 3;
// Specks this bright with too few neighbours are photo dust.
const FRINGE_DROP = 240;

const SLIDES = [
  { slug: "unitron-stride-v-pr", file: "public/media/products/unitron-stride-v-pr/01-front.webp" },
  { slug: "unitron-moxi-s-r", file: "public/media/products/unitron-moxi-s-r/01-front.webp" },
];

const luminance = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

const isLight = (r, g, b, light, neutral) =>
  Math.min(r, g, b) >= light && Math.max(r, g, b) - Math.min(r, g, b) <= neutral;

/**
 * The lowest row of the product itself.
 *
 * The mirror reflection under the product is pale grey, so it never holds dark
 * pixels, while the product above it does.
 */
function solidBase(data, width, height, channels) {
  for (let y = height - 1; y >= 0; y -= 1) {
    let dark = 0;
    for (let x = 0; x < width; x += 1) {
      const p = (y * width + x) * channels;
      if (luminance(data[p], data[p + 1], data[p + 2]) < DARK) dark += 1;
    }
    if (dark >= DARK_MIN) return y;
  }
  return height - 1;
}

/** Raw RGBA buffer plus a filled mask for the background. */
function backgroundMask(data, width, height, channels) {
  const total = width * height;
  const filled = new Uint8Array(total);
  const queue = [total];

  const seed = (x, y) => {
    const i = y * width + x;
    if (filled[i]) return;
    const p = i * channels;
    if (!isLight(data[p], data[p + 1], data[p + 2], LIGHT, NEUTRAL)) return;
    filled[i] = 1;
    queue.push(i);
  };

  for (let x = 0; x < width; x += 1) {
    seed(x, 0);
    seed(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    seed(0, y);
    seed(width - 1, y);
  }
  while (queue.length > 1) {
    const i = queue.pop();
    const x = i % width;
    const y = (i - x) / width;
    if (x > 0) seed(x - 1, y);
    if (x < width - 1) seed(x + 1, y);
    if (y > 0) seed(x, y - 1);
    if (y < height - 1) seed(x, y + 1);
  }

  // Bite into the white halo around the product, two pixels at a time.
  for (let pass = 0; pass < FRINGE_PASSES; pass += 1) {
    const add = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x;
        if (filled[i]) continue;
        const touches =
          (x > 0 && filled[i - 1]) ||
          (x < width - 1 && filled[i + 1]) ||
          (y > 0 && filled[i - width]) ||
          (y < height - 1 && filled[i + width]);
        if (!touches) continue;
        const p = i * channels;
        if (isLight(data[p], data[p + 1], data[p + 2], FRINGE_LIGHT, FRINGE_NEUTRAL)) add.push(i);
      }
    }
    if (!add.length) break;
    for (const i of add) filled[i] = 1;
  }

  return filled;
}

/**
 * Turns the mask into an alpha channel and feathers it by one pixel.
 *
 * Away from the background the alpha follows the whiteness of the pixel, so a
 * clear plastic earhook keeps its faint shape instead of breaking into streaks.
 */
function alphaFromMask(filled, width, height, data, channels) {
  const total = width * height;
  const alpha = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (filled[i]) continue;
    const p = i * channels;
    const pale = (SOFT_WHITE - luminance(data[p], data[p + 1], data[p + 2])) / SOFT_RAMP;
    alpha[i] = Math.max(0, Math.min(255, Math.round(pale * 255)));
  }

  const soft = new Uint8Array(total);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          sum += alpha[yy * width + xx];
          count += 1;
        }
      }
      soft[i] = Math.round(sum / count);
    }
  }
  return soft;
}

/** Removes small lone specks left by dust and photo grain. */
function dropIslands(alpha, width, height) {
  const total = width * height;
  const seen = new Uint8Array(total);
  const stack = [];

  for (let start = 0; start < total; start += 1) {
    if (seen[start] || alpha[start] < 8) continue;
    const part = [];
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      part.push(i);
      const x = i % width;
      const y = (i - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          const j = yy * width + xx;
          if (seen[j] || alpha[j] < 8) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (part.length >= ISLAND_MIN) continue;
    for (const i of part) alpha[i] = 0;
  }
}

/**
 * Clears thin near-white fringes at the silhouette.
 *
 * The photo edge carries a pale halo, so a few bright pixels keep a little
 * alpha. They are thin; the product itself is not, so they read as dust.
 */
function cleanFringe(alpha, data, width, height, channels) {
  const drop = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      if (alpha[i] < 8) continue;
      const p = i * channels;
      if (luminance(data[p], data[p + 1], data[p + 2]) < FRINGE_DROP) continue;
      let near = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          if (alpha[(y + dy) * width + (x + dx)] >= 8) near += 1;
        }
      }
      if (near < 4) drop.push(i);
    }
  }
  for (const i of drop) alpha[i] = 0;
}

/**
 * Keeps only the biggest opaque shape.
 *
 * Leftover pieces of the table shadow can float free under the product. Once the
 * shadow is cut, nothing else in the photo belongs to the product.
 */
function keepMainBlob(alpha, width, height) {
  const total = width * height;
  const label = new Int32Array(total).fill(-1);
  const areas = [];
  const stack = [];

  for (let start = 0; start < total; start += 1) {
    if (label[start] >= 0 || alpha[start] < 8) continue;
    const id = areas.length;
    let area = 0;
    stack.push(start);
    label[start] = id;
    while (stack.length) {
      const i = stack.pop();
      area += 1;
      const x = i % width;
      const y = (i - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          const j = yy * width + xx;
          if (label[j] >= 0 || alpha[j] < 8) continue;
          label[j] = id;
          stack.push(j);
        }
      }
    }
    areas.push(area);
  }

  if (areas.length < 2) return;
  let main = 0;
  for (let i = 1; i < areas.length; i += 1) if (areas[i] > areas[main]) main = i;
  for (let i = 0; i < total; i += 1) {
    if (alpha[i] >= 8 && label[i] !== main) alpha[i] = 0;
  }
}

/**
 * Clears the pale grey wings of the contact shadow beside the product base.
 *
 * The wings are neutral and light, while the product's own lowest rows are dark,
 * so a colour test inside a short band at the base is safe.
 */
function trimBaseBand(alpha, data, width, height, channels, base) {
  const from = Math.max(0, base - BAND);
  for (let y = from; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      if (!alpha[i]) continue;
      const p = i * channels;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      if (luminance(r, g, b) < BAND_LIGHT) continue;
      if (Math.max(r, g, b) - Math.min(r, g, b) > BAND_NEUTRAL) continue;
      alpha[i] = 0;
    }
  }
}

/**
 * Cuts the table shadow and the mirror reflection under the product.
 *
 * Everything below the base row goes. In each column the pale pixels between the
 * product and the base row go too, so the shadow does not cling to the base.
 */
function trimShadow(alpha, data, width, height, channels, base) {
  for (let y = base + 1; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) alpha[y * width + x] = 0;
  }

  for (let x = 0; x < width; x += 1) {
    let last = -1;
    for (let y = base; y >= 0; y -= 1) {
      const i = y * width + x;
      if (alpha[i] < 8) continue;
      const p = i * channels;
      if (luminance(data[p], data[p + 1], data[p + 2]) >= SHADE_MAX) continue;
      last = y;
      break;
    }
    if (last < 0) continue;
    for (let y = last + 1; y <= base; y += 1) alpha[y * width + x] = 0;
  }
}

function bounds(alpha, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (alpha[y * width + x] < 8) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return { minX, minY, maxX, maxY };
}

/** Trims to the product, scales it to the fit box and lays it on the canvas. */
async function layOut(input, alpha, width, height, channels, target) {
  const { minX, minY, maxX, maxY } = bounds(alpha, width, height);
  if (maxX < 0) throw new Error(`${target}: nothing left after the cut-out`);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const rgba = Buffer.alloc(cropW * cropH * 4);

  for (let y = 0; y < cropH; y += 1) {
    for (let x = 0; x < cropW; x += 1) {
      const src = ((y + minY) * width + (x + minX)) * channels;
      const dst = (y * cropW + x) * 4;
      rgba[dst] = input[src];
      rgba[dst + 1] = input[src + 1];
      rgba[dst + 2] = input[src + 2];
      rgba[dst + 3] = alpha[(y + minY) * width + (x + minX)];
    }
  }

  const scale = Math.min(FIT_W / cropW, FIT_H / cropH);
  const w = Math.max(1, Math.round(cropW * scale));
  const h = Math.max(1, Math.round(cropH * scale));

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
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(path.join(OUT, `${target}.webp`));

  console.log(`${target}: product ${w}x${h} at ${Math.max(0, left)},${Math.max(0, top)}`);
}

async function build(slide) {
  const src = path.join(ROOT, slide.file);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const base = solidBase(data, width, height, channels);
  const filled = backgroundMask(data, width, height, channels);
  const alpha = alphaFromMask(filled, width, height, data, channels);

  cleanFringe(alpha, data, width, height, channels);
  trimShadow(alpha, data, width, height, channels, base);
  trimBaseBand(alpha, data, width, height, channels, base);
  dropIslands(alpha, width, height);
  keepMainBlob(alpha, width, height);
  await layOut(data, alpha, width, height, channels, slide.slug);
}

for (const slide of SLIDES) {
  await build(slide);
}
