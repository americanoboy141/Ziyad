/* Gold Miner Idle - icon generator.
   Draws every icon with code (no external image files) and writes PNG.
   Run: node tools/make-icons.js */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

/* ---------- tiny PNG writer ---------- */

const CRC_TABLE = (function () {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function writePng(file, width, height, rgba) {
  /* filter 2 (Up) keeps the vertical gradient cheap to compress */
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const o = y * (stride + 1);
    raw[o] = 2;
    for (let i = 0; i < stride; i++) {
      const cur = rgba[y * stride + i];
      const up = y > 0 ? rgba[(y - 1) * stride + i] : 0;
      raw[o + 1 + i] = (cur - up) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  /* bit depth */
  ihdr[9] = 6;  /* RGBA */
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
  return png.length;
}

/* ---------- drawing ---------- */

function canvas(size) {
  const px = new Float64Array(size * size * 4);
  return { size: size, px: px };
}

function blend(c, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= c.size || y >= c.size || a <= 0) return;
  const i = (y * c.size + x) * 4;
  const dstA = c.px[i + 3];
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return;
  c.px[i] = (r * a + c.px[i] * dstA * (1 - a)) / outA;
  c.px[i + 1] = (g * a + c.px[i + 1] * dstA * (1 - a)) / outA;
  c.px[i + 2] = (b * a + c.px[i + 2] * dstA * (1 - a)) / outA;
  c.px[i + 3] = outA;
}

function hex(s) {
  return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }

/* rounded rectangle background with vertical gradient */
function drawBackground(c, top, bottom, radiusFrac) {
  const S = c.size;
  const rad = S * radiusFrac;
  for (let y = 0; y < S; y++) {
    const t = y / (S - 1);
    const col = mixColor(hex(top), hex(bottom), t);
    for (let x = 0; x < S; x++) {
      /* rounded corner coverage */
      let a = 1;
      const cx = Math.min(x + 0.5, S - (x + 0.5));
      const cy = Math.min(y + 0.5, S - (y + 0.5));
      if (cx < rad && cy < rad) {
        const dx = rad - cx;
        const dy = rad - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        a = Math.max(0, Math.min(1, rad - d + 0.5));
      }
      blend(c, x, y, col[0], col[1], col[2], a);
    }
  }
  /* soft warm glow near the bottom */
  const gx = S * 0.5;
  const gy = S * 0.9;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (x - gx) / (S * 0.62);
      const dy = (y - gy) / (S * 0.42);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1) blend(c, x, y, 236, 179, 74, 0.16 * (1 - d) * (1 - d));
    }
  }
}

function polygon(pts) { return pts; }

/* scanline polygon fill with 3x supersampling */
function fillPolygon(c, pts, color, alpha) {
  const S = c.size;
  const xs = pts.map(function (p) { return p[0]; });
  const ys = pts.map(function (p) { return p[1]; });
  const minY = Math.max(0, Math.floor(Math.min.apply(null, ys)));
  const maxY = Math.min(S - 1, Math.ceil(Math.max.apply(null, ys)));
  const SS = 3;
  for (let y = minY; y <= maxY; y++) {
    for (let x = Math.max(0, Math.floor(Math.min.apply(null, xs))); x <= Math.min(S - 1, Math.ceil(Math.max.apply(null, xs))); x++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          let inside = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const xi = pts[i][0], yi = pts[i][1];
            const xj = pts[j][0], yj = pts[j][1];
            if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
          }
          if (inside) hit++;
        }
      }
      if (hit) {
        const cov = hit / (SS * SS);
        /* solid fill, then slope shading is added by the caller */
        blend(c, x, y, color[0], color[1], color[2], cov * (alpha == null ? 1 : alpha));
      }
    }
  }
}

/* radial gold vein drawn as a thick line */
function vein(c, x0, y0, x1, y1, width, color, alpha) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = lerp(x0, x1, t);
    const cy = lerp(y0, y1, t);
    const w = width;
    for (let y = Math.floor(cy - w); y <= Math.ceil(cy + w); y++) {
      for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= w) blend(c, x, y, color[0], color[1], color[2], alpha * Math.min(1, w - d + 0.5));
      }
    }
  }
}

function sparkle(c, cx, cy, r, color, alpha) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = Math.abs(x + 0.5 - cx) / r;
      const dy = Math.abs(y + 0.5 - cy) / r;
      /* four-point star: |dx|+|dy| weighted plus soft core */
      const star = Math.max(0, 1 - (Math.sqrt(dx) + Math.sqrt(dy)) / 1.35);
      const core = Math.max(0, 1 - Math.hypot(dx, dy) / 0.9);
      const a = Math.max(star, core * 0.9);
      if (a > 0) blend(c, x, y, color[0], color[1], color[2], a * alpha);
    }
  }
}

function downsample(c, outSize) {
  const S = c.size;
  const scale = S / outSize;
  const out = Buffer.alloc(outSize * outSize * 4);
  for (let y = 0; y < outSize; y++) {
    for (let x = 0; x < outSize; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      const x0 = Math.floor(x * scale), x1 = Math.min(S, Math.ceil((x + 1) * scale));
      const y0 = Math.floor(y * scale), y1 = Math.min(S, Math.ceil((y + 1) * scale));
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const i = (sy * S + sx) * 4;
          const pa = c.px[i + 3];
          r += c.px[i] * pa; g += c.px[i + 1] * pa; b += c.px[i + 2] * pa;
          a += pa; n++;
        }
      }
      const o = (y * outSize + x) * 4;
      if (a > 0) {
        /* posterize a little: flat areas compress well and keep the drawn look */
        const q = function (v) { return Math.round(Math.round(v / 8) * 8); };
        out[o] = Math.min(255, q(r / a));
        out[o + 1] = Math.min(255, q(g / a));
        out[o + 2] = Math.min(255, q(b / a));
        out[o + 3] = Math.round(Math.min(255, q((a / n) * 255)));
      }
    }
  }
  return out;
}

/* ---------- the icon art ---------- */

function renderIcon(size, opts) {
  const opts2 = opts || {};
  const SS = 2;
  const S = size * SS;
  const c = canvas(S);

  const bgTop = opts2.bgTop || '#221a15';
  const bgBottom = opts2.bgBottom || '#100c0a';
  drawBackground(c, bgTop, bgBottom, opts2.square ? 0 : 0.22);

  /* ground / depth lines */
  const groundY = S * 0.86;
  fillPolygon(c, polygon([
    [0, groundY], [S, groundY - S * 0.02], [S, S], [0, S]
  ]), hex('#0b0807'), 0.55);

  /* rock body */
  const cx = S * 0.5;
  const cy = S * 0.53;
  const R = S * 0.33;
  const rockPts = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const rr = R * (0.9 + 0.13 * Math.sin(i * 2.1 + 1.2));
    rockPts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92]);
  }
  /* drop shadow */
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (x - cx) / (R * 1.05);
      const dy = (y - (cy + R * 0.95)) / (R * 0.24);
      const d = Math.hypot(dx, dy);
      if (d < 1) blend(c, x, y, 0, 0, 0, 0.35 * (1 - d));
    }
  }

  fillPolygon(c, rockPts, hex('#6d7178'), 1);

  /* light from top-left: shade inside the rock */
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      if (c.px[i + 3] <= 0.02) continue;
      /* only shade the rock area: recompute point-in-polygon is costly; use distance mask */
      const dx = (x - cx) / R;
      const dy = (y - cy) / (R * 0.92);
      const d = Math.hypot(dx, dy);
      if (d > 1.02) continue;
      const light = Math.max(0, Math.min(1, (-(dx * 0.62 + dy * 0.78) + 0.55) / 1.1));
      const shade = mixColor(hex('#3f4349'), hex('#9aa0a8'), light);
      c.px[i] = lerp(c.px[i], shade[0], 0.75);
      c.px[i + 1] = lerp(c.px[i + 1], shade[1], 0.75);
      c.px[i + 2] = lerp(c.px[i + 2], shade[2], 0.75);
    }
  }

  /* cracks: one long break across the rock, two short branches */
  vein(c, cx - R * 0.78, cy - R * 0.42, cx - R * 0.12, cy - R * 0.02, S * 0.009, hex('#3a3f45'), 0.9);
  vein(c, cx - R * 0.12, cy - R * 0.02, cx + R * 0.55, cy - R * 0.34, S * 0.008, hex('#3a3f45'), 0.8);
  vein(c, cx - R * 0.12, cy - R * 0.02, cx - R * 0.02, cy + R * 0.45, S * 0.007, hex('#3a3f45'), 0.65);

  /* gold veins: a rich seam running down-left, plus one branch */
  const gold = hex('#f4c04a');
  const goldLight = hex('#ffe08a');
  vein(c, cx - R * 0.62, cy + R * 0.52, cx - R * 0.06, cy + R * 0.02, S * 0.021, gold, 1);
  vein(c, cx - R * 0.06, cy + R * 0.02, cx + R * 0.5, cy + R * 0.26, S * 0.016, gold, 1);
  vein(c, cx - R * 0.52, cy + R * 0.42, cx - R * 0.12, cy + R * 0.08, S * 0.008, goldLight, 0.9);
  vein(c, cx - R * 0.02, cy + R * 0.05, cx + R * 0.28, cy + R * 0.17, S * 0.006, goldLight, 0.75);

  /* gold nugget on top */
  const nx = cx + R * 0.44;
  const ny = cy - R * 0.5;
  for (let y = Math.floor(ny - R * 0.2); y <= Math.ceil(ny + R * 0.2); y++) {
    for (let x = Math.floor(nx - R * 0.2); x <= Math.ceil(nx + R * 0.2); x++) {
      const dx = (x + 0.5 - nx) / (R * 0.17);
      const dy = (y + 0.5 - ny) / (R * 0.15);
      const d = Math.hypot(dx, dy);
      if (d < 1) {
        const col = mixColor(hex('#ffeaa8'), hex('#e0a52e'), Math.min(1, d * 0.9));
        blend(c, x, y, col[0], col[1], col[2], Math.min(1, (1 - d) * 3));
      }
    }
  }

  /* sparkles */
  sparkle(c, cx - R * 0.72, cy - R * 0.58, R * 0.17, hex('#fff3c4'), 0.95);
  sparkle(c, cx + R * 0.8, cy + R * 0.18, R * 0.1, hex('#ffe7a3'), 0.7);

  if (opts2.vignette !== false) {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = (x - S / 2) / (S * 0.72);
        const dy = (y - S / 2) / (S * 0.72);
        const d = Math.hypot(dx, dy);
        if (d > 0.55) blend(c, x, y, 0, 0, 0, Math.min(0.3, (d - 0.55) * 0.5));
      }
    }
  }

  return downsample(c, size);
}

/* ---------- output ---------- */

/* PNG files are build output, not source: icons/icon.svg is the source art. */
const out = [
  { file: 'build/icons/icon-192.png', size: 192, opts: { square: false } },
  { file: 'build/icons/icon-512.png', size: 512, opts: { square: false } },
  { file: 'build/icons/icon-512-maskable.png', size: 512, opts: { square: true, vignette: true } },
  { file: 'build/icons/apple-touch-icon.png', size: 180, opts: { square: true } },
  { file: 'build/icons/favicon-32.png', size: 32, opts: { square: true, vignette: false } },

  /* Android launcher icons */
  { file: 'build/icons/ic_launcher-48.png', size: 48, opts: { square: true } },
  { file: 'build/icons/ic_launcher-72.png', size: 72, opts: { square: true } },
  { file: 'build/icons/ic_launcher-96.png', size: 96, opts: { square: true } },
  { file: 'build/icons/ic_launcher-144.png', size: 144, opts: { square: true } },
  { file: 'build/icons/ic_launcher-192.png', size: 192, opts: { square: true } }
];

let total = 0;
out.forEach(function (o) {
  const rgba = renderIcon(o.size, o.opts);
  const bytes = writePng(o.file, o.size, o.size, rgba);
  total += bytes;
  console.log(o.file + '  ' + o.size + 'x' + o.size + '  ' + (bytes / 1024).toFixed(1) + ' KB');
});
console.log('cəmi ' + (total / 1024).toFixed(1) + ' KB');
