/* CUEVA · versión móvil
   Solo actúa en pantallas estrechas (≤760 px). En escritorio no cambia nada.
   Cada sección es una ventana al mundo (arriba) y una hoja de contenido (debajo):
   la materia se coloca en el escenario y nada del mundo se pinta sobre la hoja. */
(function (global) {
  'use strict';
  const doc = document, html = doc.documentElement;
  const mq = global.matchMedia('(max-width: 760px)');
  const $ = (s, c) => (c || doc).querySelector(s);
  const $$ = (s, c) => Array.from((c || doc).querySelectorAll(s));
  const activo = () => mq.matches;

  // tamaño del escenario de una sección (su relleno superior en móvil)
  function escenaDe(sec) {
    if (!sec) return innerHeight * .44;
    if (sec.id === 'manifiesto') { const f = $('.fijo', sec); return f ? parseFloat(getComputedStyle(f).paddingTop) || innerHeight * .4 : innerHeight * .4; }
    return parseFloat(getComputedStyle(sec).paddingTop) || innerHeight * .44;
  }
  function barra() { const b = $('.barra'); return b ? b.getBoundingClientRect().height : 64; }

  // centro vertical de la materia: en medio del hueco entre la barra y el final del escenario
  let ultimo = '';
  function aplicar() {
    const on = activo();
    if (html.classList.contains('es-movil') !== on) html.classList.toggle('es-movil', on);
    if (!global.Motor || !Motor.listo) return;
    const libre = on && !html.classList.contains('explorando') && !html.classList.contains('en-portal');   // el modo cine recorre la página: mantiene el escenario
    const sec = doc.getElementById(html.dataset.seccion || 'inicio');
    const esc = escenaDe(sec), b = barra();
    const cy = (b + esc) / 2 + 4;
    const y = Math.max(.2, Math.min(.75, 1 - 2 * cy / innerHeight));
    // si el escenario es bajo (pantallas cortas), la materia se aleja para caber también de alto
    const k = Math.max(.8, Math.min(1.5, .31 / Math.max(.15, (esc - b) / innerHeight)));
    const clave = libre + '|' + y.toFixed(3) + '|' + k.toFixed(3);
    if (clave === ultimo) return; ultimo = clave;
    Motor.escenario(libre, y, k);
  }

  // hojas de contenido visibles: el mundo (puntos, ciudades) no se dibuja encima
  function hojas() {
    if (!activo() || html.classList.contains('explorando')) return [];
    const out = [], W = innerWidth, H = innerHeight;
    $$('main > section').forEach(s => {
      const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) return;
      if (s.id === 'manifiesto') return;
      if (s.id === 'servicios') {
        const c = $('.srv-col', s); if (c) { const q = c.getBoundingClientRect(); out.push({ left: 0, right: W, top: q.top - 20, bottom: q.bottom + 30 }); }
        const f = $('#srv-movil .ficha', s); if (f) { const q = f.getBoundingClientRect(); out.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom }); }
        return;
      }
      out.push({ left: 0, right: W, top: r.top + escenaDe(s) - 34, bottom: r.bottom });
    });
    const pie = $('.pie'); if (pie) { const q = pie.getBoundingClientRect(); if (q.top < H) out.push({ left: 0, right: W, top: q.top, bottom: q.bottom }); }
    return out;
  }

  // al elegir un servicio, la ventana del mundo se coloca arriba para ver cómo se reordena
  function verServicio() {
    if (!activo()) return;
    const v = $('#srv-movil'); if (!v) return;
    setTimeout(() => {
      const r = v.getBoundingClientRect();
      if (r.top > innerHeight * .15 || r.top < -40) global.CuevaSitio ? CuevaSitio.ir('srv-movil') : global.scrollTo({ top: r.top + scrollY, behavior: 'smooth' });
    }, 60);
  }
  doc.addEventListener('click', e => {
    if (!activo()) return;
    const b = e.target.closest('#srv-lista button'); if (b) verServicio();
  });

  function iniciar() {
    aplicar();
    new MutationObserver(aplicar).observe(html, { attributes: true, attributeFilter: ['class', 'data-seccion'] });
    addEventListener('resize', aplicar);
    if (mq.addEventListener) mq.addEventListener('change', aplicar); else mq.addListener(aplicar);
    // el motor arranca después de la portada: reintenta hasta que esté listo
    let n = 0; (function esperar() { if (global.Motor && Motor.listo) { ultimo = ''; aplicar(); } else if (++n < 600) setTimeout(esperar, 200); })();
  }
  html.classList.toggle('es-movil', activo());
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  global.CuevaMovil = { get activo() { return activo(); }, hojas, aplicar };
})(window);
