const LOT_LEAF = rampLUT([
  [0.00, hex('#061917')], [0.22, hex('#0c332a')], [0.45, hex('#195746')],
  [0.68, hex('#3e8468')], [0.86, hex('#8eb58a')], [1.00, hex('#d9ddb0')]
]);
const LOT_PETAL = rampLUT([
  [0.00, hex('#2b0b1d')], [0.16, hex('#52132f')], [0.34, hex('#862248')],
  [0.52, hex('#b94366')], [0.69, hex('#df6e89')], [0.82, hex('#f3a4b5')],
  [0.93, hex('#ffd1d6')], [1.00, hex('#fff2e8')]
]);
const LOT_CORE = rampLUT([
  [0.00, hex('#4c3a13')], [0.25, hex('#8a6a1e')], [0.5, hex('#cf9b32')],
  [0.74, hex('#f3c35c')], [0.9, hex('#ffe299')], [1.00, hex('#fff6d6')]
]);
const LOT_WATER = rampLUT([
  [0.00, hex('#07171b')], [0.3, hex('#12353d')], [0.6, hex('#235664')],
  [0.85, hex('#4d818b')], [1.00, hex('#b9d5cf')]
]);

const LOT_ELEV = 66 * Math.PI / 180;
const LOT_CBY = Math.sin(LOT_ELEV), LOT_CBZ = Math.cos(LOT_ELEV);
const LOT_CUY = Math.cos(LOT_ELEV), LOT_CUZ = -Math.sin(LOT_ELEV);
const LOT_D = 5.4, LOT_S = 180, LOT_CX = 288, LOT_CY = 498;
const LOT_D0 = 12.30, LOT_SPAN = 1.42, LOT_LIFE = 1.50;
const LOT_LAYERS = [
  { k: 9, len: 1.03, r0: 0.125, tiltOpen: 1.10, curlOpen: 0.20, curlClose: 1.35, cup: 0.25, w: 0.58 },
  { k: 8, len: 0.83, r0: 0.090, tiltOpen: 0.84, curlOpen: 0.42, curlClose: 1.45, cup: 0.28, w: 0.57 },
  { k: 6, len: 0.60, r0: 0.060, tiltOpen: 0.56, curlOpen: 0.70, curlClose: 1.55, cup: 0.30, w: 0.56 },
  { k: 5, len: 0.37, r0: 0.034, tiltOpen: 0.30, curlOpen: 1.05, curlClose: 1.70, cup: 0.34, w: 0.54 }
];
const LOT_PADS = [
  { x: -1.00, z: -0.20, R: 0.42, notch: 0.30, ph: 0.2, dir: 0.055 },
  { x: 0.94, z: 0.44, R: 0.46, notch: 0.27, ph: 1.1, dir: -0.048 },
  { x: 0.96, z: -0.60, R: 0.36, notch: 0.34, ph: 2.0, dir: 0.060 },
  { x: -0.76, z: 0.70, R: 0.35, notch: 0.31, ph: 2.9, dir: -0.052 }
];

const LOT_LX = -0.36, LOT_LY = 0.82, LOT_LZ = 0.46;
const LOT_LL = Math.hypot(LOT_LX, LOT_LY, LOT_LZ);
const LOT_LNX = LOT_LX / LOT_LL, LOT_LNY = LOT_LY / LOT_LL, LOT_LNZ = LOT_LZ / LOT_LL;
const LOT_HX0 = LOT_LNX, LOT_HY0 = LOT_LNY + LOT_CBY, LOT_HZ0 = LOT_LNZ + LOT_CBZ;
const LOT_HL = Math.hypot(LOT_HX0, LOT_HY0, LOT_HZ0);
const LOT_HX = LOT_HX0 / LOT_HL, LOT_HY = LOT_HY0 / LOT_HL, LOT_HZ = LOT_HZ0 / LOT_HL;

function lotGrow(t) { return smoothstep(clamp((t - 0.65) / 3.1, 0, 1)); }
function lotYaw(t) { return 0.115 * t + 0.27 * Math.sin(t * 0.31 + 0.4); }
function lotLayerOpen(t, li) {
  return smoothstep(clamp((t - (2.62 + li * 0.37)) / 2.40, 0, 1));
}
function lotProject(x, y, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const rx = x * c + z * s, rz = -x * s + z * c;
  const vd = y * LOT_CBY + rz * LOT_CBZ;
  const p = LOT_D / (LOT_D - vd);
  return [
    LOT_CX + rx * p * LOT_S,
    LOT_CY - (y * LOT_CUY + rz * LOT_CUZ) * p * LOT_S,
    vd
  ];
}

const LOT_DUST = [];
{
  for (let i = 0; i < 660; i++) {
    const h1 = hash1(6100 + i * 1.29), h2 = hash1(6200 + i * 2.73);
    const h3 = hash1(6300 + i * 3.41), h4 = hash1(6400 + i * 4.91), h5 = hash1(6500 + i * 5.17);
    const birth = LOT_D0 + 0.05 + LOT_SPAN * clamp(0.56 * h2 + 0.26 * h3 + 0.18 * h4, 0, 1);
    let x, y, z, col;
    if (h1 < 0.78) {
      const ang = h5 * TAU, rad = 0.18 + 1.05 * Math.sqrt(h2) * (0.88 + 0.12 * h4);
      x = Math.cos(ang) * rad; z = Math.sin(ang) * rad;
      y = 0.07 + 0.30 * (1 - rad / 1.25) + 0.11 * h3;
      col = sampleLUT(LOT_PETAL, clamp(0.52 + 0.32 * h4 + 0.16 * h3, 0, 1));
    } else if (h1 < 0.91) {
      const ang = h5 * TAU, rad = 0.025 + 0.10 * h2;
      x = Math.cos(ang) * rad; z = Math.sin(ang) * rad; y = 0.22 + 0.08 * h3;
      col = sampleLUT(LOT_CORE, 0.55 + 0.4 * h4);
    } else {
      const pad = LOT_PADS[Math.floor(h4 * LOT_PADS.length) % LOT_PADS.length];
      const ang = h5 * TAU, rad = Math.sqrt(h2) * pad.R * 0.9;
      x = pad.x + Math.cos(ang) * rad; z = pad.z + Math.sin(ang) * rad; y = 0.01;
      col = sampleLUT(LOT_LEAF, 0.3 + 0.42 * h4);
    }
    LOT_DUST.push({ x, y, z, birth, phase: h3 * TAU, ha: h4, hb: h5, col });
  }
}

const LOT_NU = 11, LOT_NV = 7, LOT_PTS = LOT_NU * LOT_NV;
const LOT_LP = new Float32Array(LOT_PTS * 3), LOT_NP = new Float32Array(LOT_PTS * 3);
const LOT_SX = new Float32Array(LOT_PTS), LOT_SY = new Float32Array(LOT_PTS);
const LOT_SD = new Float32Array(LOT_PTS), LOT_SR = new Float32Array(LOT_PTS);
const LOT_SG = new Float32Array(LOT_PTS), LOT_SB = new Float32Array(LOT_PTS);
const LOT_ST = new Float32Array(LOT_PTS);
const LOT_R = new Float32Array(LOT_NU), LOT_Y = new Float32Array(LOT_NU);
const LOT_B = new Float32Array(LOT_NU), LOT_W = new Float32Array(LOT_NU);

const lotPadScratch = () => ({
  sx: new Float32Array(6 * 19), sy: new Float32Array(6 * 19), dp: new Float32Array(6 * 19),
  rr: new Float32Array(6 * 19), gg: new Float32Array(6 * 19), bb: new Float32Array(6 * 19),
  bt: new Float32Array(6 * 19)
});
const LOT_PADS_S = lotPadScratch();
const LOT_CORE_S = {
  sx: new Float32Array(5 * 17), sy: new Float32Array(5 * 17), dp: new Float32Array(5 * 17),
  rr: new Float32Array(5 * 17), gg: new Float32Array(5 * 17), bb: new Float32Array(5 * 17),
  bt: new Float32Array(5 * 17)
};
const LOT_CAL_S = {
  sx: new Float32Array(7 * 4), sy: new Float32Array(7 * 4), dp: new Float32Array(7 * 4),
  rr: new Float32Array(7 * 4), gg: new Float32Array(7 * 4), bb: new Float32Array(7 * 4),
  bt: new Float32Array(7 * 4)
};

const PLANT = {
  cycle: 21,
  reducedTime: 8.6,
  word: ASCII_ALPHABET,
  bgStops: [
    hex('#1d3340'), hex('#142b35'), hex('#0c2028'), hex('#061218'), hex('#03090c')
  ],
  bgCenter: [288, 495], bgRadius: [310, 545], bgVignette: 0.12,
  field: [0.010, 0.022, 0.028],
  bokehColors: [hex('#e283a2'), hex('#77bfa4'), hex('#d6b3e5'), hex('#87c8d3')],
  bokehCount: 9,
  bloomStrength: 0.80,
  seedPos: [288, 500],
  contact: {
    dz: 0.026, radius: 4, shadow: 0.72, lip: 0.48,
    lipColor: [1.0, 0.88, 0.86], maxShadow: 0.76, maxLip: 0.42
  },

  build(t, e) {
    let seedAlpha = 0;
    if (t < 1.05) {
      seedAlpha = smoothstep(clamp(t / 0.24, 0, 1)) * (1 - smoothstep(clamp((t - 0.58) / 0.34, 0, 1)));
      seedAlpha *= 0.92 + 0.08 * Math.sin(t * 22);
    }

    const yaw = lotYaw(t);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    function projF(x, y, z) {
      const rx = x * cyw + z * syw, rz = -x * syw + z * cyw;
      const vd = y * LOT_CBY + rz * LOT_CBZ;
      const p = LOT_D / (LOT_D - vd);
      return [LOT_CX + rx * p * LOT_S, LOT_CY - (y * LOT_CUY + rz * LOT_CUZ) * p * LOT_S, vd];
    }
    function projW(x, y, z) {
      const vd = y * LOT_CBY + z * LOT_CBZ;
      const p = LOT_D / (LOT_D - vd);
      return [LOT_CX + x * p * LOT_S, LOT_CY - (y * LOT_CUY + z * LOT_CUZ) * p * LOT_S, vd];
    }
    const coreOpen = smoothstep(clamp((t - 3.50) / 2.55, 0, 1));
    const coreScale = 0.10 + 0.90 * Math.pow(coreOpen, 0.88);
    const coreReveal = smoothstep(coreOpen);
    if (coreReveal > 0.02) {
      const podC = projF(0, 0.20 + 0.135 * coreScale, 0);
      const crad = 0.30 + 0.70 * coreScale;
      e.addCenter(podC[0], podC[1], 34 * crad, 28 * crad);
    }

    for (let ri = 0; ri < 3; ri++) {
      const phase = fract(t * 0.074 + ri / 3);
      const R = 0.34 + 1.82 * phase;
      const fade = Math.pow(1 - phase, 1.6) * 0.65;
      const c = sampleLUT(LOT_WATER, clamp(0.22 + 0.55 * fade, 0, 1));
      for (let j = 0; j < 112; j++) {
        const a = TAU * j / 112;
        const x = Math.cos(a) * R * 1.04, z = Math.sin(a) * R * 0.94;
        const hp = projW(x, -0.015, z);
        e.point(hp[0], hp[1], hp[2], c[0], c[1], c[2], 999, 800 + ri);
      }
    }
    if (t < 0.7 || t > 15.35) return { seedAlpha };

    for (let pi = 0; pi < LOT_PADS.length; pi++) {
      const pad = LOT_PADS[pi];
      const pg = smoothstep(clamp((t - (0.78 + pi * 0.26)) / 2.5, 0, 1));
      if (pg <= 0.015) continue;
      const R = pad.R * (0.05 + 0.95 * pg);
      const cxw = pad.x + 0.035 * Math.sin(t * 0.27 + pad.ph);
      const czw = pad.z + 0.030 * Math.cos(t * 0.23 + pad.ph * 1.7);
      const a0 = pad.notch + pad.dir * t + pad.ph * 0.3;
      const NR = 5, NV = 19, gap = 0.31;
      for (let i = 0; i <= NR; i++) {
        const rad = i / NR;
        for (let j = 0; j < NV; j++) {
          const fj = j / (NV - 1);
          const a = a0 + gap + fj * (TAU - 2 * gap);
          const rr = rad * R * (1 + 0.045 * Math.sin(3 * a + pad.ph) * rad);
          const x = cxw + Math.cos(a) * rr, z = czw + Math.sin(a) * rr * 0.93;
          const y = 0.005 - 0.030 * rad * rad - 0.012 * Math.sin(a * 11 + pad.ph) * rad * rad;
          const hp = projW(x, y, z);
          const id = i * NV + j, o = LOT_PADS_S;
          o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
          const tone = clamp(0.16 + 0.45 * rad + 0.11 * Math.sin(a * 13 + pad.ph) * rad
            + 0.07 * Math.cos(a * 3 + rad * 4) + 0.09 * Math.sin(a * 22 + rad * 7), 0, 1);
          const c = sampleLUT(LOT_LEAF, tone);
          o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
          o.bt[id] = LOT_D0 + 0.25 + LOT_SPAN * clamp(0.54 * hash1(3100 + pi * 43 + i * 7 + j * 1.7)
            + 0.28 * rad + 0.10 * fj, 0, 1);
        }
      }
      e.surface(NR + 1, NV, LOT_PADS_S.sx, LOT_PADS_S.sy, LOT_PADS_S.dp,
        LOT_PADS_S.rr, LOT_PADS_S.gg, LOT_PADS_S.bb, LOT_PADS_S.bt, 60 + pi);

      for (let k = 0; k < 4; k++) {
        const ha = hash1(910 + pi * 31 + k * 7.1), hr = 0.2 + 0.65 * hash1(920 + pi * 23 + k);
        const x = cxw + Math.cos(ha * TAU) * R * hr, z = czw + Math.sin(ha * TAU) * R * hr * 0.9;
        const hp = projW(x, 0.02, z);
        const c = sampleLUT(LOT_WATER, 0.76 + 0.2 * hash1(111 + k));
        e.point(hp[0], hp[1], hp[2] + 0.03, c[0], c[1], c[2], 999, 70 + pi);
      }
    }

    {
      const open0 = lotLayerOpen(t, 0);
      const k = 7, NU = 7, NV = 4;
      for (let p = 0; p < k; p++) {
        const phi = TAU * p / k + 0.28;
        const gr = 0.20 + 0.80 * Math.pow(open0, 0.78);
        const Lp = 0.52 * gr * (0.92 + 0.12 * Math.sin(p * 2.1));
        const tilt = mix(0.08, 1.13, open0);
        const curl = mix(1.50, 0.34, open0);
        const r0 = 0.030 * gr;
        let rrS = r0, yyS = 0.01;
        const du = 1 / (NU - 1);
        for (let i = 0; i < NU; i++) {
          const u = i * du;
          if (i > 0) {
            const um = (i - 0.5) * du, bm = tilt + curl * um * um;
            rrS += Lp * du * Math.sin(bm); yyS += Lp * du * Math.cos(bm);
          }
          LOT_R[i] = rrS; LOT_Y[i] = yyS;
          LOT_B[i] = tilt + curl * u * u;
          LOT_W[i] = Lp * 0.68 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.66);
        }
        const cp = Math.cos(phi), sp = Math.sin(phi);
        for (let i = 0; i < NU; i++) {
          const u = i * du, cb = Math.cos(LOT_B[i]), sb = Math.sin(LOT_B[i]);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const cup = 0.26 * LOT_W[i] * v * v;
            const rad = LOT_R[i] - cb * cup, yy = LOT_Y[i] + sb * cup;
            const tang = v * LOT_W[i] * (1 + 0.05 * Math.sin(v * 6 + p));
            const x = cp * rad - sp * tang, z = sp * rad + cp * tang;
            const hp = projF(x, yy, z);
            const id = i * NV + j, o = LOT_CAL_S;
            o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
            const c = sampleLUT(LOT_LEAF, clamp(0.22 + 0.22 * u + 0.2 * Math.sin(Math.PI * u) + 0.08 * Math.cos(v * 2), 0, 1));
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = LOT_D0 + 0.20 + LOT_SPAN * clamp(0.58 * hash1(7100 + p * 11 + i * 1.7)
              + 0.24 * u + 0.12 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, LOT_CAL_S.sx, LOT_CAL_S.sy, LOT_CAL_S.dp,
          LOT_CAL_S.rr, LOT_CAL_S.gg, LOT_CAL_S.bb, LOT_CAL_S.bt, 50 + p);
      }
    }

    const du = 1 / (LOT_NU - 1);
    for (let li = 0; li < LOT_LAYERS.length; li++) {
      const L = LOT_LAYERS[li];
      const open = lotLayerOpen(t, li);
      const tilt = mix(0.06, L.tiltOpen, open);
      const curl = mix(L.curlClose, L.curlOpen, open);
      const growth = 0.16 + 0.84 * Math.pow(open, 0.78);
      for (let p = 0; p < L.k; p++) {
        const lv = 1 + 0.085 * Math.sin(p * 2.7 + li * 2.1 + 0.6);
        const Lp = L.len * lv * growth;
        const r0 = L.r0 * (0.30 + 0.70 * Math.pow(open, 0.6));
        const phi = TAU * p / L.k + li * 0.13 + 0.075 * Math.sin(p * 2.13 + li * 1.7);
        const cp = Math.cos(phi), sp = Math.sin(phi);
        const yBase = 0.04 + (3 - li) * 0.022;
        LOT_R[0] = r0; LOT_Y[0] = yBase;
        for (let i = 0; i < LOT_NU; i++) {
          const u = i * du;
          if (i > 0) {
            const um = (i - 0.5) * du, bm = tilt + curl * um * um;
            LOT_R[i] = LOT_R[i - 1] + Lp * du * Math.sin(bm);
            LOT_Y[i] = LOT_Y[i - 1] + Lp * du * Math.cos(bm);
          }
          LOT_B[i] = tilt + curl * u * u;
          LOT_W[i] = Lp * L.w * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.80) * (0.82 + 0.18 * Math.sin(Math.PI * u));
        }
        for (let i = 0; i < LOT_NU; i++) {
          const u = i * du, cb = Math.cos(LOT_B[i]), sb = Math.sin(LOT_B[i]);
          const shape = 0.64 + 0.36 * Math.sin(Math.PI * u);
          for (let j = 0; j < LOT_NV; j++) {
            const v = j / (LOT_NV - 1) * 2 - 1;
            const ruffle = 0.040 * Math.sin(v * 6 + li * 1.4 + p * 0.8) * u * u;
            const tang = LOT_W[i] * (v + ruffle);
            const cupAmt = L.cup * LOT_W[i] * v * v * shape;
            const rad = LOT_R[i] - cb * cupAmt;
            const yy = LOT_Y[i] + sb * cupAmt;
            const gi = (i * LOT_NV + j) * 3;
            LOT_LP[gi] = cp * rad - sp * tang;
            LOT_LP[gi + 1] = yy;
            LOT_LP[gi + 2] = sp * rad + cp * tang;
          }
        }
        for (let i = 0; i < LOT_NU; i++) {
          const ir = i === 0 ? 1 : (i === LOT_NU - 1 ? LOT_NU - 2 : i);
          for (let j = 0; j < LOT_NV; j++) {
            const jp = j === 0 ? 0 : j - 1, jn = j === LOT_NV - 1 ? LOT_NV - 1 : j + 1;
            const a0 = ((ir - 1) * LOT_NV + j) * 3, a1 = ((ir + 1) * LOT_NV + j) * 3;
            const b0 = (ir * LOT_NV + jp) * 3, b1 = (ir * LOT_NV + jn) * 3;
            const ux = LOT_LP[a1] - LOT_LP[a0], uy = LOT_LP[a1 + 1] - LOT_LP[a0 + 1], uz = LOT_LP[a1 + 2] - LOT_LP[a0 + 2];
            const vx = LOT_LP[b1] - LOT_LP[b0], vy = LOT_LP[b1 + 1] - LOT_LP[b0 + 1], vz = LOT_LP[b1 + 2] - LOT_LP[b0 + 2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            const nl = Math.hypot(nx, ny, nz);
            if (nl > 1e-9) { nx /= nl; ny /= nl; nz /= nl; } else { nx = 0; ny = 1; nz = 0; }
            if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
            const gi = (i * LOT_NV + j) * 3;
            LOT_NP[gi] = nx; LOT_NP[gi + 1] = ny; LOT_NP[gi + 2] = nz;
          }
        }
        const segId = 100 + li * 20 + p;
        for (let i = 0; i < LOT_NU; i++) {
          const u = i * du;
          for (let j = 0; j < LOT_NV; j++) {
            const v = j / (LOT_NV - 1) * 2 - 1;
            const pi3 = (i * LOT_NV + j) * 3;
            const x = LOT_LP[pi3], y = LOT_LP[pi3 + 1], z = LOT_LP[pi3 + 2];
            const nx = LOT_NP[pi3], ny = LOT_NP[pi3 + 1], nz = LOT_NP[pi3 + 2];
            const rx = x * cyw + z * syw, rz = -x * syw + z * cyw;
            const rnx = nx * cyw + nz * syw, rnz = -nx * syw + nz * cyw, rny = ny;
            const vd = y * LOT_CBY + rz * LOT_CBZ;
            const persp = LOT_D / (LOT_D - vd);
            const sx = LOT_CX + rx * persp * LOT_S;
            const sy = LOT_CY - (y * LOT_CUY + rz * LOT_CUZ) * persp * LOT_S;
            const diff = Math.max(0, (rnx * LOT_LNX + rny * LOT_LNY + rnz * LOT_LNZ + 0.22) / 1.22);
            const horiz = 1 - Math.abs(rny);
            const rim = horiz * horiz * 0.20;
            const ndh = Math.max(0, rnx * LOT_HX + rny * LOT_HY + rnz * LOT_HZ);
            const n2 = ndh * ndh, n4 = n2 * n2, n8 = n4 * n4, n16 = n8 * n8;
            const spec = (n16 * n4) * 0.30;
            let tone = 0.09 + 0.56 * diff + 0.19 * rim + spec + 0.028 * li
              + 0.032 * Math.sin(p * 2.7 + li * 1.7)
              + 0.032 * Math.sin(u * 9 + p * 1.3 + t * 0.8) * open
              + 0.065 * Math.pow(u, 2.0);
            tone = clamp(tone, 0, 1.02);
            const c = sampleLUT(LOT_PETAL, tone);
            const id = i * LOT_NV + j;
            LOT_SX[id] = sx; LOT_SY[id] = sy; LOT_SD[id] = vd;
            LOT_SR[id] = c[0]; LOT_SG[id] = c[1]; LOT_SB[id] = c[2];
            LOT_ST[id] = LOT_D0 + 0.06 + LOT_SPAN * clamp(0.56 * hash1(1100 + li * 97 + p * 13.7)
              + 0.27 * u + 0.14 * Math.abs(v) + 0.05 * li, 0, 1);
          }
        }
        e.surface(LOT_NU, LOT_NV, LOT_SX, LOT_SY, LOT_SD, LOT_SR, LOT_SG, LOT_SB, LOT_ST, segId);
      }
    }

    if (coreReveal > 0.03) {
      const NR = 4, NS = 16, radMax = 0.135 * coreScale;
      const yBase = 0.20 + 0.095 * coreScale;
      for (let i = 0; i <= NR; i++) {
        const rad = i / NR;
        for (let j = 0; j <= NS; j++) {
          const a = TAU * j / NS;
          const x = Math.cos(a) * radMax * rad, z = Math.sin(a) * radMax * rad;
          const y = yBase + (0.055 * (1 - rad * rad) * coreScale) + 0.01 * Math.sin(a * 6 + t) * coreReveal;
          const hp = projF(x, y, z);
          const id = i * (NS + 1) + j, o = LOT_CORE_S;
          o.sx[id] = hp[0]; o.sy[id] = hp[1]; o.dp[id] = hp[2];
          const c = sampleLUT(LOT_CORE, clamp(0.30 + 0.55 * (1 - rad) + 0.12 * Math.sin(a * 7 + rad * 6) * rad, 0, 1));
          o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
          o.bt[id] = LOT_D0 + 0.14 + LOT_SPAN * clamp(0.58 * hash1(4700 + i * 7.1 + j * 1.9)
            + 0.25 * rad + 0.08, 0, 1);
        }
      }
      e.surface(NR + 1, NS + 1, LOT_CORE_S.sx, LOT_CORE_S.sy, LOT_CORE_S.dp,
        LOT_CORE_S.rr, LOT_CORE_S.gg, LOT_CORE_S.bb, LOT_CORE_S.bt, 400);

      const fringeN = 28;
      for (let k = 0; k < fringeN; k++) {
        if (coreReveal < 0.22 + 0.56 * hash1(2150 + k * 1.7)) continue;
        const a = TAU * k / fringeN + 0.17 * Math.sin(k * 2.3);
        const rad = (0.155 + 0.035 * hash1(2200 + k * 3.7)) * coreScale;
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const y = yBase + 0.020 + (0.038 * hash1(2300 + k * 1.7) + 0.012 * Math.sin(t * 1.3 + k)) * coreScale;
        const hp = projF(x, y, z);
        const c = sampleLUT(LOT_CORE, 0.70 + 0.25 * hash1(2400 + k * 2.1));
        e.point(hp[0], hp[1], hp[2] + 0.02, c[0], c[1], c[2],
          LOT_D0 + 0.12 + LOT_SPAN * clamp(0.55 * hash1(2500 + k * 5.3) + 0.14, 0, 1), 410);
      }
      for (let k = 0; k < 10; k++) {
        if (coreReveal < 0.60 + 0.32 * hash1(2750 + k * 2.9)) continue;
        const a = k * 2.39996 + 0.4;
        const rad = (0.024 + 0.062 * Math.sqrt((k + 0.5) / 10)) * coreScale;
        const hp = projF(Math.cos(a) * rad, yBase + 0.067 * coreScale, Math.sin(a) * rad);
        const c = sampleLUT(LOT_CORE, 0.08 + 0.16 * hash1(2700 + k));
        e.point(hp[0], hp[1], hp[2] + 0.03, c[0], c[1], c[2],
          LOT_D0 + 0.14 + LOT_SPAN * clamp(0.5 * hash1(2800 + k) + 0.18, 0, 1), 411);
      }
    }

    const fEnv = smoothstep(clamp((t - 1.2) / 1.8, 0, 1)) * (1 - smoothstep(clamp((t - 14.0) / 1.5, 0, 1)));
    if (fEnv > 0.012) {
      for (let i = 0; i < 24; i++) {
        const h1 = hash1(8100 + i * 1.7), h2 = hash1(8200 + i * 2.3), h3 = hash1(8300 + i * 3.1);
        const x = 80 + 416 * (0.5 + 0.5 * Math.sin(t * (0.12 + 0.08 * h1) + h2 * TAU))
          + 15 * Math.sin(t * 0.5 + i);
        const y = 260 + 380 * h3 + 24 * Math.sin(t * 0.44 + h1 * TAU)
          + 0.4 * (t % 20) * (h2 - 0.5);
        const c = sampleLUT(LOT_CORE, 0.68 + 0.28 * h2);
        const a = fEnv * (0.24 + 0.4 * h3) * (0.62 + 0.38 * Math.sin(t * 1.6 + i * 1.9));
        e.addInst(x, y, 0.6 + 0.42 * h1, e.tiles[i % e.tiles.length], c[0], c[1], c[2], a);
      }
    }

    for (let i = 0; i < LOT_DUST.length; i++) {
      const sd = LOT_DUST[i];
      const age = t - sd.birth;
      if (age < 0 || age >= LOT_LIFE) continue;
      const local = age / LOT_LIFE;
      const fade = Math.pow(1 - local, 1.16);
      if (fade < 0.03) continue;
      const hp = lotProject(sd.x, sd.y, sd.z, lotYaw(sd.birth));
      const dx = 29 * age * age * (0.82 + 0.36 * sd.hb) + 6.0 * age * Math.sin(age * 2.4 + sd.phase)
        + 4.5 * (sd.ha - 0.5) * age;
      const dy = 6 * (Math.cos(sd.birth * 3 + sd.phase) - Math.cos(t * 3 + sd.phase))
        + 8 * (sd.ha - 0.5) * age * age + 4.2 * age * Math.sin(age * 1.8 + sd.phase * 1.3)
        - 3.5 * age;
      const scale = 1.02 - 0.30 * local;
      const sp = 1.0 + 0.15 * (1 - local);
      e.addInst(
        hp[0] + dx, hp[1] + dy, scale, e.tiles[(i * 5 + 1) % e.tiles.length],
        Math.min(1, sd.col[0] * sp + 0.025), Math.min(1, sd.col[1] * sp + 0.025), Math.min(1, sd.col[2] * sp + 0.025),
        fade * 0.96
      );
    }
    return { seedAlpha };
  }
};
