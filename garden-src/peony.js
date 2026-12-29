const PEO_PETAL = rampLUT([
  [0.00, hex('#310915')], [0.14, hex('#501126')], [0.27, hex('#771c3a')],
  [0.40, hex('#9c2b50')], [0.52, hex('#c23f65')], [0.64, hex('#de5f7d')],
  [0.75, hex('#f18ba1')], [0.85, hex('#f9b7c4')], [0.94, hex('#ffdedd')], [1.00, hex('#fff7ef')]
]);
const PEO_PALE = rampLUT([
  [0.00, hex('#531125')], [0.18, hex('#85203e')], [0.36, hex('#b33e5c')],
  [0.52, hex('#d9627e')], [0.66, hex('#f08ea6')], [0.79, hex('#fbc0ca')],
  [0.90, hex('#ffe0dd')], [1.00, hex('#fffaf3')]
]);
const PEO_GREEN = rampLUT([
  [0.00, hex('#06140c')], [0.20, hex('#102e1c')], [0.40, hex('#214a2b')],
  [0.60, hex('#3e713d')], [0.78, hex('#71964f')], [0.91, hex('#b0bf6c')], [1.00, hex('#e4dca0')]
]);
const PEO_GOLD = rampLUT([
  [0.00, hex('#4c2b0d')], [0.25, hex('#8b5a17')], [0.50, hex('#c9912f')],
  [0.72, hex('#efc95a')], [0.88, hex('#ffe58e')], [1.00, hex('#fff9de')]
]);

const PEO_R0 = 136;
const PEO_BX = 288, PEO_BY = 922, PEO_H = 470;
const PEO_D0 = 14.00, PEO_SPAN = 2.20, PEO_LIFE = 2.30;
const PEO_END = 18.80;
const PEO_LAYERS = [
  { k: 7, len: 1.04, r0: 0.170, w: 0.62, tiltOpen: 1.21, curlOpen: 0.18, curlClose: 1.55, cup: 0.20, ruffle: 0.085, lift: 0.0, tone: 0.00 },
  { k: 8, len: 0.95, r0: 0.140, w: 0.60, tiltOpen: 1.10, curlOpen: 0.25, curlClose: 1.55, cup: 0.23, ruffle: 0.095, lift: 1.2, tone: 0.02 },
  { k: 9, len: 0.83, r0: 0.110, w: 0.58, tiltOpen: 0.98, curlOpen: 0.32, curlClose: 1.50, cup: 0.26, ruffle: 0.100, lift: 2.3, tone: 0.04 },
  { k: 9, len: 0.70, r0: 0.085, w: 0.57, tiltOpen: 0.84, curlOpen: 0.40, curlClose: 1.45, cup: 0.28, ruffle: 0.105, lift: 3.4, tone: 0.06 },
  { k: 8, len: 0.56, r0: 0.062, w: 0.55, tiltOpen: 0.70, curlOpen: 0.50, curlClose: 1.40, cup: 0.29, ruffle: 0.105, lift: 4.5, tone: 0.08 },
  { k: 7, len: 0.43, r0: 0.042, w: 0.52, tiltOpen: 0.57, curlOpen: 0.62, curlClose: 1.35, cup: 0.29, ruffle: 0.105, lift: 5.6, tone: 0.10 },
  { k: 5, len: 0.30, r0: 0.024, w: 0.46, tiltOpen: 0.45, curlOpen: 0.74, curlClose: 1.30, cup: 0.27, ruffle: 0.095, lift: 6.7, tone: 0.13 }
];
const PEO_LEAVES = [
  { s: 0.200, side: -1, len: 132, phase: 0.3 },
  { s: 0.335, side: 1, len: 116, phase: 1.5 },
  { s: 0.455, side: -1, len: 96, phase: 2.7 }
];

function peoGrow(t) { return smoothstep(clamp((t - 0.62) / 4.30, 0, 1)); }
function peoSway(t) {
  return 0.060 * Math.sin(t * 0.83 + 0.4) + 0.026 * Math.sin(t * 1.72 + 1.1) + 0.012 * Math.sin(t * 2.55 + 0.2);
}
function peoTheta(t) { return peoSway(t) * smoothstep(clamp((t - 1.1) / 2.6, 0, 1)); }
function peoHeadCenter(t) {
  const g = peoGrow(t), th = peoTheta(t);
  return [PEO_BX + PEO_H * g * Math.sin(th), PEO_BY - PEO_H * g * Math.cos(th)];
}
function peoRotBase(lx, ly, t) {
  const th = peoTheta(t), c = Math.cos(th), s = Math.sin(th);
  return [PEO_BX + lx * c - ly * s, PEO_BY + lx * s + ly * c];
}
function peoLayerOpen(t, li) {
  return smoothstep(clamp((t - (2.86 + li * 0.36)) / 3.40, 0, 1));
}
function peoBloom(t) { return smoothstep(clamp((t - 2.75) / 5.65, 0, 1)); }
function peoRoll(t) { return 0.042 * Math.sin(t * 0.31 + 0.3) + 0.012 * Math.sin(t * 0.67 + 1.2); }
function peoYaw(t) { return 0.30 * Math.sin(t * 0.46 + 0.7) + 0.10 * Math.sin(t * 0.93 + 1.2); }
function peoTilt(t) { return 0.075 * Math.sin(t * 0.39 + 0.3) + 0.030 * Math.sin(t * 0.77 + 1.1); }

function peoFrame(t) {
  const hc = peoHeadCenter(t);
  const roll = peoRoll(t), yaw = peoYaw(t), tilt = peoTilt(t);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(tilt), sp = Math.sin(tilt);
  function at(x, y, z) {
    const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
    const x2 = x1 * cy + z * sy, z2 = -x1 * sy + z * cy;
    const y3 = y1 * cp - z2 * sp, z3 = y1 * sp + z2 * cp;
    const persp = 1 + z3 / 1500;
    return [hc[0] + x2 * persp, hc[1] + y3 * persp, z3];
  }
  function nm(x, y, z) {
    const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
    const x2 = x1 * cy + z * sy, z2 = -x1 * sy + z * cy;
    return [x2, y1 * cp - z2 * sp, y1 * sp + z2 * cp];
  }
  return { at, nm, hc };
}

const PEO_LIGHT = (() => {
  const v = [-0.36, -0.54, 0.76], n = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / n, v[1] / n, v[2] / n];
})();
const PEO_HALF = (() => {
  const v = [-0.17, -0.25, 0.95], n = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / n, v[1] / n, v[2] / n];
})();

const PEO_NU = 10, PEO_NV = 6, PEO_NP = PEO_NU * PEO_NV;
const PEO_PX = new Float32Array(PEO_NP), PEO_PY = new Float32Array(PEO_NP), PEO_PZ = new Float32Array(PEO_NP);
const PEO_SX = new Float32Array(PEO_NP), PEO_SY = new Float32Array(PEO_NP), PEO_SD = new Float32Array(PEO_NP);
const PEO_SR = new Float32Array(PEO_NP), PEO_SG = new Float32Array(PEO_NP), PEO_SB = new Float32Array(PEO_NP), PEO_ST = new Float32Array(PEO_NP);
const PEO_RA = new Float32Array(PEO_NU), PEO_ZA = new Float32Array(PEO_NU), PEO_BA = new Float32Array(PEO_NU), PEO_WA = new Float32Array(PEO_NU);
const PEO_SS = {
  sx: new Float32Array(64), sy: new Float32Array(64), dp: new Float32Array(64),
  rr: new Float32Array(64), gg: new Float32Array(64), bb: new Float32Array(64), bt: new Float32Array(64)
};

const PEO_DUST = [];
{
  for (let i = 0; i < 820; i++) {
    const h1 = hash1(9100 + i * 1.29), h2 = hash1(9200 + i * 2.73), h3 = hash1(9300 + i * 3.41);
    const h4 = hash1(9400 + i * 4.91), h5 = hash1(9500 + i * 5.17);
    const birth = PEO_D0 + 0.05 + PEO_SPAN * clamp(0.56 * h2 + 0.27 * h3 + 0.17 * h4, 0, 1);
    let hx, hy, hz, col;
    if (h1 < 0.80) {
      const ang = h5 * TAU, rad = PEO_R0 * Math.sqrt(h2) * (0.28 + 0.72 * h4);
      hx = Math.cos(ang) * rad; hy = Math.sin(ang) * rad; hz = 22 + 62 * h3;
      col = sampleLUT(PEO_PETAL, clamp(0.55 + 0.32 * h4 + 0.1 * h3, 0, 1));
    } else {
      const ang = h5 * TAU, rad = PEO_R0 * 0.18 * Math.sqrt(h2);
      hx = Math.cos(ang) * rad; hy = Math.sin(ang) * rad; hz = 60 + 26 * h3;
      col = sampleLUT(PEO_GOLD, 0.56 + 0.36 * h4);
    }
    const start = peoFrame(birth).at(hx, hy, hz);
    PEO_DUST.push({ sx: start[0], sy: start[1], birth, phase: h3 * TAU, ha: h4, hb: h5, col });
  }
}

const PLANT = {
  cycle: 23,
  reducedTime: 10.8,
  word: ASCII_ALPHABET,
  bgStops: [
    hex('#2c1722'), hex('#23151d'), hex('#131419'), hex('#0a0a0d'), hex('#050506')
  ],
  bgCenter: [288, 430], bgRadius: [310, 520], bgVignette: 0.12,
  field: [0.016, 0.011, 0.015],
  bokehColors: [hex('#df8fa1'), hex('#eab088'), hex('#e5c577'), hex('#8aaf88')],
  bokehCount: 10,
  bloomStrength: 0.83,
  seedPos: [288, 916],
  contact: {
    dz: 0.026, radius: 4, shadow: 0.68, lip: 0.52,
    lipColor: [1.0, 0.89, 0.88], maxShadow: 0.72, maxLip: 0.46
  },

  build(t, e) {
    let seedAlpha = 0;
    if (t < 1.05) {
      seedAlpha = smoothstep(clamp(t / 0.24, 0, 1)) * (1 - smoothstep(clamp((t - 0.58) / 0.34, 0, 1)));
      seedAlpha *= 0.92 + 0.08 * Math.sin(t * 22);
    }
    if (t < 0.7 || t > PEO_END) return { seedAlpha };

    const grow = peoGrow(t), bloom = peoBloom(t);
    const theta = peoTheta(t), cth = Math.cos(theta), sth = Math.sin(theta);
    const fr = peoFrame(t);
    const coreScale = 0.14 + 0.86 * Math.pow(bloom, 0.84);
    const coreR = 29 * coreScale;

    e.addCenter(fr.hc[0], fr.hc[1], coreR * 1.06, coreR * 0.96);
    e.decorateRing(fr.hc[0], fr.hc[1], coreR * 1.95, coreR * 1.86,
      (coreR * 1.06) / (coreR * 1.95) * 0.98, 931, 0.78, 1.20, 0.18);

    if (grow > 0.012) {
      const NU = 16, NV = 4;
      for (let i = 0; i < NU; i++) {
        const s = i / (NU - 1);
        const bendX = 10 * Math.sin(Math.PI * s);
        const ly = -PEO_H * grow * s;
        const w = (16.5 - 6.0 * s) * (0.55 + 0.45 * grow);
        for (let j = 0; j < NV; j++) {
          const v = j / (NV - 1) * 2 - 1;
          const lx = bendX + v * w;
          const id = i * NV + j, o = PEO_SS;
          o.sx[id] = PEO_BX + lx * cth - ly * sth;
          o.sy[id] = PEO_BY + lx * sth + ly * cth;
          o.dp[id] = 10 + 2.4 * (1 - v * v);
          const tone = clamp(0.24 + 0.22 * (1 - v * v) + 0.12 * Math.sin(s * 17 + t * 1.1) * 0.5
            + 0.10 * Math.sin(t * 1.4 + s * 9), 0, 1);
          const c = sampleLUT(PEO_GREEN, tone);
          o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
          o.bt[id] = PEO_D0 + 0.26 + PEO_SPAN * clamp(0.42 * hash1(11 + i * 3.1 + j * 1.7)
            + 0.38 * s + 0.12 * Math.abs(v), 0, 1);
        }
      }
      e.surface(NU, NV, PEO_SS.sx, PEO_SS.sy, PEO_SS.dp, PEO_SS.rr, PEO_SS.gg, PEO_SS.bb, PEO_SS.bt, 10);
    }

    for (let c = 0; c < PEO_LEAVES.length; c++) {
      const leaf = PEO_LEAVES[c];
      const lg = smoothstep(clamp((grow - leaf.s * 0.84 + 0.06) / 0.22, 0, 1));
      if (lg <= 0.02) continue;
      const side = leaf.side;
      const bx = 10 * Math.sin(Math.PI * leaf.s);
      const by = -PEO_H * leaf.s * grow;
      const angBase = (side > 0 ? -0.68 - 0.07 * c : Math.PI + 0.68 + 0.07 * c) + 0.05 * Math.sin(t * 0.55 + leaf.phase);
      const petLen = 64 * (0.9 + 0.12 * Math.sin(leaf.phase + 1.2)) * lg;
      const px = bx + Math.cos(angBase) * petLen;
      const py = by + Math.sin(angBase) * petLen;

      {
        const NU = 6, NV = 3;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const cx = bx + (px - bx) * u, cy = by + (py - by) * u;
          const w = 2.8 * (1 - 0.3 * u);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const x = cx - Math.sin(angBase) * v * w;
            const y = cy + Math.cos(angBase) * v * w;
            const id = i * NV + j, o = PEO_SS;
            o.sx[id] = PEO_BX + x * cth - y * sth;
            o.sy[id] = PEO_BY + x * sth + y * cth;
            o.dp[id] = 8;
            const col = sampleLUT(PEO_GREEN, 0.20 + 0.12 * (1 - v * v));
            o.rr[id] = col[0]; o.gg[id] = col[1]; o.bb[id] = col[2];
            o.bt[id] = PEO_D0 + 0.40 + PEO_SPAN * clamp(0.5 * hash1(350 + c * 11 + i) + 0.28 * u, 0, 1);
          }
        }
        e.surface(NU, NV, PEO_SS.sx, PEO_SS.sy, PEO_SS.dp, PEO_SS.rr, PEO_SS.gg, PEO_SS.bb, PEO_SS.bt, 180 + c);
      }

      for (let m = 0; m < 3; m++) {
        const ang = angBase + (m === 0 ? -0.52 : (m === 2 ? 0.52 : 0)) + 0.065 * Math.sin(t * 0.72 + leaf.phase + m);
        const Lleaf = leaf.len * (m === 1 ? 1.0 : 0.76) * lg
          * (0.94 + 0.12 * hash1(410 + c * 13 + m));
        const NU = 8, NV = 4;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const shape = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.035))), 0.62)
            * (0.62 + 0.38 * Math.sin(Math.PI * u));
          const w = Lleaf * 0.30 * shape * (1 + 0.07 * Math.sin(u * 21 + c * 1.7 + m * 1.3));
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const x = px + Math.cos(ang) * Lleaf * u * 0.92 - Math.sin(ang) * v * w;
            const y = py + Math.sin(ang) * Lleaf * u * 0.92 + Math.cos(ang) * v * w + 26 * u * u * (0.3 + 0.7 * lg);
            const id = i * NV + j, o = PEO_SS;
            o.sx[id] = PEO_BX + x * cth - y * sth;
            o.sy[id] = PEO_BY + x * sth + y * cth;
            o.dp[id] = 14 + 3.5 * Math.sin(Math.PI * u);
            const vein = Math.abs(v) < 0.16 ? 0.09 : 0;
            const tone = clamp(0.15 + 0.30 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.04))
              + 0.13 * (1 - v * v) + 0.07 * Math.sin(u * 17 + t * 0.8 + c * 1.4 + m) * 0.5 + vein, 0, 1);
            const col = sampleLUT(PEO_GREEN, tone);
            o.rr[id] = col[0]; o.gg[id] = col[1]; o.bb[id] = col[2];
            o.bt[id] = PEO_D0 + 0.08 + PEO_SPAN * clamp(0.50 * hash1(510 + c * 31 + m * 11 + i * 1.7 + j * 0.7)
              + 0.29 * u + 0.14 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, PEO_SS.sx, PEO_SS.sy, PEO_SS.dp, PEO_SS.rr, PEO_SS.gg, PEO_SS.bb, PEO_SS.bt, 200 + c * 10 + m);
      }
    }

    {
      const k = 6;
      for (let p = 0; p < k; p++) {
        const phi = TAU * p / k + 0.33;
        const cp = Math.cos(phi), sp = Math.sin(phi);
        const Ls = PEO_R0 * 0.64 * smoothstep(clamp((grow - 0.28) / 0.4, 0, 1));
        if (Ls < 2) continue;
        const NU = 8, NV = 4;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const r = PEO_R0 * 0.09 + Ls * u;
          const w = Ls * 0.36 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const x = cp * r - sp * v * w;
            const y = sp * r + cp * v * w;
            const z = -26 + 10 * u;
            const hp = fr.at(x, y, z);
            const id = i * NV + j, o = PEO_SS;
            o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
            const tone = clamp(0.18 + 0.25 * Math.sin(Math.PI * u) + 0.10 * (1 - v * v)
              + 0.06 * Math.sin(p * 2.1 + u * 6), 0, 1);
            const col = sampleLUT(PEO_GREEN, tone);
            o.rr[id] = col[0]; o.gg[id] = col[1]; o.bb[id] = col[2]; o.bt[id] = 999;
          }
        }
        e.surface(NU, NV, PEO_SS.sx, PEO_SS.sy, PEO_SS.dp, PEO_SS.rr, PEO_SS.gg, PEO_SS.bb, PEO_SS.bt, 240 + p);
      }
    }

    const du = 1 / (PEO_NU - 1);
    for (let li = 0; li < PEO_LAYERS.length; li++) {
      const L = PEO_LAYERS[li];
      const open = peoLayerOpen(t, li);
      const tilt = mix(0.06, L.tiltOpen, open);
      const curl = mix(L.curlClose, L.curlOpen, open);
      const growth = 0.16 + 0.84 * Math.pow(open, 0.78);
      const zBase = L.lift * open;
      for (let p = 0; p < L.k; p++) {
        const lv = 1 + 0.075 * Math.sin(p * 2.7 + li * 2.1 + 0.6) + 0.05 * Math.sin(p * 1.3 + li * 0.5);
        const Lp = PEO_R0 * L.len * lv * growth;
        const r0 = PEO_R0 * L.r0 * (0.30 + 0.70 * Math.pow(open, 0.6));
        const phi = TAU * p / L.k + li * 0.27 + 0.075 * Math.sin(p * 2.13 + li * 1.7);
        const cp = Math.cos(phi), sp = Math.sin(phi);
        PEO_RA[0] = r0; PEO_ZA[0] = zBase; PEO_BA[0] = tilt;
        for (let i = 0; i < PEO_NU; i++) {
          const u = i * du;
          if (i > 0) {
            const um = (i - 0.5) * du, bm = tilt + curl * um * um;
            PEO_RA[i] = PEO_RA[i - 1] + Lp * du * Math.sin(bm);
            PEO_ZA[i] = PEO_ZA[i - 1] + Lp * du * Math.cos(bm);
          }
          PEO_BA[i] = tilt + curl * u * u;
          const shape = Math.pow(Math.max(0, Math.sin(Math.PI * (u * 0.93 + 0.035))), 0.55)
            * (0.68 + 0.32 * Math.sin(Math.PI * u));
          PEO_WA[i] = Lp * L.w * shape * (1 + 0.055 * Math.sin(p * 3.1 + li * 1.5 + 1.1));
        }
        for (let i = 0; i < PEO_NU; i++) {
          const u = i * du, cb = Math.cos(PEO_BA[i]), sb = Math.sin(PEO_BA[i]);
          const shapeCup = 0.60 + 0.40 * Math.sin(Math.PI * u);
          for (let j = 0; j < PEO_NV; j++) {
            const v = j / (PEO_NV - 1) * 2 - 1;
            const cup = L.cup * PEO_WA[i] * v * v * shapeCup;
            const rad = PEO_RA[i] - cb * cup;
            const zz = PEO_ZA[i] + sb * cup;
            const ruffle = L.ruffle * Math.sin(v * 3.7 + p * 1.43 + li * 0.72 + t * 0.62) * Math.pow(u, 1.4);
            const tang = PEO_WA[i] * (v + ruffle);
            const x = cp * rad - sp * tang;
            const y = sp * rad + cp * tang;
            const id = i * PEO_NV + j, o = PEO_SX;
            const hp = fr.at(x, y, zz);
            PEO_SX[id] = hp[0]; PEO_SY[id] = hp[1]; PEO_SD[id] = hp[2];
            PEO_PX[id] = x; PEO_PY[id] = y; PEO_PZ[id] = zz;
          }
        }
        for (let i = 0; i < PEO_NU; i++) {
          const i0 = i > 0 ? i - 1 : i, i1 = i < PEO_NU - 1 ? i + 1 : i;
          const u = i * du;
          for (let j = 0; j < PEO_NV; j++) {
            const j0 = j > 0 ? j - 1 : j, j1 = j < PEO_NV - 1 ? j + 1 : j;
            const a = i1 * PEO_NV + j, b = i0 * PEO_NV + j;
            const c = i * PEO_NV + j1, d = i * PEO_NV + j0;
            const ux = PEO_PX[a] - PEO_PX[b], uy = PEO_PY[a] - PEO_PY[b], uz = PEO_PZ[a] - PEO_PZ[b];
            const vx = PEO_PX[c] - PEO_PX[d], vy = PEO_PY[c] - PEO_PY[d], vz = PEO_PZ[c] - PEO_PZ[d];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            const nl = Math.hypot(nx, ny, nz) || 1;
            nx /= nl; ny /= nl; nz /= nl;
            if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
            const wn = fr.nm(nx, ny, nz);
            const wnx = wn[0], wny = wn[1], wnz = wn[2];
            const diff = Math.max(0, wnx * PEO_LIGHT[0] + wny * PEO_LIGHT[1] + wnz * PEO_LIGHT[2]);
            const rim = Math.pow(1 - Math.min(1, Math.abs(wnz)), 1.4);
            const ndh = Math.max(0, wnx * PEO_HALF[0] + wny * PEO_HALF[1] + wnz * PEO_HALF[2]);
            const spec = Math.pow(ndh, 20) * 0.32;
            const v = j / (PEO_NV - 1) * 2 - 1;
            let tone = 0.095 + 0.45 * diff + 0.16 * rim + spec + L.tone
              + 0.10 * Math.pow(u, 1.7) + 0.025 * Math.sin(v * 6 + p * 1.1 + li * 0.7)
              + 0.020 * Math.sin(u * 9 + p * 1.3 + t * 0.55) * open;
            tone = clamp(tone, 0, 1);
            const id = i * PEO_NV + j;
            const col = sampleLUT(li < 4 ? PEO_PETAL : PEO_PALE, tone);
            PEO_SR[id] = col[0]; PEO_SG[id] = col[1]; PEO_SB[id] = col[2];
            PEO_ST[id] = PEO_D0 + 0.06 + PEO_SPAN * clamp(0.56 * hash1(1110 + li * 97 + p * 13.7)
              + 0.27 * u + 0.14 * Math.abs(v) + 0.05 * li, 0, 1);
          }
        }
        e.surface(PEO_NU, PEO_NV, PEO_SX, PEO_SY, PEO_SD, PEO_SR, PEO_SG, PEO_SB, PEO_ST, 100 + li * 20 + p);
      }
    }

    if (bloom > 0.02) {
      const cc = fr.at(0, 0, 62 + 8 * bloom);
      const NR = 4, NS = 22;
      for (let i = 0; i <= NR; i++) {
        const rad = i / NR;
        for (let j = 0; j <= NS; j++) {
          const a = TAU * j / NS;
          const x = Math.cos(a) * coreR * rad, y = Math.sin(a) * coreR * rad * 0.94;
          const z = 62 + (10 * (1 - rad * rad) + 1.8 * Math.sin(a * 9 + rad * 7)) * bloom;
          const hp = fr.at(x, y, z);
          const id = i * (NS + 1) + j, o = PEO_SS;
          o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
          const tone = clamp(0.30 + 0.52 * (1 - rad) + 0.13 * Math.sin(a * 8 + rad * 6) * rad, 0, 1);
          const col = sampleLUT(PEO_GOLD, tone);
          o.rr[id] = col[0]; o.gg[id] = col[1]; o.bb[id] = col[2];
          o.bt[id] = PEO_D0 + 0.12 + PEO_SPAN * clamp(0.55 * hash1(4700 + i * 7.1 + j * 1.9)
            + 0.25 * rad + 0.08, 0, 1);
        }
      }
      e.surface(NR + 1, NS + 1, PEO_SS.sx, PEO_SS.sy, PEO_SS.dp, PEO_SS.rr, PEO_SS.gg, PEO_SS.bb, PEO_SS.bt, 400);

      const ns = 46;
      for (let i = 0; i < ns; i++) {
        const h1 = hash1(4700 + i * 1.77), h2 = hash1(4800 + i * 2.31), h3 = hash1(4900 + i * 3.13);
        const a = i * 2.399963 + 0.4 + 0.08 * Math.sin(t * 0.8 + i * 1.3);
        const rad = coreR * (1.13 + 0.65 * h1);
        const x = Math.cos(a) * rad, y = Math.sin(a) * rad * 0.94;
        const z = 65 + 12 * h2 + 5 * Math.sin(t * 0.9 + i * 1.7);
        const hp = fr.at(x, y, z);
        const col = sampleLUT(PEO_GOLD, 0.62 + 0.32 * h3);
        const alpha = (0.62 + 0.32 * Math.sin(t * 1.4 + i * 2.1)) * bloom;
        e.addInst(hp[0], hp[1], 0.54 + 0.42 * h2, e.tiles[(i * 5 + 2) % e.tiles.length],
          col[0], col[1], col[2], Math.max(0, alpha));
      }
    }

    const glEnv = smoothstep(clamp((t - 3.1) / 2.5, 0, 1)) * (1 - smoothstep(clamp((t - (PEO_D0 + 0.3)) / 1.5, 0, 1)));
    if (glEnv > 0.01) {
      for (let i = 0; i < 30; i++) {
        const h1 = hash1(5300 + i * 1.29), h2 = hash1(5400 + i * 2.11), h3 = hash1(5500 + i * 3.07);
        const h4 = hash1(5600 + i * 4.27), h5 = hash1(5700 + i * 5.53);
        const a = h1 * TAU + t * (0.14 + 0.26 * h2) * (i % 2 ? 1 : -1) + 0.25 * Math.sin(t * 0.42 + i * 1.7);
        const rad = PEO_R0 * (0.38 + 0.95 * h3);
        const hp = fr.at(Math.cos(a) * rad, Math.sin(a) * rad, 22 + 56 * h4 + 12 * Math.sin(t * 0.8 + i * 2.1));
        const c = sampleLUT(i % 5 === 0 ? PEO_GOLD : PEO_PETAL, 0.63 + 0.32 * h4);
        const tw = 0.5 + 0.5 * Math.sin(t * (1.1 + 1.7 * h2) + i * 2.3);
        e.addInst(hp[0], hp[1], 0.52 + 0.55 * h1, e.tiles[(i * 7 + 1) % e.tiles.length],
          c[0], c[1], c[2], glEnv * (0.14 + 0.38 * tw) * (0.4 + 0.6 * h2));
      }
    }

    for (let i = 0; i < PEO_DUST.length; i++) {
      const sd = PEO_DUST[i];
      const age = t - sd.birth;
      if (age < 0 || age >= PEO_LIFE) continue;
      const local = age / PEO_LIFE;
      const fade = Math.pow(1 - local, 1.16);
      if (fade < 0.03) continue;
      const dx = 30 * age * age * (0.82 + 0.36 * sd.hb) + 6.2 * age * Math.sin(age * 2.5 + sd.phase)
        + 4.5 * (sd.ha - 0.5) * age;
      const dy = 6 * (Math.cos(sd.birth * 3 + sd.phase) - Math.cos(t * 3 + sd.phase))
        + 8.5 * (sd.ha - 0.5) * age * age + 4.2 * age * Math.sin(age * 1.8 + sd.phase * 1.3) - 1.8 * age;
      const scale = 1.04 - 0.30 * local;
      const sp = 1.0 + 0.15 * (1 - local);
      e.addInst(sd.sx + dx, sd.sy + dy, scale, e.tiles[(i * 5 + 2) % e.tiles.length],
        Math.min(1, sd.col[0] * sp + 0.025), Math.min(1, sd.col[1] * sp + 0.025), Math.min(1, sd.col[2] * sp + 0.025),
        fade * 0.96);
    }
    return { seedAlpha };
  }
};
