// Original warm ceramic cup icon on washi paper backdrop for Warm Cup (zero dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
function mix(a, b, t) { return a + (b - a) * t; }
function blend(dst, src, a) {
  const k = clamp(a, 0, 1);
  return [
    mix(dst[0], src[0], k),
    mix(dst[1], src[1], k),
    mix(dst[2], src[2], k)
  ];
}

// Deterministic round kiln iron speckles (smooth anti-aliased dots, never blocky squares).
const SPECKLES = [
  [0.37, 0.49, 0.0045, 0.28], [0.43, 0.56, 0.0038, 0.22], [0.51, 0.52, 0.0042, 0.25],
  [0.59, 0.48, 0.0040, 0.26], [0.62, 0.58, 0.0036, 0.24], [0.46, 0.64, 0.0041, 0.22],
  [0.55, 0.62, 0.0035, 0.20], [0.39, 0.61, 0.0034, 0.20], [0.52, 0.46, 0.0032, 0.22],
  [0.48, 0.58, 0.0028, 0.18], [0.60, 0.53, 0.0029, 0.20], [0.41, 0.52, 0.0030, 0.19],
  [0.56, 0.67, 0.0032, 0.18], [0.44, 0.69, 0.0030, 0.16]
];

function renderPixel(u, v) {
  // Soft warm paper background with gentle amber glow behind the cup
  const distGlow = Math.hypot((u - 0.5) * 1.12, (v - 0.54) * 1.02);
  const glow = (1 - smoothstep(0.08, 0.56, distGlow)) * 0.58;
  let col = blend([243, 237, 226], [233, 207, 174], glow);

  // Subtle wood coaster shadow
  const shD = Math.hypot((u - 0.5) / 0.32, (v - 0.78) / 0.048);
  if (shD < 1.18) {
    col = blend(col, [112, 88, 66], (1 - smoothstep(0.55, 1.18, shD)) * 0.24);
  }

  // Wooden coaster with smooth rounded pill side profile
  const coRx = 0.295;
  const coRy = 0.044;
  const topY = 0.736;
  const botY = 0.760;
  const edgeDTop = Math.hypot((u - 0.5) / coRx, (v - topY) / coRy);
  const edgeDBot = Math.hypot((u - 0.5) / coRx, (v - botY) / coRy);
  if (v >= topY && v <= botY && Math.abs(u - 0.5) <= coRx + 0.01) {
    const a = 1 - smoothstep(coRx - 0.005, coRx + 0.005, Math.abs(u - 0.5));
    const sideTone = mix(1.02, 0.82, Math.abs((u - 0.5) / coRx));
    col = blend(col, [126 * sideTone, 94 * sideTone, 67 * sideTone], a);
  }
  if (edgeDBot <= 1.03 && v >= botY) {
    const a = 1 - smoothstep(0.97, 1.03, edgeDBot);
    col = blend(col, [116, 86, 61], a);
  }
  if (edgeDTop <= 1.03) {
    const grain = Math.sin(u * 42 + Math.sin(v * 22) * 0.7) * 0.045;
    const wood = [176 + grain * 120, 141 + grain * 95, 108 + grain * 72];
    const ring = 1 - smoothstep(0.84, 0.89, Math.abs(edgeDTop - 0.86));
    const topCol = blend(wood, [128, 96, 68], (1 - ring) * 0.0);
    col = blend(col, topCol, 1 - smoothstep(0.97, 1.03, edgeDTop));
    // Subtle engraved groove
    const groove = 1 - smoothstep(0.01, 0.032, Math.abs(edgeDTop - 0.88));
    col = blend(col, [122, 92, 66], groove * 0.22);
  }

  // Gentle single-line steam wisps above the cup
  const wisps = [
    { x0: 0.435, amp: 0.022, phase: 0.2, yTop: 0.16, yBot: 0.365, w: 0.013 },
    { x0: 0.515, amp: 0.018, phase: 2.1, yTop: 0.13, yBot: 0.355, w: 0.012 },
    { x0: 0.585, amp: 0.016, phase: 4.0, yTop: 0.21, yBot: 0.365, w: 0.011 }
  ];
  for (const wisp of wisps) {
    if (v >= wisp.yTop - 0.02 && v <= wisp.yBot + 0.02) {
      const t = clamp((v - wisp.yTop) / (wisp.yBot - wisp.yTop), 0, 1);
      const cx = wisp.x0 + Math.sin(t * Math.PI * 1.9 + wisp.phase) * wisp.amp;
      const d = Math.abs(u - cx);
      const fade = Math.sin(t * Math.PI);
      const a = (1 - smoothstep(wisp.w * 0.35, wisp.w, d)) * fade * 0.40;
      col = blend(col, [138, 114, 92], a);
    }
  }

  // Ceramic handle-less yunomi cup
  const yTop = 0.405;
  const yBot = 0.728;
  // Soft foot shadow onto coaster
  const footSh = Math.hypot((u - 0.5) / 0.135, (v - 0.734) / 0.018);
  if (footSh < 1.15) {
    col = blend(col, [86, 62, 42], (1 - smoothstep(0.45, 1.15, footSh)) * 0.32);
  }

  if (v >= yTop - 0.04 && v <= yBot + 0.02) {
    const t = clamp((v - yTop) / (yBot - yTop), 0, 1);
    const halfW = 0.186 + Math.sin(t * Math.PI * 0.85) * 0.020 - Math.pow(t, 2.35) * 0.068;
    const dx = Math.abs(u - 0.5);
    if (v >= yTop && v <= yBot + 0.008 && dx <= halfW + 0.01) {
      const sideA = 1 - smoothstep(halfW - 0.005, halfW + 0.005, dx);
      const botA = 1 - smoothstep(yBot - 0.004, yBot + 0.004, v);
      const bodyAlpha = sideA * botA;
      const nx = clamp((u - 0.5) / halfW, -1, 1);
      const glazeShift = smoothstep(0.0, 0.82, t);
      let cup = [
        mix(146, 198, glazeShift),
        mix(108, 174, glazeShift),
        mix(82, 146, glazeShift)
      ];
      const light = clamp(-nx * 0.19 + 0.05, -0.22, 0.22);
      cup = cup.map(c => clamp(c * (1 + light), 0, 255));
      for (const [sx, sy, sr, sa] of SPECKLES) {
        const sd = Math.hypot(u - sx, v - sy);
        if (sd < sr * 1.4) {
          cup = blend(cup, [84, 62, 46], (1 - smoothstep(sr * 0.3, sr * 1.25, sd)) * sa);
        }
      }
      const rimBand = (1 - smoothstep(0.0, 0.08, t)) * 0.28;
      cup = blend(cup, [96, 68, 50], rimBand);
      const foot = smoothstep(0.92, 0.99, t);
      cup = blend(cup, [102, 82, 65], foot * 0.42);
      col = blend(col, cup, bodyAlpha);
    }

    // Cup rim oval and warm roasted tea surface
    const rimD = Math.hypot((u - 0.5) / 0.186, (v - yTop) / 0.036);
    if (rimD <= 1.04) {
      col = blend(col, [112, 80, 60], 1 - smoothstep(0.96, 1.04, rimD));
      col = blend(col, [196, 174, 148], (1 - smoothstep(0.81, 0.88, rimD)) * 0.9);
      const teaD = Math.hypot((u - 0.5) / 0.156, (v - (yTop + 0.008)) / 0.025);
      if (teaD <= 1.01) {
        let tea = [126, 78, 44];
        const glint = Math.hypot((u - 0.445) / 0.052, (v - (yTop + 0.004)) / 0.010);
        if (glint < 1) tea = blend(tea, [242, 218, 186], (1 - smoothstep(0.2, 1, glint)) * 0.38);
        col = blend(col, tea, 1 - smoothstep(0.90, 1.01, teaD));
      }
    }
  }

  return col.map(c => Math.round(clamp(c, 0, 255)));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (const oy of [0.25, 0.75]) {
        for (const ox of [0.25, 0.75]) {
          const [pr, pg, pb] = renderPixel((x + ox) / n, (y + oy) / n);
          r += pr; g += pg; b += pb;
        }
      }
      const off = row + 1 + x * 3;
      data[off] = Math.round(r / 4);
      data[off + 1] = Math.round(g / 4);
      data[off + 2] = Math.round(b / 4);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Regenerated smooth icons/app-180.png, app-192.png, app-512.png');
