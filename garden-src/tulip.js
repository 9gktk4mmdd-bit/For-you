const TUL_LEAF = rampLUT([
  [0.00, hex('#0a2320')], [0.23, hex('#143d33')], [0.46, hex('#286250')],
  [0.68, hex('#548b6d')], [0.86, hex('#9fb789')], [1.00, hex('#e3e0b9')]
]);
const TUL_PETAL = rampLUT([
  [0.00, hex('#36101e')], [0.15, hex('#65152b')], [0.30, hex('#9c203a')],
  [0.45, hex('#cb394f')], [0.58, hex('#e85d65')], [0.70, hex('#ff9085')],
  [0.82, hex('#ffbeac')], [0.92, hex('#ffdfc6')], [1.00, hex('#fff5e7')]
]);
const TUL_GOLD = rampLUT([
  [0.00, hex('#673b10')], [0.30, hex('#a56e1b')], [0.60, hex('#e0a931')],
  [0.82, hex('#ffd06a')], [1.00, hex('#fff3c8')]
]);

const TUL_D0 = 12.20, TUL_SPAN = 1.45, TUL_LIFE = 1.45;
const TULIPS = [
  { bx: 168, by: 868, h: 336, lean: -34, r: 30, hue: -0.01, yaw: 0.25, ph: 0.4, rope: 0.2, gd: 0.16, od: 0.22, dep: 12 },
  { bx: 230, by: 882, h: 366, lean: -12, r: 33, hue: 0.06, yaw: 1.05, ph: 1.7, rope: 1.3, gd: 0.02, od: 0.04, dep: 16 },
  { bx: 290, by: 874, h: 450, lean: 8, r: 36, hue: -0.10, yaw: 2.00, ph: 2.6, rope: 2.5, gd: 0.06, od: 0.10, dep: 20 },
  { bx: 353, by: 886, h: 372, lean: 20, r: 32, hue: 0.18, yaw: 0.72, ph: 3.4, rope: 3.3, gd: 0.22, od: 0.28, dep: 14 },
  { bx: 420, by: 866, h: 322, lean: 42, r: 29, hue: 0.27, yaw: 1.58, ph: 4.5, rope: 4.1, gd: 0.30, od: 0.36, dep: 10 }
];

function tulGrow(st, t) {
  return smoothstep(clamp((t - (0.65 + st.gd * 0.55)) / 2.65, 0, 1));
}
function tulOpen(st, t) {
  return smoothstep(clamp((t - (2.80 + st.od)) / 2.70, 0, 1));
}
function tulBend(st, t) {
  const g = tulGrow(st, t), wave = smoothstep(clamp((t - 1.15) / 2.6, 0, 1));
  const gust = 0.66 * Math.sin(t * 0.80 + st.ph) + 0.34 * Math.sin(t * 1.58 + st.ph * 1.7 + 1.0)
    + 0.18 * Math.sin(t * 2.35 + st.ph * 0.8);
  return st.lean * g + st.h * g * wave * (0.095 + 0.025 * Math.cos(st.ph)) * gust;
}
function tulStemPoint(st, s, t) {
  const g = tulGrow(st, t);
  const topX = st.bx + tulBend(st, t), topY = st.by - st.h * g;
  return [
    st.bx + (topX - st.bx) * s - 0.10 * st.lean * g * Math.sin(Math.PI * s),
    st.by + (topY - st.by) * s + 0.008 * st.h * g * Math.sin(Math.PI * s)
  ];
}
function tulHeadAt(st, lx, ly, lz, t) {
  const hc = tulStemPoint(st, 1, t);
  const yaw = st.yaw + 0.24 * Math.sin(t * 0.34 + st.ph);
  const tilt = 0.105 * Math.sin(t * 0.61 + st.ph * 1.3) + 0.035 * Math.sin(t * 1.1 + st.ph) + 0.035;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const x1 = lx * cs + lz * sn, z1 = -lx * sn + lz * cs;
  const ct = Math.cos(tilt), stl = Math.sin(tilt);
  const y2 = ly * ct - z1 * stl, z2 = ly * stl + z1 * ct;
  const persp = 1 + z1 / 1100;
  return [hc[0] + x1 * persp, hc[1] - y2 * persp, 40 + st.dep + z2];
}
function tulLeafCoords(st, li, u, v, t) {
  const g = tulGrow(st, t);
  const s0 = li === 0 ? 0.07 : 0.24;
  const lg = smoothstep(clamp((g - 0.09 - li * 0.12 - s0 * 0.45) / 0.30, 0, 1));
  const p0 = tulStemPoint(st, s0, t);
  const side = li === 0 ? -1 : 1;
  const L = (104 + 34 * hash1(2720 + st.rope * 10 + li * 5.1)) * lg;
  const W = L * 0.19;
  const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.68) * (0.70 + 0.30 * Math.sin(Math.PI * u));
  const a0 = (side > 0 ? -1.16 : Math.PI + 1.16) + 0.10 * Math.sin(t * 1.7 + st.ph + li * 1.3);
  const a = a0 + side * 0.94 * Math.pow(u, 1.6);
  const x = p0[0] + Math.cos(a) * L * u - Math.sin(a) * v * W * shape;
  const y = p0[1] + Math.sin(a) * L * u + Math.cos(a) * v * W * shape + 17 * u * u;
  return [x, y, 14 + 3.2 * Math.sin(Math.PI * u) + 2.0 * (1 - v * v) + st.dep * 0.20, lg];
}

const TUL_DUST = [];
{
  for (let i = 0; i < 760; i++) {
    const h1 = hash1(17100 + i * 1.21), h2 = hash1(17200 + i * 2.67);
    const h3 = hash1(17300 + i * 3.37), h4 = hash1(17400 + i * 4.53), h5 = hash1(17500 + i * 5.79);
    const ti = Math.min(4, Math.floor(h4 * 5)), st = TULIPS[ti];
    const birth = TUL_D0 + 0.05 + TUL_SPAN * clamp(0.55 * h2 + 0.27 * h3 + 0.18 * h4, 0, 1);
    if (h1 < 0.68) {
      const ang = h5 * TAU, rad = st.r * (0.12 + 0.84 * Math.sqrt(h2));
      const lz = Math.sin(ang) * rad, lx = Math.cos(ang) * rad, ly = 8 + 94 * h3;
      const col = sampleLUT(TUL_PETAL, clamp(0.12 + 0.58 * h4 + 0.15 * h3 + st.hue, 0, 1));
      TUL_DUST.push({ kind: 0, st, lx, ly, lz, birth, phase: h3 * TAU, ha: h4, hb: h5, col });
    } else if (h1 < 0.93) {
      const li = h4 < 0.5 ? 0 : 1;
      const u = 0.12 + 0.82 * h5, v = h3 * 2 - 1;
      const col = sampleLUT(TUL_LEAF, 0.26 + 0.40 * h4 + 0.10 * u);
      TUL_DUST.push({ kind: 1, st, li, u, v, birth, phase: h3 * TAU, ha: h4, hb: h5, col });
    } else {
      TUL_DUST.push({
        kind: 2, x: 70 + 440 * h2, y: 300 + 480 * h3, birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(TUL_GOLD, 0.58 + 0.34 * h4)
      });
    }
  }
}

const TUL_NU = 11, TUL_NV = 6, TUL_PN = TUL_NU * TUL_NV;
const tulArc = n => ({
  sx: new Float32Array(n), sy: new Float32Array(n), dp: new Float32Array(n),
  rr: new Float32Array(n), gg: new Float32Array(n), bb: new Float32Array(n),
  bt: new Float32Array(n)
});
const TUL_PS = tulArc(TUL_PN);
const TUL_LS = tulArc(10 * 5);
const TUL_SS = tulArc(12 * 3);
const TUL_LP = new Float32Array(TUL_PN * 3), TUL_NP = new Float32Array(TUL_PN * 3);
const TUL_SX = new Float32Array(TUL_PN), TUL_SY = new Float32Array(TUL_PN);
const TUL_SD = new Float32Array(TUL_PN), TUL_SR = new Float32Array(TUL_PN);
const TUL_SG = new Float32Array(TUL_PN), TUL_SB = new Float32Array(TUL_PN), TUL_ST = new Float32Array(TUL_PN);

const TUL_LNX = -0.32, TUL_LNY = 0.82, TUL_LNZ = 0.47;
const TUL_LL = Math.hypot(TUL_LNX, TUL_LNY, TUL_LNZ);
const TUL_LX = TUL_LNX / TUL_LL, TUL_LY = TUL_LNY / TUL_LL, TUL_LZ = TUL_LNZ / TUL_LL;
const TUL_VX = 0, TUL_VY = 0.62, TUL_VZ = 0.785;
const TUL_HX0 = TUL_LX + TUL_VX, TUL_HY0 = TUL_LY + TUL_VY, TUL_HZ0 = TUL_LZ + TUL_VZ;
const TUL_HL = Math.hypot(TUL_HX0, TUL_HY0, TUL_HZ0);
const TUL_HX = TUL_HX0 / TUL_HL, TUL_HY = TUL_HY0 / TUL_HL, TUL_HZ = TUL_HZ0 / TUL_HL;

const PLANT = {
  cycle: 20,
  reducedTime: 8.0,
  word: ASCII_ALPHABET,
  bgStops: [
    hex('#3b1b2f'), hex('#2c1628'), hex('#1a1020'), hex('#0c0813'), hex('#04030a')
  ],
  bgCenter: [288, 485], bgRadius: [312, 548], bgVignette: 0.13,
  field: [0.014, 0.012, 0.028],
  bokehColors: [hex('#f3a46c'), hex('#e8788a'), hex('#c894e8'), hex('#f4d49e')],
  bokehCount: 9,
  bloomStrength: 0.80,
  seedPos: [288, 850],
  contact: {
    dz: 1.5, radius: 4, shadow: 0.66, lip: 0.55,
    lipColor: [1.0, 0.87, 0.75], maxShadow: 0.68, maxLip: 0.42
  },

  build(t, e) {
    let seedAlpha = 0;
    if (t < 1.05) {
      seedAlpha = smoothstep(clamp(t / 0.24, 0, 1)) * (1 - smoothstep(clamp((t - 0.58) / 0.34, 0, 1)));
      seedAlpha *= 0.92 + 0.08 * Math.sin(t * 22);
    }
    if (t < 0.7 || t > 15.3) return { seedAlpha };

    for (let ti = 0; ti < TULIPS.length; ti++) {
      const st = TULIPS[ti];
      const g = tulGrow(st, t);
      if (g <= 0.012) continue;

      {
        const NU = 12, NV = 3, o = TUL_SS;
        for (let i = 0; i < NU; i++) {
          const s = i / (NU - 1), p = tulStemPoint(st, s, t);
          const w = (4.6 - 1.4 * s) * (0.55 + 0.45 * g);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1, id = i * NV + j;
            o.sx[id] = p[0] + v * w; o.sy[id] = p[1];
            o.dp[id] = 9 + st.dep * 0.27 + 1.7 * (1 - v * v);
            const tone = clamp(0.15 + 0.15 * Math.sin(Math.PI * s) + 0.19 * (1 - v * v)
              + 0.05 * Math.sin(s * 12 + t * 1.1 + ti * 1.3), 0, 1);
            const c = sampleLUT(TUL_LEAF, tone);
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = TUL_D0 + 0.28 + TUL_SPAN * clamp(0.55 * hash1(18100 + ti * 23 + i * 2.3 + j * 1.1)
              + 0.30 * s + 0.10 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, o.sx, o.sy, o.dp, o.rr, o.gg, o.bb, o.bt, 10 + ti);
      }

      for (let li = 0; li < 2; li++) {
        const NU = 10, NV = 5, o = TUL_LS;
        const probe = tulLeafCoords(st, li, 0.5, 0, t);
        if (probe[3] <= 0.012) continue;
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const pt = tulLeafCoords(st, li, u, v, t);
            const id = i * NV + j;
            o.sx[id] = pt[0]; o.sy[id] = pt[1]; o.dp[id] = pt[2];
            const tone = clamp(0.12 + 0.23 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04))
              + 0.16 * (1 - v * v) + 0.07 * Math.sin(u * 11 + li * 1.7 + ti + t * 0.85)
              + 0.06 * (Math.abs(v) < 0.15 ? 1 : 0), 0, 1);
            const c = sampleLUT(TUL_LEAF, tone);
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = TUL_D0 + 0.10 + TUL_SPAN * clamp(0.55 * hash1(18500 + ti * 17 + li * 5.3 + i * 1.7)
              + 0.28 * u + 0.12 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, o.sx, o.sy, o.dp, o.rr, o.gg, o.bb, o.bt, 40 + ti * 3 + li);
      }

      const hg = smoothstep(clamp((g - 0.44) / 0.44, 0, 1));
      if (hg <= 0.02) continue;
      const hs = 0.16 + 0.84 * hg;
      const op = tulOpen(st, t);
      const f = 0.30 + 0.70 * op;
      const R0 = st.r * hs, Hcup = 110 * hs;
      const yaw = st.yaw + 0.24 * Math.sin(t * 0.34 + st.ph);
      const tilt = 0.105 * Math.sin(t * 0.61 + st.ph * 1.3) + 0.035 * Math.sin(t * 1.1 + st.ph) + 0.035;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), ctl = Math.cos(tilt), stl = Math.sin(tilt);
      const hc = tulStemPoint(st, 1, t);
      const VX = 0, VY = 0.62, VZ = 0.785;

      for (let p = 0; p < 6; p++) {
        const outer = p % 2 === 0;
        const phi = st.rope + TAU * p / 6;
        const rScale = outer ? 1.035 : 0.96;
        const hScale = outer ? 0.94 : 1.03;
        const cp = Math.cos(phi), sp = Math.sin(phi);
        const seed = hash1(19100 + ti * 13 + p * 7.3);
        const segId = 100 + ti * 10 + p;
        const du = 1 / (TUL_NU - 1);
        const halfAng = mix(0.88, 0.54, op) * (0.96 + 0.04 * seed);
        for (let i = 0; i < TUL_NU; i++) {
          const u = i * du;
          const radBase = 4 + R0 * f * Math.pow(Math.max(0, Math.sin(Math.PI * (0.10 + 0.85 * u))), 0.88)
            + (14 * R0 / 54) * f * Math.pow(u, 3);
          const r0u = radBase * rScale;
          const yu = Hcup * (0.78 + 0.22 * f) * u * hScale;
          for (let j = 0; j < TUL_NV; j++) {
            const v = j / (TUL_NV - 1) * 2 - 1;
            const th = phi + v * halfAng + 0.030 * Math.sin(3 * v + ti * 1.7 + p) * u * op;
            const rr = r0u * (1 + 0.030 * v * v) + 0.9 * Math.sin(5 * u + seed * 6.3) * u;
            const gi = (i * TUL_NV + j) * 3;
            TUL_LP[gi] = Math.cos(th) * rr;
            TUL_LP[gi + 1] = yu + 1.4 * Math.sin(v * 4 + seed * 9) * u;
            TUL_LP[gi + 2] = Math.sin(th) * rr;
          }
        }
        for (let i = 0; i < TUL_NU; i++) {
          const ir = i === 0 ? 1 : (i === TUL_NU - 1 ? TUL_NU - 2 : i);
          for (let j = 0; j < TUL_NV; j++) {
            const jp = j === 0 ? 0 : j - 1, jn = j === TUL_NV - 1 ? TUL_NV - 1 : j + 1;
            const a0 = ((ir - 1) * TUL_NV + j) * 3, a1 = ((ir + 1) * TUL_NV + j) * 3;
            const b0 = (ir * TUL_NV + jp) * 3, b1 = (ir * TUL_NV + jn) * 3;
            const ux = TUL_LP[a1] - TUL_LP[a0], uy = TUL_LP[a1 + 1] - TUL_LP[a0 + 1], uz = TUL_LP[a1 + 2] - TUL_LP[a0 + 2];
            const vx = TUL_LP[b1] - TUL_LP[b0], vy = TUL_LP[b1 + 1] - TUL_LP[b0 + 1], vz = TUL_LP[b1 + 2] - TUL_LP[b0 + 2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            const nl = Math.hypot(nx, ny, nz);
            if (nl > 1e-9) { nx /= nl; ny /= nl; nz /= nl; } else { nx = cp; ny = 0; nz = sp; }
            const gi = (i * TUL_NV + j) * 3;
            TUL_NP[gi] = nx; TUL_NP[gi + 1] = ny; TUL_NP[gi + 2] = nz;
          }
        }
        for (let i = 0; i < TUL_NU; i++) {
          const u = i * du;
          for (let j = 0; j < TUL_NV; j++) {
            const v = j / (TUL_NV - 1) * 2 - 1, pi3 = (i * TUL_NV + j) * 3;
            const lx = TUL_LP[pi3], ly = TUL_LP[pi3 + 1], lz = TUL_LP[pi3 + 2];
            let nx = TUL_NP[pi3], ny = TUL_NP[pi3 + 1], nz = TUL_NP[pi3 + 2];
            const x1 = lx * cyw + lz * syw, z1 = -lx * syw + lz * cyw;
            const y2 = ly * ctl - z1 * stl, z2 = ly * stl + z1 * ctl;
            const persp = 1 + z1 / 1100;
            const sx = hc[0] + x1 * persp, sy = hc[1] - y2 * persp, depth = 51 + st.dep + z2;
            const rnx0 = nx * cyw + nz * syw, rnz0 = -nx * syw + nz * cyw;
            const rny = ny * ctl - rnz0 * stl, rnz = ny * stl + rnz0 * ctl;
            let Rnx = rnx0, Rny = rny, Rnz = rnz;
            if (Rnx * VX + Rny * VY + Rnz * VZ < 0) { Rnx = -Rnx; Rny = -Rny; Rnz = -Rnz; }
            const diff = Math.max(0, (Rnx * TUL_LX + Rny * TUL_LY + Rnz * TUL_LZ + 0.20) / 1.20);
            const horiz = 1 - Math.abs(Rny);
            const rim = horiz * horiz * 0.20;
            const ndh = Math.max(0, Rnx * TUL_HX + Rny * TUL_HY + Rnz * TUL_HZ);
            const n2 = ndh * ndh, n4 = n2 * n2, n8 = n4 * n4, n16 = n8 * n8;
            const spec = (n16 * n4) * 0.30;
            let tone = 0.08 + 0.52 * diff + 0.18 * rim + spec + st.hue + 0.025 * u
              + 0.035 * Math.sin(p * 2.4 + ti * 1.7 + seed * 3.0)
              + 0.060 * Math.sin(v * 3.0 + u * 8.0 + seed * 11 + ti * 2.1) * op
              + 0.030 * Math.pow(u, 2.0);
            tone = clamp(tone, 0, 1.02);
            const c = sampleLUT(TUL_PETAL, tone);
            const id = i * TUL_NV + j;
            TUL_SX[id] = sx; TUL_SY[id] = sy; TUL_SD[id] = depth;
            TUL_SR[id] = c[0]; TUL_SG[id] = c[1]; TUL_SB[id] = c[2];
            TUL_ST[id] = TUL_D0 + 0.05 + TUL_SPAN * clamp(0.56 * hash1(19300 + ti * 97 + p * 13.7)
              + 0.27 * u + 0.14 * Math.abs(v) + 0.03 * (outer ? 0 : 1), 0, 1);
          }
        }
        e.surface(TUL_NU, TUL_NV, TUL_SX, TUL_SY, TUL_SD, TUL_SR, TUL_SG, TUL_SB, TUL_ST, segId);
      }

      for (let k = 0; k < 7; k++) {
        const a = TAU * k / 7 + 0.6 + ti, rad = (k === 6 ? 2.0 : 9.0 + 3.0 * hash1(19500 + k)) * hs;
        const lx = Math.cos(a) * rad, lz = Math.sin(a) * rad, ly = Hcup * (k === 6 ? 0.84 : 0.76 + 0.05 * hash1(19600 + k));
        const q = tulHeadAt(st, lx, ly, lz, t);
        const c = sampleLUT(TUL_GOLD, k === 6 ? 0.86 : 0.55 + 0.25 * hash1(19700 + k));
        e.point(q[0], q[1], q[2], c[0], c[1], c[2],
          TUL_D0 + 0.12 + TUL_SPAN * clamp(0.5 * hash1(19800 + ti * 7 + k) + 0.16, 0, 1), 400 + ti);
      }
    }

    const env = smoothstep(clamp((t - 1.2) / 1.8, 0, 1)) * (1 - smoothstep(clamp((t - 13.6) / 1.6, 0, 1)));
    if (env > 0.012) {
      for (let i = 0; i < 28; i++) {
        const h1 = hash1(21100 + i * 1.63), h2 = hash1(21200 + i * 2.39), h3 = hash1(21300 + i * 3.27);
        const x = ((h1 * 640 + t * (7 + 10 * h2)) % 660) - 42 + 18 * Math.sin(t * 0.42 + i * 1.4);
        const y = 760 - ((h3 * 580 + t * (9 + 12 * h1)) % 640) + 20 * Math.sin(t * 0.58 + h2 * TAU);
        const c = h2 > 0.35 ? sampleLUT(TUL_GOLD, 0.6 + 0.3 * h3) : sampleLUT(TUL_PETAL, 0.63 + 0.3 * h3);
        const a = env * (0.22 + 0.32 * h3) * (0.64 + 0.36 * Math.sin(t * 1.62 + i * 1.9));
        e.addInst(x, y, 0.58 + 0.38 * h1, e.tiles[i % e.tiles.length], c[0], c[1], c[2], a);
      }
    }

    for (let i = 0; i < TUL_DUST.length; i++) {
      const sd = TUL_DUST[i];
      const age = t - sd.birth;
      if (age < 0 || age >= TUL_LIFE) continue;
      const local = age / TUL_LIFE;
      const fade = Math.pow(1 - local, 1.16);
      if (fade < 0.03) continue;
      let sx, sy;
      if (sd.kind === 0) {
        const q = tulHeadAt(sd.st, sd.lx, sd.ly, sd.lz, sd.birth);
        sx = q[0]; sy = q[1];
      } else if (sd.kind === 1) {
        const q = tulLeafCoords(sd.st, sd.li, sd.u, sd.v, sd.birth);
        sx = q[0]; sy = q[1];
      } else { sx = sd.x; sy = sd.y; }
      const dx = 30 * age * age * (0.82 + 0.38 * sd.hb) + 6 * age * Math.sin(age * 2.4 + sd.phase)
        + 5 * (sd.ha - 0.5) * age;
      const dy = 6 * (Math.cos(sd.birth * 3 + sd.phase) - Math.cos(t * 3 + sd.phase))
        + 9 * (sd.ha - 0.5) * age * age + 4.2 * age * Math.sin(age * 1.8 + sd.phase * 1.3);
      const scale = 1.02 - 0.30 * local;
      const sp = 1.0 + 0.15 * (1 - local);
      e.addInst(
        sx + dx, sy + dy, scale, e.tiles[(i * 3 + 2) % e.tiles.length],
        Math.min(1, sd.col[0] * sp + 0.02), Math.min(1, sd.col[1] * sp + 0.02), Math.min(1, sd.col[2] * sp + 0.02),
        fade * 0.96
      );
    }
    return { seedAlpha };
  }
};
