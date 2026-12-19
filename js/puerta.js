/* CUEVA · Puerta de acceso
   Portada con código de seis cifras. Es una cortina de privacidad para una versión de presentación:
   el código se comprueba con SHA-256 salado (no aparece en claro), pero cualquier página estática se puede leer
   desde su código fuente. La sesión desbloqueada se recuerda hasta cerrar la pestaña. */
(function (global) {
  'use strict';
  const doc = document, html = doc.documentElement;
  const HUELLA = 'd54ecc1dc79ed32dc7e95a9bcf5c8d3cb81fc6207458f48d8d5db71a3ae07938';
  const SAL = 'cueva|servicios|';
  const CLAVE = 'cueva.puerta.v5';

  // ───── SHA-256 (FIPS 180-4), sin dependencias: funciona también abriendo el archivo con doble clic ─────
  function sha256(texto) {
    const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
    const b = new TextEncoder().encode(texto), l = b.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n);
    m.set(b); m[l] = 0x80; const bits = l * 8; for (let i = 0; i < 4; i++) m[n - 1 - i] = (bits >>> (8 * i)) & 255;
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), W = new Uint32Array(64);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) { const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
      let [a, bb, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    return Array.from(H, x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  let abrir; const promesa = new Promise(res => { abrir = res; });
  global.CuevaPuerta = promesa;
  const puerta = doc.getElementById('puerta');
  let sesion = false; try { sesion = sessionStorage.getItem(CLAVE) === '1'; } catch (e) { }
  if (!puerta || sesion) { html.classList.add('puerta-abierta'); if (puerta) puerta.remove(); abrir(); return; }

  // mientras la portada está delante, el resto de la página no recibe foco ni lectores de pantalla
  const detras = Array.from(doc.body.children).filter(e => e !== puerta && e.tagName !== 'SCRIPT');
  detras.forEach(e => { e.inert = true; });
  promesa.then(() => detras.forEach(e => { e.inert = false; }));

  // ───── campo de tinta: partículas que orbitan el anillo de la marca y se apartan del puntero ─────
  const cv = doc.getElementById('puerta-lienzo'), cx = cv.getContext('2d');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, pts = [], raf = 0, t0 = performance.now(), raton = { x: -1e4, y: -1e4 };
  const COL = ['14,22,32', '14,22,32', '14,22,32', '11,149,163', '0,149,123', '2,119,184', '224,74,40'];
  function medir() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const N = Math.round(Math.min(1400, W * H / 900));
    pts = Array.from({ length: N }, (_, i) => {
      const anillo = i % 3 !== 0;
      return { a: Math.random() * Math.PI * 2, r: anillo ? 1 + (Math.random() - .5) * .05 : .25 + Math.random() * 1.9, v: (.02 + Math.random() * .05) * (Math.random() < .5 ? 1 : -1), z: Math.random(), c: COL[(Math.random() * COL.length) | 0], dx: 0, dy: 0 };
    });
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const t = (ahora - t0) / 1000, R = Math.min(W, H) * .34, ox = W / 2, oy = H * .5;
    cx.clearRect(0, 0, W, H);
    for (const p of pts) {
      if (!reducido) p.a += p.v * .016 * (1.2 - p.z * .5);
      const ruido = Math.sin(p.a * 3 + t * .6 + p.z * 9) * .035;
      let x = ox + Math.cos(p.a) * R * (p.r + ruido), y = oy + Math.sin(p.a) * R * (p.r + ruido) * .92;
      const dx = x - raton.x, dy = y - raton.y, d2 = dx * dx + dy * dy;
      if (d2 < 22000) { const f = (1 - d2 / 22000) * 26; p.dx += dx / Math.sqrt(d2 + 1) * f * .08; p.dy += dy / Math.sqrt(d2 + 1) * f * .08; }
      p.dx *= .92; p.dy *= .92; x += p.dx; y += p.dy;
      const s = .6 + p.z * 1.5;
      cx.fillStyle = 'rgba(' + p.c + ',' + (.18 + p.z * .5).toFixed(2) + ')';
      cx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  medir(); addEventListener('resize', medir);
  addEventListener('pointermove', e => { raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
  raf = requestAnimationFrame(cuadro);

  // ───── código de seis cifras ─────
  const casillas = Array.from(puerta.querySelectorAll('.puerta-codigo input'));
  const msg = doc.getElementById('puerta-msg');
  let fallos = 0, bloqueo = 0;
  const valor = () => casillas.map(c => c.value).join('');
  function pintar() { casillas.forEach(c => c.classList.toggle('lleno', !!c.value)); }
  function comprobar() {
    const v = valor(); if (v.length < casillas.length) return;
    if (Date.now() < bloqueo) { msg.textContent = 'Espera unos segundos e inténtalo de nuevo.'; return; }
    if (sha256(SAL + v) === HUELLA) return entrar();
    fallos++;
    puerta.classList.remove('error'); void puerta.offsetWidth; puerta.classList.add('error');
    msg.textContent = fallos >= 5 ? 'Demasiados intentos. Espera 30 segundos.' : 'Código incorrecto.';
    if (fallos >= 5) { bloqueo = Date.now() + 30000; fallos = 0; }
    setTimeout(() => { casillas.forEach(c => { c.value = ''; }); pintar(); casillas[0].focus(); }, 420);
  }
  function entrar() {
    try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { }
    msg.textContent = 'Bienvenido.';
    casillas.forEach(c => { c.disabled = true; });
    puerta.classList.add('correcto');
    setTimeout(() => { puerta.classList.add('saliendo'); html.classList.add('puerta-abierta'); abrir(); }, 650);
    setTimeout(() => { cancelAnimationFrame(raf); puerta.remove(); }, 2100);
  }
  casillas.forEach((c, i) => {
    c.addEventListener('input', () => {
      c.value = c.value.replace(/\D/g, '').slice(-1); pintar();
      if (c.value && i < casillas.length - 1) casillas[i + 1].focus();
      if (valor().length === casillas.length) comprobar(); else msg.textContent = '';
    });
    c.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !c.value && i > 0) { casillas[i - 1].value = ''; casillas[i - 1].focus(); pintar(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' && i > 0) casillas[i - 1].focus();
      else if (e.key === 'ArrowRight' && i < casillas.length - 1) casillas[i + 1].focus();
      e.stopPropagation();
    });
    c.addEventListener('paste', e => {
      const t = (e.clipboardData || global.clipboardData).getData('text').replace(/\D/g, '').slice(0, casillas.length);
      if (!t) return; e.preventDefault();
      casillas.forEach((x, k) => { x.value = t[k] || ''; }); pintar();
      casillas[Math.min(t.length, casillas.length - 1)].focus(); comprobar();
    });
    c.addEventListener('focus', () => c.select());
  });
  setTimeout(() => casillas[0].focus(), 900);
  puerta.addEventListener('pointerdown', e => { if (!e.target.closest('input')) { const v = casillas.find(c => !c.value) || casillas[casillas.length - 1]; setTimeout(() => v.focus(), 0); } });
})(window);
