// Generates all Bakhte AI PWA PNG icons with a tiny dependency-free PNG encoder.
// The mark matches client/public/favicon.svg: violet→cyan gradient tile with a white sparkle.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'client', 'public', 'icons');

const STOPS = [
  { t: 0, rgb: [0x6c, 0x5c, 0xe7] },
  { t: 0.5, rgb: [0x8b, 0x5c, 0xf6] },
  { t: 1, rgb: [0x06, 0xb6, 0xd4] },
];

function gradientAt(t) {
  const clamped = Math.min(1, Math.max(0, t));
  for (let i = 0; i < STOPS.length - 1; i += 1) {
    const a = STOPS[i];
    const b = STOPS[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const k = (clamped - a.t) / (b.t - a.t);
      return [
        a.rgb[0] + (b.rgb[0] - a.rgb[0]) * k,
        a.rgb[1] + (b.rgb[1] - a.rgb[1]) * k,
        a.rgb[2] + (b.rgb[2] - a.rgb[2]) * k,
      ];
    }
  }
  return STOPS[STOPS.length - 1].rgb;
}

function inRoundedRect(x, y, radius) {
  // x,y in [0,1], radius relative to side length
  if (x < 0 || x > 1 || y < 0 || y > 1) return false;
  const dx = Math.max(radius - x, 0, x - (1 - radius));
  const dy = Math.max(radius - y, 0, y - (1 - radius));
  return dx * dx + dy * dy <= radius * radius;
}

function inSparkle(x, y, cx, cy, r) {
  // 4-point star: astroid |dx|^0.5 + |dy|^0.5 <= r^0.5
  const dx = Math.abs(x - cx);
  const dy = Math.abs(y - cy);
  return Math.sqrt(dx) + Math.sqrt(dy) <= Math.sqrt(r);
}

function inCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function renderIcon(size, { rounded = true } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 3; // supersampling for smooth edges
  const radius = 0.28;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let bgCoverage = 0;
      let whiteCoverage = 0;
      let dimCoverage = 0;

      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;

          const insideTile = rounded ? inRoundedRect(x, y, radius) : true;
          if (!insideTile) continue;
          bgCoverage += 1;

          if (inSparkle(x, y, 0.484, 0.447, 0.275 * 0.275)) whiteCoverage += 1;
          if (inCircle(x, y, 0.734, 0.258, 0.053)) whiteCoverage += 1;
          if (inCircle(x, y, 0.266, 0.719, 0.036)) dimCoverage += 1;
        }
      }

      const total = SS * SS;
      const i = (py * size + px) * 4;
      if (bgCoverage === 0) {
        rgba[i] = 0;
        rgba[i + 1] = 0;
        rgba[i + 2] = 0;
        rgba[i + 3] = 0;
        continue;
      }

      const t = (px / size + py / size) / 2;
      let [r, g, b] = gradientAt(t);

      const dimAlpha = dimCoverage / total * 0.72;
      const whiteAlpha = whiteCoverage / total;
      // Blend smaller accent dot (72% opacity), then main sparkle (100% white).
      const dimWeight = Math.min(1, dimAlpha);
      r = r * (1 - dimWeight) + 255 * dimWeight;
      g = g * (1 - dimWeight) + 255 * dimWeight;
      b = b * (1 - dimWeight) + 255 * dimWeight;

      const w = Math.min(1, whiteAlpha);
      r = r * (1 - w) + 255 * w;
      g = g * (1 - w) + 255 * w;
      b = b * (1 - w) + 255 * w;

      rgba[i] = Math.round(r);
      rgba[i + 1] = Math.round(g);
      rgba[i + 2] = Math.round(b);
      rgba[i + 3] = Math.round((bgCoverage / total) * 255);
    }
  }
  return rgba;
}

// --- Minimal PNG encoder ---------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const TARGETS = [
  { file: 'icon-192.png', size: 192, rounded: true },
  { file: 'icon-512.png', size: 512, rounded: true },
  { file: 'maskable-512.png', size: 512, rounded: false },
  { file: 'apple-touch-icon-180.png', size: 180, rounded: false },
  { file: 'favicon-32.png', size: 32, rounded: true },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const target of TARGETS) {
  const rgba = renderIcon(target.size, { rounded: target.rounded });
  const png = encodePng(target.size, target.size, rgba);
  fs.writeFileSync(path.join(OUT_DIR, target.file), png);
  console.log(`wrote ${target.file} (${target.size}x${target.size}, ${png.length} bytes)`);
}
