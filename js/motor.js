/* CUEVA · Motor de materia
   Simulación GPGPU de partículas (WebGL2) con muelles, ruido rotacional (curl),
   campo de fuerza del ratón, ondas de choque, bloom HDR y composición cinematográfica.
   Sin dependencias. Funciona abriendo index.html con doble clic. */
(function (global) {
  'use strict';

  const QUAD = `#version 300 es
const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));
out vec2 vUv;
void main(){vec2 p=P[gl_VertexID];vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

  const RUIDO = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
 const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
 i=mod289(i);
 vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
 vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
 return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
vec3 sv3(vec3 x){return vec3(snoise(x),snoise(vec3(x.y-19.1,x.z+33.4,x.x+47.2)),snoise(vec3(x.z+74.2,x.x-124.5,x.y+99.4)));}
vec3 curl(vec3 p){
 const float e=.12;vec3 dx=vec3(e,0.,0.),dy=vec3(0.,e,0.),dz=vec3(0.,0.,e);
 vec3 x0=sv3(p-dx),x1=sv3(p+dx),y0=sv3(p-dy),y1=sv3(p+dy),z0=sv3(p-dz),z1=sv3(p+dz);
 vec3 c=vec3(y1.z-y0.z-z1.y+z0.y,z1.x-z0.x-x1.z+x0.z,x1.y-x0.y-y1.x+y0.x);
 return c/(length(c)+1e-4);
}`;

  const SIM = `#version 300 es
precision highp float;
uniform sampler2D uPos,uVel,uA,uB;
uniform float uT,uDt,uProg,uRuido,uMuelle,uRaton,uOnda,uOndaT,uLibre,uRafaga;
uniform vec3 uRatonP,uOndaP,uRatonV;
layout(location=0) out vec4 oP;
layout(location=1) out vec4 oV;
${RUIDO}
void main(){
 ivec2 c=ivec2(gl_FragCoord.xy);
 vec4 P=texelFetch(uPos,c,0),V=texelFetch(uVel,c,0);
 vec4 A=texelFetch(uA,c,0),B=texelFetch(uB,c,0);
 float seed=P.w,rank=V.w;
 float inicio=rank*.62+seed*.22;
 float rel=step(inicio,uProg);
 vec3 tgt=mix(A.xyz,B.xyz,rel);
 float desde=max(uProg-inicio,0.);
 float rafaga=rel*exp(-desde*7.)*uRafaga;
 vec3 acc=(tgt-P.xyz)*uMuelle*(1.-uLibre*.92);
 float amp=uRuido+rafaga*7.+uLibre*2.4;
 acc+=curl(P.xyz*.3+vec3(0.,uT*.06,uT*.02))*amp;
 vec3 d=P.xyz-uRatonP;float r2=dot(d,d);
 float f=uRaton*exp(-r2*.9);
 acc+=(d/(sqrt(r2)+.05))*f*16.;
 acc+=uRatonV*f*1.6;
 vec3 dw=P.xyz-uOndaP;float rw=length(dw);float fr=uOndaT*7.5;
 float banda=exp(-pow((rw-fr)*1.9,2.))*uOnda*exp(-uOndaT*1.1);
 acc+=(dw/(rw+.001))*banda*46.;
 vec3 v=V.xyz+acc*uDt;
 v*=exp(-uDt*(4.4-uLibre*3.2));
 float sp=length(v);if(sp>16.)v*=16./sp;
 oV=vec4(v,rank);
 oP=vec4(P.xyz+v*uDt,seed);
}`;

  const PTS_V = `#version 300 es
precision highp float;
uniform sampler2D uPos,uVel,uA,uB;
uniform mat4 uPV;
uniform float uProg,uT,uTam,uEsc,uInt,uHi,uHiG,uFoco,uDof,uRatonF,uClaro;
uniform vec3 uRatonP;
uniform int uN;
out vec3 vC;out float vA;
const vec3 PAL[8]=vec3[8](vec3(.93,.95,1.),vec3(.337,.863,.902),vec3(0.,.831,.667),vec3(.055,.647,.914),vec3(1.,.42,.29),vec3(.96,.62,.043),vec3(.45,.55,.7),vec3(1.,.8,.58));
const float BRI[8]=float[8](1.,1.15,1.15,1.25,1.5,1.35,.32,1.9);
void main(){
 int id=gl_VertexID;ivec2 c=ivec2(id%uN,id/uN);
 vec4 P=texelFetch(uPos,c,0),V=texelFetch(uVel,c,0),A=texelFetch(uA,c,0),B=texelFetch(uB,c,0);
 float inicio=V.w*.62+P.w*.22;float rel=step(inicio,uProg);
 float w=mix(A.w,B.w,rel);
 float n=floor(w);float u=fract(w);float fl=step(63.5,n);n-=fl*64.;
 float g=floor(n/8.+.001);int k=int(n-g*8.+.5);
 vec3 col=pow(PAL[k],vec3(2.2));float bri=BRI[k];
 if(k==6)bri*=mix(1.,.38,uClaro);
 if(fl>.5){float ph=fract(u*3.-uT*.42+P.w*5.);bri*=.28+4.2*smoothstep(.86,1.,ph);}
 if(uHiG>.5){bri*=abs(g-uHiG)<.5?mix(1.,2.6,uHi):mix(1.,.55,uHi);}
 float sp=length(V.xyz);
 col=mix(col,vec3(1.,.42,.2),clamp(sp*.045,0.,.55));bri*=1.+sp*.06;
 vec3 dr=P.xyz-uRatonP;float luz=uRatonF*exp(-dot(dr,dr)*1.1);
 col=mix(col,vec3(.75,.95,1.),luz*.5);bri*=1.+luz*2.4;
 gl_Position=uPV*vec4(P.xyz,1.);
 float dist=max(gl_Position.w,.1);
 float s=(.55+P.w*.95)*(k==6?.75:1.);
 float base=clamp(uTam*s*uEsc*(10./dist),1.,22.*uEsc);
 float coc=min(abs(dist-uFoco)*uDof,1.);
 float tam=min(base+coc*2.6*uEsc*(1.-.55*uClaro),base*mix(2.6,1.7,uClaro));
 gl_PointSize=tam;
 vC=col*bri*uInt*(base*base)/(tam*tam)*(1.+coc*.5);
 vA=smoothstep(40.,7.,dist)*smoothstep(.2,1.8,dist);
}`;

  const DESVANECER = `#version 300 es
precision highp float;
out vec4 o;void main(){o=vec4(0.);}`;

  const PTS_F = `#version 300 es
precision highp float;
in vec3 vC;in float vA;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=exp(-d*3.2)*vA;o=vec4(vC*a,1.);}`;

  const BRILLO = `#version 300 es
precision highp float;
uniform sampler2D uT;uniform vec2 uPx;uniform float uUmbral;
in vec2 vUv;out vec4 o;
void main(){
 vec3 c=texture(uT,vUv+uPx*vec2(-.5,-.5)).rgb+texture(uT,vUv+uPx*vec2(.5,-.5)).rgb+texture(uT,vUv+uPx*vec2(-.5,.5)).rgb+texture(uT,vUv+uPx*vec2(.5,.5)).rgb;
 c*=.25;float l=dot(c,vec3(.2126,.7152,.0722));
 o=vec4(c*smoothstep(uUmbral,uUmbral+.6,l),1.);
}`;

  const DESENFOQUE = `#version 300 es
precision highp float;
uniform sampler2D uT;uniform vec2 uDir;
in vec2 vUv;out vec4 o;
void main(){
 vec3 c=texture(uT,vUv).rgb*.227027;
 c+=(texture(uT,vUv+uDir*1.3846).rgb+texture(uT,vUv-uDir*1.3846).rgb)*.3162162;
 c+=(texture(uT,vUv+uDir*3.2308).rgb+texture(uT,vUv-uDir*3.2308).rgb)*.0702703;
 o=vec4(c,1.);
}`;

  const COPIA = `#version 300 es
precision highp float;
uniform sampler2D uT;uniform vec2 uPx;
in vec2 vUv;out vec4 o;
void main(){vec3 c=texture(uT,vUv+uPx*vec2(-.5,-.5)).rgb+texture(uT,vUv+uPx*vec2(.5,-.5)).rgb+texture(uT,vUv+uPx*vec2(-.5,.5)).rgb+texture(uT,vUv+uPx*vec2(.5,.5)).rgb;o=vec4(c*.25,1.);}`;

  const COMPOSICION = `#version 300 es
precision highp float;
uniform sampler2D uEsc,uB1,uB2;uniform float uT,uBloom,uExpo,uAber,uClaro;uniform vec2 uRes;uniform vec3 uFondo;
in vec2 vUv;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 cc=vUv-.5;float r2=dot(cc,cc);
 float ab=uAber*r2;
 vec3 c;c.r=texture(uEsc,vUv+cc*ab).r;c.g=texture(uEsc,vUv).g;c.b=texture(uEsc,vUv-cc*ab).b;
 vec3 b=texture(uB1,vUv).rgb*.9+texture(uB2,vUv).rgb*1.25;
 c+=b*uBloom;
 c=aces(c*uExpo);
 c*=1.-r2*1.15;
 c=pow(c,vec3(1./2.2));
 // temas: fondo oscuro (la luz se suma al fondo) o claro (la luz se convierte en tinta sobre papel)
 float l=dot(c,vec3(.2126,.7152,.0722));
 float halo=1.-smoothstep(0.,.62,length(cc*vec2(1.,1.3)));
 vec3 fo=uFondo*(1.-r2*.9)+uFondo*.10*halo;
 vec3 oscuro=c+fo*(1.-l);
 vec3 tinta=clamp(1.-l*1.08+(c-l)*1.05,0.,1.);
 vec3 claro=(uFondo*(1.-r2*.16)+vec3(.012)*halo)*tinta;
 c=mix(oscuro,claro,uClaro);
 float g=fract(sin(dot(vUv*uRes+fract(uT)*61.7,vec2(12.9898,78.233)))*43758.5453);
 c+=(g-.5)*mix(.022,.007,uClaro);
 o=vec4(c,1.);
}`;

  // ───────────────────────── utilidades de GL ─────────────────────────
  let gl = null;
  function compilar(tipo, src) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const e = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('Shader: ' + e);
    }
    return s;
  }
  function programa(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compilar(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    const u = {};
    return {
      p,
      u(n) { if (!(n in u)) u[n] = gl.getUniformLocation(p, n); return u[n]; }
    };
  }
  function textura(w, h, interno, formato, tipo, datos, filtro) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, datos || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro || gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro || gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function fbo(texs) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const bufs = [];
    texs.forEach((t, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      bufs.push(gl.COLOR_ATTACHMENT0 + i);
    });
    gl.drawBuffers(bufs);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? f : null;
  }

  // ───────────────────────── matemáticas de cámara ─────────────────────────
  function perspectiva(fov, asp, cerca, lejos, sx, sy) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (cerca - lejos);
    return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (lejos + cerca) * nf, -1, 0, 0, 2 * lejos * cerca * nf, 0]);
  }
  function mirar(e, c, up) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return {
      m: new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]),
      d: [xx, xy, xz], a: [yx, yy, yz], f: [-zx, -zy, -zz]
    };
  }
  function mult(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    }
    return o;
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  // ───────────────────────── estado ─────────────────────────
  const CAMARAS = {
    caos: { dist: 20, elev: .2, rot: .02, fov: 36, y: 0 },
    nucleo: { dist: 18.5, elev: .1, osc: .55, oscV: .13, fov: 34, y: 0, lado: 1.25 },
    flujo: { dist: 16, elev: .62, rot: .045, fov: 36, y: 0 },
    capas: { dist: 17.5, elev: .32, rot: .07, fov: 34, y: .2, brillo: 1.25 },
    obra: { dist: 18.5, elev: .4, rot: .04, fov: 34, y: .6, mov: 1.95 },
    neuronas: { dist: 16.5, elev: .3, rot: .05, fov: 34, y: 0 },
    ciudad: { dist: 18, elev: .42, rot: .04, fov: 34, y: .1, brillo: 1.5, mov: 2.25 },
    industria: { dist: 20, elev: .5, rot: .035, fov: 34, y: 0, brillo: 1.3, mov: 2.05 },
    red: { dist: 17.5, elev: .46, rot: .035, fov: 34, y: .4 },
    territorio: { dist: 19, elev: .8, osc: .1, oscV: .09, fov: 34, y: -.8, brillo: 1.35, lado: .95, fijo: 1, mov: 1.5 },
    orbitas: { dist: 17, elev: .34, rot: .04, fov: 36, y: 0 },
    texto: { dist: 14.5, elev: .04, osc: .22, oscV: .2, fov: 34, y: 0 }
  };
  const CLAVES = ['dist', 'elev', 'rot', 'fov', 'y', 'osc', 'oscV', 'lado', 'brillo', 'fijo', 'mov'];
  const DEF = { rot: 0, osc: 0, oscV: .15, lado: 1, brillo: 1, fijo: 0, mov: 1.8 };
  const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function mezclaCam(a, b, t) {
    const o = {};
    for (const k of CLAVES) { const va = a[k] != null ? a[k] : DEF[k] || 0, vb = b[k] != null ? b[k] : DEF[k] || 0; o[k] = lerp(va, vb, t); }
    return o;
  }

  const E = {
    listo: false, canvas: null, N: 0, NN: 0, dibujar: 0,
    sim: [], i: 0, formas: {}, A: 'caos', B: 'caos', prog: 1, progObj: 1, dur: 2.6, modo: 'tiempo',
    t: 0, ultimo: 0, raf: 0, pausa: false,
    cam: { dist: 20, elev: .2, y: 0, fov: 36, yaw: 0, oscAmp: 0, lm: 1, br: 1 }, camObj: CAMARAS.caos,
    lado: 0, ladoObj: 0, int: 1, intObj: 1, hi: 0, hiObj: 0, hiG: 0, scroll: 0, scrollObj: 0,
    raton: { x: 0, y: 0, sx: 0, sy: 0, activo: 0, fuerza: 0, p: [0, 0, 0], prev: [0, 0, 0], v: [0, 0, 0] },
    orb: { yaw: 0, pitch: 0, vy: 0, vp: 0, arr: false },
    onda: { t: 9, p: [0, 0, 0], a: 0 }, libre: 0, rafaga: 1, ruido: .2,
    act: 0, progPrev: 1, estela: .45, foco: 18,
    w: 0, h: 0, dpr: 1, escala: 1, fps: 60, fpsAcc: 0, fpsN: 0, ajuste: 0, reducido: false,
    PV: null, esc: null, b: null, prog_: {}, limpiar: true,
    escena: 0, escenaObj: 0, escenaY: .48, escenaK: 1, claro: 1, claroObj: 1, fondo: [.961, .965, .973], fondoObj: [.961, .965, .973], zoom: 1, zoomObj: 1, explorar: false
  };

  function crearDestinos() {
    const dpr = E.dpr * E.escala;
    E.w = Math.max(2, Math.floor(innerWidth * dpr));
    E.h = Math.max(2, Math.floor(innerHeight * dpr));
    E.canvas.width = E.w; E.canvas.height = E.h;
    const fmt = E.hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    const mk = (w, h) => { const t = textura(w, h, fmt[0], fmt[1], fmt[2], null, gl.LINEAR); return { t, f: fbo([t]), w, h }; };
    if (E.esc) [E.esc, ...E.b].forEach(o => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); });
    E.esc = mk(E.w, E.h);
    const w2 = Math.max(1, E.w >> 1), h2 = Math.max(1, E.h >> 1), w4 = Math.max(1, E.w >> 2), h4 = Math.max(1, E.h >> 2);
    E.b = [mk(w2, h2), mk(w2, h2), mk(w4, h4), mk(w4, h4)];
    E.limpiar = true;
  }

  function subirForma(nombre) {
    if (E.formas[nombre]) return E.formas[nombre];
    const datos = global.Formas.crear(nombre, E.N);
    const t = textura(E.N, E.N, gl.RGBA32F, gl.RGBA, gl.FLOAT, datos);
    E.formas[nombre] = t;
    return t;
  }

  function iniciar(canvas, opciones) {
    opciones = opciones || {};
    E.canvas = canvas;
    try {
      gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    } catch (e) { gl = null; }
    if (!gl || !global.Formas) return false;
    const f32 = gl.getExtension('EXT_color_buffer_float');
    const f16 = f32 ? null : gl.getExtension('EXT_color_buffer_half_float');
    if (!f32 && !f16) return false;
    E.hdr = true;
    E.reducido = !!opciones.reducido;
    const movil = Math.min(screen.width, screen.height) < 700 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    E.movil = movil;
    E.N = opciones.N || (movil ? 200 : 400);
    E.NN = E.N * E.N;
    E.dibujar = E.NN;
    E.dpr = Math.min(global.devicePixelRatio || 1, movil ? 1.5 : 1.75);
    try {
      E.prog_.sim = programa(QUAD, SIM);
      E.prog_.pts = programa(PTS_V, PTS_F);
      E.prog_.bri = programa(QUAD, BRILLO);
      E.prog_.blur = programa(QUAD, DESENFOQUE);
      E.prog_.copia = programa(QUAD, COPIA);
      E.prog_.comp = programa(QUAD, COMPOSICION);
      E.prog_.fade = programa(QUAD, DESVANECER);
    } catch (e) { console.warn(e); return false; }
    E.vao = gl.createVertexArray();

    const caos = global.Formas.crear('caos', E.N);
    const rango = global.Formas.rangos(E.N);
    const pos = new Float32Array(E.NN * 4), vel = new Float32Array(E.NN * 4);
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < E.NN; i++) {
      pos[i * 4] = caos[i * 4] * 1.6; pos[i * 4 + 1] = caos[i * 4 + 1] * 1.6; pos[i * 4 + 2] = caos[i * 4 + 2] * 1.6;
      pos[i * 4 + 3] = rnd();
      vel[i * 4 + 3] = rango[i];
    }
    const tipoInt = f32 ? gl.RGBA32F : gl.RGBA16F;
    for (let k = 0; k < 2; k++) {
      const p = textura(E.N, E.N, tipoInt, gl.RGBA, gl.FLOAT, pos);
      const v = textura(E.N, E.N, tipoInt, gl.RGBA, gl.FLOAT, vel);
      const f = fbo([p, v]);
      if (!f) return false;
      E.sim.push({ p, v, f });
    }
    E.formas.caos = textura(E.N, E.N, gl.RGBA32F, gl.RGBA, gl.FLOAT, caos);
    crearDestinos();
    if (!E.esc.f) { E.hdr = false; crearDestinos(); }

    addEventListener('resize', () => { clearTimeout(E._rz); E._rz = setTimeout(crearDestinos, 120); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.listo = false; cancelAnimationFrame(E.raf); document.documentElement.classList.add('sin-gl'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) E.ultimo = performance.now(); });

    E.listo = true;
    E.ultimo = performance.now();
    E.raf = requestAnimationFrame(cuadro);
    const pendientes = global.Formas.nombres.filter(n => n !== 'caos');
    const siguiente = () => {
      const n = pendientes.shift();
      if (!n) return;
      subirForma(n);
      if (global.requestIdleCallback) global.requestIdleCallback(siguiente, { timeout: 400 });
      else setTimeout(siguiente, 60);
    };
    setTimeout(siguiente, 30);
    return true;
  }

  // Transición por tiempo (arranque, consola)
  function forma(nombre, ops) {
    if (!E.listo || !CAMARAS[nombre]) return;
    ops = ops || {};
    if (nombre === E.B && E.modo === 'tiempo' && !ops.forzar) return;
    subirForma(nombre);
    E.A = E.prog > .55 ? E.B : E.A;
    E.B = nombre;
    E.prog = 0; E.progObj = 0;
    E.modo = 'tiempo';
    E.dur = ops.dur || (E.reducido ? 1.2 : 2.4);
    E.rafaga = E.reducido ? .15 : (ops.rafaga != null ? ops.rafaga : 1);
    E.camObj = CAMARAS[nombre];
    if (global.CuevaSonido) global.CuevaSonido.transicion();
  }

  // Transición guiada por el desplazamiento: a → b con progreso t (reversible)
  function par(a, b, t) {
    if (!E.listo || !CAMARAS[a] || !CAMARAS[b]) return;
    subirForma(a); subirForma(b);
    t = Math.max(0, Math.min(1, t));
    if (a !== E.A || b !== E.B || E.modo !== 'scroll') {
      E.A = a; E.B = b; E.prog = t;
    }
    E.modo = 'scroll';
    E.progObj = t;
    E.rafaga = E.reducido ? .15 : .9;
  }

  function cuadro(ahora) {
    E.raf = requestAnimationFrame(cuadro);
    if (document.hidden || E.pausa) { E.ultimo = ahora; return; }
    let dt = (ahora - E.ultimo) / 1000; E.ultimo = ahora;
    if (dt <= 0) return;
    const dtReal = dt;
    dt = Math.min(dt, 1 / 30);
    E.t += dt;

    // rendimiento adaptativo
    E.fpsAcc += dtReal; E.fpsN++;
    if (E.fpsAcc > .5) {
      E.fps = E.fpsN / E.fpsAcc; E.fpsAcc = 0; E.fpsN = 0;
      if (E.t > 3) {
        if (E.fps < 36) E.ajuste++; else if (E.fps > 56) E.ajuste = Math.min(0, E.ajuste) - 1; else E.ajuste = 0;
        if (E.ajuste >= 4) {
          E.ajuste = 0;
          if (E.escala > .7) { E.escala -= .15; crearDestinos(); }
          else if (E.dibujar > E.NN * .35) E.dibujar = Math.floor(E.dibujar * .8);
        } else if (E.ajuste <= -8) {
          // recuperación: si sobra rendimiento, se vuelve a la calidad completa
          E.ajuste = 0;
          if (E.dibujar < E.NN) E.dibujar = Math.min(E.NN, Math.floor(E.dibujar * 1.25));
          else if (E.escala < 1) { E.escala = Math.min(1, E.escala + .15); crearDestinos(); }
        }
      }
    }

    // progreso de la transformación
    if (E.modo === 'tiempo') { if (E.prog < 1) E.prog = Math.min(1, E.prog + dt / E.dur); }
    else E.prog = lerp(E.prog, E.progObj, 1 - Math.exp(-dt * 9));
    const dp = Math.abs(E.prog - E.progPrev) / dt; E.progPrev = E.prog;
    E.act = lerp(E.act, Math.min(1, dp * 1.6 + Math.hypot(E.orb.vy, E.orb.vp) * .3), 1 - Math.exp(-dt * 4));
    if (E.modo === 'scroll') E.camObj = mezclaCam(CAMARAS[E.A], CAMARAS[E.B], suave(.1, .9, E.prog));

    const k = 1 - Math.exp(-dt * 2.2);
    const c = E.cam, o = E.camObj;
    c.dist = lerp(c.dist, o.dist, k); c.elev = lerp(c.elev, o.elev, k); c.y = lerp(c.y, o.y, k); c.fov = lerp(c.fov, o.fov, k);
    c.oscAmp = lerp(c.oscAmp, o.osc || 0, k);
    c.lm = lerp(c.lm, o.lado != null ? o.lado : 1, k);
    c.br = lerp(c.br, o.brillo != null ? o.brillo : 1, k);
    c.mv = lerp(c.mv || 1.8, o.mov != null ? o.mov : 1.8, k);
    E.escena = lerp(E.escena, E.escenaObj && !E.explorar ? 1 : 0, 1 - Math.exp(-dtReal * 3.2));
    E.escY = lerp(E.escY == null ? E.escenaY : E.escY, E.escenaY, 1 - Math.exp(-dtReal * 3.2));
    if (!E.reducido) c.yaw += dt * (o.rot || 0);
    // formas con orientación propia (logo, mapa, firma): el giro acumulado vuelve suavemente a la vuelta entera más cercana
    c.fj = lerp(c.fj || 0, o.fijo || 0, k);
    if (o.osc || o.fijo) { const vuelta = Math.round(c.yaw / (Math.PI * 2)) * Math.PI * 2; c.yaw = lerp(c.yaw, vuelta, 1 - Math.exp(-dt * 1.8)); }
    E.lado = lerp(E.lado, E.ladoObj, 1 - Math.exp(-dt * 2.6));
    E.int = lerp(E.int, E.intObj, 1 - Math.exp(-dt * 2.4));
    E.hi = lerp(E.hi, E.hiObj, 1 - Math.exp(-dt * 6));
    if (E.hi < .01 && E.hiObj === 0) E.hiG = 0;
    E.scroll = lerp(E.scroll, E.scrollObj, 1 - Math.exp(-dt * 4));
    const kt = 1 - Math.exp(-Math.min(dtReal, .5) * 4.5);   // en tiempo real: el tema cambia igual a cualquier fps
    E.claro = lerp(E.claro, E.claroObj, kt); for (let i = 0; i < 3; i++) E.fondo[i] = lerp(E.fondo[i], E.fondoObj[i], kt);
    E.zoom = lerp(E.zoom, E.zoomObj, 1 - Math.exp(-dt * 5));
    const r = E.raton;
    r.sx = lerp(r.sx, r.x, 1 - Math.exp(-dt * 3)); r.sy = lerp(r.sy, r.y, 1 - Math.exp(-dt * 3));
    r.fuerza = lerp(r.fuerza, r.activo ? 1 : 0, 1 - Math.exp(-dt * 5));
    E.onda.t += dt;
    E.libre = Math.max(0, E.libre - dt * .5);
    // órbita manual con inercia y retorno suave
    const ob = E.orb;
    if (!ob.arr) {
      ob.yaw += ob.vy * dt; ob.pitch += ob.vp * dt;
      ob.vy *= Math.exp(-dt * 2.5); ob.vp *= Math.exp(-dt * 2.5);
      if (!E.explorar) { ob.yaw *= Math.exp(-dt * .25); ob.pitch *= Math.exp(-dt * .8); }
    }
    ob.pitch = Math.max(E.explorar ? -.9 : -.5, Math.min(E.explorar ? 1.2 : .7, ob.pitch));

    // cámara
    const asp = E.w / E.h;
    const retrato = asp < .9;
    const sx = retrato ? 0 : E.lado * .36 * c.lm * Math.min(1.1, asp / 1.5);
    // móvil: la materia vive en el escenario de arriba y cabe de lado a lado; el texto va en la hoja de debajo
    const es = retrato ? E.escena : 0; E.esF = es;
    const sy = retrato ? lerp(Math.abs(E.ladoObj) > 0 ? .3 : 0, E.escY, es) : 0;
    const osc = c.oscAmp * Math.sin(E.t * (o.oscV || .15));
    const quieto = 1 - .85 * c.fj;   // el mapa no gira con el desplazamiento ni con el ratón
    const yaw = c.yaw + osc + (r.sx * .28 + E.scroll * .55) * quieto + ob.yaw;
    const elev = Math.max(.06, Math.min(1.35, c.elev + r.sy * -.12 + E.scroll * .06 + ob.pitch));
    const dist = c.dist * (retrato ? lerp(1.32, c.mv * Math.max(Math.pow(.46 / asp, .85), E.escenaK), es) : 1) * (1 - E.scroll * .04) * E.zoom;
    const ojo = [Math.sin(yaw) * Math.cos(elev) * dist, c.y + Math.sin(elev) * dist, Math.cos(yaw) * Math.cos(elev) * dist];
    const obj = [0, c.y, 0];
    const vista = mirar(ojo, obj, [0, 1, 0]);
    const fov = c.fov * Math.PI / 180;
    const proy = perspectiva(fov, asp, .1, 80, sx, sy);
    const PV = mult(proy, vista.m);
    E.PV = PV; E.foco = dist;

    const th = Math.tan(fov / 2);
    const nx = (r.x - sx) * th * asp, ny = (r.y - sy) * th;
    const dir = [vista.f[0] + vista.d[0] * nx + vista.a[0] * ny, vista.f[1] + vista.d[1] * nx + vista.a[1] * ny, vista.f[2] + vista.d[2] * nx + vista.a[2] * ny];
    const den = dir[0] * vista.f[0] + dir[1] * vista.f[1] + dir[2] * vista.f[2];
    const tt = ((obj[0] - ojo[0]) * vista.f[0] + (obj[1] - ojo[1]) * vista.f[1] + (obj[2] - ojo[2]) * vista.f[2]) / den;
    const mp = [ojo[0] + dir[0] * tt, ojo[1] + dir[1] * tt, ojo[2] + dir[2] * tt];
    for (let i = 0; i < 3; i++) { r.v[i] = lerp(r.v[i], (mp[i] - r.prev[i]) / dt, .2); r.prev[i] = mp[i]; }
    r.p = mp;

    // ── simulación
    const S = E.sim[E.i], D = E.sim[1 - E.i];
    const ps = E.prog_.sim;
    gl.useProgram(ps.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D.f);
    gl.viewport(0, 0, E.N, E.N);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(E.vao);
    const unir = (prog, nombre, tex, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.u(nombre), u); };
    unir(ps, 'uPos', S.p, 0); unir(ps, 'uVel', S.v, 1); unir(ps, 'uA', E.formas[E.A], 2); unir(ps, 'uB', E.formas[E.B], 3);
    gl.uniform1f(ps.u('uT'), E.t); gl.uniform1f(ps.u('uDt'), dt);
    gl.uniform1f(ps.u('uProg'), E.prog);
    gl.uniform1f(ps.u('uRuido'), E.reducido ? .05 : E.ruido);
    gl.uniform1f(ps.u('uMuelle'), 7.5);
    gl.uniform1f(ps.u('uRafaga'), E.rafaga);
    gl.uniform1f(ps.u('uLibre'), E.libre);
    gl.uniform1f(ps.u('uRaton'), E.reducido ? 0 : r.fuerza);
    gl.uniform3fv(ps.u('uRatonP'), r.p);
    gl.uniform3fv(ps.u('uRatonV'), r.v.map(x => Math.max(-8, Math.min(8, x))));
    gl.uniform1f(ps.u('uOnda'), E.onda.a); gl.uniform1f(ps.u('uOndaT'), E.onda.t); gl.uniform3fv(ps.u('uOndaP'), E.onda.p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    E.i = 1 - E.i;

    // ── escena con estelas de luz (acumulación con caída)
    const pp = E.prog_.pts;
    gl.bindFramebuffer(gl.FRAMEBUFFER, E.esc.f);
    gl.viewport(0, 0, E.w, E.h);
    E.estela = E.reducido ? 0 : lerp(E.estela, .38 + .44 * E.act, 1 - Math.exp(-dt * 5));
    if (E.limpiar) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); E.limpiar = false; }
    else {
      gl.enable(gl.BLEND);
      gl.blendColor(E.estela, E.estela, E.estela, E.estela);
      gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR);
      gl.useProgram(E.prog_.fade.p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pp.p);
    unir(pp, 'uPos', D.p, 0); unir(pp, 'uVel', D.v, 1); unir(pp, 'uA', E.formas[E.A], 2); unir(pp, 'uB', E.formas[E.B], 3);
    gl.uniformMatrix4fv(pp.u('uPV'), false, PV);
    gl.uniform1f(pp.u('uProg'), E.prog); gl.uniform1f(pp.u('uT'), E.t);
    const dens = Math.sqrt(160000 / E.dibujar);
    gl.uniform1f(pp.u('uTam'), 1.55 * Math.min(1.6, Math.sqrt(dens)) * (1 + .3 * (E.esF || 0)));
    gl.uniform1f(pp.u('uEsc'), E.h / 1000);
    gl.uniform1f(pp.u('uInt'), .25 * c.br * E.int * Math.min(2.2, dens) * (1 + (1 - E.h / 1000) * .25) * (1 - E.estela) * (1 + .4 * (E.esF || 0)));
    gl.uniform1f(pp.u('uHi'), E.hi); gl.uniform1f(pp.u('uHiG'), E.hiG);
    gl.uniform1f(pp.u('uFoco'), E.foco); gl.uniform1f(pp.u('uDof'), E.reducido || E.movil ? .03 : .055); gl.uniform1f(pp.u('uClaro'), E.claro);
    gl.uniform3fv(pp.u('uRatonP'), r.p); gl.uniform1f(pp.u('uRatonF'), E.reducido ? 0 : r.fuerza);
    gl.uniform1i(pp.u('uN'), E.N);
    gl.drawArrays(gl.POINTS, 0, E.dibujar);
    gl.disable(gl.BLEND);

    // ── bloom
    const pase = (prog, destino, fuente, set) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, destino ? destino.f : null);
      gl.viewport(0, 0, destino ? destino.w : E.w, destino ? destino.h : E.h);
      gl.useProgram(prog.p);
      unir(prog, 'uT', fuente.t, 0);
      if (set) set(prog);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const [b0, b1, b2, b3] = E.b;
    pase(E.prog_.bri, b0, E.esc, p => { gl.uniform2f(p.u('uPx'), 1 / E.w, 1 / E.h); gl.uniform1f(p.u('uUmbral'), .32); });
    pase(E.prog_.blur, b1, b0, p => gl.uniform2f(p.u('uDir'), 1 / b0.w, 0));
    pase(E.prog_.blur, b0, b1, p => gl.uniform2f(p.u('uDir'), 0, 1 / b0.h));
    pase(E.prog_.copia, b2, b0, p => gl.uniform2f(p.u('uPx'), 1 / b0.w, 1 / b0.h));
    pase(E.prog_.blur, b3, b2, p => gl.uniform2f(p.u('uDir'), 1.6 / b2.w, 0));
    pase(E.prog_.blur, b2, b3, p => gl.uniform2f(p.u('uDir'), 0, 1.6 / b2.h));

    // ── composición
    const pc = E.prog_.comp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, E.w, E.h);
    gl.useProgram(pc.p);
    unir(pc, 'uEsc', E.esc.t, 0); unir(pc, 'uB1', b0.t, 1); unir(pc, 'uB2', b2.t, 2);
    gl.uniform1f(pc.u('uT'), E.t); gl.uniform1f(pc.u('uBloom'), .9 - .5 * E.claro); gl.uniform1f(pc.u('uExpo'), 1.05 + .1 * E.claro);
    gl.uniform1f(pc.u('uAber'), (.012 + E.act * .02) * (1 - .7 * E.claro)); gl.uniform2f(pc.u('uRes'), E.w, E.h);
    gl.uniform1f(pc.u('uClaro'), E.claro); gl.uniform3fv(pc.u('uFondo'), E.fondo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function peso(nombre) {
    if (!E.listo) return 0;
    if (E.A === E.B) return E.B === nombre ? 1 : 0;
    let w = 0;
    if (E.B === nombre) w += suave(.6, .95, E.prog);
    if (E.A === nombre) w += 1 - suave(.05, .4, E.prog);
    return Math.min(1, w);
  }

  global.Motor = {
    iniciar,
    forma,
    par,
    peso,
    get listo() { return E.listo; },
    lado(v) { E.ladoObj = v; },
    escenario(v, y, k) { E.escenaObj = v ? 1 : 0; if (y != null) E.escenaY = y; if (k != null) E.escenaK = k; },
    intensidad(v) { E.intObj = v; },
    resaltar(g) { if (g) { E.hiG = g; E.hiObj = 1; } else E.hiObj = 0; },
    scroll(p) { E.scrollObj = p; },
    raton(x, y, activo) { E.raton.x = x; E.raton.y = y; E.raton.activo = activo ? 1 : 0; },
    onda(fuerza) { E.onda.t = 0; E.onda.a = fuerza || 1; E.onda.p = E.raton.p.slice(); },
    liberar(s) { E.libre = Math.min(1.4, s || 1); },
    orbitar(dx, dy, dt) {
      const o = E.orb; o.arr = true;
      o.yaw += dx * .0055; o.pitch += dy * .0035;
      if (dt > 0) { o.vy = lerp(o.vy, dx * .0055 / dt, .5); o.vp = lerp(o.vp, dy * .0035 / dt, .5); }
    },
    soltar() { E.orb.arr = false; },
    // Proyecta un punto del mundo a píxeles CSS de la ventana
    proyectar(p) {
      if (!E.PV) return null;
      const m = E.PV, x = p[0], y = p[1], z = p[2];
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= .1) return null;
      return [(cx / cw * .5 + .5) * innerWidth, (1 - (cy / cw * .5 + .5)) * innerHeight, cw];
    },
    pausar(v) { E.pausa = !!v; },
    // tema: 0 noche, 1 grafito, 2 niebla (transición suave dentro de la composición)
    tema(n, inmediato) {
      const F = [[.0196, .0275, .0392], [.110, .137, .172], [.961, .965, .973]];
      E.fondoObj = (F[n] || F[2]).slice(); E.claroObj = n === 2 ? 1 : 0; E.limpiar = true;
      if (inmediato) { E.fondo = E.fondoObj.slice(); E.claro = E.claroObj; }
    },
    zoom(z) { E.zoomObj = Math.max(.42, Math.min(1.9, z)); return E.zoomObj; },
    get zoomActual() { return E.zoomObj; },
    explorar(v) { E.explorar = !!v; if (!v) { E.zoomObj = 1; } },
    get orbita() { return { yaw: E.orb.yaw, pitch: E.orb.pitch, yawCam: E.cam.yaw }; },
    reducido(v) { E.reducido = !!v; },
    estado() { return { forma: E.B, desde: E.A, modo: E.modo, fps: Math.round(E.fps), particulas: E.dibujar, total: E.NN, prog: E.prog }; },
    get formas() { return Object.keys(CAMARAS).filter(n => n !== 'caos'); }
  };
})(window);
