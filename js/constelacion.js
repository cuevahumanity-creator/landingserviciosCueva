/* CUEVA · Constelación del ecosistema
   Grafo con física: muelles, repulsión, gravedad al núcleo, arrastre con inercia y paquetes de datos. */
(function (global) {
  'use strict';

  const GRUPOS = {
    nucleo: { n: 'Núcleo', c: '#EEF2F7' },
    materia: { n: 'Materia', c: '#FF6B4A' },
    neuronas: { n: 'Neuronas', c: '#00D4AA' },
    software: { n: 'Software', c: '#0EA5E9' },
    ia: { n: 'Inteligencia', c: '#56DCE6' },
    red: { n: 'Red', c: '#F59E0B' }
  };
  const NODOS = [
    ['os', 'CUEVA OS', 'nucleo', 'Núcleo', 'El núcleo operativo: identidad, eventos, permisos y memoria compartida para todo el ecosistema.'],
    ['g-materia', 'Materia', 'materia', 'Capa', 'Todo lo que se fabrica, se monta y se puede volver a usar.'],
    ['g-neuronas', 'Neuronas', 'neuronas', 'Capa', 'La familia de hardware de campo. Siempre circular, siempre con el núcleo dentro.'],
    ['g-software', 'Software', 'software', 'Capa', 'Aplicaciones y modelos que convierten datos de campo en decisiones.'],
    ['g-ia', 'Inteligencia', 'ia', 'Capa', 'Agentes que proponen y personas que aprueban.'],
    ['g-red', 'Red', 'red', 'Capa', 'Organizaciones que operan sobre el mismo núcleo.'],
    ['edro', 'EDRO', 'materia', 'Sistema constructivo', 'Placas paramétricas industrializadas. Construir con piezas que se montan, se desmontan y vuelven a utilizarse.'],
    ['tags', 'Tags', 'materia', 'Identidad física', 'Etiquetas RFID encapsuladas en plástico reciclado. Cada pieza con nombre propio.'],
    ['robotica', 'Robótica', 'materia', 'Automatización', 'Automontaje, vehículos autónomos y útiles de elevación que leen la obra a través de sus etiquetas.'],
    ['vector', 'Vector', 'neuronas', 'Escala operario', 'La neurona que acompaña a quien trabaja: avisa, guía y pide ayuda.'],
    ['orbita', 'Órbita', 'neuronas', 'Escala espacio', 'La familia crece de la persona al espacio de trabajo.'],
    ['titan', 'Titán', 'neuronas', 'Escala edificio', 'Una neurona capaz de sostener la operación de un edificio completo.'],
    ['atlas', 'Atlas', 'neuronas', 'Escala territorio', 'La escala mayor de la familia: calles, barrios y activos urbanos.'],
    ['gemelo', 'Gemelo', 'software', 'Modelo vivo', 'El modelo que cambia cuando cambia la obra, el edificio o la calle.'],
    ['nexo', 'Nexo', 'software', 'Obra → vivienda', 'Une el proceso de obra con la vida del edificio: del montaje a la entrega y al hogar conectado.'],
    ['hogar', 'CUEVA Hogar', 'software', 'App de habitantes', 'La casa en 3D, avisos, documentos y ayuda inmediata para quien la habita.'],
    ['galaxia', 'Galaxia', 'software', 'Diseño generativo', 'Motor de tipologías y crecimientos: los futuros posibles de cada casa.'],
    ['triat', 'TRIAT', 'ia', 'Diagnóstico', 'Agente que convierte un incidente en un piloto medible.'],
    ['agentes', 'Agentes', 'ia', 'Puerta segura', 'Agentes conectados al núcleo por una puerta controlada. La IA propone; una persona aprueba.'],
    ['nanca', 'NANCA', 'red', 'Nodo de la red', 'Nodo de la red CUEVA.'],
    ['oadac', 'OADAC', 'red', 'Nodo de la red', 'Nodo de la red CUEVA.'],
    ['moolde', 'MOOLDE', 'red', 'Nodo de la red', 'Nodo de la red CUEVA.'],
    ['tu', 'Tu organización', 'red', 'Próximo nodo', '¿Quieres operar sobre el núcleo? Hablemos de consultoría, licencia o franquicia.']
  ];

  function iniciar(lienzo, ficha, lista) {
    const ctx = lienzo.getContext('2d');
    const reducido = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, visible = false, raf = 0, t = 0, ultimo = 0;
    const nodos = NODOS.map((d, i) => ({
      id: d[0], n: d[1], g: d[2], rol: d[3], d: d[4], i,
      hub: d[0].startsWith('g-'), centro: d[0] === 'os', x: 0, y: 0, vx: 0, vy: 0, r: 0, brillo: 0
    }));
    const por = {}; nodos.forEach(n => por[n.id] = n);
    const aristas = [];
    nodos.forEach(n => {
      if (n.hub) aristas.push([por.os, n, 1]);
      else if (!n.centro) aristas.push([por['g-' + n.g], n, 2]);
    });
    [['edro', 'tags'], ['tags', 'vector'], ['gemelo', 'nexo'], ['nexo', 'hogar'], ['triat', 'gemelo'], ['agentes', 'galaxia'], ['vector', 'titan'], ['robotica', 'edro'], ['atlas', 'tu']].forEach(p => aristas.push([por[p[0]], por[p[1]], 3]));
    const paquetes = [];
    let sel = por.os, sobre = null, arrastre = null, px = 0, py = 0;

    function colocar() {
      const R1 = Math.min(W, H) * .24, R2 = Math.min(W, H) * .42, ex = W > H ? 1.25 : .78, ey = W > H ? 1 : 1.45;
      const hubs = nodos.filter(n => n.hub);
      hubs.forEach((h, k) => {
        const a = -Math.PI / 2 + k / hubs.length * Math.PI * 2;
        h.ang = a; h.x = W / 2 + Math.cos(a) * R1 * ex; h.y = H / 2 + Math.sin(a) * R1 * ey;
        const hijos = nodos.filter(n => !n.hub && !n.centro && n.g === h.g);
        hijos.forEach((c, j) => { const b = a + (j - (hijos.length - 1) / 2) * .42; c.x = W / 2 + Math.cos(b) * R2 * ex; c.y = H / 2 + Math.sin(b) * R2 * ey; });
      });
      por.os.x = W / 2; por.os.y = H / 2;
    }
    function medir() {
      const r = lienzo.getBoundingClientRect();
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      const nW = r.width, nH = r.height;
      const primera = !W;
      if (!primera) nodos.forEach(n => { n.x *= nW / W; n.y *= nH / H; });
      W = nW; H = nH;
      lienzo.width = W * dpr; lienzo.height = H * dpr;
      const base = Math.min(W, H);
      nodos.forEach(n => n.r = n.centro ? base * .06 : n.hub ? base * .028 : base * .017);
      if (primera) colocar();
    }

    function fisica(dt) {
      const k = Math.min(W, H);
      const L = { 1: k * .25, 2: k * .17, 3: k * .2 };
      for (const n of nodos) { n.fx = 0; n.fy = 0; }
      for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) {
        const a = nodos[i], b = nodos[j];
        let dx = b.x - a.x, dy = b.y - a.y; let d2 = dx * dx + dy * dy + 1; const d = Math.sqrt(d2);
        const f = Math.min(900, (k * k * 1.1) / d2);
        dx /= d; dy /= d;
        a.fx -= dx * f; a.fy -= dy * f; b.fx += dx * f; b.fy += dy * f;
      }
      for (const [a, b, tipo] of aristas) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) + .01;
        const s = (tipo === 3 ? .6 : 3.2) * (d - L[tipo]);
        a.fx += dx / d * s; a.fy += dy / d * s; b.fx -= dx / d * s; b.fy -= dy / d * s;
      }
      for (const n of nodos) {
        const cx = W / 2 - n.x, cy = H / 2 - n.y;
        const gx = W > H ? 1 : 2.2, gy = W > H ? 1.5 : .7;
        n.fx += cx * (n.centro ? 6 : .12 * gx); n.fy += cy * (n.centro ? 6 : .12 * gy);
        if (n === arrastre) { n.vx = (px - n.x) / Math.max(dt, .001) * .35; n.vy = (py - n.y) / Math.max(dt, .001) * .35; n.x += (px - n.x) * .35; n.y += (py - n.y) * .35; continue; }
        n.vx = (n.vx + n.fx * dt) * Math.exp(-dt * 3.2);
        n.vy = (n.vy + n.fy * dt) * Math.exp(-dt * 3.2);
        if (!reducido) { n.vx += Math.sin(t * .7 + n.i) * 3 * dt; n.vy += Math.cos(t * .6 + n.i * 1.3) * 3 * dt; }
        n.x += n.vx * dt; n.y += n.vy * dt;
        const m = n.r + 6;
        if (n.x < m) { n.x = m; n.vx *= -.5; } if (n.x > W - m) { n.x = W - m; n.vx *= -.5; }
        if (n.y < m) { n.y = m; n.vy *= -.5; } if (n.y > H - m) { n.y = H - m; n.vy *= -.5; }
      }
    }

    function dibujarNodo(n) {
      const c = GRUPOS[n.g].c;
      const foco = n === sel || n === sobre;
      const b = n.brillo;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.shadowColor = c; ctx.shadowBlur = 18 + b * 30;
      if (n.centro) {
        ctx.strokeStyle = '#EEF2F7'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, n.r, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        const s = n.r / 92;
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = '#56DCE6';
        ctx.beginPath(); [[91.56, 74.75], [91.56, 89.25], [79, 96.5], [66.44, 89.25], [66.44, 74.75], [79, 67.5]].forEach((p, i) => { const x = (p[0] - 120) * s, y = (p[1] - 120) * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = '#EEF2F7'; ctx.strokeRect((130 - 120) * s, (72 - 120) * s, 37 * s, 18 * s); ctx.strokeRect((70 - 120) * s, (139 - 120) * s, 27 * s, 27 * s);
        ctx.strokeStyle = '#0EA5E9'; ctx.strokeRect((116 - 120) * s, (168 - 120) * s, 45 * s, 18 * s);
        ctx.fillStyle = '#00D4AA'; ctx.beginPath(); ctx.arc((176 - 120) * s, (177 - 120) * s, 3.7 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 2.4 * s + 1, 0, 7); ctx.fill();
        const pul = (t * .6) % 1;
        ctx.strokeStyle = 'rgba(86,220,230,' + (1 - pul) * .5 + ')'; ctx.beginPath(); ctx.arc(0, 0, n.r * (1 + pul * .8), 0, 7); ctx.stroke();
      } else if (n.g === 'neuronas' && !n.hub) {
        ctx.strokeStyle = c; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, n.r, 0, 7); ctx.stroke();
        ctx.shadowBlur = 0; ctx.lineWidth = 1;
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const x = Math.cos(a) * n.r * .45, y = Math.sin(a) * n.r * .45; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke();
        ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 7); ctx.fill();
      } else if (n.id === 'tu') {
        ctx.setLineDash([3, 4]); ctx.strokeStyle = c; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, n.r * (1 + Math.sin(t * 2) * .08), 0, 7); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = c; ctx.font = '600 ' + Math.round(n.r) + 'px ' + 'system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', 0, 1);
      } else {
        ctx.fillStyle = n.hub ? 'rgba(5,7,10,.9)' : c;
        ctx.strokeStyle = c; ctx.lineWidth = n.hub ? 1.6 : 1;
        ctx.beginPath(); ctx.arc(0, 0, n.hub ? n.r : n.r * .55, 0, 7); ctx.fill(); ctx.stroke();
        if (n.hub) { ctx.shadowBlur = 0; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, n.r * .32, 0, 7); ctx.fill(); }
      }
      if (foco) { ctx.shadowBlur = 0; ctx.strokeStyle = c; ctx.globalAlpha = .6; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, n.r + 7 + Math.sin(t * 4) * 1.5, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.restore();
      // etiqueta
      ctx.save();
      ctx.shadowColor = 'rgba(5,7,10,.95)'; ctx.shadowBlur = 8;
      const fs = n.centro ? 15 : n.hub ? 13 : 12.5;
      ctx.font = (n.hub || n.centro ? '650 ' : '500 ') + fs + 'px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';
      ctx.textBaseline = 'middle';
      const derecha = n.x >= W / 2;
      let lx = n.x + (derecha ? n.r + 10 : -n.r - 10), ly = n.y;
      if (n.centro) { lx = n.x; ly = n.y + n.r + 18; ctx.textAlign = 'center'; } else ctx.textAlign = derecha ? 'left' : 'right';
      if (!n.centro) { const tw = ctx.measureText(n.hub ? n.n.toUpperCase() : n.n).width; if (derecha && lx + tw > W - 6) { lx = n.x - n.r - 10; ctx.textAlign = 'right'; } else if (!derecha && lx - tw < 6) { lx = n.x + n.r + 10; ctx.textAlign = 'left'; } }
      ctx.fillStyle = foco ? '#FFFFFF' : n.hub ? GRUPOS[n.g].c : 'rgba(238,242,247,.86)';
      ctx.fillText(n.hub ? n.n.toUpperCase() : n.n, lx, ly);
      if (!n.hub && !n.centro && foco) { ctx.font = '10.5px "Cascadia Code",Consolas,monospace'; ctx.fillStyle = 'rgba(169,179,194,.9)'; ctx.fillText(n.rol.toUpperCase(), lx, ly + 15); }
      ctx.restore();
    }

    function dibujar() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      ctx.strokeStyle = 'rgba(238,242,247,.05)'; ctx.lineWidth = 1;
      for (const k of [.24, .42]) { ctx.beginPath(); ctx.ellipse(cx, cy, Math.min(W, H) * k * (W > H ? 1.25 : .78), Math.min(W, H) * k * (W > H ? 1 : 1.45), 0, 0, 7); ctx.stroke(); }
      for (const [a, b, tipo] of aristas) {
        const act = sel && (a === sel || b === sel) || sobre && (a === sobre || b === sobre);
        const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        const ca = GRUPOS[a.g].c, cb = GRUPOS[b.g].c;
        const al = tipo === 3 ? (act ? .5 : .1) : (act ? .85 : .3);
        g.addColorStop(0, hexA(ca, al)); g.addColorStop(1, hexA(cb, al));
        ctx.strokeStyle = g; ctx.lineWidth = act ? 1.6 : 1;
        if (tipo === 3) ctx.setLineDash([2, 5]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        const mx = (a.x + b.x) / 2 + (b.y - a.y) * .08, my = (a.y + b.y) / 2 - (b.x - a.x) * .08;
        ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of paquetes) {
        const [a, b] = p.e; const u = p.u, w = 1 - u;
        const mx = (a.x + b.x) / 2 + (b.y - a.y) * .08, my = (a.y + b.y) / 2 - (b.x - a.x) * .08;
        const x = w * w * a.x + 2 * w * u * mx + u * u * b.x, y = w * w * a.y + 2 * w * u * my + u * u * b.y;
        const c = GRUPOS[b.g].c;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 9);
        gr.addColorStop(0, hexA(c, .95)); gr.addColorStop(1, hexA(c, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      nodos.forEach(dibujarNodo);
    }
    function hexA(h, a) { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }

    function cuadro(ahora) {
      raf = visible ? requestAnimationFrame(cuadro) : 0;
      const dt = Math.min(.033, (ahora - (ultimo || ahora)) / 1000 || .016); ultimo = ahora; t += dt;
      fisica(dt);
      if (!reducido && Math.random() < dt * 6) { const e = aristas[(Math.random() * aristas.length) | 0]; paquetes.push({ e: Math.random() < .5 ? e : [e[1], e[0]], u: 0, v: .4 + Math.random() * .5 }); }
      for (let i = paquetes.length - 1; i >= 0; i--) { paquetes[i].u += dt * paquetes[i].v; if (paquetes[i].u >= 1) { paquetes[i].e[1].brillo = 1; paquetes.splice(i, 1); } }
      nodos.forEach(n => n.brillo *= Math.exp(-dt * 3));
      dibujar();
    }

    function nodoEn(x, y) {
      let mejor = null, md = 1e9;
      for (const n of nodos) { const d = Math.hypot(n.x - x, n.y - y); if (d < Math.max(n.r + 10, 22) && d < md) { md = d; mejor = n; } }
      return mejor;
    }
    function elegir(n) {
      sel = n;
      const g = GRUPOS[n.g];
      ficha.style.borderColor = hexA(g.c, .55);
      ficha.innerHTML = '<p class="etiqueta" style="color:' + g.c + '">' + g.n + ' · ' + n.rol + '</p><h3></h3><p></p>';
      ficha.querySelector('h3').textContent = n.n;
      ficha.querySelector('p:last-child').textContent = n.d;
      if (global.CuevaSonido) global.CuevaSonido.tic(880 + n.i * 40);
    }
    function pos(e) { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    lienzo.addEventListener('pointerdown', e => {
      [px, py] = pos(e);
      const n = nodoEn(px, py);
      if (n) { arrastre = n; elegir(n); lienzo.setPointerCapture(e.pointerId); lienzo.classList.add('arrastra'); }
      else { nodos.forEach(m => { const dx = m.x - px, dy = m.y - py, d = Math.hypot(dx, dy) + 1; const f = 5200 / d; m.vx += dx / d * f; m.vy += dy / d * f; }); }
    });
    lienzo.addEventListener('pointermove', e => {
      [px, py] = pos(e);
      if (!arrastre) { const n = nodoEn(px, py); if (n !== sobre) { sobre = n; lienzo.style.cursor = n ? 'pointer' : ''; } }
    });
    const soltar = () => { if (arrastre && arrastre.id === 'tu' && global.CuevaSitio) { /* invitación */ } arrastre = null; lienzo.classList.remove('arrastra'); };
    lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
    lienzo.addEventListener('pointerleave', () => { sobre = null; });
    lienzo.addEventListener('dblclick', e => { const n = nodoEn(...pos(e)); if (n && n.id === 'tu' && global.CuevaSitio) global.CuevaSitio.ir('contacto'); });

    if (lista) {
      const dl = document.createElement('dl');
      NODOS.filter(d => !d[0].startsWith('g-')).forEach(d => {
        const dt = document.createElement('dt'); dt.textContent = d[1] + ' · ' + GRUPOS[d[2]].n;
        const dd = document.createElement('dd'); dd.textContent = d[3] + '. ' + d[4];
        dl.append(dt, dd);
      });
      lista.appendChild(dl);
    }

    medir();
    elegir(por.os);
    addEventListener('resize', () => { medir(); });
    const io = new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !raf) { ultimo = 0; raf = requestAnimationFrame(cuadro); }
    }, { rootMargin: '100px' });
    io.observe(lienzo);
    dibujar();
  }

  global.Constelacion = { iniciar };
})(window);
