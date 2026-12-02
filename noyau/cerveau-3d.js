// Le cerveau 3D de « Mon cerveau » (three.js, déjà embarqué dans vendor/ pour la Loge).
// Modèle : « Full brain » de Benjamin Ménard (NIH 3D, CC BY-NC-SA 4.0), allégé dans assets/cerveau/cerveau.bin.
// Le cerveau est découpé en six régions (lobes frontal, pariétal, occipital, temporal, cervelet, tronc cérébral) :
// chacune ouvre une des fonctions de la page. On le fait tourner au doigt ou à la souris, on zoome (molette,
// pincement), et toucher une région la fait venir face à soi.
import * as THREE from '../vendor/three/three.min.js';

const MODELE = new URL('../assets/cerveau/cerveau.bin', import.meta.url).href;

/* ---------- Les régions ---------- */
// Coordonnées ramenées entre -1 et 1 : x gauche-droite, y bas-haut, z avant (négatif) - arrière (positif).
export const ZONES = ['frontal', 'parietal', 'occipital', 'temporal', 'cervelet', 'tronc'];
// d'où on regarde chaque région (l'avant du cerveau est vers +z, le haut vers +y)
const VUES = [[0.15, 0.35, 1], [0.2, 1, -0.35], [0.15, 0.25, -1], [1, -0.2, 0.15], [0.35, -0.45, -1], [0.55, -0.75, -0.35]];
function zoneDe(x, y, z) {
  const ax = Math.abs(x);
  if (y < -0.42 && ax < 0.3 && z > -0.35 && z < 0.4) return 5;          // tronc cérébral
  if (z > 0.3 && y < -0.18) return 4;                                    // cervelet
  if (z > 0.5) return 2;                                                 // lobe occipital
  if (y < -0.02 && ax > 0.42 && z > -0.6 && z < 0.5) return 3;           // lobe temporal
  if (z < -0.08) return 0;                                               // lobe frontal
  return 1;                                                              // lobe pariétal
}

async function chargerModele() {
  const rep = await fetch(MODELE);
  if (!rep.ok) throw new Error('Modèle du cerveau introuvable');
  const buf = await rep.arrayBuffer();
  const dv = new DataView(buf);
  const nV = dv.getUint32(4, true), nF = dv.getUint32(8, true);
  const mn = [0, 1, 2].map((i) => dv.getFloat32(12 + i * 4, true)), sc = [0, 1, 2].map((i) => dv.getFloat32(24 + i * 4, true));
  const q = new Uint16Array(buf, 36, nV * 3), idx = new Uint16Array(buf, 36 + nV * 6, nF * 3);
  const pos = new Float32Array(nV * 3);
  // centré, et la plus grande dimension ramenée à 2 (de -1 à 1)
  const ech = 2 / Math.max(...sc);
  for (let i = 0; i < nV; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = ((q[i * 3 + k] / 65535) * sc[k] + mn[k] - (mn[k] + sc[k] / 2)) * ech;
  // Le modèle d'origine : x gauche-droite, y bas-haut, z de l'arrière vers l'avant. On retourne z : l'avant regarde la caméra.
  for (let i = 0; i < nV; i++) pos[i * 3 + 2] = -pos[i * 3 + 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  // (le modèle d'origine a ses triangles dans l'autre sens : le retournement de z les remet à l'endroit)
  g.computeVertexNormals();
  // régions : z ramené à « avant négatif » pour la règle ci-dessus (l'avant est maintenant +z)
  const zone = new Float32Array(nV), ext = [1, 1, 1];
  for (let k = 0; k < 3; k++) { let m = 0; for (let i = 0; i < nV; i++) m = Math.max(m, Math.abs(pos[i * 3 + k])); ext[k] = m; }
  for (let i = 0; i < nV; i++) zone[i] = zoneDe(pos[i * 3] / ext[0], pos[i * 3 + 1] / ext[1], -pos[i * 3 + 2] / ext[2]);
  g.setAttribute('zone', new THREE.BufferAttribute(zone, 1));
  g.computeBoundingSphere();
  return { g, nV, pos, zone };
}

/* ---------- Les matières ---------- */
const PAL = `vec3 pal(float t){ return .5 + .5*cos(6.2832*(t + vec3(0., .33, .67))); }`;
const matiereCerveau = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uSel: { value: -1 }, uSurvol: { value: -1 } },
  vertexShader: `attribute float zone; varying vec3 vN; varying vec3 vP; varying float vZ; varying vec3 vV;
    void main(){ vN = normalize(normalMatrix*normal); vP = position; vZ = zone; vec4 mv = modelViewMatrix*vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uT, uSel, uSurvol; varying vec3 vN; varying vec3 vP; varying float vZ; varying vec3 vV; ${PAL}
    void main(){
      vec3 n = normalize(vN), v = normalize(vV);
      float fres = pow(1. - max(dot(n, v), 0.), 2.2);
      float dif = max(dot(n, normalize(vec3(.4, .7, .8))), 0.);
      float teinteZone = vZ * .145;
      vec3 irise = pal(fres*.9 + vP.y*.35 + vP.z*.25 + teinteZone + uT*.025);
      vec3 c = mix(vec3(.10, .05, .16), irise, .5) * (.28 + .72*dif) + irise*fres*1.35;
      float sel = 1. - smoothstep(.2, .5, abs(vZ - uSel));
      float sur = 1. - smoothstep(.2, .5, abs(vZ - uSurvol));
      float pouls = .5 + .5*sin(uT*3.);
      c += irise * (sur*.45 + sel*(.55 + .35*pouls));
      if (uSel > -.5) c *= mix(.5, 1., sel);
      gl_FragColor = vec4(c, 1.);
    }`,
});
const matiereEtincelles = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float graine; varying float vG; uniform float uT, uPx;
    void main(){ vG = graine; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
      float b = .5 + .5*sin(uT*(1.5 + graine*3.) + graine*60.); gl_PointSize = uPx * (2. + 9.*b*b) * (3./-mv.z); }`,
  fragmentShader: `varying float vG; uniform float uT; ${PAL}
    void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, 0., length(d)); a = a*a;
      gl_FragColor = vec4(mix(vec3(1.), pal(vG + uT*.05), .6) * a, a); }`,
});

/**
 * Monte la scène dans un <canvas>.
 * rappels : surZone(id) quand on touche une région, survol(id|null), ancres([{ id, x, y, face }]) à chaque image.
 */
export async function monterCerveau(canvas, { calme = false, leger = false, surZone, survol, ancres } = {}) {
  const { g, nV, pos, zone } = await chargerModele();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !leger, alpha: true, powerPreference: leger ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, leger ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  let distance = 4.6, distanceVisee = 4.6;
  camera.position.set(0, 0, distance);

  const pivot = new THREE.Group(); scene.add(pivot);
  const mat = matiereCerveau();
  const mesh = new THREE.Mesh(g, mat); pivot.add(mesh);

  // étincelles : des points tirés sur la surface, un peu décollés
  const N = leger ? 900 : 1800, nrm = g.attributes.normal.array;
  const pp = new Float32Array(N * 3), gr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const v = Math.floor(Math.random() * nV);
    for (let k = 0; k < 3; k++) pp[i * 3 + k] = pos[v * 3 + k] + nrm[v * 3 + k] * 0.015;
    gr[i] = Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('graine', new THREE.BufferAttribute(gr, 1));
  const matE = matiereEtincelles(); matE.uniforms.uPx.value = renderer.getPixelRatio();
  pivot.add(new THREE.Points(pg, matE));

  // ancres des régions : pour chacune, le côté d'où on la regarde, et le sommet de la région le plus avancé de ce côté
  const dirs = VUES.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const points = dirs.map((d, z) => {
    let best = 0, bi = 0;
    for (let i = 0; i < nV; i++) if (zone[i] === z) { const s = pos[i * 3] * d.x + pos[i * 3 + 1] * d.y + pos[i * 3 + 2] * d.z; if (s > best) { best = s; bi = i; } }
    return new THREE.Vector3(pos[bi * 3], pos[bi * 3 + 1], pos[bi * 3 + 2]);
  });

  /* ---------- Rotation, zoom, toucher ---------- */
  let ry = -0.6, rx = 0.18, vy = 0, vx = 0, viseY = null, viseX = null, inactif = 0;
  const pointeurs = new Map(); let depart = null, pince = 0;
  const ray = new THREE.Raycaster(), souris = new THREE.Vector2();
  function zoneSous(cx, cy) {
    const r = canvas.getBoundingClientRect();
    souris.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(souris, camera);
    const hit = ray.intersectObject(mesh, false)[0];
    return hit ? ZONES[zone[hit.face.a]] : null;
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointeurs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointeurs.size === 1) depart = { x: e.clientX, y: e.clientY, t: performance.now(), bouge: false };
    if (pointeurs.size === 2) { const [a, b] = [...pointeurs.values()]; pince = Math.hypot(a[0] - b[0], a[1] - b[1]); if (depart) depart.bouge = true; }
    viseY = viseX = null; inactif = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointeurs.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && survol) planifierSurvol(e.clientX, e.clientY);
      return;
    }
    const av = pointeurs.get(e.pointerId); pointeurs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pince) distanceVisee = Math.min(7, Math.max(2.1, distanceVisee * (pince / d)));
      pince = d; return;
    }
    const dx = e.clientX - av[0], dy = e.clientY - av[1];
    if (depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > 6) depart.bouge = true;
    ry += dx * 0.009; rx = Math.max(-1.25, Math.min(1.25, rx + dy * 0.007));
    vy = dx * 0.009; vx = dy * 0.007; inactif = 0;
  });
  const fin = (e) => {
    if (!pointeurs.has(e.pointerId)) return;
    pointeurs.delete(e.pointerId);
    if (pointeurs.size < 2) pince = 0;
    if (e.type === 'pointerup' && depart && !depart.bouge && pointeurs.size === 0 && performance.now() - depart.t < 500) {
      const z = zoneSous(e.clientX, e.clientY);
      if (z) { surZone?.(z); vy = vx = 0; }
    }
    if (pointeurs.size === 0) depart = null;
  };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); distanceVisee = Math.min(7, Math.max(2.1, distanceVisee * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  let attenteSurvol = 0, survolActuel = null;
  function planifierSurvol(x, y) {
    if (attenteSurvol) return;
    attenteSurvol = setTimeout(() => {
      attenteSurvol = 0;
      const z = zoneSous(x, y);
      if (z !== survolActuel) { survolActuel = z; mat.uniforms.uSurvol.value = z ? ZONES.indexOf(z) : -1; canvas.style.cursor = z ? 'pointer' : 'grab'; survol?.(z); }
    }, 70);
  }
  canvas.addEventListener('pointerleave', () => { survolActuel = null; mat.uniforms.uSurvol.value = -1; survol?.(null); });

  /* ---------- Boucle ---------- */
  const v3 = new THREE.Vector3(), nz = new THREE.Vector3();
  let raf = 0, vivant = true, avant = performance.now(), t = Math.random() * 100, derniere = 0;
  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const px = renderer.getPixelRatio();
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
      renderer.setSize(w, h, false); camera.aspect = w / h;
      // sur un écran étroit, on recule un peu pour que tout le cerveau tienne
      camera.fov = w / h < 0.8 ? 44 : 32; camera.updateProjectionMatrix();
    }
  }
  function boucle(now) {
    if (!vivant) return;
    raf = requestAnimationFrame(boucle);
    if (!canvas.isConnected) return arreter();
    if (document.hidden) { avant = now; return; }
    // sur téléphone, 30 images par seconde suffisent quand il tourne tout seul ; sous le doigt, on suit l'écran
    if (leger && !pointeurs.size && now - derniere < 31) return;
    derniere = now;
    const dt = Math.min(0.05, (now - avant) / 1000); avant = now;
    t += dt; inactif += dt;
    taille();
    if (viseY !== null) {
      ry += (viseY - ry) * Math.min(1, dt * 5); rx += (viseX - rx) * Math.min(1, dt * 5);
      if (Math.abs(viseY - ry) < 0.002 && Math.abs(viseX - rx) < 0.002) viseY = viseX = null;
    } else if (!pointeurs.size) {
      ry += vy; rx = Math.max(-1.25, Math.min(1.25, rx + vx)); vy *= 0.93; vx *= 0.9;
      if (!calme && inactif > 2.5) ry += dt * 0.16; // il tourne doucement tout seul quand on le laisse
    }
    distance += (distanceVisee - distance) * Math.min(1, dt * 6);
    camera.position.z = distance;
    pivot.rotation.set(rx, ry, 0, 'XYZ');
    mat.uniforms.uT.value = t; matE.uniforms.uT.value = t;
    renderer.render(scene, camera);
    if (ancres) {
      const r = canvas.getBoundingClientRect();
      pivot.updateMatrixWorld();
      ancres(points.map((p, i) => {
        v3.copy(p).applyMatrix4(pivot.matrixWorld);
        nz.copy(dirs[i]).applyQuaternion(pivot.quaternion);
        v3.project(camera);
        return { id: ZONES[i], x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height, face: nz.z };
      }));
    }
  }
  raf = requestAnimationFrame(boucle);
  function arreter() {
    if (!vivant) return;
    vivant = false; cancelAnimationFrame(raf); clearTimeout(attenteSurvol);
    g.dispose(); pg.dispose(); mat.dispose(); matE.dispose(); renderer.dispose(); renderer.forceContextLoss?.();
  }

  return {
    arreter,
    /** Fait venir une région face à soi et l'allume. */
    viser(id) {
      const i = ZONES.indexOf(id); mat.uniforms.uSel.value = i;
      if (i < 0) return;
      const d = dirs[i];
      let cible = Math.atan2(-d.x, d.z);
      const tour = Math.PI * 2; cible += Math.round((ry - cible) / tour) * tour; // le plus court chemin
      viseY = cible; viseX = Math.max(-1.1, Math.min(1.1, Math.atan2(d.y, Math.hypot(d.x, d.z))));
      inactif = -6; // il reste face à toi un moment avant de repartir
    },
    allumer(id) { if (survolActuel === null) mat.uniforms.uSurvol.value = id ? ZONES.indexOf(id) : -1; },
    relacher() { mat.uniforms.uSel.value = -1; },
    regler(a, b) { ry = a; rx = b; viseY = viseX = null; inactif = -1e9; vy = vx = 0; },
    zoomer(k) { distanceVisee = Math.min(7, Math.max(2.1, distanceVisee * k)); },
  };
}
