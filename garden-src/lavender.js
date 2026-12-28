const LAV_LEAF = rampLUT([
  [0.00, hex('#0d261f')], [0.25, hex('#1d4636')], [0.50, hex('#3f7257')],
  [0.72, hex('#7d9d73')], [0.90, hex('#bcc891')], [1.00, hex('#e7dfb7')]
]);
const LAV_FLOWER = rampLUT([
  [0.00, hex('#211137')], [0.18, hex('#3d1f5e')], [0.36, hex('#5e2d8c')],
  [0.54, hex('#8150b7')], [0.70, hex('#a47ad4')], [0.84, hex('#c9a8ee')],
  [0.95, hex('#ead9ff')], [1.00, hex('#fff6ff')]
]);
const LAV_GOLD = rampLUT([
  [0.00, hex('#6c4612')], [0.35, hex('#b78425')], [0.68, hex('#efc15a')],
  [0.9, hex('#ffe6a4')], [1.00, hex('#fff8dd')]
]);

const LAV_D0 = 12.20, LAV_SPAN = 1.45, LAV_LIFE = 1.45;

const LAV_STEMS = [];
{
  for (let i = 0; i < 10; i++) {
    const fx = 140 + 300 * ((i + 0.5) / 10);
    const bx = fx + (hash1(11 + i * 2.7) - 0.5) * 26;
    const h = 346 + 126 * Math.exp(-Math.pow((fx - 288) / 130, 2)) + 42 * (hash1(51 + i * 3.9) - 0.5);
    const st = {
      id: i, back: false, bx, by: 866 + 20 * hash1(31 + i * 1.3) + (i % 2) * 8,
      h, lean: (fx - 288) * 0.275 + 36 * (hash1(71 + i * 4.3) - 0.5),
      w: 4.2 + 1.5 * hash1(91 + i * 2.1), amp: 0.130 + 0.065 * hash1(101 + i * 3.3),
      ph: hash1(111 + i * 5.1) * TAU, dep: 8 + 9 * hash1(121 + i * 2.9),
      growDelay: hash1(141 + i * 1.9) * 0.36, bloomDelay: 0.10 + i * 0.115 + 0.16 * hash1(151 + i),
      spike: 0.58 + 0.045 * hash1(161 + i * 2.3), nw: 16 + Math.floor(4 * hash1(171 + i * 3.7)),
      wr: 11.2 + 2.8 * hash1(181 + i * 2.9), nb: 5
    };
    LAV_STEMS.push(st);
  }
  for (let j = 0; j < 5; j++) {
    const bx = 168 + j * 62 + (hash1(211 + j * 3.1) - 0.5) * 30;
    LAV_STEMS.push({
      id: 10 + j, back: true, bx, by: 842 + 16 * hash1(221 + j * 1.7),
      h: 228 + 96 * hash1(231 + j * 4.1), lean: (bx - 288) * 0.30 + 22 * (hash1(241 + j) - 0.5),
      w: 3.0 + 1.1 * hash1(251 + j * 2.3), amp: 0.105 + 0.050 * hash1(261 + j * 3.1),
      ph: hash1(271 + j * 4.7) * TAU, dep: 2 + 3.2 * hash1(281 + j * 1.9),
      growDelay: 0.15 + hash1(291 + j * 3.3) * 0.35, bloomDelay: 0.55 + j * 0.16 + 0.2 * hash1(301 + j),
      spike: 0.60 + 0.04 * hash1(311 + j * 2.1), nw: 10 + Math.floor(4 * hash1(321 + j * 3.7)),
      wr: 8.2 + 1.8 * hash1(331 + j * 2.9), nb: 4
    });
  }
}

function lavGrow(st, t) {
  return smoothstep(clamp((t - (0.65 + st.growDelay * 0.55)) / 2.55, 0, 1));
}
function lavWave(t) { return smoothstep(clamp((t - 1.0) / 2.5, 0, 1)); }
function lavBend(st, t) {
  const g = lavGrow(st, t), wv = lavWave(t);
  const gust = 0.62 * Math.sin(t * 0.78 + st.ph) + 0.34 * Math.sin(t * 1.57 + st.ph * 1.7 + 1.2)
    + 0.18 * Math.sin(t * 2.31 + st.ph * 0.7);
  return st.lean * g + st.h * g * wv * st.amp * gust;
}
function lavStemPoint(st, s, t) {
  const g = lavGrow(st, t);
  const topX = st.bx + lavBend(st, t), topY = st.by - st.h * g;
  const bx = st.bx + (topX - st.bx) * s - 0.10 * st.lean * g * Math.sin(Math.PI * s);
  const by = st.by + (topY - st.by) * s + 0.012 * st.h * g * Math.sin(Math.PI * s);
  return [bx, by];
}
function lavFloretOpen(st, tj, h, t) {
  return smoothstep(clamp((t - (2.50 + st.bloomDelay + tj * 1.22 + 0.22 * h)) / 1.80, 0, 1));
}

const LAV_SS = {
  sx: new Float32Array(12 * 3), sy: new Float32Array(12 * 3), dp: new Float32Array(12 * 3),
  rr: new Float32Array(12 * 3), gg: new Float32Array(12 * 3), bb: new Float32Array(12 * 3),
  bt: new Float32Array(12 * 3)
};
const LAV_LS = {
  sx: new Float32Array(6 * 3), sy: new Float32Array(6 * 3), dp: new Float32Array(6 * 3),
  rr: new Float32Array(6 * 3), gg: new Float32Array(6 * 3), bb: new Float32Array(6 * 3),
  bt: new Float32Array(6 * 3)
};

const LAV_DUST = [];
{
  for (let i = 0; i < 820; i++) {
    const h1 = hash1(8100 + i * 1.17), h2 = hash1(8200 + i * 2.71);
    const h3 = hash1(8300 + i * 3.27), h4 = hash1(8400 + i * 4.37), h5 = hash1(8500 + i * 5.51);
    const birth = LAV_D0 + 0.05 + LAV_SPAN * clamp(0.55 * h2 + 0.27 * h3 + 0.18 * h4, 0, 1);
    const st = LAV_STEMS[Math.min(LAV_STEMS.length - 1, Math.floor(h4 * LAV_STEMS.length))];
    if (h1 < 0.72) {
      const s = st.spike + (1 - st.spike) * h5;
      const ang = h2 * TAU, rad = st.wr * (0.28 + 0.72 * h3);
      LAV_DUST.push({
        kind: 0, st, s, dx: Math.cos(ang) * rad, dy: Math.sin(ang) * rad * 0.62 - 2,
        birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(LAV_FLOWER, clamp(0.48 + 0.42 * h4 + 0.10 * h3, 0, 1))
      });
    } else if (h1 < 0.93) {
      const s = 0.10 + 0.47 * h5, side = h2 > 0.5 ? 1 : -1;
      const r = 12 + 48 * h3;
      LAV_DUST.push({
        kind: 1, st, s, dx: side * r, dy: -r * 0.45 + (h2 - 0.5) * 22,
        birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(LAV_LEAF, 0.28 + 0.44 * h4)
      });
    } else {
      LAV_DUST.push({
        kind: 2, x: 90 + 400 * h2, y: 250 + 480 * h3, z: 0,
        birth, phase: h3 * TAU, ha: h4, hb: h5,
        col: sampleLUT(LAV_GOLD, 0.56 + 0.36 * h4)
      });
    }
  }
}

const PLANT = {
  cycle: 20,
  reducedTime: 8.0,
  word: ASCII_ALPHABET,
  bgStops: [
    hex('#2b2356'), hex('#211b46'), hex('#15132f'), hex('#0a0a1b'), hex('#04050c')
  ],
  bgCenter: [288, 430], bgRadius: [318, 560], bgVignette: 0.13,
  field: [0.012, 0.014, 0.032],
  bokehColors: [hex('#b48eea'), hex('#e0a5d7'), hex('#f1d29a'), hex('#7fb8b4')],
  bokehCount: 9,
  bloomStrength: 0.82,
  seedPos: [288, 846],
  contact: {
    dz: 0.85, radius: 3, shadow: 0.52, lip: 0.38,
    lipColor: [0.94, 0.9, 0.80], maxShadow: 0.52, maxLip: 0.32
  },

  build(t, e) {
    let seedAlpha = 0;
    if (t < 1.05) {
      seedAlpha = smoothstep(clamp(t / 0.24, 0, 1)) * (1 - smoothstep(clamp((t - 0.58) / 0.34, 0, 1)));
      seedAlpha *= 0.92 + 0.08 * Math.sin(t * 22);
    }
    if (t < 0.7 || t > 15.3) return { seedAlpha };

    for (let si = 0; si < LAV_STEMS.length; si++) {
      const st = LAV_STEMS[si];
      const g = lavGrow(st, t);
      if (g <= 0.012) continue;
      const shade = st.back ? 0.70 : 1.0;

      {
        const NU = 12, NV = 3, o = LAV_SS;
        for (let i = 0; i < NU; i++) {
          const s = i / (NU - 1);
          const p = lavStemPoint(st, s, t);
          const wob = 0.8 * Math.sin(t * 1.8 + si + s * 8);
          const w = st.w * (1.05 - 0.30 * s) * (0.55 + 0.45 * g);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const id = i * NV + j;
            o.sx[id] = p[0] + v * w + wob; o.sy[id] = p[1];
            o.dp[id] = st.dep + 1.5 * (1 - v * v);
            const tone = clamp((0.25 + 0.16 * Math.sin(Math.PI * s) + 0.24 * (1 - v * v)
              + 0.07 * Math.sin(s * 13 + t * 1.1 + si)) * shade, 0, 1);
            const c = sampleLUT(LAV_LEAF, tone);
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = LAV_D0 + 0.28 + LAV_SPAN * clamp(0.54 * hash1(4100 + si * 31 + i * 2.7 + j)
              + 0.32 * s + 0.10 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, o.sx, o.sy, o.dp, o.rr, o.gg, o.bb, o.bt, 10 + si);
      }

      const leafSs = [0.17, 0.32];
      for (let li = 0; li < 2; li++) {
        const s0 = leafSs[li];
        const lg = smoothstep(clamp((g - s0 * 0.64 - 0.04) / 0.27, 0, 1));
        if (lg <= 0.012) continue;
        const side = ((li + si) % 2 === 0) ? -1 : 1;
        const NU = 6, NV = 3, o = LAV_LS;
        const p0 = lavStemPoint(st, s0, t);
        const L = (26 + 32 * hash1(5100 + si * 17 + li * 3.1)) * lg * (st.back ? 0.8 : 1);
        const W = L * 0.18 * (st.back ? 0.8 : 1);
        const a0 = (side > 0 ? -0.93 : Math.PI + 0.93) + 0.10 * Math.sin(t * 1.7 + si * 0.7 + li);
        for (let i = 0; i < NU; i++) {
          const u = i / (NU - 1);
          const a = a0 + 0.34 * u * side;
          const shape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.68);
          for (let j = 0; j < NV; j++) {
            const v = j / (NV - 1) * 2 - 1;
            const x = p0[0] + Math.cos(a) * L * u - Math.sin(a) * v * W * shape;
            const y = p0[1] + Math.sin(a) * L * u + Math.cos(a) * v * W * shape + 0.10 * L * u * u;
            const id = i * NV + j;
            o.sx[id] = x; o.sy[id] = y; o.dp[id] = st.dep + 2.2;
            const tone = clamp((0.20 + 0.29 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04))
              + 0.16 * (1 - v * v) + 0.08 * Math.sin(u * 10 + si + t * 0.9)) * shade, 0, 1);
            const c = sampleLUT(LAV_LEAF, tone);
            o.rr[id] = c[0]; o.gg[id] = c[1]; o.bb[id] = c[2];
            o.bt[id] = LAV_D0 + 0.10 + LAV_SPAN * clamp(0.55 * hash1(5300 + si * 13 + li * 7.7)
              + 0.28 * u + 0.12 * Math.abs(v), 0, 1);
          }
        }
        e.surface(NU, NV, o.sx, o.sy, o.dp, o.rr, o.gg, o.bb, o.bt, 100 + si * 4 + li);
      }

      if (g > 0.55) {
        const nw = st.nw, nb = st.nb;
        for (let w = 0; w < nw; w++) {
          const tj = w / (nw - 1);
          const s = st.spike + (1 - st.spike) * tj;
          const cen = lavStemPoint(st, s, t);
          const profile = st.wr * (0.52 + 0.48 * Math.sin(Math.PI * tj))
            * (1 - 0.84 * Math.pow(tj, 2.1)) * (0.62 + 0.38 * g);
          for (let b = 0; b < nb; b++) {
            const hb = hash1(7100 + si * 97 + w * 13.7 + b * 3.17);
            const hb2 = hash1(7200 + si * 57 + w * 7.1 + b * 5.33);
            const a = b * 2.39996323 + si * 1.21 + w * 0.57;
            const open = lavFloretOpen(st, tj, hb, t);
            const reach = profile * (0.24 + 0.76 * open);
            const dx = Math.cos(a) * reach, dy = Math.sin(a) * reach * 0.62 - 1.8 * open;
            const px = cen[0] + dx, py = cen[1] + dy;
            const depth = st.dep + 3.2 + 2.0 * Math.sin(a) + open * 1.1;
            const baseTone = clamp((0.08 + 0.22 * hb2 + 0.44 * open + 0.07 * Math.cos(a)
              + 0.05 * Math.sin(t * 1.1 + si + w * 0.5 + b)) * (st.back ? 0.88 : 1), 0, 1);
            const c1 = sampleLUT(LAV_FLOWER, baseTone);
            const birth = LAV_D0 + 0.05 + LAV_SPAN * clamp(0.55 * hb + 0.25 * tj + 0.15 * hb2 + 0.04, 0, 1);
            e.point(px, py, depth, c1[0], c1[1], c1[2], birth, 300 + si);
            if (open > 0.24) {
              const rr = (2.2 + 1.7 * hb2) * (0.55 + 0.45 * open);
              const c2 = sampleLUT(LAV_FLOWER, clamp(baseTone + 0.10 + 0.08 * hb, 0, 1));
              const c3 = sampleLUT(LAV_FLOWER, clamp(baseTone + 0.17 + 0.07 * hb2, 0, 1));
              e.point(px + rr, py - rr * 0.55, depth + 0.9, c2[0], c2[1], c2[2], birth, 300 + si);
              if (open > 0.58) {
                e.point(px - rr * 0.75, py + rr * 0.35, depth + 0.5, c3[0], c3[1], c3[2], birth, 300 + si);
              }
            }
            if (open > 0.68 && hb > 0.35) {
              const rg = hash1(7500 + si * 23 + w * 5.1 + b);
              const hr = profile * (0.65 + 0.45 * rg);
              const hp = lavStemPoint(st, s, t);
              const hx = hp[0] + Math.cos(a + 0.5) * hr, hy = hp[1] + Math.sin(a + 0.5) * hr * 0.62;
              const cc = sampleLUT(LAV_FLOWER, 0.82 + 0.09 * rg);
              e.point(hx, hy, depth + 1.7, cc[0], cc[1], cc[2], birth + 0.04, 320 + si);
            }
          }
        }
      }
    }

    const grassEnv = smoothstep(clamp((t - 0.9) / 1.8, 0, 1))
      * (1 - smoothstep(clamp((t - (LAV_D0 + 0.30)) / 1.35, 0, 1)));
    if (grassEnv > 0.012) {
      for (let i = 0; i < 44; i++) {
        const h1 = hash1(9700 + i * 1.31), h2 = hash1(9800 + i * 2.17), h3 = hash1(9900 + i * 3.11);
        const h4 = hash1(10000 + i * 4.03);
        const bx = 70 + 440 * h1, by = 912 + 18 * h2, hh = 42 + 62 * h3;
        for (let k = 0; k < 3; k++) {
          const f = (k + 1) / 3;
          const x = bx + (h2 - 0.5) * 26 * f + 7 * Math.sin(t * 1.9 + i * 1.3 + f * 2) * f * f;
          const y = by - hh * f - 6 * f * f;
          const c = sampleLUT(LAV_LEAF, clamp(0.22 + 0.30 * h3 + 0.24 * f, 0, 1));
          e.addInst(x, y, 0.54 + 0.28 * h4, e.tiles[(i + k) % e.tiles.length], c[0], c[1], c[2],
            grassEnv * (0.52 + 0.30 * h4));
        }
      }
    }

    const fEnv = smoothstep(clamp((t - 1.2) / 1.8, 0, 1)) * (1 - smoothstep(clamp((t - 13.6) / 1.6, 0, 1)));
    if (fEnv > 0.012) {
      for (let i = 0; i < 30; i++) {
        const h1 = hash1(9100 + i * 1.71), h2 = hash1(9200 + i * 2.37), h3 = hash1(9300 + i * 3.17);
        const x = ((h1 * 620 + t * (5 + 9 * h2)) % 650) - 37 + 20 * Math.sin(t * 0.43 + i * 1.3);
        const y = 790 - ((h3 * 560 + t * (8 + 11 * h1)) % 620) + 22 * Math.sin(t * 0.61 + h2 * TAU);
        const gold = h2 > 0.35;
        const c = gold ? sampleLUT(LAV_GOLD, 0.6 + 0.3 * h3) : sampleLUT(LAV_FLOWER, 0.84 + 0.12 * h3);
        const a = fEnv * (0.23 + 0.33 * h3) * (0.64 + 0.36 * Math.sin(t * 1.65 + i * 1.9));
        e.addInst(x, y, 0.58 + 0.40 * h1, e.tiles[i % e.tiles.length], c[0], c[1], c[2], a);
      }
      for (let bi = 0; bi < 2; bi++) {
        const ph = bi * 2.4 + 0.6;
        const bx = 288 + (bi === 0 ? -1 : 1) * 118 + 64 * Math.sin(t * 0.42 + ph)
          + 22 * Math.sin(t * 1.08 + ph * 1.7);
        const by = 470 + bi * 54 + 52 * Math.sin(t * 0.59 + ph * 1.4);
        const flap = 4.5 + 5.5 * Math.abs(Math.sin(t * 6.8 + bi * 1.7));
        const cc = sampleLUT(LAV_FLOWER, bi === 0 ? 0.82 : 0.92);
        const ca = Math.min(1, fEnv) * 0.80;
        const g = e.tiles[(bi * 2 + 1) % e.tiles.length];
        e.addInst(bx - flap, by - 1.5, 0.66, g, cc[0], cc[1], cc[2], ca);
        e.addInst(bx + flap, by - 1.5, 0.66, g, cc[0], cc[1], cc[2], ca);
        e.addInst(bx - flap * 0.65, by + 3.5, 0.52, g, cc[0] * 0.88, cc[1] * 0.88, cc[2] * 0.88, ca * 0.8);
        e.addInst(bx + flap * 0.65, by + 3.5, 0.52, g, cc[0] * 0.88, cc[1] * 0.88, cc[2] * 0.88, ca * 0.8);
      }
    }

    for (let i = 0; i < LAV_DUST.length; i++) {
      const sd = LAV_DUST[i];
      const age = t - sd.birth;
      if (age < 0 || age >= LAV_LIFE) continue;
      const local = age / LAV_LIFE;
      const fade = Math.pow(1 - local, 1.16);
      if (fade < 0.03) continue;
      let sx, sy;
      if (sd.kind === 0 || sd.kind === 1) {
        const p = lavStemPoint(sd.st, sd.s, sd.birth);
        sx = p[0] + sd.dx; sy = p[1] + sd.dy;
      } else {
        sx = sd.x; sy = sd.y;
      }
      const dx = 31 * age * age * (0.80 + 0.40 * sd.hb) + 6.0 * age * Math.sin(age * 2.4 + sd.phase)
        + 5 * (sd.ha - 0.5) * age;
      const dy = 6 * (Math.cos(sd.birth * 3 + sd.phase) - Math.cos(t * 3 + sd.phase))
        + 9 * (sd.ha - 0.5) * age * age + 4.2 * age * Math.sin(age * 1.8 + sd.phase * 1.3)
        - (sd.kind === 2 ? 5 * age : 0);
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
