/* CUEVA · Formas de la materia
   Generadores de nubes de puntos. Cada forma rellena exactamente N×N destinos.
   Codificación del canal w: clase de color (0–7) + 8·grupo (0–7) + 64·flujo + u (fracción 0–1).
   Todas las formas se ordenan por altura y se barajan con la misma permutación:
   cada partícula conserva su rango vertical entre formas (transiciones coherentes)
   y cualquier prefijo es una muestra uniforme (calidad adaptable sin huecos). */
(function (global) {
  'use strict';

  const K = { BLANCO: 0, CIAN: 1, TURQ: 2, AZUL: 3, NARANJA: 4, AMBAR: 5, TENUE: 6, CALIDO: 7 };
  const TAU = Math.PI * 2;

  function semilla(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function Nube(n, s) { this.n = n; this.d = new Float32Array(n * 4); this.i = 0; this.r = semilla(s); }
  Nube.prototype.p = function (x, y, z, c, g, f, u) {
    if (this.i >= this.n) return;
    const k = this.i++ * 4, d = this.d;
    d[k] = x; d[k + 1] = y; d[k + 2] = z;
    d[k + 3] = c + 8 * (g | 0) + (f ? 64 : 0) + Math.min(Math.max(u || 0, 0), 1) * .998;
  };
  Nube.prototype.g = function () {
    let u = 0; while (u === 0) u = this.r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * this.r());
  };
  function bola(nb, r) { let x, y, z; do { x = nb.r() * 2 - 1; y = nb.r() * 2 - 1; z = nb.r() * 2 - 1; } while (x * x + y * y + z * z > 1); return [x * r, y * r, z * r]; }
  function bolaG(nb, r) { return [nb.g() * r, nb.g() * r, nb.g() * r]; }
  function cascara(nb, r) { const x = nb.g(), y = nb.g(), z = nb.g(); const l = Math.hypot(x, y, z) || 1; return [x / l * r, y / l * r, z / l * r]; }

  function componer(n, s, partes) {
    const nb = new Nube(n, s);
    const tot = partes.reduce((a, p) => a + p[0], 0);
    for (let j = 0; j < partes.length; j++) {
      const k = j === partes.length - 1 ? n - nb.i : Math.round(n * partes[j][0] / tot);
      const f = partes[j][1];
      const fin = Math.min(n, nb.i + k);
      let guard = 0;
      while (nb.i < fin && guard++ < k * 3) f(nb);
    }
    let g = 0;
    while (nb.i < n && g++ < n) partes[0][1](nb);
    return nb.d;
  }

  // Segmentos: [ax,ay,az,bx,by,bz,meta]
  function segmentos(segs) {
    if (!segs.length) segs = [[0, 0, 0, 0, 0, 0, 0]];
    const L = new Float64Array(segs.length); let s = 0;
    for (let i = 0; i < segs.length; i++) { const a = segs[i]; s += Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]) + 1e-6; L[i] = s; }
    return {
      total: s, n: segs.length,
      m(r) {
        const x = r() * s; let lo = 0, hi = L.length - 1;
        while (lo < hi) { const md = (lo + hi) >> 1; if (L[md] < x) lo = md + 1; else hi = md; }
        const a = segs[lo], t = r();
        return [a[0] + (a[3] - a[0]) * t, a[1] + (a[4] - a[1]) * t, a[2] + (a[5] - a[2]) * t, t, a[6], lo];
      }
    };
  }
  // Superficies: [ox,oy,oz, ux,uy,uz, vx,vy,vz, meta]
  function superficies(qs) {
    if (!qs.length) qs = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0]];
    const L = new Float64Array(qs.length); let s = 0;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      const cx = q[4] * q[8] - q[5] * q[7], cy = q[5] * q[6] - q[3] * q[8], cz = q[3] * q[7] - q[4] * q[6];
      s += Math.hypot(cx, cy, cz) + 1e-6; L[i] = s;
    }
    return {
      m(r) {
        const x = r() * s; let lo = 0, hi = L.length - 1;
        while (lo < hi) { const md = (lo + hi) >> 1; if (L[md] < x) lo = md + 1; else hi = md; }
        const q = qs[lo], a = r(), b = r();
        return [q[0] + q[3] * a + q[6] * b, q[1] + q[4] * a + q[7] * b, q[2] + q[5] * a + q[8] * b, a, q[9]];
      }
    };
  }
  function caja(x0, y0, z0, x1, y1, z1, out, meta) {
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const e of E) out.push([...P[e[0]], ...P[e[1]], meta]);
  }
  function tapa(x0, y, z0, x1, z1, out, meta) { out.push([x0, y, z0, x1 - x0, 0, 0, 0, 0, z1 - z0, meta]); }
  function linea(a, b, out, meta) { out.push([a[0], a[1], a[2], b[0], b[1], b[2], meta]); }
  function hexVert(cx, cz, r, y, rot) {
    const v = [];
    for (let i = 0; i < 6; i++) { const a = (rot || 0) + i * Math.PI / 3; v.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
    return v;
  }
  function dentroHex(x, z, r) { const ax = Math.abs(x), az = Math.abs(z); return az <= r * .8660254 && ax * .8660254 + az * .5 <= r * .8660254; }
  function bezier(a, c, b, t) { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]]; }
  function anilloEn(nb, c, r, yaw, pitch) {
    const a = nb.r() * TAU; let x = Math.cos(a) * r, y = Math.sin(a) * r, z = 0;
    const cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0);
    const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    const cy = Math.cos(yaw || 0), sy = Math.sin(yaw || 0);
    return [c[0] + x * cy + z2 * sy, c[1] + y2, c[2] - x * sy + z2 * cy, a / TAU];
  }

  // ───────────────────────── formas ─────────────────────────
  const F = {};

  F.caos = n => componer(n, 3, [
    [.7, nb => { const v = cascara(nb, 9 + nb.r() * 6); nb.p(v[0], v[1], v[2], nb.r() < .15 ? K.CIAN : K.TENUE, 0, 0, 0); }],
    [.3, nb => { const v = bola(nb, 9); nb.p(v[0], v[1], v[2], K.TENUE, 0, 0, 0); }]
  ]);

  // Marca CUEVA en 3D (geometría del Brandbook Master v2)
  F.nucleo = n => {
    const S = 3.5 / 92, X = x => (x - 120) * S, Y = y => -(y - 120) * S, D = .16, R = 92 * S;
    const segs = [], con = [];
    const rect = (x, y, w, h, c, out, d) => caja(X(x), Y(y + h), -d, X(x + w), Y(y), d, out, c);
    const hx = [[91.56, 74.75], [91.56, 89.25], [79, 96.5], [66.44, 89.25], [66.44, 74.75], [79, 67.5]];
    for (const z of [-D, D]) for (let i = 0; i < 6; i++) { const a = hx[i], b = hx[(i + 1) % 6]; segs.push([X(a[0]), Y(a[1]), z, X(b[0]), Y(b[1]), z, K.CIAN]); }
    for (const a of hx) segs.push([X(a[0]), Y(a[1]), -D, X(a[0]), Y(a[1]), D, K.CIAN]);
    rect(130, 72, 37, 18, K.BLANCO, segs, D); rect(70, 139, 27, 27, K.BLANCO, segs, D); rect(116, 168, 45, 18, K.AZUL, segs, D);
    const l = (x0, y0, x1, y1, c) => { for (const z of [-D * .5, D * .5]) con.push([X(x0), Y(y0), z, X(x1), Y(y1), z, c]); };
    l(91.8, 82, 97.2, 82, K.TURQ); rect(97.2, 80.1, 3.8, 3.8, K.TURQ, con, D * .5);
    l(148.5, 90, 148.5, 95, K.AZUL); rect(146.7, 95, 3.6, 3.6, K.AZUL, con, D * .5);
    l(97, 152.5, 102.3, 152.5, K.NARANJA); rect(102.3, 150.7, 3.6, 3.6, K.NARANJA, con, D * .5);
    l(161, 177, 166.2, 177, K.TURQ); rect(166.2, 175.2, 3.6, 3.6, K.TURQ, con, D * .5);
    const sg = segmentos(segs), sc = segmentos(con);
    const orb = [[4.5, .38, .2, K.AZUL], [5.15, -.62, 1.3, K.CIAN], [5.9, 1.12, 2.4, K.TURQ]];
    return componer(n, 11, [
      [.22, nb => { const a = nb.r() * TAU, rr = R + nb.g() * .014; nb.p(Math.cos(a) * rr, Math.sin(a) * rr, nb.g() * .03, K.BLANCO, 1, 0, a / TAU); }],
      [.05, nb => { const a = nb.r() * TAU, rr = R * (1.03 + nb.r() * .12); nb.p(Math.cos(a) * rr, Math.sin(a) * rr, nb.g() * .1, K.TENUE, 1, 0, 0); }],
      [.24, nb => { const m = sg.m(nb.r); nb.p(m[0] + nb.g() * .01, m[1] + nb.g() * .01, m[2] + nb.g() * .01, m[4], 2, 0, m[3]); }],
      [.07, nb => { const m = sc.m(nb.r); nb.p(m[0], m[1], m[2], m[4], 2, 0, m[3]); }],
      [.025, nb => { const v = bola(nb, 3.7 * S * 1.2); nb.p(X(176) + v[0], Y(177) + v[1], v[2], K.TURQ, 2, 0, 0); }],
      [.03, nb => { const v = bola(nb, .12); nb.p(v[0], v[1], v[2], K.CALIDO, 3, 0, 0); }],
      [.02, nb => { const v = bolaG(nb, .3); nb.p(v[0], v[1], v[2], K.AMBAR, 3, 0, 0); }],
      [.13, nb => { const v = bola(nb, R * .95); nb.p(v[0], v[1], v[2] * .35, K.TENUE, 0, 0, 0); }],
      [.13, nb => { const o = orb[(nb.r() * 3) | 0]; const p = anilloEn(nb, [0, 0, 0], o[0] + nb.g() * .01, o[2], o[1] + Math.PI / 2); nb.p(p[0], p[1], p[2], o[3], 4, 1, p[3]); }],
      [.065, nb => { const v = cascara(nb, 7.5 + nb.r() * 6); nb.p(v[0], v[1], v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Materia en movimiento: galaxia espiral
  F.flujo = n => componer(n, 23, [
    [.56, nb => {
      const arm = (nb.r() * 4) | 0, r = .35 + Math.pow(nb.r(), .8) * 6.6;
      const a = arm * Math.PI / 2 + Math.log(r / .35) * 1.85 + nb.g() * .3 * (.35 + r * .1);
      const y = nb.g() * .1 * (1.3 - r / 8);
      const c = r < 1 ? K.CALIDO : r < 2.2 ? K.NARANJA : r < 3.4 ? K.AMBAR : r < 4.6 ? K.BLANCO : r < 5.6 ? K.CIAN : K.AZUL;
      nb.p(Math.cos(a) * r, y, Math.sin(a) * r, c, 1, 0, 0);
    }],
    [.1, nb => { const v = bolaG(nb, .5); nb.p(v[0], v[1] * .55, v[2], K.CALIDO, 2, 0, 0); }],
    [.24, nb => { const r = Math.sqrt(nb.r()) * 7.8, a = nb.r() * TAU; nb.p(Math.cos(a) * r, nb.g() * .2, Math.sin(a) * r, K.TENUE, 0, 0, 0); }],
    [.1, nb => { const v = cascara(nb, 9 + nb.r() * 5); nb.p(v[0], v[1], v[2], K.TENUE, 0, 0, 0); }]
  ]);

  // Cinco capas del sistema operativo
  F.capas = n => {
    const R = 2.75, H = 1.08, y0 = -2.16;
    const yC = i => y0 + i * H;
    const bordes = [];
    for (let i = 0; i < 5; i++) {
      const col = [K.NARANJA, K.TURQ, K.AZUL, K.CIAN, K.AMBAR][i];
      for (const dy of [0, -.07]) { const v = hexVert(0, 0, R, yC(i) + dy, 0); for (let j = 0; j < 6; j++) linea(v[j], v[(j + 1) % 6], bordes, [col, i + 1]); }
    }
    const sb = segmentos(bordes);
    const r = semilla(91);
    const anillos = []; while (anillos.length < 10) { const x = (r() * 2 - 1) * R * .8, z = (r() * 2 - 1) * R * .8; if (dentroHex(x, z, R * .82)) anillos.push([x, z]); }
    const nodos = []; while (nodos.length < 38) { const x = (r() * 2 - 1) * R, z = (r() * 2 - 1) * R; if (dentroHex(x, z, R * .9)) nodos.push([x, z]); }
    const enl = [];
    nodos.forEach((a, i) => {
      const d = nodos.map((b, j) => [j, Math.hypot(a[0] - b[0], a[1] - b[1])]).filter(e => e[0] !== i).sort((p, q) => p[1] - q[1]);
      for (let k = 0; k < 2; k++) { const b = nodos[d[k][0]]; linea([a[0], yC(3) + .02, a[1]], [b[0], yC(3) + .02, b[1]], enl, 0); }
    });
    const se = segmentos(enl);
    const enlA = [];
    anillos.forEach((a, i) => { const b = anillos[(i + 3) % anillos.length]; linea([a[0], yC(1) + .02, a[1]], [b[0], yC(1) + .02, b[1]], enlA, 0); });
    const sa = segmentos(enlA);
    const mini = [];
    const s = .34;
    for (let q = -9; q <= 9; q++) for (let rr = -9; rr <= 9; rr++) {
      const cx = s * 1.5 * q, cz = s * Math.sqrt(3) * (rr + q / 2);
      if (!dentroHex(cx, cz, R * .9)) continue;
      const v = hexVert(cx, cz, s * .9, yC(4) + .02, 0);
      for (let j = 0; j < 6; j++) linea(v[j], v[(j + 1) % 6], mini, 0);
    }
    const sm = segmentos(mini);
    const dentro = nb => { for (let k = 0; k < 40; k++) { const x = (nb.r() * 2 - 1) * R, z = (nb.r() * 2 - 1) * R; if (dentroHex(x, z, R * .96)) return [x, z]; } return [0, 0]; };
    return componer(n, 37, [
      [.15, nb => { const m = sb.m(nb.r); nb.p(m[0], m[1], m[2], m[4][0], m[4][1], 0, m[3]); }],
      [.15, nb => {
        for (let k = 0; k < 30; k++) {
          const p = dentro(nb), T = .5, lx = ((p[0] / T) % 1 + 1) % 1, lz = ((p[1] / T) % 1 + 1) % 1;
          const borde = Math.min(lx, 1 - lx, lz, 1 - lz) < .06;
          if (lx < .05 || lx > .95 || lz < .05 || lz > .95) continue;
          if (!borde && nb.r() > .25) continue;
          const h = Math.abs(Math.sin(Math.floor(p[0] / T) * 12.9898 + Math.floor(p[1] / T) * 78.233) * 43758.5) % 1;
          nb.p(p[0], yC(0) + .01, p[1], h < .16 ? K.NARANJA : K.BLANCO, 1, 0, 0); return;
        }
      }],
      [.13, nb => {
        if (nb.r() < .72) { const a = anillos[(nb.r() * anillos.length) | 0]; const t = nb.r() * TAU, rr = .26 + nb.g() * .008; nb.p(a[0] + Math.cos(t) * rr, yC(1) + .04, a[1] + Math.sin(t) * rr, K.TURQ, 2, 0, 0); }
        else { const m = sa.m(nb.r); nb.p(m[0], m[1], m[2], K.TURQ, 2, 1, m[3]); }
      }],
      [.14, nb => {
        const o = nb.r() < .5, idx = Math.floor(nb.r() * 21) - 10, t = (nb.r() * 2 - 1) * R;
        const x = o ? idx * .27 : t, z = o ? t : idx * .27;
        if (!dentroHex(x, z, R * .95)) { const p = dentro(nb); nb.p(p[0], yC(2) + .01, p[1], K.AZUL, 3, 0, 0); return; }
        nb.p(x, yC(2) + .01, z, K.AZUL, 3, 0, 0);
      }],
      [.15, nb => {
        if (nb.r() < .35) { const a = nodos[(nb.r() * nodos.length) | 0]; nb.p(a[0] + nb.g() * .035, yC(3) + .03 + nb.g() * .03, a[1] + nb.g() * .035, K.BLANCO, 4, 0, 0); }
        else { const m = se.m(nb.r); nb.p(m[0], m[1], m[2], K.CIAN, 4, 1, m[3]); }
      }],
      [.14, nb => { const m = sm.m(nb.r); nb.p(m[0], m[1], m[2], nb.r() < .12 ? K.NARANJA : K.AMBAR, 5, 0, m[3]); }],
      [.06, nb => { const y = y0 - .6 + nb.r() * (4 * H + 1.5); nb.p(nb.g() * .02, y, nb.g() * .02, K.CALIDO, 6, 1, (y - y0 + .6) / (4 * H + 1.5)); }],
      [.08, nb => { const v = bola(nb, 7); nb.p(v[0], v[1] * .7, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Mundo 01 · Construcción industrializada (placas EDRO, grúa, montaje)
  F.obra = n => {
    const base = -1.7, bay = 1, nx = 4, nz = 3, t = .07, g = .028;
    const pl = [], plS = [], col = [], fach = [], grua = [], suelo = [], cables = [], datos = [];
    const falta = (k, i, j) => k === 3 && ((i === 2 && j === 1) || (i === 3 && j === 1) || (i === 3 && j === 2) || (i === 3 && j === 0));
    for (let k = 0; k <= 3; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (falta(k, i, j)) continue;
      const x0 = -2 + i * bay + g, x1 = -2 + (i + 1) * bay - g, z0 = -1.5 + j * bay + g, z1 = -1.5 + (j + 1) * bay - g, y = base + k;
      const c = (i * 7 + j * 3 + k) % 9 === 0 ? K.CIAN : K.BLANCO;
      caja(x0, y - t, z0, x1, y, z1, pl, c); tapa(x0, y, z0, x1, z1, plS, c);
    }
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) linea([-2 + i, base, -1.5 + j], [-2 + i, base + (i >= 3 && j <= 2 ? 2 : 3), -1.5 + j], col, 0);
    const panel = (o, u, v, alto, w) => {
      const p = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + b, o[2] + u[2] * a + v[2] * b];
      const lin = (a, b) => linea(a, b, fach, 0);
      const ins = .035;
      lin(p(ins, ins), p(w - ins, ins)); lin(p(w - ins, ins), p(w - ins, alto - ins)); lin(p(w - ins, alto - ins), p(ins, alto - ins)); lin(p(ins, alto - ins), p(ins, ins));
      const wx0 = w * .25, wx1 = w * .75, wy0 = alto * .35, wy1 = alto * .78;
      lin(p(wx0, wy0), p(wx1, wy0)); lin(p(wx1, wy0), p(wx1, wy1)); lin(p(wx1, wy1), p(wx0, wy1)); lin(p(wx0, wy1), p(wx0, wy0));
    };
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < nx; i++) {
        if (!(k === 2 && i >= 2)) panel([-2 + i, base + k, 1.5], [1, 0, 0], [0, 0, 0], 1, 1);
        if (!(k === 2 && i === 3)) panel([-2 + i, base + k, -1.5], [1, 0, 0], [0, 0, 0], 1, 1);
      }
      for (let j = 0; j < nz; j++) { panel([-2, base + k, -1.5 + j], [0, 0, 1], [0, 0, 0], 1, 1); if (k < 2) panel([2, base + k, -1.5 + j], [0, 0, 1], [0, 0, 0], 1, 1); }
    }
    // grúa torre
    const T = [3.4, -2.4], gancho = [.5, 0], altoT = 5.4, ys = base + altoT, w = .17;
    for (const [dx, dz] of [[-w, -w], [w, -w], [w, w], [-w, w]]) linea([T[0] + dx, base, T[1] + dz], [T[0] + dx, ys, T[1] + dz], grua, 0);
    for (let y = base; y < ys - .3; y += .3) {
      const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
      for (let q = 0; q < 4; q++) { const a = c[q], b = c[(q + 1) % 4]; linea([T[0] + a[0], y, T[1] + a[1]], [T[0] + b[0], y + .3, T[1] + b[1]], grua, 0); }
    }
    let dx = gancho[0] - T[0], dz = gancho[1] - T[1]; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
    const px = -dz, pz = dx, lf = dl + 1.4, lb = 1.5;
    const J = s => [T[0] + dx * s, ys, T[1] + dz * s];
    for (const o of [-.12, .12]) linea([T[0] - dx * lb + px * o, ys, T[1] - dz * lb + pz * o], [T[0] + dx * lf + px * o, ys, T[1] + dz * lf + pz * o], grua, 0);
    linea([T[0] - dx * lb, ys + .3, T[1] - dz * lb], [T[0] + dx * lf, ys + .3, T[1] + dz * lf], grua, 0);
    for (let s = -lb; s < lf; s += .3) { const a = J(s), b = J(s + .15); linea([a[0] + px * .12, ys, a[2] + pz * .12], [b[0], ys + .3, b[2]], grua, 0); linea([a[0] - px * .12, ys, a[2] - pz * .12], [b[0], ys + .3, b[2]], grua, 0); }
    linea([T[0], ys, T[1]], [T[0], ys + 1, T[1]], grua, 0);
    linea([T[0], ys + 1, T[1]], J(lf * .8), grua, 0); linea([T[0], ys + 1, T[1]], J(-lb), grua, 0);
    const cw = J(-lb + .2); caja(cw[0] - .2, ys - .35, cw[2] - .2, cw[0] + .2, ys, cw[2] + .2, grua, 0);
    // placa izada
    const pc = [gancho[0], base + 3 + .95, gancho[1]], ang = .28, hs = .47;
    const rot = (x, z) => [pc[0] + x * Math.cos(ang) - z * Math.sin(ang), pc[2] + x * Math.sin(ang) + z * Math.cos(ang)];
    const esq = [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]].map(e => rot(e[0], e[1]));
    const placaS = [], placaQ = [];
    for (const yy of [pc[1], pc[1] - t]) for (let q = 0; q < 4; q++) { const a = esq[q], b = esq[(q + 1) % 4]; linea([a[0], yy, a[1]], [b[0], yy, b[1]], placaS, 0); }
    for (const e of esq) linea([e[0], pc[1], e[1]], [e[0], pc[1] - t, e[1]], placaS, 0);
    const e0 = esq[0], e1 = esq[1], e3 = esq[3];
    placaQ.push([e0[0], pc[1], e0[1], e1[0] - e0[0], 0, e1[1] - e0[1], e3[0] - e0[0], 0, e3[1] - e0[1], 0]);
    const hk = [pc[0], pc[1] + .85, pc[2]];
    for (const e of esq) linea([e[0], pc[1], e[1]], hk, cables, 0);
    linea(hk, [pc[0], ys, pc[2]], cables, 0);
    for (let x = -6; x <= 6; x += .5) linea([x, base - .02, -4.5], [x, base - .02, 4.5], suelo, 0);
    for (let z = -4.5; z <= 4.5; z += .5) linea([-6, base - .02, z], [6, base - .02, z], suelo, 0);
    const sens = [[-2, base + 1, -1.5], [2, base + 1, 1.5], [-2, base + 2, 1.5], [0, base + 3, -1.5], [-1, base + 2, -1.5], [1, base + 1, 1.5]];
    sens.forEach(s => linea(s, [0, base + 6.2, 0], datos, 0));
    const sP = segmentos(pl), sPS = superficies(plS), sC = segmentos(col), sF = segmentos(fach), sG = segmentos(grua),
      sS = segmentos(suelo), sCa = segmentos(cables), sD = segmentos(datos), sPl = segmentos(placaS), sPq = superficies(placaQ);
    return componer(n, 51, [
      [.22, nb => { const m = sP.m(nb.r); nb.p(m[0], m[1], m[2], m[4], 0, 0, 0); }],
      [.12, nb => { const m = sPS.m(nb.r); nb.p(m[0], m[1], m[2], m[4] === K.CIAN ? K.CIAN : K.TENUE, 0, 0, 0); }],
      [.04, nb => { const m = sC.m(nb.r); nb.p(m[0], m[1], m[2], K.AZUL, 0, 0, 0); }],
      [.15, nb => { const m = sF.m(nb.r); nb.p(m[0], m[1], m[2], K.BLANCO, 0, 0, 0); }],
      [.12, nb => { const m = sG.m(nb.r); nb.p(m[0], m[1], m[2], K.AZUL, 2, 0, 0); }],
      [.05, nb => { const m = sPl.m(nb.r); nb.p(m[0], m[1], m[2], K.NARANJA, 1, 0, 0); }],
      [.05, nb => { const m = sPq.m(nb.r); nb.p(m[0], m[1], m[2], K.NARANJA, 1, 0, 0); }],
      [.02, nb => { const m = sCa.m(nb.r); nb.p(m[0], m[1], m[2], K.BLANCO, 1, 0, 0); }],
      [.09, nb => { const m = sS.m(nb.r); nb.p(m[0], m[1], m[2], K.TENUE, 0, 0, 0); }],
      [.04, nb => { const s = sens[(nb.r() * sens.length) | 0]; const p = anilloEn(nb, s, .13, 0, 0); nb.p(p[0], p[1], p[2], K.TURQ, 3, 0, 0); }],
      [.04, nb => { const m = sD.m(nb.r); nb.p(m[0], m[1], m[2], K.CIAN, 3, 1, m[3]); }],
      [.06, nb => { const v = bola(nb, 8); nb.p(v[0], v[1] * .6 + 1, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Mundo 02 · Edificios vivos: casa con red de neuronas
  F.neuronas = n => {
    const x0 = -2.6, x1 = 2.6, z0 = -1.8, z1 = 1.8, yb = -1.7, ye = .5, yr = 1.7;
    const casa = [], ven = [], enl = [], ond = [];
    caja(x0, yb, z0, x1, ye, z1, casa, 0);
    linea([x0, yr, 0], [x1, yr, 0], casa, 0);
    for (const x of [x0, x1]) { linea([x, ye, z0], [x, yr, 0], casa, 0); linea([x, ye, z1], [x, yr, 0], casa, 0); }
    for (let x = x0; x <= x1 + .01; x += .52) { linea([x, ye, z0], [x, yr, 0], casa, 0); linea([x, ye, z1], [x, yr, 0], casa, 0); }
    const ym = -.6; linea([x0, ym, z0], [x1, ym, z0], casa, 0); linea([x0, ym, z1], [x1, ym, z1], casa, 0); linea([x0, ym, z0], [x0, ym, z1], casa, 0); linea([x1, ym, z0], [x1, ym, z1], casa, 0);
    for (const fy of [yb + .3, ym + .3]) for (let i = 0; i < 5; i++) {
      const cx = x0 + .52 + i * 1.04;
      for (const z of [z0, z1]) { linea([cx - .25, fy, z], [cx + .25, fy, z], ven, 0); linea([cx - .25, fy + .6, z], [cx + .25, fy + .6, z], ven, 0); linea([cx - .25, fy, z], [cx - .25, fy + .6, z], ven, 0); linea([cx + .25, fy, z], [cx + .25, fy + .6, z], ven, 0); }
    }
    const r = semilla(77);
    const nn = [[0, -.1, 0, .3]];
    while (nn.length < 15) nn.push([(r() * 2 - 1) * 2.2, yb + .3 + r() * 2.2, (r() * 2 - 1) * 1.5, .16]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, rr = 3.6 + r() * .9; nn.push([Math.cos(a) * rr, yb + .2, Math.sin(a) * rr * .8, .14]); }
    const yaw = nn.map(() => r() * TAU);
    nn.forEach((a, i) => {
      const d = nn.map((b, j) => [j, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])]).filter(e => e[0] !== i).sort((p, q) => p[1] - q[1]);
      const ob = [d[0][0], d[1][0]]; if (i) ob.push(0);
      ob.forEach(j => { const b = nn[j]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .35 * Math.hypot(a[0] - b[0], a[2] - b[2]) * .3 + .2, (a[2] + b[2]) / 2]; enl.push([a, m, b]); });
    });
    for (const i of [0, 3, 7, 16]) for (const rr of [.45, .8, 1.15]) ond.push([nn[i], rr]);
    const sCa = segmentos(casa), sV = segmentos(ven);
    return componer(n, 63, [
      [.14, nb => { const m = sCa.m(nb.r); nb.p(m[0], m[1], m[2], K.BLANCO, 0, 0, 0); }],
      [.07, nb => { const m = sV.m(nb.r); nb.p(m[0], m[1], m[2], K.TENUE, 0, 0, 0); }],
      [.2, nb => { const i = (nb.r() * nn.length) | 0, a = nn[i]; const p = anilloEn(nb, a, a[3] + nb.g() * .006, yaw[i], 0); nb.p(p[0], p[1], p[2], K.TURQ, 1, 0, p[3]); }],
      [.06, nb => { const i = (nb.r() * nn.length) | 0, a = nn[i]; const k = (nb.r() * 6) | 0, tt = nb.r(); const v = hexVert(0, 0, a[3] * .45, 0, 0); const p = v[k], q = v[(k + 1) % 6]; const lx = p[0] + (q[0] - p[0]) * tt, lz = p[2] + (q[2] - p[2]) * tt; const cy = Math.cos(yaw[i]), sy = Math.sin(yaw[i]); nb.p(a[0] + lx * cy, a[1] + lz, a[2] - lx * sy, K.CIAN, 1, 0, 0); }],
      [.04, nb => { const a = nn[(nb.r() * nn.length) | 0]; const v = bolaG(nb, a[3] * .12); nb.p(a[0] + v[0], a[1] + v[1], a[2] + v[2], K.CALIDO, 1, 0, 0); }],
      [.3, nb => { const e = enl[(nb.r() * enl.length) | 0]; const tt = nb.r(); const p = bezier(e[0], e[1], e[2], tt); nb.p(p[0] + nb.g() * .006, p[1], p[2], K.CIAN, 2, 1, tt); }],
      [.09, nb => { const o = ond[(nb.r() * ond.length) | 0]; const a = nb.r() * TAU; nb.p(o[0][0] + Math.cos(a) * o[1], o[0][1], o[0][2] + Math.sin(a) * o[1], K.TURQ, 3, 1, a / TAU); }],
      [.1, nb => { const v = bola(nb, 7.5); nb.p(v[0], v[1] * .6, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Mundo 03 · Ciudad
  F.ciudad = n => {
    const r = semilla(101), B = 1.25, S = .42, P = B + S, yb = -1.5, edif = [];
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) {
      const bx = i * P + S / 2, bz = j * P + S / 2;
      if ((i === -1 || i === 0) && (j === -1 || j === 0)) continue;
      const d2 = (bx + B / 2) ** 2 + (bz + B / 2) ** 2;
      const partes = r() < .45 ? 2 : 1, eje = r() < .5;
      for (let k = 0; k < partes; k++) {
        const a = k / partes, b = (k + 1) / partes, m = .07;
        const x0 = eje ? bx + B * a + m : bx + m, x1 = eje ? bx + B * b - m : bx + B - m;
        const z0 = eje ? bz + m : bz + B * a + m, z1 = eje ? bz + B - m : bz + B * b - m;
        let h = .45 + Math.pow(r(), 1.1) * 3.2 * Math.exp(-d2 / 50) + r() * .35;
        if (r() < .12) h += 2.2 * Math.exp(-d2 / 90);
        const c = r() < .12 ? K.CIAN : r() < .06 ? K.AMBAR : K.BLANCO;
        edif.push([x0, z0, x1, z1, h, c]);
      }
    }
    const aris = [], fach = [], tec = [], haz = [];
    edif.forEach(e => {
      const [x0, z0, x1, z1, h, c] = e;
      caja(x0, yb, z0, x1, yb + h, z1, aris, c);
      for (let y = yb + .22; y < yb + h - .08; y += .22) { linea([x0, y, z0], [x1, y, z0], fach, c); linea([x0, y, z1], [x1, y, z1], fach, c); linea([x0, y, z0], [x0, y, z1], fach, c); linea([x1, y, z0], [x1, y, z1], fach, c); }
      tapa(x0, yb + h, z0, x1, z1, tec, c);
      if (c !== K.BLANCO && h > .9) linea([(x0 + x1) / 2, yb + h, (z0 + z1) / 2], [(x0 + x1) / 2, yb + h + 2.4, (z0 + z1) / 2], haz, c);
    });
    const calles = [];
    for (let k = -3; k <= 3; k++) {
      const c = k * P;
      for (const o of [-.08, .08]) { linea([c + o, yb + .01, -3 * P], [c + o, yb + .01, 3 * P], calles, o < 0 ? K.NARANJA : K.BLANCO); linea([-3 * P, yb + .01, c + o], [3 * P, yb + .01, c + o], calles, o < 0 ? K.AMBAR : K.BLANCO); }
    }
    const cruces = [];
    for (let i = -3; i <= 3; i += 2) for (let j = -3; j <= 3; j += 2) cruces.push([i * P, yb, j * P]);
    const sA = segmentos(aris), sF = segmentos(fach), sT = superficies(tec), sC = segmentos(calles), sH = segmentos(haz);
    return componer(n, 101, [
      [.36, nb => { const m = sA.m(nb.r); nb.p(m[0], m[1], m[2], m[4], m[4] === K.BLANCO ? 0 : 1, 0, 0); }],
      [.2, nb => { const m = sF.m(nb.r); nb.p(m[0], m[1], m[2], m[4] === K.BLANCO ? K.BLANCO : m[4], m[4] === K.BLANCO ? 0 : 1, 0, 0); }],
      [.08, nb => { const m = sT.m(nb.r); nb.p(m[0], m[1], m[2], m[4] === K.BLANCO ? K.TENUE : m[4], 0, 0, 0); }],
      [.12, nb => { const m = sC.m(nb.r); nb.p(m[0], m[1], m[2], m[4], 2, 1, m[3]); }],
      [.06, nb => { const m = sH.m(nb.r); nb.p(m[0], m[1], m[2], K.CIAN, 1, 1, m[3]); }],
      [.04, nb => { const c = cruces[(nb.r() * cruces.length) | 0]; const p = anilloEn(nb, [c[0], c[1] + .25, c[2]], .14, nb.r() * TAU, 0); nb.p(p[0], p[1], p[2], K.AMBAR, 3, 0, 0); }],
      [.06, nb => { const a = nb.r() * TAU, rr = 1.05 + nb.g() * .02; nb.p(Math.cos(a) * rr, yb + .02, Math.sin(a) * rr, K.TURQ, 3, 1, a / TAU); }],
      [.04, nb => { const v = bolaG(nb, .4); nb.p(v[0], yb + .3 + Math.abs(v[1]), v[2], K.TURQ, 3, 0, 0); }],
      [.04, nb => { const v = bola(nb, 9); nb.p(v[0], v[1] * .5 + 1.5, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Mundo 04 · Industria y logística
  F.industria = n => {
    const r = semilla(131), yb = -1.4, cont = [], cor = [], est = [], via = [], arcos = [];
    const cols = [K.AZUL, K.AZUL, K.NARANJA, K.BLANCO, K.TURQ, K.AMBAR, K.AZUL, K.NARANJA];
    for (let row = 0; row < 5; row++) for (let c = 0; c < 9; c++) {
      if (c === 4) continue;
      const x = -5.6 + c * .7, z = -3.4 + row * .62;
      const alto = 1 + ((r() * 4) | 0);
      for (let k = 0; k < alto; k++) {
        const y = yb + k * .27, cc = cols[(r() * cols.length) | 0];
        caja(x, y, z, x + .64, y + .26, z + .27, cont, cc);
        for (let s = .06; s < .62; s += .07) { linea([x + s, y, z], [x + s, y + .26, z], cor, cc); linea([x + s, y, z + .27], [x + s, y + .26, z + .27], cor, cc); }
      }
    }
    const gx = -2.65;
    for (const z of [-3.7, -.05]) { linea([gx - .5, yb, z], [gx - .5, yb + 1.9, z], est, 0); linea([gx + .5, yb, z], [gx + .5, yb + 1.9, z], est, 0); linea([gx - .5, yb + 1.9, z], [gx + .5, yb + 1.9, z], est, 0); }
    for (const x of [gx - .5, gx + .5]) linea([x, yb + 1.9, -3.7], [x, yb + 1.9, -.05], est, 0);
    const sp = [gx, yb + 1.25, -1.5];
    for (const o of [-.3, .3]) linea([sp[0] + o, yb + 1.9, sp[2]], [sp[0] + o, sp[1] + .27, sp[2]], est, 0);
    const pend = [];
    caja(sp[0] - .32, sp[1], sp[2] - .14, sp[0] + .32, sp[1] + .26, sp[2] + .14, pend, 0);
    const nave = [];
    caja(2.9, yb, -3.6, 6.2, yb + 1.5, .1, nave, 0);
    for (let x = 2.9; x <= 6.21; x += .55) { linea([x, yb + 1.5, -3.6], [x + .275, yb + 1.9, -3.6], nave, 0); linea([x + .275, yb + 1.9, -3.6], [x + .275, yb + 1.9, .1], nave, 0); linea([x + .275, yb + 1.9, .1], [x + .55, yb + 1.5, .1], nave, 0); }
    const rack = [];
    for (let i = 0; i < 4; i++) { const z = -3.2 + i * .85; for (let y = yb; y <= yb + 1.3; y += .32) linea([3.2, y, z], [5.9, y, z], rack, 0); for (let x = 3.2; x <= 5.91; x += .45) linea([x, yb, z], [x, yb + 1.3, z], rack, 0); }
    const cx = .2, cz = 2.3, hx = 5.9, hz = 1.15, rc = .55;
    const L = [];
    const pts = [];
    for (let a = 0; a <= 1.0001; a += 1 / 160) {
      const per = 2 * (2 * hx + 2 * hz - 4 * rc) + TAU * rc; let s = a * per;
      const tramos = [[2 * hx - 2 * rc, 'b'], [Math.PI / 2 * rc, 'c1'], [2 * hz - 2 * rc, 'r'], [Math.PI / 2 * rc, 'c2'], [2 * hx - 2 * rc, 't'], [Math.PI / 2 * rc, 'c3'], [2 * hz - 2 * rc, 'l'], [Math.PI / 2 * rc, 'c4']];
      let p;
      for (const [len, k] of tramos) {
        if (s <= len + 1e-9) {
          const f = s / len;
          if (k === 'b') p = [cx - hx + rc + f * (2 * hx - 2 * rc), cz + hz];
          else if (k === 'r') p = [cx + hx, cz + hz - rc - f * (2 * hz - 2 * rc)];
          else if (k === 't') p = [cx + hx - rc - f * (2 * hx - 2 * rc), cz - hz];
          else if (k === 'l') p = [cx - hx, cz - hz + rc + f * (2 * hz - 2 * rc)];
          else {
            const centros = { c1: [cx + hx - rc, cz + hz - rc, Math.PI / 2], c2: [cx + hx - rc, cz - hz + rc, 0], c3: [cx - hx + rc, cz - hz + rc, -Math.PI / 2], c4: [cx - hx + rc, cz + hz - rc, Math.PI] };
            const C = centros[k], an = C[2] - f * Math.PI / 2; p = [C[0] + Math.cos(an) * rc, C[1] + Math.sin(an) * rc];
          }
          break;
        }
        s -= len;
      }
      pts.push(p || pts[pts.length - 1]);
    }
    for (let i = 0; i < pts.length - 1; i++) for (const o of [0]) L.push([pts[i][0], yb + .02 + o, pts[i][1], pts[i + 1][0], yb + .02, pts[i + 1][1], i / (pts.length - 1)]);
    for (const ax of [-3.2, .4, 4.0]) arcos.push([ax, yb, cz + hz]);
    const cint = [];
    for (let x = 2.4; x >= .6; x -= .12) linea([x, yb + .35, .3], [x, yb + .35, .55], cint, 0);
    linea([2.6, yb + .35, .3], [.4, yb + .35, .3], cint, 0); linea([2.6, yb + .35, .55], [.4, yb + .35, .55], cint, 0);
    for (let x = -6.5; x <= 6.5; x += .5) via.push([x, yb - .02, -4.4, x, yb - .02, 4.2, 0]);
    for (let z = -4.4; z <= 4.2; z += .5) via.push([-6.5, yb - .02, z, 6.5, yb - .02, z, 0]);
    const sCo = segmentos(cont), sCr = segmentos(cor), sE = segmentos(est), sPe = segmentos(pend), sN = segmentos(nave), sR = segmentos(rack), sL = segmentos(L), sCi = segmentos(cint), sV = segmentos(via);
    return componer(n, 131, [
      [.22, nb => { const m = sCo.m(nb.r); nb.p(m[0], m[1], m[2], m[4], 0, 0, 0); }],
      [.12, nb => { const m = sCr.m(nb.r); nb.p(m[0], m[1], m[2], m[4] === K.BLANCO ? K.TENUE : m[4], 0, 0, 0); }],
      [.07, nb => { const m = sE.m(nb.r); nb.p(m[0], m[1], m[2], K.BLANCO, 0, 0, 0); }],
      [.03, nb => { const m = sPe.m(nb.r); nb.p(m[0], m[1], m[2], K.NARANJA, 1, 0, 0); }],
      [.1, nb => { const m = sN.m(nb.r); nb.p(m[0], m[1], m[2], K.BLANCO, 0, 0, 0); }],
      [.07, nb => { const m = sR.m(nb.r); nb.p(m[0], m[1], m[2], K.AZUL, 0, 0, 0); }],
      [.15, nb => { const m = sL.m(nb.r); const u = m[4] + (m[3] / 160); nb.p(m[0] + nb.g() * .015, m[1], m[2] + nb.g() * .015, K.AMBAR, 2, 1, u); }],
      [.05, nb => { const a = arcos[(nb.r() * arcos.length) | 0]; const t = nb.r() * Math.PI; nb.p(a[0] + Math.cos(t) * .55, a[1] + Math.sin(t) * .55, a[2], K.TURQ, 3, 0, t / Math.PI); }],
      [.03, nb => { const m = sCi.m(nb.r); nb.p(m[0], m[1], m[2], K.CIAN, 3, 1, m[3]); }],
      [.1, nb => { const m = sV.m(nb.r); nb.p(m[0], m[1], m[2], K.TENUE, 0, 0, 0); }],
      [.06, nb => { const v = bola(nb, 8); nb.p(v[0], v[1] * .5 + 1, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Red de territorios (franquicia progresiva)
  F.red = n => {
    const r = semilla(171), s = .62, yb = -1.3, celdas = [], activas = [];
    for (let q = -6; q <= 6; q++) for (let rr = -6; rr <= 6; rr++) {
      if (Math.abs(q + rr) > 6) continue;
      const cx = s * 1.5 * q, cz = s * Math.sqrt(3) * (rr + q / 2), d = Math.hypot(cx, cz);
      const centro = q === 0 && rr === 0;
      const act = centro || r() < .58 * Math.exp(-d / 4.6);
      if (act) {
        const tier = centro ? 3 : (r() < .6 ? 1 : r() < .75 ? 2 : 3);
        const h = centro ? 2.6 : tier === 1 ? .2 + r() * .3 : tier === 2 ? .55 + r() * .5 : 1.05 + r() * .7;
        activas.push([cx, cz, h, tier, centro]);
      } else celdas.push([cx, cz]);
    }
    const inact = [], col = [], arc = [], tapas = [];
    celdas.forEach(c => { const v = hexVert(c[0], c[1], s * .9, yb, 0); for (let j = 0; j < 6; j++) linea(v[j], v[(j + 1) % 6], inact, 0); });
    const tc = t => t === 1 ? K.AZUL : t === 2 ? K.CIAN : K.AMBAR;
    activas.forEach(a => {
      const vb = hexVert(a[0], a[1], s * .86, yb, 0), vt = hexVert(a[0], a[1], s * .86, yb + a[2], 0);
      const m = [a[4] ? K.CALIDO : tc(a[3]), a[3]];
      for (let j = 0; j < 6; j++) { linea(vb[j], vb[(j + 1) % 6], col, m); linea(vt[j], vt[(j + 1) % 6], col, m); linea(vb[j], vt[j], col, m); }
      tapas.push(a);
      if (!a[4]) { const top = [0, yb + 2.6, 0], fin = [a[0], yb + a[2], a[1]], d = Math.hypot(a[0], a[1]); arc.push([top, [a[0] * .5, yb + 2.6 + .5 + d * .22, a[1] * .5], fin, a[3]]); }
    });
    const sI = segmentos(inact), sCol = segmentos(col);
    return componer(n, 171, [
      [.11, nb => { const m = sI.m(nb.r); nb.p(m[0], m[1], m[2], K.TENUE, 0, 0, 0); }],
      [.36, nb => { const m = sCol.m(nb.r); nb.p(m[0], m[1], m[2], m[4][0], m[4][1], 0, m[3]); }],
      [.14, nb => {
        const a = tapas[(nb.r() * tapas.length) | 0];
        for (let k = 0; k < 20; k++) { const x = (nb.r() * 2 - 1) * s * .86, z = (nb.r() * 2 - 1) * s * .86; if (dentroHex(x, z, s * .84)) { nb.p(a[0] + x, yb + a[2], a[1] + z, a[4] ? K.CALIDO : tc(a[3]), a[3], 0, 0); return; } }
      }],
      [.22, nb => { const a = arc[(nb.r() * arc.length) | 0]; const t = nb.r(); const p = bezier(a[0], a[1], a[2], t); nb.p(p[0], p[1], p[2], K.CIAN, a[3], 1, t); }],
      [.05, nb => { const p = anilloEn(nb, [0, yb + 3.4, 0], .55 + nb.g() * .01, 0, 0); nb.p(p[0], p[1], p[2], K.BLANCO, 3, 0, p[3]); }],
      [.03, nb => { const v = bolaG(nb, .12); nb.p(v[0], yb + 3.4 + v[1], v[2], K.CALIDO, 3, 0, 0); }],
      [.09, nb => { const v = bola(nb, 9); nb.p(v[0], v[1] * .5 + 1, v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Ecosistema: órbitas alrededor del núcleo
  F.orbitas = n => {
    const r = semilla(211);
    const orb = [1.5, 2.3, 3.1, 4.0, 5.0, 6.1].map((rad, i) => [rad, (r() - .5) * 1.1, r() * TAU, [K.CIAN, K.TURQ, K.AZUL, K.BLANCO, K.AMBAR, K.CIAN][i]]);
    const plan = [];
    orb.forEach(o => { const k = 2 + ((r() * 2) | 0); for (let j = 0; j < k; j++) plan.push([o, r() * TAU]); });
    const enOrb = (o, a) => { const x = Math.cos(a) * o[0], z = Math.sin(a) * o[0]; const y2 = -z * Math.sin(o[1]), z2 = z * Math.cos(o[1]); return [x * Math.cos(o[2]) + z2 * Math.sin(o[2]), y2, -x * Math.sin(o[2]) + z2 * Math.cos(o[2])]; };
    return componer(n, 211, [
      [.05, nb => { const v = bola(nb, .42); nb.p(v[0], v[1], v[2], K.CALIDO, 1, 0, 0); }],
      [.04, nb => { const v = bolaG(nb, .55); nb.p(v[0], v[1], v[2], K.AMBAR, 1, 0, 0); }],
      [.5, nb => { const o = orb[(nb.r() * orb.length) | 0]; const a = nb.r() * TAU; const p = enOrb(o, a); nb.p(p[0] + nb.g() * .01, p[1] + nb.g() * .01, p[2], o[3], 2, 1, a / TAU); }],
      [.13, nb => { const pl = plan[(nb.r() * plan.length) | 0]; const c = enOrb(pl[0], pl[1]); const v = bolaG(nb, .07); nb.p(c[0] + v[0], c[1] + v[1], c[2] + v[2], K.BLANCO, 3, 0, 0); }],
      [.18, nb => { const v = cascara(nb, 7 + nb.r() * 6); nb.p(v[0], v[1], v[2], K.TENUE, 0, 0, 0); }],
      [.1, nb => { const rr = Math.sqrt(nb.r()) * 7, a = nb.r() * TAU; nb.p(Math.cos(a) * rr, nb.g() * .15, Math.sin(a) * rr, K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Firma final: CUEVA en volumen
  F.texto = n => {
    const pix = [];
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 360;
      const x = cv.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 1400, 360);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '800 300px "Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif';
      x.fillText('CUEVA', 700, 190);
      const d = x.getImageData(0, 0, 1400, 360).data;
      for (let y = 0; y < 360; y += 2) for (let xx = 0; xx < 1400; xx += 2) if (d[(y * 1400 + xx) * 4] > 128) pix.push(xx, y);
    }
    if (!pix.length) pix.push(700, 180);
    const np = pix.length / 2, Sx = 9.6 / 1400;
    return componer(n, 251, [
      [.6, nb => {
        const k = ((nb.r() * np) | 0) * 2; const x = (pix[k] + nb.r() * 2 - 700) * Sx, y = -(pix[k + 1] + nb.r() * 2 - 180) * Sx;
        const z = (nb.r() - .5) * .38;
        nb.p(x, y + .2, z, nb.r() < .14 ? K.CIAN : K.BLANCO, 1, 0, 0);
      }],
      [.12, nb => { const a = nb.r() * TAU, rr = 6.1 + nb.g() * .015; nb.p(Math.cos(a) * rr, Math.sin(a) * rr * .98 + .2, -1.2, K.AZUL, 2, 1, a / TAU); }],
      [.03, nb => { const v = bolaG(nb, .09); nb.p(5.15 + v[0], -1.25 + v[1], v[2], K.NARANJA, 2, 0, 0); }],
      [.25, nb => { const v = cascara(nb, 8 + nb.r() * 6); nb.p(v[0], v[1], v[2] - 2, K.TENUE, 0, 0, 0); }]
    ]);
  };

  // Territorio: mapa de puntos de la península y Baleares, ciudades y arcos desde el núcleo
  const ESPANA = [[-9.27,42.88],[-8.95,43.25],[-8.4,43.38],[-7.95,43.72],[-7.7,43.78],[-7.0,43.55],[-6.2,43.58],[-5.85,43.66],[-5.2,43.5],[-4.5,43.4],[-3.8,43.47],[-3.0,43.38],[-2.3,43.32],[-1.8,43.38],
    [-1.4,43.05],[-0.75,42.88],[-0.1,42.72],[0.7,42.85],[1.45,42.6],[2.1,42.45],[2.75,42.43],[3.2,42.35],[3.15,41.95],[2.65,41.65],[2.2,41.4],[1.6,41.2],[1.0,41.05],[0.85,40.72],[0.35,40.3],[-0.05,39.98],[-0.33,39.45],[-0.1,38.98],[0.23,38.73],
    [-0.5,38.35],[-0.75,37.85],[-0.98,37.6],[-1.6,37.3],[-1.9,36.95],[-2.19,36.72],[-2.9,36.74],[-3.6,36.72],[-4.42,36.7],[-5.0,36.45],[-5.35,36.12],[-5.6,36.0],[-6.0,36.25],[-6.3,36.55],[-6.4,36.8],[-6.9,37.15],[-7.4,37.2],
    [-7.5,37.6],[-7.05,38.2],[-7.3,38.45],[-6.97,38.88],[-7.3,39.45],[-6.9,40.0],[-6.85,40.5],[-6.95,41.0],[-6.2,41.6],[-6.6,41.95],[-7.4,41.85],[-8.1,42.05],[-8.87,41.87],[-8.85,42.25],[-9.05,42.6]];
  const ISLAS = [[2.95, 39.62, .45, .26], [4.1, 39.96, .2, .1], [1.42, 38.98, .16, .12]];
  const CIUDADES = [
    ['Madrid', -3.70, 40.42, 3], ['Barcelona', 2.17, 41.39, 3], ['Valencia', -0.38, 39.47, 2], ['Sevilla', -5.98, 37.39, 2], ['Bilbao', -2.93, 43.26, 2], ['Málaga', -4.42, 36.72, 2],
    ['Zaragoza', -0.89, 41.65, 2], ['A Coruña', -8.41, 43.36, 1], ['Valladolid', -4.72, 41.65, 1], ['Murcia', -1.13, 37.99, 1], ['Palma', 2.65, 39.57, 1], ['Oviedo', -5.85, 43.36, 1], ['Granada', -3.60, 37.18, 1], ['Badajoz', -6.97, 38.88, 1]
  ];
  const MAPA = { k: .78, c: [-3.6, 40.0], y: -1.1 };
  function geo(lon, lat) { return [(lon - MAPA.c[0]) * Math.cos(40 * Math.PI / 180) * MAPA.k, -(lat - MAPA.c[1]) * MAPA.k]; }
  function enPoligono(x, z, P) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  F.territorio = n => {
    const P = ESPANA.map(p => geo(p[0], p[1]));
    const cos = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; cos.push([a[0], MAPA.y, a[1], b[0], MAPA.y, b[1], 0]); }
    const islas = ISLAS.map(i => { const c = geo(i[0], i[1]); return [c[0], c[1], i[2] * Math.cos(40 * Math.PI / 180) * MAPA.k, i[3] * MAPA.k]; });
    islas.forEach(is => { for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU; cos.push([is[0] + Math.cos(a) * is[2], MAPA.y, is[1] + Math.sin(a) * is[3], is[0] + Math.cos(b) * is[2], MAPA.y, is[1] + Math.sin(b) * is[3], 0]); } });
    const g = .2, dots = [];
    for (let x = -6; x <= 6; x += g) for (let z = -5; z <= 5; z += g * .866) {
      const xx = x + (Math.round(z / (g * .866)) % 2 ? g / 2 : 0);
      let dentro = enPoligono(xx, z, P);
      if (!dentro) for (const is of islas) if (((xx - is[0]) / is[2]) ** 2 + ((z - is[1]) / is[3]) ** 2 <= 1) dentro = true;
      if (dentro) dots.push([xx, z]);
    }
    const ciud = CIUDADES.map(c => { const p = geo(c[1], c[2]); return [p[0], p[1], c[3]]; });
    const madrid = ciud[0];
    const alto = t => t === 3 ? 1.9 : t === 2 ? 1.15 : .65;
    const arcos = ciud.slice(1).map(c => { const d = Math.hypot(c[0] - madrid[0], c[1] - madrid[1]); return [[madrid[0], MAPA.y + alto(3), madrid[1]], [(c[0] + madrid[0]) / 2, MAPA.y + alto(3) + .4 + d * .3, (c[1] + madrid[1]) / 2], [c[0], MAPA.y + alto(c[2]), c[1]], c[2]]; });
    const sC = segmentos(cos);
    const tc = t => t === 3 ? K.AMBAR : t === 2 ? K.CIAN : K.AZUL;
    return componer(n, 307, [
      [.14, nb => { const m = sC.m(nb.r); nb.p(m[0] + nb.g() * .01, m[1], m[2] + nb.g() * .01, K.CIAN, 0, 0, 0); }],
      [.34, nb => { const d = dots[(nb.r() * dots.length) | 0]; nb.p(d[0] + nb.g() * .012, MAPA.y + nb.g() * .006, d[1] + nb.g() * .012, nb.r() < .07 ? K.AZUL : K.TENUE, 0, 0, 0); }],
      [.12, nb => { const c = ciud[(nb.r() * ciud.length) | 0]; const h = nb.r() * alto(c[2]); nb.p(c[0] + nb.g() * .018, MAPA.y + h, c[1] + nb.g() * .018, c[2] === 3 ? K.CALIDO : tc(c[2]), c[2], 1, h / alto(c[2])); }],
      [.07, nb => { const c = ciud[(nb.r() * ciud.length) | 0]; const k = (nb.r() * 3) | 0; const rr = [.14, .26, .4][k] * (c[2] === 3 ? 1.4 : 1); const a = nb.r() * TAU; nb.p(c[0] + Math.cos(a) * rr, MAPA.y + .01, c[1] + Math.sin(a) * rr, tc(c[2]), c[2], 1, a / TAU); }],
      [.04, nb => { const c = ciud[(nb.r() * ciud.length) | 0]; const v = bolaG(nb, .05); nb.p(c[0] + v[0], MAPA.y + alto(c[2]) + v[1], c[1] + v[2], K.CALIDO, c[2], 0, 0); }],
      [.22, nb => { const a = arcos[(nb.r() * arcos.length) | 0]; const t = nb.r(); const p = bezier(a[0], a[1], a[2], t); nb.p(p[0], p[1], p[2], tc(a[3]), a[3], 1, t); }],
      [.07, nb => { const v = cascara(nb, 9 + nb.r() * 5); nb.p(v[0], v[1], v[2], K.TENUE, 0, 0, 0); }]
    ]);
  };

  // ───────────────────────── orden coherente y permutación común ─────────────────────────
  const cachePerm = {};
  function permutacion(NN) {
    if (cachePerm[NN]) return cachePerm[NN];
    const r = semilla(424242), p = new Uint32Array(NN);
    for (let i = 0; i < NN; i++) p[i] = i;
    for (let i = NN - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; }
    cachePerm[NN] = p; return p;
  }
  function ordenar(d, NN) {
    const keys = new Float64Array(NN);
    for (let i = 0; i < NN; i++) {
      const y = d[i * 4 + 1], x = d[i * 4];
      const k = Math.max(0, Math.min(99.99, y + 50 + x * .0007));
      keys[i] = Math.floor(k * 1e6) * 262144 + i;
    }
    keys.sort();
    const p = permutacion(NN), out = new Float32Array(NN * 4);
    for (let i = 0; i < NN; i++) {
      const src = keys[p[i]] % 262144;
      out[i * 4] = d[src * 4]; out[i * 4 + 1] = d[src * 4 + 1]; out[i * 4 + 2] = d[src * 4 + 2]; out[i * 4 + 3] = d[src * 4 + 3];
    }
    return out;
  }

  global.Formas = {
    nombres: ['caos', 'nucleo', 'flujo', 'capas', 'obra', 'neuronas', 'ciudad', 'industria', 'red', 'territorio', 'orbitas', 'texto'],
    ciudades() { return CIUDADES.map(c => { const p = geo(c[1], c[2]); return { n: c[0], t: c[3], p: [p[0], MAPA.y + (c[3] === 3 ? 1.9 : c[3] === 2 ? 1.15 : .65) + .12, p[1]] }; }); },
    crear(nombre, N) { const NN = N * N; return ordenar(F[nombre](NN), NN); },
    rangos(N) { const NN = N * N, p = permutacion(NN), o = new Float32Array(NN); for (let i = 0; i < NN; i++) o[i] = p[i] / NN; return o; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
