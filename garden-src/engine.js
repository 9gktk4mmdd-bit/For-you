(function () {
  'use strict';

  const BASE_W = 576, BASE_H = 1024, TAU = Math.PI * 2;
  const ASCII_ALPHABET = 'abc def ghi jkl mno pqr stu vwx yz ';
  const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const smoothstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const fract = x => x - Math.floor(x);
  const hash1 = n => fract(Math.sin(n * 12.9898 + 4.1414) * 43758.5453123);
  const hex = s => [
    parseInt(s.slice(1, 3), 16) / 255,
    parseInt(s.slice(3, 5), 16) / 255,
    parseInt(s.slice(5, 7), 16) / 255
  ];
  function rampLUT(stops, size = 1024) {
    const out = new Float32Array(size * 3);
    for (let i = 0; i < size; i++) {
      const t = i / (size - 1);
      let j = 0;
      while (j < stops.length - 2 && t > stops[j + 1][0]) j++;
      const a = stops[j], b = stops[j + 1];
      const k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
      out[i * 3] = mix(a[1][0], b[1][0], k);
      out[i * 3 + 1] = mix(a[1][1], b[1][1], k);
      out[i * 3 + 2] = mix(a[1][2], b[1][2], k);
    }
    return out;
  }
  function sampleLUT(lut, t) {
    const n = lut.length / 3;
    const i = clamp(Math.round(t * (n - 1)), 0, n - 1) * 3;
    return [lut[i], lut[i + 1], lut[i + 2]];
  }

  function bootPlant(PL) {
    if (!PL || typeof PL.build !== 'function') return;

    const conf = PL;
    const CYCLE = conf.cycle || 20;
    const TITLE = conf.title || 'для тебя:';
    const TITLE_CHARS = Array.from(TITLE);
    const WORD = Array.from(conf.word || 'bloom ');
    const WORD_LEN = WORD.length;
    const CENTER_WORD = Array.from(conf.centerWord || 'для тебя ');
    const CENTER_WORD_LEN = CENTER_WORD.length;
    const CELL_W = conf.cellW || 4.05, CELL_H = conf.cellH || 4.35;
    const QUAD = conf.quad || 7.6;
    const COLS = Math.ceil(BASE_W / CELL_W), ROWS = Math.ceil(BASE_H / CELL_H);
    const NCELLS = COLS * ROWS;
    const JITTER = conf.jitter === undefined ? 0.26 : conf.jitter;
    const MAX_EXTRA = conf.maxExtra || 16000;
    const MAX_INST = NCELLS + MAX_EXTRA + 32;
    const reducedTime = conf.reducedTime === undefined ? CYCLE * 0.45 : conf.reducedTime;

    const params = new URLSearchParams(location.search);
    const rawT = params.get('t');
    const hasTParam = rawT !== null && rawT.trim() !== '' && Number.isFinite(Number(rawT));
    const fixedT = hasTParam ? ((Number(rawT) % CYCLE) + CYCLE) % CYCLE : 0;
    const debugOn = params.get('debug') === '1';
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedFrozen = motionQuery.matches && !hasTParam;
    const staticMode = hasTParam || reducedFrozen;

    const canvas = document.getElementById('scene');
    const debugEl = document.getElementById('debug');
    const errorEl = document.getElementById('error');
    if (debugOn) debugEl.classList.add('on');
    const gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    if (!gl) { errorEl.hidden = false; return; }
    function fail(err) {
      console.error(err);
      errorEl.textContent = 'Не удалось запустить сцену: ' + (err && err.message ? err.message : err);
      errorEl.hidden = false;
    }
    function compile(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh); gl.deleteShader(sh);
        throw new Error('Ошибка шейдера: ' + log);
      }
      return sh;
    }
    function program(vsSource, fsSource) {
      const vs = compile(gl.VERTEX_SHADER, vsSource);
      const fs = compile(gl.FRAGMENT_SHADER, fsSource);
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p); gl.deleteProgram(p);
        throw new Error('Ошибка программы: ' + log);
      }
      return p;
    }
    function uniforms(p, names) {
      const u = {};
      for (const n of names) u[n] = gl.getUniformLocation(p, n);
      return u;
    }

    const VS_FULL = `#version 300 es
      precision highp float;
      out vec2 vUv;
      void main() {
        vec2 uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        vUv = uv;
        gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
      }`;

    const FS_BLUR = `#version 300 es
      precision highp float;
      uniform sampler2D uTex;
      uniform vec2 uStep;
      in vec2 vUv;
      out vec4 outColor;
      void main() {
        vec4 c = texture(uTex, vUv) * 0.2270270270;
        c += (texture(uTex, vUv + uStep * 1.3846153846) + texture(uTex, vUv - uStep * 1.3846153846)) * 0.3162162162;
        c += (texture(uTex, vUv + uStep * 3.2307692308) + texture(uTex, vUv - uStep * 3.2307692308)) * 0.0702702703;
        outColor = c;
      }`;

    const VS_GLYPH = `#version 300 es
      precision highp float;
      layout(location = 0) in vec2 aCorner;
      layout(location = 1) in vec2 aPos;
      layout(location = 2) in float aScale;
      layout(location = 3) in float aGlyph;
      layout(location = 4) in vec4 aColor;
      uniform vec2 uBase;
      uniform float uQuad;
      uniform vec2 uAtlasGrid;
      out vec2 vTex;
      out vec4 vColor;
      void main() {
        vec2 p = aPos + (aCorner - 0.5) * (uQuad * aScale);
        vec2 clip = vec2(p.x / uBase.x * 2.0 - 1.0, 1.0 - p.y / uBase.y * 2.0);
        gl_Position = vec4(clip, 0.0, 1.0);
        float gx = mod(aGlyph, uAtlasGrid.x);
        float gy = floor(aGlyph / uAtlasGrid.x);
        vTex = vec2((gx + aCorner.x) / uAtlasGrid.x, (gy + aCorner.y) / uAtlasGrid.y);
        vColor = aColor;
      }`;

    const FS_GLYPH = `#version 300 es
      precision highp float;
      uniform sampler2D uAtlas;
      in vec2 vTex;
      in vec4 vColor;
      out vec4 outColor;
      void main() {
        float a = texture(uAtlas, vTex).a * vColor.a;
        if (a < 0.008) discard;
        outColor = vec4(vColor.rgb * a, a);
      }`;

    const FS_FINAL = `#version 300 es
      precision highp float;
      uniform sampler2D uScene;
      uniform sampler2D uBloomQ;
      uniform sampler2D uBloomE;
      uniform vec2 uRes;
      uniform vec2 uCssRes;
      uniform vec2 uOriginCss;
      uniform float uScaleCss;
      uniform vec2 uBase;
      uniform vec3 uBg[5];
      uniform vec3 uField;
      uniform vec2 uBgCenter;
      uniform vec2 uBgRadius;
      uniform float uVignette;
      uniform float uBloomStrength;
      uniform vec4 uBoke[10];
      uniform vec3 uBokeCol[10];
      uniform vec2 uSeedPos;
      uniform float uSeedA;
      out vec4 outColor;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }

      void main() {
        vec2 screenUv = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
        vec2 css = screenUv * uCssRes;
        vec2 lx = (css - uOriginCss) / uScaleCss;

        vec2 c = (lx - uBgCenter) / uBgRadius;
        float r = length(c);
        vec3 col = mix(uBg[0], uBg[1], smoothstep(0.0, 0.30, r));
        col = mix(col, uBg[2], smoothstep(0.28, 0.58, r));
        col = mix(col, uBg[3], smoothstep(0.56, 0.84, r));
        col = mix(col, uBg[4], smoothstep(0.82, 1.04, r));
        col *= 1.0 - uVignette * smoothstep(0.62, 1.12, r);

        for (int i = 0; i < 10; i++) {
          vec2 d = lx - uBoke[i].xy;
          float rr = uBoke[i].z;
          float d2 = dot(d, d);
          float light = exp(-d2 / (2.0 * rr * rr));
          float halo = exp(-d2 / (2.0 * rr * rr * 5.5));
          col += uBokeCol[i] * uBoke[i].w * (light + halo * 0.15);
        }

        vec2 ds = lx - uSeedPos;
        float sd = dot(ds, ds);
        col += uSeedA * (
          vec3(1.0, 0.93, 0.78) * exp(-sd / (2.0 * 0.62 * 0.62)) * 0.72 +
          vec3(1.0, 0.61, 0.26) * exp(-sd / (2.0 * 1.8 * 1.8)) * 1.55 +
          vec3(1.0, 0.34, 0.18) * exp(-sd / (2.0 * 9.5 * 9.5)) * 0.16
        );

        vec2 suv = vec2(lx.x / uBase.x, 1.0 - lx.y / uBase.y);
        float inside = step(0.0, lx.x) * step(lx.x, uBase.x) * step(0.0, lx.y) * step(lx.y, uBase.y);
        vec4 sc = texture(uScene, suv) * inside;
        vec3 bq = texture(uBloomQ, suv).rgb * inside;
        vec3 be = texture(uBloomE, suv).rgb * inside;
        col = col * (1.0 - sc.a) + sc.rgb;
        col += (bq * 0.72 + be * 0.42) * uBloomStrength;

        float outside = max(max(-lx.x, lx.x - uBase.x), max(-lx.y, lx.y - uBase.y));
        col = mix(col, uField, smoothstep(0.0, 42.0, outside));

        col += (hash12(gl_FragCoord.xy * 1.37 + vec2(3.1, 7.7)) - 0.5) * 0.018;
        col += (bayer4(gl_FragCoord.xy) - 0.5) / 255.0;
        outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`;

    const FS_TITLE = `#version 300 es
      precision highp float;
      uniform sampler2D uTex;
      uniform vec4 uRect;
      uniform vec4 uCursor;
      uniform vec2 uCssRes;
      uniform vec2 uOriginCss;
      uniform float uScaleCss;
      uniform float uUmax;
      uniform float uCursorOn;
      uniform vec3 uColor;
      uniform float uOpacity;
      in vec2 vUv;
      out vec4 outColor;
      void main() {
        vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
        vec2 lx = (screenUv * uCssRes - uOriginCss) / uScaleCss;
        vec2 t = (lx - uRect.xy) / uRect.zw;
        float ta = 0.0;
        if (t.x >= 0.0 && t.x <= 1.0 && t.y >= 0.0 && t.y <= 1.0 && t.x <= uUmax) {
          ta = texture(uTex, t).a * uOpacity;
        }
        float ca = 0.0;
        if (uCursorOn > 0.5) {
          vec2 cp = lx - uCursor.xy;
          if (cp.x >= 0.0 && cp.x <= uCursor.z && cp.y >= 0.0 && cp.y <= uCursor.w) ca = 0.93;
        }
        float a = clamp(ta + ca, 0.0, 1.0);
        if (a < 0.004) discard;
        vec3 col = (uColor * ta + vec3(0.86, 0.74, 0.76) * ca) / max(ta + ca, 0.0001);
        outColor = vec4(col * a, a);
      }`;

    function makeCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w));
      c.height = Math.max(1, Math.round(h));
      return c;
    }
    const ATLAS_CHARS = [];
    const charToTile = new Map();
    const centerTile = new Map();
    for (const ch of WORD) {
      if (charToTile.has(ch)) continue;
      if (ch === ' ') { charToTile.set(ch, -1); continue; }
      charToTile.set(ch, ATLAS_CHARS.length);
      ATLAS_CHARS.push(ch);
    }
    for (const ch of CENTER_WORD) {
      if (ch === ' ') { centerTile.set(ch, -1); continue; }
      if (!charToTile.has(ch)) {
        charToTile.set(ch, ATLAS_CHARS.length);
        ATLAS_CHARS.push(ch);
      }
      centerTile.set(ch, charToTile.get(ch));
    }
    const ATLAS_GRID = [
      Math.max(4, Math.ceil(Math.sqrt(ATLAS_CHARS.length * 1.25))),
      0
    ];
    ATLAS_GRID[1] = Math.ceil(ATLAS_CHARS.length / ATLAS_GRID[0]);
    const LATIN_TILES = [];
    for (let i = 0; i < ATLAS_CHARS.length; i++) {
      const ch = ATLAS_CHARS[i];
      if (ch >= 'a' && ch <= 'z') LATIN_TILES.push(i);
    }
    const GLYPH_TILE = 128;
    function makeGlyphAtlas() {
      const c = makeCanvas(GLYPH_TILE * ATLAS_GRID[0], GLYPH_TILE * ATLAS_GRID[1]);
      const x = c.getContext('2d');
      x.clearRect(0, 0, c.width, c.height);
      x.fillStyle = '#ffffff';
      x.textAlign = 'center';
      x.textBaseline = 'alphabetic';
      x.font = '600 108px Menlo, "SF Mono", Consolas, "DejaVu Sans Mono", monospace';
      for (let i = 0; i < ATLAS_CHARS.length; i++) {
        const col = i % ATLAS_GRID[0], row = Math.floor(i / ATLAS_GRID[0]);
        x.save();
        x.translate((col + 0.5) * GLYPH_TILE, row * GLYPH_TILE + GLYPH_TILE * 0.735);
        x.scale(1.16, 1.0);
        x.fillText(ATLAS_CHARS[i], 0, 0);
        x.restore();
      }
      return c;
    }

    let titleCanvas, titleMeta;
    function makeTitleTexture() {
      const measure = document.createElement('canvas').getContext('2d');
      const font = '300 22px "Helvetica Neue", "Segoe UI", "Arial Unicode MS", Arial, sans-serif';
      measure.font = font;
      const spacing = 2.6;
      const prefixW = new Float32Array(TITLE_CHARS.length + 1);
      for (let i = 1; i <= TITLE_CHARS.length; i++) {
        prefixW[i] = measure.measureText(TITLE_CHARS.slice(0, i).join('')).width;
      }
      const fullW = prefixW[TITLE_CHARS.length] + spacing * (TITLE_CHARS.length - 1);
      const pad = 4, h = 50, y0 = 20, baseline = 34;
      const logicalW = Math.ceil(fullW + pad * 2);
      const texScale = 3;
      const c = makeCanvas(logicalW * texScale, h * texScale);
      const x = c.getContext('2d');
      x.scale(texScale, texScale);
      x.font = font; x.fillStyle = '#ffffff';
      x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      for (let i = 0; i < TITLE_CHARS.length; i++) {
        x.fillText(TITLE_CHARS[i], pad + prefixW[i] + spacing * i, baseline);
      }
      titleCanvas = c;
      titleMeta = {
        logicalW, h, pad, y0, baseline,
        rectX: (BASE_W - logicalW) / 2, prefixW, spacing
      };
    }

    function uploadCanvasTexture(target, source) {
      gl.bindTexture(gl.TEXTURE_2D, target);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function makeTarget(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fbo, w, h };
    }
    function destroyTarget(t) {
      if (!t) return;
      gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex);
    }
    let targets = null;
    function rebuildTargets(w, h) {
      if (targets) {
        destroyTarget(targets.scene); destroyTarget(targets.q0); destroyTarget(targets.q1);
        destroyTarget(targets.e0); destroyTarget(targets.e1);
      }
      const qw = Math.max(2, Math.ceil(w / 4)), qh = Math.max(2, Math.ceil(h / 4));
      const ew = Math.max(2, Math.ceil(w / 8)), eh = Math.max(2, Math.ceil(h / 8));
      targets = {
        scene: makeTarget(w, h),
        q0: makeTarget(qw, qh), q1: makeTarget(qw, qh),
        e0: makeTarget(ew, eh), e1: makeTarget(ew, eh)
      };
    }

    let cellGlyph, cellCenterGlyph, activeGlyph;
    const activeScale = new Float32Array(NCELLS);
    const z0 = new Float32Array(NCELLS), z1 = new Float32Array(NCELLS);
    const r0 = new Float32Array(NCELLS), g0 = new Float32Array(NCELLS), b0 = new Float32Array(NCELLS);
    const r1 = new Float32Array(NCELLS), g1 = new Float32Array(NCELLS), b1 = new Float32Array(NCELLS);
    const bt0 = new Float32Array(NCELLS), bt1 = new Float32Array(NCELLS);
    const gl0 = new Int16Array(NCELLS), gl1 = new Int16Array(NCELLS);
    const sc0 = new Float32Array(NCELLS), sc1 = new Float32Array(NCELLS);
    const sg0 = new Int32Array(NCELLS), sg1 = new Int32Array(NCELLS);
    const occupied = new Int32Array(NCELLS);
    const contactMul = new Float32Array(NCELLS), contactLip = new Float32Array(NCELLS);
    const instData = new Float32Array(MAX_INST * 8);
    const extraData = new Float32Array(MAX_EXTRA * 8);
    let occCount = 0, extraCount = 0, lastInstCount = 0, lastExtraCount = 0;

    const ct = conf.contact || null;
    let ctSets = null;
    if (ct) {
      const rad = ct.radius || 4;
      const full = [], near = [], tiny = [];
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (d < 1 || d > rad) continue;
          full.push(dx, dy, d);
          if (d <= 2) near.push(dx, dy, d);
          if (d === 1) tiny.push(dx, dy, d);
        }
      }
      ctSets = { full, near, tiny };
    }

    function insertCell(id, depth, rr, gg, bb, glyph, birth, seg) {
      const csc = activeScale[id];
      if (depth > z0[id] + 0.00025) {
        z1[id] = z0[id]; r1[id] = r0[id]; g1[id] = g0[id]; b1[id] = b0[id];
        bt1[id] = bt0[id]; gl1[id] = gl0[id]; sg1[id] = sg0[id]; sc1[id] = sc0[id];
        z0[id] = depth; r0[id] = rr; g0[id] = gg; b0[id] = bb;
        bt0[id] = birth; gl0[id] = glyph; sg0[id] = seg; sc0[id] = csc;
      } else if (depth > z1[id] + 0.00025) {
        z1[id] = depth; r1[id] = rr; g1[id] = gg; b1[id] = bb;
        bt1[id] = birth; gl1[id] = glyph; sg1[id] = seg; sc1[id] = csc;
      }
    }

    function addInst(x, y, scale, glyph, rr, gg, bb, alpha) {
      if (extraCount >= MAX_EXTRA) return;
      const o = extraCount * 8;
      extraData[o] = x; extraData[o + 1] = y; extraData[o + 2] = scale; extraData[o + 3] = glyph;
      extraData[o + 4] = rr; extraData[o + 5] = gg; extraData[o + 6] = bb; extraData[o + 7] = alpha;
      extraCount++;
    }
    function pointAt(x, y, depth, rr, gg, bb, birth, seg, glyphOverride) {
      if (x < 0 || x >= BASE_W || y < 0 || y >= BASE_H) return;
      const id = Math.floor(y / CELL_H) * COLS + Math.floor(x / CELL_W);
      if (id < 0 || id >= NCELLS) return;
      const glyph = glyphOverride === undefined ? activeGlyph[id] : glyphOverride;
      insertCell(id, depth, rr, gg, bb, glyph, birth, seg);
    }

    function surfaceAt(nu, nv, sx, sy, dep, rr, gg, bb, births, seg) {
      for (let i = 0; i < nu - 1; i++) {
        for (let j = 0; j < nv - 1; j++) {
          const a = i * nv + j, b = (i + 1) * nv + j, c = a + 1, d = b + 1;
          triAt(a, b, c, sx, sy, dep, rr, gg, bb, births, seg);
          triAt(b, d, c, sx, sy, dep, rr, gg, bb, births, seg);
        }
      }
    }
    function triAt(a, b, c, sx, sy, dep, rr, gg, bb, births, seg) {
      const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[c], y2 = sy[c];
      const cx0 = x0 / CELL_W, cy0 = y0 / CELL_H, cx1 = x1 / CELL_W, cy1 = y1 / CELL_H;
      const cx2 = x2 / CELL_W, cy2 = y2 / CELL_H;
      const den = (cy1 - cy2) * (cx0 - cx2) + (cx2 - cx1) * (cy0 - cy2);
      if (Math.abs(den) < 1e-7) return;
      const inv = 1 / den;
      const cMin = Math.max(0, Math.floor(Math.min(cx0, cx1, cx2) - 0.5));
      const cMax = Math.min(COLS - 1, Math.ceil(Math.max(cx0, cx1, cx2) - 0.5));
      const rMin = Math.max(0, Math.floor(Math.min(cy0, cy1, cy2) - 0.5));
      const rMax = Math.min(ROWS - 1, Math.ceil(Math.max(cy0, cy1, cy2) - 0.5));
      const d0 = dep[a], d1 = dep[b], d2 = dep[c];
      const R0 = rr[a], R1 = rr[b], R2 = rr[c];
      const G0 = gg[a], G1 = gg[b], G2 = gg[c];
      const B0 = bb[a], B1 = bb[b], B2 = bb[c];
      const T0 = births[a], T1 = births[b], T2 = births[c];
      for (let row = rMin; row <= rMax; row++) {
        const py = row + 0.5, rowOff = row * COLS;
        for (let col = cMin; col <= cMax; col++) {
          const px = col + 0.5;
          const w0 = ((cy1 - cy2) * (px - cx2) + (cx2 - cx1) * (py - cy2)) * inv;
          const w1 = ((cy2 - cy0) * (px - cx2) + (cx0 - cx2) * (py - cy2)) * inv;
          const w2 = 1 - w0 - w1;
          if (w0 < -0.025 || w1 < -0.025 || w2 < -0.025) continue;
          const id = rowOff + col;
          insertCell(
            id,
            w0 * d0 + w1 * d1 + w2 * d2,
            w0 * R0 + w1 * R1 + w2 * R2,
            w0 * G0 + w1 * G1 + w2 * G2,
            w0 * B0 + w1 * B1 + w2 * B2,
            activeGlyph[id],
            w0 * T0 + w1 * T1 + w2 * T2,
            seg
          );
        }
      }
    }

    const nonSpaceTiles = [];
    for (const ch of WORD) {
      if (ch !== ' ') nonSpaceTiles.push(charToTile.get(ch));
    }
    function addCenterRegion(cx, cy, rx, ry) {
      const c0 = Math.max(0, Math.floor((cx - rx) / CELL_W));
      const c1 = Math.min(COLS - 1, Math.ceil((cx + rx) / CELL_W));
      const r0 = Math.max(0, Math.floor((cy - ry) / CELL_H));
      const r1 = Math.min(ROWS - 1, Math.ceil((cy + ry) / CELL_H));
      const irx = 1 / rx, iry = 1 / ry;
      for (let r = r0; r <= r1; r++) {
        const dy = ((r + 0.5) * CELL_H - cy) * iry, dy2 = dy * dy;
        for (let c = c0; c <= c1; c++) {
          const dx = ((c + 0.5) * CELL_W - cx) * irx;
          if (dx * dx + dy2 <= 1) activeGlyph[r * COLS + c] = cellCenterGlyph[r * COLS + c];
        }
      }
    }
    function decorateRing(cx, cy, rx, ry, minFrac, salt, sIn, sOut, noise) {
      if (!LATIN_TILES.length) return;
      const c0 = Math.max(0, Math.floor((cx - rx) / CELL_W));
      const c1 = Math.min(COLS - 1, Math.ceil((cx + rx) / CELL_W));
      const r0 = Math.max(0, Math.floor((cy - ry) / CELL_H));
      const r1 = Math.min(ROWS - 1, Math.ceil((cy + ry) / CELL_H));
      const irx = 1 / rx, iry = 1 / ry, span = Math.max(0.0001, 1 - minFrac);
      const nz = noise === undefined ? 0.12 : noise;
      for (let r = r0; r <= r1; r++) {
        const dy = ((r + 0.5) * CELL_H - cy) * iry;
        for (let c = c0; c <= c1; c++) {
          const dx = ((c + 0.5) * CELL_W - cx) * irx;
          const rr = Math.sqrt(dx * dx + dy * dy);
          if (rr > 1 || rr < minFrac) continue;
          const id = r * COLS + c;
          const k = clamp((rr - minFrac) / span, 0, 1);
          const h = hash1(salt + 17.13 * r + 3.71 * c);
          activeGlyph[id] = LATIN_TILES[Math.min(LATIN_TILES.length - 1, Math.floor(h * LATIN_TILES.length))];
          activeScale[id] = mix(sIn, sOut, k) * (1 + nz * (hash1(salt * 1.7 + 5.1 * r + 2.3 * c) - 0.5));
        }
      }
    }
    const api = {
      cols: COLS, rows: ROWS, cellW: CELL_W, cellH: CELL_H,
      quality: 1, t: 0, cycle: CYCLE, tiles: nonSpaceTiles,
      glyphOf(ch) { const v = charToTile.get(ch); return v === undefined ? -1 : v; },
      addInst, point: pointAt, surface: surfaceAt, addCenter: addCenterRegion,
      decorateRing
    };

    function beginFrame(t, quality) {
      z0.fill(-1e9); z1.fill(-1e9);
      activeGlyph.set(cellGlyph);
      activeScale.fill(1);
      occCount = 0; extraCount = 0;
      api.quality = quality; api.t = t;
    }

    function finalizeFrame(t, quality) {
      for (let id = 0; id < NCELLS; id++) {
        if (z0[id] > -1e8) occupied[occCount++] = id;
      }
      if (ct && ctSets) {
        contactMul.fill(1); contactLip.fill(0);
        const edgeOff = quality < 0.65 ? ctSets.tiny : (quality < 0.80 ? ctSets.near : ctSets.full);
        const dzT = ct.dz === undefined ? 0.02 : ct.dz;
        const prof = ct.profile || [0, 1, 0.68, 0.38, 0.18];
        const lipR = ct.lipColor ? ct.lipColor[0] : 1;
        const lipG = ct.lipColor ? ct.lipColor[1] : 1;
        const lipB = ct.lipColor ? ct.lipColor[2] : 1;
        const shadow = ct.shadow === undefined ? 0.75 : ct.shadow;
        const lipStr = ct.lip === undefined ? 0.6 : ct.lip;
        const maxShadow = ct.maxShadow === undefined ? 0.8 : ct.maxShadow;
        const maxLip = ct.maxLip === undefined ? 0.6 : ct.maxLip;
        for (let oi = 0; oi < occCount; oi++) {
          const id = occupied[oi];
          const rr = (id / COLS) | 0, cc = id - rr * COLS;
          if (rr < 4 || cc < 4 || rr >= ROWS - 4 || cc >= COLS - 4) continue;
          const z = z0[id], seg = sg0[id];
          let behind = 0, front = 0;
          for (let n = 0; n < edgeOff.length; n += 3) {
            const nid = id + edgeOff[n + 1] * COLS + edgeOff[n];
            const nz = z0[nid];
            if (nz < -1e8 || sg0[nid] === seg) continue;
            const dz = nz - z, d = edgeOff[n + 2];
            if (dz > dzT) {
              const a = prof[d < prof.length ? d : prof.length - 1];
              if (a > behind) behind = a;
            } else if (dz < -dzT && d <= 2) {
              const a = prof[d];
              if (a > front) front = a;
            }
          }
          contactMul[id] = 1 - Math.min(maxShadow, behind * shadow);
          contactLip[id] = Math.min(maxLip, front * lipStr);
        }
      }
      function emitCell(x, y, scale, glyph, rr, gg, bb, alpha) {
        if (instCount >= MAX_INST) return;
        const o = instCount * 8;
        instData[o] = x; instData[o + 1] = y; instData[o + 2] = scale; instData[o + 3] = glyph;
        instData[o + 4] = rr; instData[o + 5] = gg; instData[o + 6] = bb; instData[o + 7] = alpha;
        instCount++;
      }
      let instCount = 0;
      for (let oi = 0; oi < occCount; oi++) {
        const id = occupied[oi];
        let useContact = false, rr, gg, bb, gid, cscale;
        if (t < bt0[id]) {
          rr = r0[id]; gg = g0[id]; bb = b0[id]; gid = gl0[id]; cscale = sc0[id]; useContact = true;
        } else if (z1[id] > -1e8 && t < bt1[id]) {
          rr = r1[id]; gg = g1[id]; bb = b1[id]; gid = gl1[id]; cscale = sc1[id];
        } else continue;
        if (gid < 0) continue;
        if (useContact && ct) {
          const lp = contactLip[id];
          if (lp > 0) {
            const lipC = ct.lipColor || [1, 1, 1];
            rr = rr * (1 - lp) + lipC[0] * lp;
            gg = gg * (1 - lp) + lipC[1] * lp;
            bb = bb * (1 - lp) + lipC[2] * lp;
          }
          const mu = contactMul[id];
          rr *= mu; gg *= mu; bb *= mu;
        }
        const col = id % COLS, row = (id / COLS) | 0;
        const gx = (col + 0.5) * CELL_W + JITTER * Math.sin(row * 1.71 + col * 0.33);
        const gy = (row + 0.5) * CELL_H + JITTER * 0.6 * Math.sin(col * 1.43 + row * 0.27);
        emitCell(gx, gy, cscale, gid, rr, gg, bb, 0.98);
      }
      lastExtraCount = Math.min(extraCount, Math.max(0, MAX_INST - instCount));
      for (let i = 0; i < lastExtraCount * 8; i++) {
        instData[instCount * 8 + i] = extraData[i];
      }
      instCount += lastExtraCount;
      lastInstCount = instCount;
    }
    let bokehDefs = [];
    const bokehCols = conf.bokehColors || [hex('#df6b8f'), hex('#e99aad'), hex('#b43f65')];
    if (conf.bokeh && conf.bokeh.length) {
      bokehDefs = conf.bokeh.slice(0, 10).map(b => ({
        x: b.x, y: b.y, r: b.r, a: b.a, c: b.c, s: b.s || 1, p: b.p || 0
      }));
    } else {
      const count = Math.min(10, conf.bokehCount || 9);
      for (let i = 0; i < count; i++) {
        const h1 = hash1(101 + i * 7.13), h2 = hash1(303 + i * 3.77);
        const h3 = hash1(505 + i * 11.31), h4 = hash1(707 + i * 5.19);
        const h5 = hash1(909 + i * 2.31), h6 = hash1(1111 + i * 4.77);
        let x = 0.08 + 0.84 * h1, y = 0.11 + 0.78 * h2;
        if (Math.abs(x - 0.5) < 0.23 && Math.abs(y - 0.49) < 0.27) {
          x = x < 0.5 ? 0.07 + 0.16 * h3 : 0.77 + 0.16 * h3;
          y = 0.11 + 0.80 * h4;
        }
        bokehDefs.push({
          x, y, r: 8 + 10 * h3, a: 0.11 + 0.085 * h4,
          c: bokehCols[i % bokehCols.length], s: 0.80 + 0.5 * h5, p: h6 * TAU
        });
      }
    }
    const BOKEH_DATA = new Float32Array(40), BOKEH_COL = new Float32Array(30);
    function updateBokeh(time) {
      BOKEH_DATA.fill(0); BOKEH_COL.fill(0);
      for (let i = 0; i < bokehDefs.length; i++) {
        const b = bokehDefs[i];
        const x = b.x * BASE_W + 25 * Math.sin(time * 0.051 * b.s + b.p) + 8 * Math.sin(time * 0.019 * b.s + b.p * 2.1);
        const y = b.y * BASE_H + 20 * Math.sin(time * 0.038 * b.s + b.p * 1.6) + 7 * Math.cos(time * 0.072 * b.s + b.p);
        const rr = b.r * (0.9 + 0.1 * Math.sin(time * 0.061 * b.s + b.p * 0.7));
        let a = b.a * (0.78 + 0.22 * Math.sin(time * 0.044 * b.s + b.p * 1.9));
        if (a < 0) a = 0;
        BOKEH_DATA[i * 4] = x; BOKEH_DATA[i * 4 + 1] = y; BOKEH_DATA[i * 4 + 2] = rr; BOKEH_DATA[i * 4 + 3] = a;
        BOKEH_COL[i * 3] = b.c[0]; BOKEH_COL[i * 3 + 1] = b.c[1]; BOKEH_COL[i * 3 + 2] = b.c[2];
      }
    }

    const BG_STOPS = new Float32Array(15);
    {
      const bg = conf.bgStops || [
        [0.16, 0.07, 0.10], [0.13, 0.05, 0.08], [0.08, 0.03, 0.055],
        [0.035, 0.017, 0.028], [0.018, 0.011, 0.020]
      ];
      for (let i = 0; i < 5; i++) {
        BG_STOPS[i * 3] = bg[i][0]; BG_STOPS[i * 3 + 1] = bg[i][1]; BG_STOPS[i * 3 + 2] = bg[i][2];
      }
    }
    const BG_CENTER = conf.bgCenter || [288, 488];
    const BG_RADIUS = conf.bgRadius || [300, 530];
    const BG_VIGNETTE = conf.bgVignette === undefined ? 0.10 : conf.bgVignette;
    const FIELD_COL = conf.field || [0.020, 0.012, 0.031];
    const BLOOM_STRENGTH = conf.bloomStrength === undefined ? 0.74 : conf.bloomStrength;

    let pBlur, pGlyph, pFinal, pTitle;
    let uBlur, uGlyph, uFinal, uTitle;
    let fullVAO, glyphVAO, instBuf;
    let atlasTex, titleTex;

    function initGL() {
      pBlur = program(VS_FULL, FS_BLUR); uBlur = uniforms(pBlur, ['uTex', 'uStep']);
      pGlyph = program(VS_GLYPH, FS_GLYPH); uGlyph = uniforms(pGlyph, ['uBase', 'uQuad', 'uAtlas', 'uAtlasGrid']);
      pFinal = program(VS_FULL, FS_FINAL);
      uFinal = uniforms(pFinal, [
        'uScene', 'uBloomQ', 'uBloomE', 'uRes', 'uCssRes', 'uOriginCss', 'uScaleCss', 'uBase',
        'uBg', 'uField', 'uBgCenter', 'uBgRadius', 'uVignette', 'uBloomStrength',
        'uBoke', 'uBokeCol', 'uSeedPos', 'uSeedA'
      ]);
      pTitle = program(VS_FULL, FS_TITLE);
      uTitle = uniforms(pTitle, [
        'uTex', 'uRect', 'uCursor', 'uCssRes', 'uOriginCss', 'uScaleCss',
        'uUmax', 'uCursorOn', 'uColor', 'uOpacity'
      ]);
      fullVAO = gl.createVertexArray();
      const cornerBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, MAX_INST * 32, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 8); gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 12); gl.vertexAttribDivisor(3, 1);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(4, 1);
      gl.bindVertexArray(null);
      glyphVAO = vao;
      atlasTex = gl.createTexture(); uploadCanvasTexture(atlasTex, makeGlyphAtlas());
      titleTex = gl.createTexture(); uploadCanvasTexture(titleTex, titleCanvas);
      cellGlyph = new Int16Array(NCELLS);
      cellCenterGlyph = new Int16Array(NCELLS);
      activeGlyph = new Int16Array(NCELLS);
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const id = row * COLS + col;
          const wi = ((col + 3 * row) % WORD_LEN + WORD_LEN) % WORD_LEN;
          cellGlyph[id] = charToTile.get(WORD[wi]);
          const ri = ((col + 3 * row) % CENTER_WORD_LEN + CENTER_WORD_LEN) % CENTER_WORD_LEN;
          const rt = centerTile.get(CENTER_WORD[ri]);
          cellCenterGlyph[id] = rt === undefined ? -1 : rt;
        }
      }
      activeGlyph.set(cellGlyph);
    }

    function drawFullscreen() {
      gl.bindVertexArray(fullVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    let cycleT = hasTParam ? fixedT : (reducedFrozen ? reducedTime : 0);
    let ambientT = cycleT;
    let titleClock = cycleT;
    let titleDone = cycleT >= 1.98;
    let paused = staticMode;
    let frozen = staticMode;
    let lastNow = 0;
    let cssW = 1, cssH = 1, baseDpr = 1, quality = 1;
    let lastTiming = 0;

    function computeTitleState() {
      let count = TITLE_CHARS.length, cursor = false;
      if (!titleDone) {
        if (titleClock < 0.4) count = 0;
        else count = clamp(Math.floor((titleClock - 0.4) / 0.14) + 1, 0, TITLE_CHARS.length);
        if (titleClock >= 0.4 && titleClock < 1.98) {
          if (count < TITLE_CHARS.length) cursor = true;
          else cursor = Math.floor((titleClock - 1.52) / 0.22) % 2 === 0;
        }
        if (titleClock >= 1.98) { titleDone = true; cursor = false; }
      }
      return { count, cursor };
    }

    function render() {
      const w = canvas.width, h = canvas.height;
      if (!targets || targets.scene.w !== w || targets.scene.h !== h) rebuildTargets(w, h);
      const cssScale = Math.min(cssW / BASE_W, cssH / BASE_H);
      const originX = (cssW - BASE_W * cssScale) * 0.5;
      const originY = (cssH - BASE_H * cssScale) * 0.5;
      const renderStart = performance.now();

      beginFrame(cycleT, quality);
      const info = conf.build(cycleT, api) || {};
      finalizeFrame(cycleT, quality);
      updateBokeh(ambientT);
      if (lastInstCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData, 0, lastInstCount * 8);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, targets.scene.fbo);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (lastInstCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pGlyph);
        gl.uniform2f(uGlyph.uBase, BASE_W, BASE_H);
        gl.uniform1f(uGlyph.uQuad, QUAD);
        gl.uniform2f(uGlyph.uAtlasGrid, ATLAS_GRID[0], ATLAS_GRID[1]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(uGlyph.uAtlas, 0);
        gl.bindVertexArray(glyphVAO);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lastInstCount);
        gl.disable(gl.BLEND);
      }

      gl.useProgram(pBlur);
      gl.uniform1i(uBlur.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(fullVAO);
      const blurPass = (srcTex, dst, stepX, stepY) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.bindTexture(gl.TEXTURE_2D, srcTex);
        gl.uniform2f(uBlur.uStep, stepX, stepY);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const qw = targets.q0.w, qh = targets.q0.h, ew = targets.e0.w, eh = targets.e0.h;
      blurPass(targets.scene.tex, targets.q0, 0, 0);
      blurPass(targets.q0.tex, targets.q1, 1 / qw, 0);
      blurPass(targets.q1.tex, targets.q0, 0, 1 / qh);
      blurPass(targets.q0.tex, targets.e0, 0, 0);
      blurPass(targets.e0.tex, targets.e1, 1 / ew, 0);
      blurPass(targets.e1.tex, targets.e0, 0, 1 / eh);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(pFinal);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, targets.scene.tex); gl.uniform1i(uFinal.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, targets.q0.tex); gl.uniform1i(uFinal.uBloomQ, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, targets.e0.tex); gl.uniform1i(uFinal.uBloomE, 2);
      gl.uniform2f(uFinal.uRes, w, h);
      gl.uniform2f(uFinal.uCssRes, cssW, cssH);
      gl.uniform2f(uFinal.uOriginCss, originX, originY);
      gl.uniform1f(uFinal.uScaleCss, cssScale);
      gl.uniform2f(uFinal.uBase, BASE_W, BASE_H);
      gl.uniform3fv(uFinal.uBg, BG_STOPS);
      gl.uniform3f(uFinal.uField, FIELD_COL[0], FIELD_COL[1], FIELD_COL[2]);
      gl.uniform2f(uFinal.uBgCenter, BG_CENTER[0], BG_CENTER[1]);
      gl.uniform2f(uFinal.uBgRadius, BG_RADIUS[0], BG_RADIUS[1]);
      gl.uniform1f(uFinal.uVignette, BG_VIGNETTE);
      gl.uniform1f(uFinal.uBloomStrength, BLOOM_STRENGTH * (cssW < 640 ? 0.62 : 1));
      gl.uniform4fv(uFinal.uBoke, BOKEH_DATA);
      gl.uniform3fv(uFinal.uBokeCol, BOKEH_COL);
      const sp = info.seedPos || conf.seedPos || [288, 500];
      gl.uniform2f(uFinal.uSeedPos, sp[0], sp[1]);
      gl.uniform1f(uFinal.uSeedA, info.seedAlpha || 0);
      drawFullscreen();

      const ts = computeTitleState();
      if (ts.count > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pTitle);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, titleTex); gl.uniform1i(uTitle.uTex, 0);
        gl.uniform4f(uTitle.uRect, titleMeta.rectX, titleMeta.y0, titleMeta.logicalW, titleMeta.h);
        const cursorX = titleMeta.rectX + titleMeta.pad + titleMeta.prefixW[ts.count] + titleMeta.spacing * ts.count + 1.2;
        gl.uniform4f(uTitle.uCursor, cursorX, titleMeta.y0 + titleMeta.baseline - 19.0, 1.6, 22.0);
        gl.uniform2f(uTitle.uCssRes, cssW, cssH);
        gl.uniform2f(uTitle.uOriginCss, originX, originY);
        gl.uniform1f(uTitle.uScaleCss, cssScale);
        gl.uniform1f(uTitle.uCursorOn, ts.cursor ? 1.0 : 0.0);
        const uMax = ts.count >= TITLE_CHARS.length ? 1.0
          : (titleMeta.pad + titleMeta.prefixW[ts.count] + titleMeta.spacing * Math.max(0, ts.count - 1) + titleMeta.spacing * 0.5) / titleMeta.logicalW;
        gl.uniform1f(uTitle.uUmax, uMax);
        gl.uniform3f(uTitle.uColor, 0.88, 0.735, 0.765);
        gl.uniform1f(uTitle.uOpacity, 0.97);
        drawFullscreen();
        gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
      lastTiming = performance.now() - renderStart;
    }

    const MAX_PIXELS = 3.2e6;
    let debugFrames = 0, debugTime = 0, debugLast = 0;
    let perfAccum = 0, perfFrames = 0, goodStreak = 0;

    function applySize(forceTargets) {
      cssW = Math.max(1, window.innerWidth);
      cssH = Math.max(1, window.innerHeight);
      const deviceDpr = window.devicePixelRatio || 1;
      baseDpr = Math.min(deviceDpr, 3, Math.sqrt(MAX_PIXELS / (cssW * cssH)));
      const w = Math.max(2, Math.round(cssW * baseDpr * quality));
      const h = Math.max(2, Math.round(cssH * baseDpr * quality));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (forceTargets || !targets || targets.scene.w !== w || targets.scene.h !== h) rebuildTargets(w, h);
    }
    function updateDebug(rawDt, now) {
      if (!debugOn) return;
      debugFrames++; debugTime += rawDt;
      if (now - debugLast > 450) {
        const fps = debugTime > 0 ? debugFrames / debugTime : 0;
        const mode = frozen ? ' · static' : (paused ? ' · paused' : '');
        debugEl.textContent = `${fps.toFixed(0)} fps · t ${cycleT.toFixed(2)} · q ${quality.toFixed(2)} · ${lastInstCount} glyphs${mode}`;
        debugFrames = 0; debugTime = 0; debugLast = now;
      }
    }
    function adapt(rawDt) {
      if (frozen || paused) return;
      perfAccum += rawDt; perfFrames++;
      if (perfFrames < 42) return;
      const avg = perfAccum / perfFrames;
      perfAccum = 0; perfFrames = 0;
      if (avg > 0.0212 && quality > 0.58) {
        quality = Math.max(0.58, quality * 0.86); goodStreak = 0; applySize(true);
      } else if (avg < 0.0178 && quality < 1.0) {
        goodStreak++;
        if (goodStreak >= 3) { quality = Math.min(1.0, quality * 1.06); goodStreak = 0; applySize(true); }
      } else goodStreak = 0;
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!lastNow) lastNow = now;
      let rawDt = (now - lastNow) / 1000;
      lastNow = now;
      if (!(rawDt > 0)) rawDt = 1 / 60;
      const measuredDt = Math.min(rawDt, 0.2);
      if (!paused && !frozen) {
        const dt = Math.min(rawDt, 0.05);
        cycleT = (cycleT + dt) % CYCLE;
        ambientT += dt;
        if (!titleDone) {
          titleClock += dt;
          if (titleClock >= 1.98) { titleDone = true; titleClock = 1.98; }
        }
        adapt(measuredDt);
      }
      updateDebug(measuredDt, now);
      render();
    }

    function onKeyDown(ev) {
      if (ev.code === 'Space' || ev.key === ' ') {
        ev.preventDefault();
        if (reducedFrozen) return;
        if (frozen) { frozen = false; paused = false; lastNow = 0; }
        else { paused = !paused; lastNow = 0; }
      } else if (ev.key === 'r' || ev.key === 'R' || ev.key === 'к' || ev.key === 'К') {
        ev.preventDefault();
        frozen = false; paused = false; reducedFrozen = false;
        cycleT = 0; titleDone = true; titleClock = 1.98; lastNow = 0;
      }
    }

    function start() {
      try {
        initGL();
        applySize(true);
        window.addEventListener('keydown', onKeyDown, { passive: false });
        window.addEventListener('resize', () => applySize(false), { passive: true });
        if (window.visualViewport) window.visualViewport.addEventListener('resize', () => applySize(false), { passive: true });
        document.addEventListener('visibilitychange', () => { lastNow = 0; });
        canvas.addEventListener('webglcontextlost', ev => ev.preventDefault());
        canvas.addEventListener('webglcontextrestored', () => location.reload());
        if (motionQuery.addEventListener) {
          motionQuery.addEventListener('change', e => {
            if (e.matches && !hasTParam) {
              reducedFrozen = true; frozen = true; paused = true;
              cycleT = reducedTime; ambientT = reducedTime; titleDone = true; titleClock = 1.98;
            } else if (!e.matches && reducedFrozen) {
              reducedFrozen = false; frozen = false; paused = false; lastNow = 0;
            }
          });
        }
        lastNow = 0;
        if (debugOn) {
          window.__plantDebug = () => ({
            cycleT, ambientT, paused, frozen, quality, lastInstCount, extraCount: lastExtraCount,
            titleDone, titleClock, reducedFrozen, timing: lastTiming,
            canvasW: canvas.width, canvasH: canvas.height, cssW, cssH, baseDpr
          });
        }
        requestAnimationFrame(frame);
      } catch (err) { fail(err); }
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { makeTitleTexture(); start(); }, () => { makeTitleTexture(); start(); });
    } else {
      makeTitleTexture(); start();
    }
  }

  /*__SCENE__*/
  bootPlant(PLANT);
})();
