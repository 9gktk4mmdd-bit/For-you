const SUN_GREEN = rampLUT([
  [0.00, hex('#0d2316')], [0.22, hex('#1b3f25')], [0.45, hex('#356a37')],
  [0.68, hex('#669347')], [0.86, hex('#a9bf67')], [1.00, hex('#eadb96')]
]);
const SUN_PETAL = rampLUT([
  [0.00, hex('#7e2c0b')], [0.18, hex('#b35010')], [0.38, hex('#df8117')],
  [0.58, hex('#f4ac24')], [0.76, hex('#ffcb4c')], [0.90, hex('#ffe785')],
  [1.00, hex('#fff6d3')]
]);
const SUN_DISC = rampLUT([
  [0.00, hex('#1b0d06')], [0.25, hex('#37190b')], [0.50, hex('#633010')],
  [0.72, hex('#985019')], [0.89, hex('#cf8824')], [1.00, hex('#f6c34f')]
]);
const SUN_SEED = rampLUT([
  [0.00, hex('#734011')], [0.30, hex('#b5751d')], [0.64, hex('#efb43c')],
  [0.88, hex('#ffe18c')], [1.00, hex('#fff6d2')]
]);

const SUN_BX = 288, SUN_BY = 838, SUN_H = 432;
const SUN_D0 = 12.10, SUN_SPAN = 1.45, SUN_LIFE = 1.45;
const SUN_LAYERS = [
  { k: 24, len: 114, base: 0.86, w: 0.218, z: -10, tone: 0.02 },
  { k: 20, len: 92, base: 0.82, w: 0.232, z: 12, tone: 0.04 }
];

function sunGrow(t) { return smoothstep(clamp((t - 0.65) / 4.8, 0, 1)); }
function sunBloom(t) { return smoothstep(clamp((t - 2.80) / 2.90, 0, 1)); }
function sunOpen(t) { const b = sunBloom(t); return 1 - Math.pow(1 - b, 2.0); }
function sunSway(t) {
  return 0.055 * Math.sin(t * 0.9 + 0.4) + 0.028 * Math.sin(t * 1.8 + 1.1) + 0.016 * Math.sin(t * 2.7 + 0.2);
}
function sunTheta(t) { return sunSway(t) * smoothstep(clamp((t - 1.2) / 2.6, 0, 1)); }
function sunSpin(t) { return 0.16 * t + 0.32 * Math.sin(t * 0.63 + 0.4); }
function sunYaw(t) { return 0.34 * Math.sin(t * 0.50 + 0.7) + 0.12 * Math.sin(t * 0.97 + 1.3); }

function sunHeadCenter(t) {
  const g = sunGrow(t), th = sunTheta(t);
  return [SUN_BX + SUN_H * g * Math.sin(th), SUN_BY - SUN_H * g * Math.cos(th)];
}
function sunRotBase(lx, ly, t) {
  const th = sunTheta(t), c = Math.cos(th), s = Math.sin(th);
  return [SUN_BX + lx * c - ly * s, SUN_BY + lx * s + ly * c];
}
function sunHeadAt(hx, hy, hz, t) {
  const sp = sunSpin(t), cs = Math.cos(sp), sn = Math.sin(sp);
  const x0 = hx * cs - hy * sn, y0 = hx * sn + hy * cs;
  const yaw = sunYaw(t), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = x0 * cy + hz * sy, z1 = -x0 * sy + hz * cy;
  const p = 1 + z1 / 1500;
  const th = sunTheta(t), ct = Math.cos(th), st = Math.sin(th);
  const hc = sunHeadCenter(t);
  return [hc[0] + x1 * p * ct - y0 * p * st, hc[1] + x1 * p * st + y0 * p * ct, 50 + z1];
}

const SUN_STEM_S = [0.20, 0.32, 0.43, 0.53];
const SUN_LEAF_TONE = rampLUT([
  [0.00, hex('#0c2114')], [0.25, hex('#1b4026')], [0.48, hex('#366b38')],
  [0.70, hex('#6d9648')], [0.88, hex('#b1c46d')], [1.00, hex('#e9dc98')]
], 1024);

function sunLeafCoords(i, u, v, grow) {
  const s0 = SUN_STEM_S[i], side = i % 2 === 0 ? -1 : 1;
  const bx0 = 10 * Math.sin(Math.PI * s0);
  const by0 = -SUN_H * s0 * grow;
  const lg = smoothstep(clamp((grow - s0 * 0.84 + 0.06) / 0.22, 0, 1));
  const L = (158 - 20 * i) * (0.92 + 0.16 * hash1(80 + i)) * lg;
  const W = L * 0.34;
  const ang = (side > 0 ? -0.62 - 0.10 * i : Math.PI + 0.62 + 0.10 * i) + 0.09 * Math.sin(u * 2.3 + i);
  const curveX = -Math.sin(ang) * v * W;
  const curveY = Math.cos(ang) * v * W;
  const x = bx0 + Math.cos(ang) * L * u + curveX + side * 9 * u * u;
  const y = by0 + Math.sin(ang) * L * u + curveY + 63 * u * u * u;
  const dep = 16 + 5 * Math.sin(Math.PI * u) + 2 * (1 - v * v);
  return [x, y, dep, lg, L];
}
function sunLeafTone(i, u, v, t) {
  const wav = 0.5 + 0.5 * Math.sin(u * 13 + i * 1.7 + t * 0.8);
  return clamp(0.16 + 0.24 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02))
    + 0.16 * (1 - v * v) + 0.07 * wav + 0.07 * (Math.abs(v) < 0.16 ? 1 : 0), 0, 1);
}

const SUN_DUST = [];
{
  for (let i = 0; i < 700; i++) {
    const h1 = hash1(4000 + i * 1.31), h2 = hash1(4100 + i * 2.17);
    const h3 = hash1(4200 + i * 3.11), h4 = hash1(4300 + i * 4.03), h5 = hash1(4400 + i * 5.51);
    const q = clamp(0.56 * h2 + 0.27 * h3 + 0.17 * h4, 0, 1);
    const birth = SUN_D0 + 0.05 + SUN_SPAN * q;
    if (h1 < 0.66) {
      const layer = h4 < 0.58 ? 0 : 1, L = SUN_LAYERS[layer];
      const p = Math.min(L.k - 1, Math.floor(h5 * L.k));
      const u = 0.16 + 0.84 * h2, v = h3 * 2 - 1;
      const phi = TAU * p / L.k + layer * 0.11 + 0.03 * Math.sin(p * 2.3 + layer);
      const lv = 1 + 0.10 * Math.sin(p * 2.7 + layer * 2.1);
      const Lp = L.len * lv, Rd = 96;
      const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.55);
      const w = Lp * L.w * shape * (1 + 0.09 * Math.sin(p * 3.1 + layer));
      const rr = Rd * L.base + Lp * u * (1 + 0.05 * Math.cos(v * 1.4) * u);
      const ph = phi + 0.045 * Math.sin(u * 7 + p * 1.3) * u;
      const hx = Math.cos(ph) * rr - Math.sin(ph) * v * w;
      const hy = Math.sin(ph) * rr + Math.cos(ph) * v * w;
      const hz = L.z + 16 * u * u * (0.8 + 0.3 * Math.sin(8 + layer * 1.7 + p * 0.4))
        + 4 * v * v * Math.sin(Math.PI * u);
      SUN_DUST.push({
        kind: 0, hx, hy, hz, birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(SUN_PETAL, clamp(0.65 + 0.28 * h4 + 0.12 * u, 0, 1))
      });
    } else if (h1 < 0.90) {
      const rr = Math.sqrt(h2) * 96 * 0.96, ang = h4 * TAU;
      SUN_DUST.push({
        kind: 0, hx: Math.cos(ang) * rr, hy: Math.sin(ang) * rr,
        hz: 38 + 14 * (1 - rr / 96), birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(SUN_SEED, 0.45 + 0.5 * h4)
      });
    } else if (h1 < 0.97) {
      const idx = Math.floor(h4 * 4), u = 0.15 + 0.8 * h2, v = h3 * 2 - 1;
      const lc = sunLeafCoords(idx, u, v, 1);
      SUN_DUST.push({
        kind: 1, lx: lc[0], ly: lc[1], lz: lc[2], birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(SUN_LEAF_TONE, clamp(0.3 + 0.5 * u + 0.15 * h4, 0, 1))
      });
    } else {
      const s = h2, v = h3 * 2 - 1;
      SUN_DUST.push({
        kind: 1, lx: 10 * Math.sin(Math.PI * s) + v * 9, ly: -SUN_H * s, lz: 11,
        birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(SUN_GREEN, 0.25 + 0.4 * h4)
      });
    }
  }
}

const SUN_PN = 50, SUN_LN = 45, SUN_SN = 56, SUN_DN = 9 * 41;
const sunScratch = () => ({
  sx: new Float32Array(SUN_PN), sy: new Float32Array(SUN_PN), dp: new Float32Array(SUN_PN),
  rr: new Float32Array(SUN_PN), gg: new Float32Array(SUN_PN), bb: new Float32Array(SUN_PN),
  bt: new Float32Array(SUN_PN)
});
const SUN_PS = sunScratch(), SUN_PS2 = sunScratch();
const SUN_LS = {
  sx: new Float32Array(SUN_LN), sy: new Float32Array(SUN_LN), dp: new Float32Array(SUN_LN),
  rr: new Float32Array(SUN_LN), gg: new Float32Array(SUN_LN), bb: new Float32Array(SUN_LN),
  bt: new Float32Array(SUN_LN)
};
const SUN_SS = {
  sx: new Float32Array(SUN_SN), sy: new Float32Array(SUN_SN), dp: new Float32Array(SUN_SN),
  rr: new Float32Array(SUN_SN), gg: new Float32Array(SUN_SN), bb: new Float32Array(SUN_SN),
  bt: new Float32Array(SUN_SN)
};
const SUN_DS = {
  sx: new Float32Array(SUN_DN), sy: new Float32Array(SUN_DN), dp: new Float32Array(SUN_DN),
  rr: new Float32Array(SUN_DN), gg: new Float32Array(SUN_DN), bb: new Float32Array(SUN_DN),
  bt: new Float32Array(SUN_DN)
};

const PLANT = {
  cycle: 20,
  reducedTime: 8.2,
  word: ASCII_ALPHABET,
  bgStops: [
    hex('#3b2b15'), hex('#2c2415'), hex('#181a12'), hex('#0b0f0b'), hex('#050807')
  ],
  bgCenter: [288, 415], bgRadius: [305, 540], bgVignette: 0.12,
  field: [0.014, 0.018, 0.015],
  bokehColors: [hex('#e8b34c'), hex('#c97822'), hex('#a9b04c'), hex('#e47e55')],
  bokehCount: 9,
  bloomStrength: 0.76,
  seedPos: [288, 820],
  contact: {
    dz: 0.026, radius: 4, shadow: 0.68, lip: 0.52,
    lipColor: [1.0, 0.90, 0.64], maxShadow: 0.72, maxLip: 0.48
  },

  build(t, e) {
    let seedAlpha = 0;
    if (t < 1.05) {
      seedAlpha = smoothstep(clamp(t / 0.24, 0, 1)) * (1 - smoothstep(clamp((t - 0.58) / 0.34, 0, 1)));
      seedAlpha *= 0.92 + 0.08 * Math.sin(t * 22);
    }
    if (t < 0.7 || t > 15.35) return { seedAlpha };

    const grow = sunGrow(t), bloom = sunBloom(t), openE = 1 - Math.pow(1 - bloom, 2.0);
    const theta = sunTheta(t), cth = Math.cos(theta), sth = Math.sin(theta);
    const Rd = 10 + 86 * Math.pow(openE, 0.72);
    const segDust = 5000;
    const discMid = sunHeadAt(0, 0, 32, t);
    const outR = Math.max(15, Rd * 1.03), inR = Math.max(7, Rd * 0.45);
    e.addCenter(discMid[0], discMid[1], inR, inR);
    e.decorateRing(discMid[0], discMid[1], outR, outR, (inR / outR) * 0.97, 731, 0.98, 1.42, 0.16);

    if (grow > 0.012) {
      const NU = 14, NV = 4;
      for (let i = 0; i < NU; i++) {
        const s = i / (NU - 1);
        const bendX = 10 * Math.sin(Math.PI * s);
        const ly = -SUN_H * grow * s;
        const w = (13.5 - 4.2 * s) * (0.55 + 0.45 * grow);
        for (let j = 0; j < NV; j++) {
          const v = j / (NV - 1) * 2 - 1;
          const lx = bendX + v * w;
          const id = i * NV + j, o = SUN_SS;
          o.sx[id] = SUN_BX + lx * cth - ly * sth;
          o.sy[id] = SUN_BY + lx * sth + ly * cth;
          o.dp[id] = 10 + 2.4 * (1 - v * v);
          const tone = clamp(0.25 + 0.22 * (1 - v * v) + 0.17 * Math.sin(s * 17 + t * 1.1) * 0.5
            + 0.11 * Math.sin(t * 1.4 + s * 9), 0, 1);
          const c = sampleLUT(SUN_GREEN, tone);
          o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
          o.bt[id] = SUN_D0 + 0.26 + SUN_SPAN * clamp(0.42 * hash1(11 + i * 3.1 + j * 1.7)
            + 0.38 * s + 0.12 * Math.abs(v), 0, 1);
        }
      }
      e.surface(NU, NV, SUN_SS.sx, SUN_SS.sy, SUN_SS.dp, SUN_SS.rr, SUN_SS.gg, SUN_SS.bb, SUN_SS.bt, 10);
    }

    for (let li = 0; li < 4; li++) {
      const s0 = SUN_STEM_S[li];
      const lg = smoothstep(clamp((grow - s0 * 0.84 + 0.06) / 0.22, 0, 1));
      if (lg <= 0.012) continue;
      const NU = 9, NV = 5;
      for (let i = 0; i < NU; i++) {
        const u = i / (NU - 1);
        const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.68) * (0.64 + 0.36 * Math.sin(Math.PI * u));
        const sm = 1 + 0.06 * Math.sin(u * 24 + li * 1.3) * Math.sin(Math.PI * u);
        for (let j = 0; j < NV; j++) {
          const v = (j / (NV - 1) * 2 - 1) * shape * sm;
          const lc = sunLeafCoords(li, u, v, grow);
          const flut = 0.045 * Math.sin(t * 1.9 + li * 1.6 + u * 2.4) * u;
          const fx = lc[0] * Math.cos(flut) - lc[1] * Math.sin(flut);
          const fy = lc[0] * Math.sin(flut) + lc[1] * Math.cos(flut);
          const id = i * NV + j, o = SUN_LS;
          o.sx[id] = SUN_BX + fx * cth - fy * sth;
          o.sy[id] = SUN_BY + fx * sth + fy * cth;
          o.dp[id] = lc[2];
          const tone = sunLeafTone(li, u, v, t);
          const c = sampleLUT(SUN_LEAF_TONE, tone);
          o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
          o.bt[id] = SUN_D0 + 0.06 + SUN_SPAN * clamp(0.58 * hash1(100 + li * 5.3 + i * 2.1)
            + 0.26 * u + 0.15 * Math.abs(v), 0, 1);
        }
      }
      e.surface(NU, NV, SUN_LS.sx, SUN_LS.sy, SUN_LS.dp, SUN_LS.rr, SUN_LS.gg, SUN_LS.bb, SUN_LS.bt, 60 + li);
    }

    const sepalFade = 1 - smoothstep(clamp((openE - 0.42) / 0.50, 0, 1));
    if (sepalFade > 0.025 && grow > 0.35) {
      const NU = 7, NV = 4, k = 9;
      for (let p = 0; p < k; p++) {
        const phi = TAU * p / k + 0.22;
        const L = (64 * (0.45 + 0.55 * Math.min(1, grow * 1.15))) * sepalFade;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.66);
          const w = L * 0.29 * shape;
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const rr = Rd * 0.40 + L * u;
            const ph = phi + 0.05 * v;
            const hx = Math.cos(ph) * rr - Math.sin(ph) * v * w;
            const hy = Math.sin(ph) * rr + Math.cos(ph) * v * w;
            const hz = -22 - 12 * u * u;
            const hp = sunHeadAt(hx, hy, hz, t);
            const id = i * NV + j, o = SUN_PS2;
            o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
            const c = sampleLUT(SUN_LEAF_TONE, clamp(0.36 + 0.2 * Math.sin(u * Math.PI) + 0.12 * (1 - v * v) + 0.1 * u, 0, 1));
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2]; o.bt[id] = 999;
          }
        }
        e.surface(NU, NV, SUN_PS2.sx, SUN_PS2.sy, SUN_PS2.dp, SUN_PS2.rr, SUN_PS2.gg, SUN_PS2.bb, SUN_PS2.bt, 300 + p);
      }
    }

    const openScale = 0.10 + 0.90 * openE;
    for (let layer = 0; layer < 2; layer++) {
      const L = SUN_LAYERS[layer];
      for (let p = 0; p < L.k; p++) {
        const lv = 1 + 0.10 * Math.sin(p * 2.7 + layer * 2.1);
        const Lp = L.len * lv * openScale;
        const rBase = Rd * L.base * (0.86 + 0.14 * openE);
        const phi = TAU * p / L.k + layer * 0.11 + 0.03 * Math.sin(p * 2.3 + layer);
        const NU = 10, NV = 5, o = SUN_PS;
        const segId = 100 + layer * 40 + p;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.60);
          const w = Lp * L.w * shape * (1 + 0.09 * Math.sin(p * 3.1 + layer));
          const ph = phi + 0.045 * Math.sin(u * 7 + p * 1.3) * u;
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const rloc = rBase + Lp * u * (1 + 0.05 * Math.cos(v * 1.4) * u);
            const hx = Math.cos(ph) * rloc - Math.sin(ph) * v * w;
            const hy = Math.sin(ph) * rloc + Math.cos(ph) * v * w;
            const hz = L.z + 16 * u * u * (0.8 + 0.3 * Math.sin(8 + layer * 1.7 + p * 0.4))
              + 4 * v * v * Math.sin(Math.PI * u);
            const hp = sunHeadAt(hx, hy, hz, t);
            const id = i * NV + j;
            o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
            let tone = 0.26 + 0.04 * layer + 0.20 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.06))
              + 0.06 * Math.cos(v * 1.4) + 0.18 * Math.pow(u, 1.7)
              + 0.045 * Math.sin(u * 11 + p * 1.9 + layer * 2.0 + t * 0.8) * openE
              + L.tone + 0.04 * Math.sin(p * 3.3 + layer * 1.7);
            tone = clamp(tone, 0, 1);
            const c = sampleLUT(SUN_PETAL, tone);
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = SUN_D0 + 0.06 + SUN_SPAN * clamp(0.58 * hash1(1100 + layer * 500 + p * 13.7)
              + 0.27 * u + 0.14 * Math.abs(v) + 0.03 * layer, 0, 1);
          }
        }
        e.surface(NU, NV, o.sx, o.sy, o.dp, o.rr, o.gg, o.bb, o.bt, segId);
      }
    }

    const NR = 8, NS = 40;
    for (let i = 0; i <= NR; i++) {
      const rad = i / NR;
      for (let j = 0; j <= NS; j++) {
        const ang = TAU * j / NS;
        const rr = Rd * rad;
        const hx = Math.cos(ang) * rr, hy = Math.sin(ang) * rr;
        const hz = 24 + 15 * (1 - rad * rad) + 2.2 * Math.sin(ang * 13 + rad * 19);
        const hp = sunHeadAt(hx, hy, hz, t);
        const id = i * (NS + 1) + j, o = SUN_DS;
        o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
        let tone = 0.21 + 0.62 * Math.pow(rad, 1.45)
          + 0.09 * Math.sin(ang * 17 + rad * 24 + t * 0.25) * (0.3 + 0.7 * rad)
          + 0.07 * Math.sin(ang * 5 - rad * 12);
        tone = clamp(tone, 0, 1);
        const c = sampleLUT(SUN_DISC, tone);
        o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
        o.bt[id] = SUN_D0 + 0.08 + SUN_SPAN * clamp(0.58 * hash1(1900 + i * 7.1 + j * 1.3)
          + 0.26 * rad + 0.10 * Math.abs(Math.sin(ang * 7)), 0, 1);
      }
    }
    e.surface(NR + 1, NS + 1, SUN_DS.sx, SUN_DS.sy, SUN_DS.dp, SUN_DS.rr, SUN_DS.gg, SUN_DS.bb, SUN_DS.bt, 400);

    const NSEED = 520;
    for (let i = 0; i < NSEED; i++) {
      const u = (i + 0.5) / NSEED;
      const rr = Rd * 0.955 * Math.sqrt(u) * (1 + 0.045 * Math.sin(i * 1.7));
      const ang = i * 2.399963229728653 + 0.35 * Math.sin(i * 0.37);
      const hx = Math.cos(ang) * rr, hy = Math.sin(ang) * rr;
      const hz = 35 + 15 * (1 - u) + 1.8 * hash1(70 + i * 1.37);
      const hp = sunHeadAt(hx, hy, hz, t);
      const tone = clamp(0.40 + 0.31 * Math.sin(Math.PI * u) + 0.20 * hash1(700 + i * 2.13), 0, 1);
      const c = sampleLUT(SUN_SEED, tone);
      const birth = SUN_D0 + 0.08 + SUN_SPAN * clamp(0.60 * hash1(2300 + i * 3.17) + 0.25 * u + 0.08, 0, 1);
      e.point(hp[0], hp[1], hp[2], c[0], c[1], c[2], birth, 410);
    }

    const pEnv = smoothstep(clamp((t - 1.4) / 1.6, 0, 1)) * (1 - smoothstep(clamp((t - 13.6) / 1.5, 0, 1)));
    if (pEnv > 0.01) {
      for (let i = 0; i < 26; i++) {
        const h1 = hash1(5100 + i * 1.19), h2 = hash1(5200 + i * 2.77);
        const h3 = hash1(5300 + i * 3.31), h4 = hash1(5400 + i * 4.41);
        const x = ((h1 * 640 + t * (7 + 9 * h2)) % 660) - 42 + 14 * Math.sin(t * 0.45 + h3 * TAU);
        const y = 760 - ((h4 * 590 + t * (8 + 11 * h3)) % 630) + 12 * Math.sin(t * 0.6 + h1 * TAU);
        const c = sampleLUT(SUN_SEED, 0.62 + 0.3 * h2);
        const a = pEnv * (0.22 + 0.32 * h3) * (0.65 + 0.35 * Math.sin(t * 1.7 + h1 * TAU));
        e.addInst(x, y, 0.60 + 0.38 * h4, e.tiles[i % e.tiles.length], c[0], c[1], c[2], a);
      }
    }

    for (let i = 0; i < SUN_DUST.length; i++) {
      const sd = SUN_DUST[i];
      const age = t - sd.birth;
      if (age < 0 || age >= SUN_LIFE) continue;
      const local = age / SUN_LIFE;
      const fade = Math.pow(1 - local, 1.16);
      if (fade < 0.03) continue;
      let sx, sy, dep;
      if (sd.kind === 0) {
        const hp = sunHeadAt(sd.hx, sd.hy, sd.hz, sd.birth);
        sx = hp[0]; sy = hp[1]; dep = hp[2];
      } else {
        const bp = sunRotBase(sd.lx, sd.ly, sd.birth);
        sx = bp[0]; sy = bp[1]; dep = sd.lz;
      }
      const dx = 30 * age * age * (0.80 + 0.40 * sd.hb) + 6.0 * age * Math.sin(age * 2.5 + sd.phase)
        + 4.5 * (sd.ha - 0.5) * age;
      const dy = 6 * (Math.cos(sd.birth * 3 + sd.phase) - Math.cos(t * 3 + sd.phase))
        + 9 * (sd.ha - 0.5) * age * age + 4.2 * age * Math.sin(age * 1.8 + sd.phase * 1.3)
        + (sd.kind === 0 && sd.hz > 20 ? -8 * age : 0);
      const scale = 1.02 - 0.30 * local;
      const sp = 1.0 + 0.16 * (1 - local);
      e.addInst(
        sx + dx, sy + dy, scale, e.tiles[(i * 7 + 3) % e.tiles.length],
        Math.min(1, sd.col[0] * sp + 0.025), Math.min(1, sd.col[1] * sp + 0.025), Math.min(1, sd.col[2] * sp + 0.02),
        fade * 0.96
      );
    }
    return { seedAlpha };
  }
};
