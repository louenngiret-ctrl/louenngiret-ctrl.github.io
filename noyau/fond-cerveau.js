// Le fond de « Mon cerveau » : un tableau génératif qui ne revient jamais deux fois au même endroit.
// Six esthétiques tirées de la banque d'images de Louenn (saut dans l'hyperespace, marbrure liquide, bokeh,
// rubans de lumière, tache thermique, spirale cosmique). Toutes les 14 à 26 secondes, une nouvelle esthétique
// arrive en fondu, avec une palette, un centre et une graine tirés au hasard : le mélange n'est jamais le même.
// WebGL nu (pas de three.js ici) et rendu en basse définition, étiré en CSS : quelques dizaines de milliers de
// pixels par image, ce qui tient sur le Samsung A14. Le grain et le flou rendent la basse définition invisible.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uT, uMix, uA, uB;
uniform vec4 uSa, uSb;      // graines : x,y centre ; z palette ; w variante
uniform vec3 uTeinte; uniform float uForce;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for(int i=0;i<5;i++){ v += a*bruit(p); p = m*p; a *= .5; } return v; }
vec3 pal(float t, float s){ vec3 d = vec3(s, s+.33, s+.67) + vec3(0., .1, .2)*sin(s*12.); return .5 + .5*cos(6.2832*(t + d)); }
float etoiles(vec2 uv, float t){ vec2 g = uv*vec2(uRes.x/uRes.y, 1.)*38.; vec2 i = floor(g); float r = h21(i);
  vec2 c = vec2(h21(i+3.1), h21(i+7.7)); float d = length(fract(g)-c);
  return step(.92, r) * smoothstep(.09, 0., d) * (.5+.5*sin(t*2.+r*40.)); }

vec3 mode(float m, vec2 uv, vec4 s, float t){
  vec2 asp = vec2(uRes.x/uRes.y, 1.);
  vec2 c = (s.xy*.5+.25);
  vec2 p = (uv - c)*asp;
  float r = length(p), a = atan(p.y, p.x);
  vec3 col = vec3(0.);
  if (m < .5) {                         // saut dans l'hyperespace
    float n = bruit(vec2(a*(9.+s.w*14.), 0.)) ;
    float rai = bruit(vec2(a*(30.+s.w*40.), r*1.5 - t*1.2));
    float l = pow(rai, 3.) * smoothstep(0., .9, r) * 2.4 + n*.15;
    col = pal(a/6.2832 + r*.3 - t*.05, s.z) * l;
    col += vec3(1., .95, .85) * (.035/(r+.03));
    col += etoiles(uv + p*t*.02, t) * .9;
  } else if (m < 1.5) {                 // marbrure liquide, chrome psychédélique
    vec2 q = p*1.6 + s.xy*9.;
    vec2 w = vec2(fbm(q + t*.05), fbm(q + vec2(5.2, 1.3) - t*.04));
    float f = fbm(q + 3.*w);
    float bandes = .5 + .5*sin(f*(18.+s.w*12.) + t*.6);
    col = pal(f*1.4 + t*.03, s.z) * pow(bandes, 1.6);
    col *= smoothstep(.15, .55, bandes) * 1.3;
    col += etoiles(uv, t)*.7;
  } else if (m < 2.5) {                 // bokeh, pastilles de lumière floues
    col = vec3(.02, .01, .04);
    for (int k = 0; k < 3; k++) {
      float e = 5. + float(k)*4.;
      vec2 g = uv*asp*e + vec2(t*.05*(float(k)+1.), -t*.03) + s.xy*20.;
      vec2 i = floor(g); vec2 f = fract(g) - .5;
      float r0 = h21(i + float(k)); vec2 o = vec2(h21(i+1.3), h21(i+8.1)) - .5;
      float d = length(f - o*.5);
      float taille = .12 + .3*r0;
      float disque = smoothstep(taille, taille*.7, d) * step(.45, r0);
      col += pal(r0 + float(k)*.2 + t*.02, s.z) * disque * (.55 + .4*sin(t + r0*30.));
    }
    col += vec3(1.,.9,.8) * etoiles(uv, t);
  } else if (m < 3.5) {                 // rubans de lumière (aurores, traînées)
    col = vec3(.01, .01, .03) + etoiles(uv, t)*.8;
    for (int k = 0; k < 4; k++) {
      float fk = float(k);
      float y = .5 + (fbm(vec2(uv.x*1.3*asp.x + t*.08 + fk*3.7 + s.x*5., fk)) - .5)*1.3 + (fk-1.5)*.08;
      float d = abs(uv.y - y);
      float glow = .004/(d*d + .0006) * (.4 + .6*bruit(vec2(uv.x*3. - t*.3, fk)));
      vec3 cc = pal(uv.x*.5 + fk*.18 + t*.02, s.z);
      col += cc * glow * .06;
      col += vec3(1.) * smoothstep(.006, 0., d) * .6;
    }
  } else if (m < 4.5) {                 // tache thermique, sarcelle et orange
    float f = fbm(p*1.1 + s.xy*7. + vec2(t*.04, -t*.03));
    f = fbm(p*1.1 + vec2(f*1.8, f) + t*.02);
    vec3 a1 = vec3(.0, .02, .05), a2 = vec3(.1, .55, .6), a3 = vec3(.9, .82, .7), a4 = vec3(.9, .3, .1), a5 = vec3(.25, .02, .02);
    float v = clamp((f - .25)*2.2, 0., 1.);
    col = v < .25 ? mix(a1, a2, v*4.) : v < .5 ? mix(a2, a3, (v-.25)*4.) : v < .75 ? mix(a3, a4, (v-.5)*4.) : mix(a4, a5, (v-.75)*4.);
    col = mix(col, col.zyx, step(.5, s.w));
  } else {                              // spirale cosmique pointilliste
    float tw = a + log(r + .02)*(2.5 + s.w*2.) - t*.15;
    vec2 sp = vec2(cos(tw), sin(tw)) * (2. + r*6.);
    float f = fbm(sp + s.xy*4.);
    col = pal(f*1.6 + r*.6 + t*.02, s.z) * (.35 + f);
    vec2 g = p*asp.yy*28.; vec2 i = floor(g); float pt = h21(i);
    col += pal(pt, s.z + .3) * smoothstep(.32, .1, length(fract(g)-.5)) * step(.6, pt) * .8;
    col *= smoothstep(1.5, .1, r);
    col += etoiles(uv, t)*.6;
  }
  return col;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = mode(uA, uv, uSa, uT);
  if (uMix > .001) c = mix(c, mode(uB, uv, uSb, uT), uMix);
  c = mix(c, c * uTeinte * 1.6, uForce);                 // l'humeur du jour teinte le fond
  vec2 v = uv - .5; c *= 1. - dot(v, v)*1.1;             // vignette
  c += (h21(gl_FragCoord.xy + fract(uT)*100.) - .5) * .06; // grain
  gl_FragColor = vec4(c, 1.);
}`;

const NB = 6;
const alea = () => [Math.random(), Math.random(), Math.random(), Math.random()];

/**
 * Lance le fond dans un <canvas>. Renvoie { arreter(), teinte([r,g,b], force) }.
 * Sous « réduire les animations », une seule image fixe est dessinée.
 */
export function lancerFond(canvas, { calme = false, leger = false } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) { canvas.classList.add('sans-webgl'); return { arreter() {}, teinte() {} }; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uT', 'uMix', 'uA', 'uB', 'uSa', 'uSb', 'uTeinte', 'uForce'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

  // Basse définition voulue : le canvas est étiré par le CSS, avec un léger flou.
  const echelle = leger ? 0.3 : 0.45;
  function taille() {
    const w = Math.max(64, Math.round(canvas.clientWidth * echelle)), h = Math.max(64, Math.round(canvas.clientHeight * echelle));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }

  // L'état : l'esthétique en cours (A) et celle qui arrive (B).
  let A = Math.floor(Math.random() * NB), sa = alea(), B = A, sb = sa;
  let debut = performance.now(), duree = 14000 + Math.random() * 12000, fondu = 0;
  const T0 = Math.random() * 1000; // le temps de départ est tiré au hasard : jamais la même image
  let teinte = [1, 1, 1], force = 0, raf = 0, vivant = true, derniere = 0;

  function image(now) {
    if (!vivant) return;
    raf = requestAnimationFrame(image);
    if (!canvas.isConnected) { arreter(); return; } // la page a été quittée : on rend la carte graphique
    if (leger && now - derniere < 33) return; // 30 images par seconde sur téléphone
    derniere = now;
    if (document.hidden) return;
    taille();
    const ecoule = now - debut;
    if (ecoule > duree) {
      // le fondu commence : on tire la suivante (jamais la même esthétique deux fois de suite)
      if (fondu === 0) { B = (A + 1 + Math.floor(Math.random() * (NB - 1))) % NB; sb = alea(); }
      fondu = Math.min(1, (ecoule - duree) / 4500);
      if (fondu >= 1) { A = B; sa = sb; fondu = 0; debut = now; duree = 14000 + Math.random() * 12000; }
    }
    dessiner(T0 + now / 1000, fondu);
  }
  function dessiner(t, m) {
    const e = m * m * (3 - 2 * m);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uMix, e);
    gl.uniform1f(U.uA, A); gl.uniform1f(U.uB, B);
    gl.uniform4fv(U.uSa, sa); gl.uniform4fv(U.uSb, sb);
    gl.uniform3fv(U.uTeinte, teinte); gl.uniform1f(U.uForce, force);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (calme) { taille(); dessiner(T0, 0); }
  else raf = requestAnimationFrame(image);

  function arreter() {
    if (!vivant && gl.isContextLost()) return;
    vivant = false; cancelAnimationFrame(raf);
    if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return {
    arreter,
    teinte(rgb, f = 0.18) { teinte = rgb; force = f; if (calme) { taille(); dessiner(T0, 0); } },
    // pour les captures et les tests : sauter à une esthétique donnée
    aller(m) { A = m % NB; sa = alea(); fondu = 0; debut = performance.now(); if (calme) { taille(); dessiner(T0, 0); } },
  };
}
