/**
 * Builds HomelyBlock brand and PWA icons from the selected logo artwork.
 *
 * Source: brand/source/homelyblock-logo.jpg
 * Outputs:
 *   public/brand/logo-mark.png          transparent UI mark
 *   public/brand/logo-lockup.png        wordmark lockup
 *   public/brand/og.png                 1200x630 social image
 *   public/icons/*.png                  favicon / PWA / Apple icons
 *   src/app/favicon.ico
 *
 * Usage: node scripts/generate-pwa-icons.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "brand/source/homelyblock-logo.jpg");
const BRAND = join(ROOT, "public/brand");
const ICONS = join(ROOT, "public/icons");
const FAVICON = join(ROOT, "src/app/favicon.ico");

const MARK_CROP = { left: 142, top: 164, width: 156, height: 132 };
const ICON_BG = { r: 7, g: 22, b: 18, alpha: 1 };
const BG = { r: 2, g: 20, b: 20 };

function ensureDirs() {
  mkdirSync(BRAND, { recursive: true });
  mkdirSync(ICONS, { recursive: true });
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function dilateMask(mask, width, height, radius) {
  const next = Buffer.alloc(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let on = 0;
      for (let dy = -radius; dy <= radius && !on; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (mask[ny * width + nx]) {
            on = 1;
            break;
          }
        }
      }
      next[y * width + x] = on;
    }
  }
  return next;
}

async function keyedMark() {
  const upscaled = await sharp(SOURCE)
    .extract(MARK_CROP)
    .median(3)
    .resize({ width: 1248, kernel: "lanczos3" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = upscaled;
  const out = Buffer.from(data);
  const width = info.width;
  const height = info.height;
  const core = Buffer.alloc(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = out[i];
      const g = out[i + 1];
      const b = out[i + 2];
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      let alpha = 0;
      if (luma >= 48) alpha = 255;
      else if (luma > 24) alpha = Math.round(((luma - 24) / 24) * 255);

      if (alpha === 0) {
        out[i] = 0;
        out[i + 1] = 0;
        out[i + 2] = 0;
        out[i + 3] = 0;
        continue;
      }

      if (alpha < 255) {
        const a = alpha / 255;
        out[i] = clamp(Math.round((r - BG.r * (1 - a)) / a), 0, 255);
        out[i + 1] = clamp(Math.round((g - BG.g * (1 - a)) / a), 0, 255);
        out[i + 2] = clamp(Math.round((b - BG.b * (1 - a)) / a), 0, 255);
      }
      out[i + 3] = alpha;
      if (alpha >= 140) core[y * width + x] = 1;
    }
  }

  const keep = dilateMask(core, width, height, 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (keep[y * width + x]) continue;
      const i = (y * width + x) * 4;
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
    }
  }

  return sharp(out, {
    raw: { width, height, channels: 4 },
  })
    .trim({ threshold: 12 })
    .png()
    .toBuffer();
}

async function squareMark(mark, size, padRatio) {
  const pad = Math.round(size * padRatio);
  const inner = size - pad * 2;
  const fitted = await sharp(mark)
    .resize({
      width: inner,
      height: inner,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: fitted, gravity: "centre" }])
    .png()
    .toBuffer();
}

async function iconOnBackground(mark, size, padRatio) {
  const overlay = await squareMark(mark, size, padRatio);
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: ICON_BG,
    },
  })
    .composite([{ input: overlay, gravity: "centre" }])
    .png()
    .toBuffer();
}

function pngsToIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = 6 + images.length * 16;
  for (const image of images) {
    const entry = Buffer.alloc(16);
    entry[0] = image.size >= 256 ? 0 : image.size;
    entry[1] = image.size >= 256 ? 0 : image.size;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += image.buffer.length;
  }

  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)]);
}

async function writePng(path, buffer) {
  await sharp(buffer).png({ compressionLevel: 9 }).toFile(path);
  console.log(`wrote ${path.replace(`${ROOT}/`, "")}`);
}

async function main() {
  ensureDirs();
  const mark = await keyedMark();

  const markUi = await squareMark(mark, 512, 0.06);
  await writePng(join(BRAND, "logo-mark.png"), markUi);

  const lockup = await sharp(SOURCE)
    .resize({ width: 1600, kernel: "lanczos3" })
    .sharpen({ sigma: 0.6 })
    .png()
    .toBuffer();
  await writePng(join(BRAND, "logo-lockup.png"), lockup);

  const og = await sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 3,
      background: { r: 4, g: 16, b: 16 },
    },
  })
    .composite([
      {
        input: await sharp(lockup)
          .resize({ width: 1200, height: 630, fit: "contain", background: { r: 4, g: 16, b: 16 } })
          .png()
          .toBuffer(),
        gravity: "centre",
      },
    ])
    .png()
    .toBuffer();
  await writePng(join(BRAND, "og.png"), og);

  const files = [
    ["icon-192.png", await iconOnBackground(mark, 192, 0.16)],
    ["icon-512.png", await iconOnBackground(mark, 512, 0.16)],
    ["icon-maskable-512.png", await iconOnBackground(mark, 512, 0.22)],
    ["apple-touch-icon.png", await iconOnBackground(mark, 180, 0.16)],
    ["favicon-32.png", await iconOnBackground(mark, 32, 0.1)],
    ["favicon-16.png", await iconOnBackground(mark, 16, 0.08)],
  ];

  for (const [name, buffer] of files) {
    await writePng(join(ICONS, name), buffer);
  }

  const ico = pngsToIco([
    { size: 16, buffer: files.find(([name]) => name === "favicon-16.png")[1] },
    { size: 32, buffer: files.find(([name]) => name === "favicon-32.png")[1] },
    { size: 48, buffer: await iconOnBackground(mark, 48, 0.1) },
  ]);
  writeFileSync(FAVICON, ico);
  console.log("wrote src/app/favicon.ico");
}

await main();
