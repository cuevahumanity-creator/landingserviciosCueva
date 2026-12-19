/* CUEVA · Sonido generativo (desactivado por defecto)
   Un dron armónico que respira, ráfagas filtradas en cada transformación de la materia
   y pulsos breves en la interfaz. Todo sintetizado con Web Audio, sin archivos. */
(function (global) {
  'use strict';
  let ctx = null, master = null, filtro = null, activo = false, ruido = null;

  function crear() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);

    filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 520; filtro.Q.value = 6;
    filtro.connect(master);
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = .055; lfoG.gain.value = 260; lfo.connect(lfoG); lfoG.connect(filtro.frequency); lfo.start();

    [[55, 'sawtooth', .05], [82.41, 'sine', .07], [110.2, 'triangle', .035], [164.8, 'sine', .018], [55.4, 'sawtooth', .04]].forEach(([f, t, g]) => {
      const o = ctx.createOscillator(), gg = ctx.createGain();
      o.type = t; o.frequency.value = f; gg.gain.value = g;
      o.connect(gg); gg.connect(filtro); o.start();
    });
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    ruido = buf;
    return true;
  }

  function transicion() {
    if (!activo || !ctx) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = ruido;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
    bp.frequency.setValueAtTime(180, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 1.1); bp.frequency.exponentialRampToValueAtTime(300, t + 2.2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + 2.3);
    s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + 2.4);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(440, t + 1.6);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.05, t + .3); og.gain.exponentialRampToValueAtTime(.001, t + 2);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + 2.1);
  }

  function tic(f) {
    if (!activo || !ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f || 1760;
    g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + .08);
  }

  function onda() {
    if (!activo || !ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + .6);
    g.gain.setValueAtTime(.28, t); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + .75);
  }

  function alternar(v) {
    if (!ctx && !crear()) return false;
    activo = v === undefined ? !activo : !!v;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(activo ? .55 : 0, t + 1.2);
    return activo;
  }

  global.CuevaSonido = { alternar, transicion, tic, onda, get activo() { return activo; } };
})(window);
