/* CUEVA · Cerebro de los agentes: inferencia del transformer en el navegador.
   Réplica exacta (mismas operaciones y orden) del modelo de ia/fuente/entrenar.py.
   Sin dependencias, sin servidor y sin enviar nada: el texto se analiza en la memoria de la página. */
(function (global) {
  'use strict';
  let M = null;

  function b64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function f16(buf) {
    const h = new Uint16Array(buf), o = new Float32Array(h.length);
    for (let i = 0; i < h.length; i++) {
      const x = h[i], s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, m = x & 1023;
      o[i] = e === 0 ? s * m * 5.960464477539063e-8 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * Math.pow(2, e - 15);
    }
    return o;
  }
  function cargar() {
    if (M) return M;
    const P = global.CUEVA_CEREBRO; if (!P) return null;
    const meta = P.meta, t = {};
    for (const k in P.t) t[k] = { f: P.t[k].f, d: f16(b64(P.t[k].d)) };
    M = { meta, t, eq: new Int8Array(b64(P.emb.emb_q)), es: new Float32Array(b64(P.emb.emb_s)) };
    return M;
  }

  // ───────── tokenización (idéntica a Python) ─────────
  function normalizar(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean); }
  function fnv(s) { let h = 2166136261; const u = new TextEncoder().encode(s); for (const b of u) { h ^= b; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function gramas(w, B) { const p = '<' + w + '>', g = ['w:' + w]; for (let i = 0; i < p.length - 2; i++) g.push(p.slice(i, i + 3)); return g.map(x => fnv(x) % B); }

  // ───────── álgebra mínima ─────────
  function lineal(x, W, b, n, m) { // x: [m], W: [n,m], b: [n]
    const y = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = b[i]; const o = i * m; for (let j = 0; j < m; j++) s += W[o + j] * x[j]; y[i] = s; }
    return y;
  }
  function capaNorm(x, g, b) {
    const n = x.length; let mu = 0; for (let i = 0; i < n; i++) mu += x[i]; mu /= n;
    let v = 0; for (let i = 0; i < n; i++) v += (x[i] - mu) * (x[i] - mu); v /= n;
    const r = 1 / Math.sqrt(v + 1e-5), y = new Float32Array(n);
    for (let i = 0; i < n; i++) y[i] = (x[i] - mu) * r * g[i] + b[i];
    return y;
  }
  const gelu = x => .5 * x * (1 + Math.tanh(0.7978845608028654 * (x + .044715 * x * x * x)));
  const softmax = v => { const m = Math.max(...v), e = v.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); };

  function adelante(texto) {
    const m = cargar(); if (!m) return null;
    const { B, D, H, FF, CAPAS, MAXW } = m.meta, T = m.t, dh = D / H;
    const pal = normalizar(texto).slice(0, MAXW);
    const L = pal.length + 1;
    const x = [];
    const cls = T['cls'].d, pos = T['pos'].d;
    x.push(Float32Array.from(cls, (v, i) => v + pos[i]));
    pal.forEach((w, wi) => {
      const gs = gramas(w, B), v = new Float32Array(D);
      for (const g of gs) { const s = m.es[g], o = g * D; for (let i = 0; i < D; i++) v[i] += m.eq[o + i] * s; }
      for (let i = 0; i < D; i++) v[i] = v[i] / gs.length + pos[(wi + 1) * D + i];
      x.push(v);
    });
    for (let c = 0; c < CAPAS; c++) {
      const p = k => T['capas.' + c + '.' + k].d;
      const qkv = x.map(t => lineal(capaNorm(t, p('ln1.weight'), p('ln1.bias')), p('qkv.weight'), p('qkv.bias'), 3 * D, D));
      const y = x.map(() => new Float32Array(D));
      for (let h = 0; h < H; h++) {
        for (let i = 0; i < L; i++) {
          const sc = new Array(L);
          for (let j = 0; j < L; j++) { let s = 0; for (let k = 0; k < dh; k++) s += qkv[i][h * dh + k] * qkv[j][D + h * dh + k]; sc[j] = s / Math.sqrt(dh); }
          const a = softmax(sc);
          for (let j = 0; j < L; j++) for (let k = 0; k < dh; k++) y[i][h * dh + k] += a[j] * qkv[j][2 * D + h * dh + k];
        }
      }
      for (let i = 0; i < L; i++) {
        const o = lineal(y[i], p('o.weight'), p('o.bias'), D, D);
        for (let k = 0; k < D; k++) x[i][k] += o[k];
        const hh = capaNorm(x[i], p('ln2.weight'), p('ln2.bias'));
        const f1 = lineal(hh, p('f1.weight'), p('f1.bias'), FF, D).map(gelu);
        const f2 = lineal(f1, p('f2.weight'), p('f2.bias'), D, FF);
        for (let k = 0; k < D; k++) x[i][k] += f2[k];
      }
    }
    const xf = x.map(t => capaNorm(t, T['lnf.weight'].d, T['lnf.bias'].d));
    const z = new Float32Array(D);
    for (let k = 0; k < D; k++) { let s = 0; for (let i = 0; i < L; i++) s += xf[i][k]; z[k] = .5 * (xf[0][k] + s / L); }
    const sal = {};
    for (const k of ['servicio', 'sector', 'dolores', 'urgencia', 'tema']) {
      const W = T['cab.' + k + '.weight'], b = T['cab.' + k + '.bias'];
      sal[k] = Array.from(lineal(z, W.d, b.d, W.f[0], D));
    }
    return { sal, z, palabras: pal };
  }

  function analizar(texto) {
    const r = adelante(texto); if (!r) return null;
    const meta = M.meta, top = (k, nombres) => { const p = softmax(r.sal[k]); const i = p.indexOf(Math.max(...p)); return { clase: nombres[i], p: p[i], dist: Object.fromEntries(nombres.map((n, j) => [n, p[j]])) }; };
    const dol = r.sal.dolores.map((v, i) => ({ clase: meta.dolores[i], p: 1 / (1 + Math.exp(-v)) })).sort((a, b) => b.p - a.p);
    return {
      servicio: top('servicio', meta.servicios), sector: top('sector', meta.sectores), urgencia: top('urgencia', meta.urgencias), tema: top('tema', meta.temas),
      dolores: dol, z: r.z, palabras: r.palabras.length
    };
  }

  global.Cerebro = { analizar, adelante, get meta() { const m = cargar(); return m && m.meta; }, get listo() { return !!cargar(); } };
})(typeof window !== 'undefined' ? window : globalThis);
