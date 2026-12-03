// La barre de navigation de My memories : toujours au même endroit, comme dans un logiciel.
// Depuis la 1.12.0 (lot B de l'audit) : Tableau de bord (le point de départ), Menu (le grand menu), Chercher (recherche
// et, champ vide, l'arbre de toutes les pages), puis Journal et Mon cerveau ; Réglages en plus sur grand écran.
// À gauche sur PC, en bas sur téléphone ; déplaçable (poignée ou Paramètres), une place par type d'écran.
// Réglage sur l'appareil : localStorage « grenier.barre » { pc, tel, noms, ouverts }.
import * as store from './store.js';
import { MALLES } from './malles.js';
import * as arbre from './arbre.js';
import { EPINGLE } from './plan.js';
import { esc, $, lireCarnet } from './commun.js';

const CLE = 'grenier.barre';
const large = matchMedia('(min-width: 760px)');
const PLACES = [['gauche', 'À gauche'], ['droite', 'À droite'], ['haut', 'En haut'], ['bas', 'En bas']];

function lire() {
  let r = {};
  try { r = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { r = {}; }
  return { pc: 'gauche', tel: 'bas', noms: true, ouverts: { maison: true }, ...r };
}
function ecrire(patch) {
  const r = { ...lire(), ...patch };
  try { localStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* plein */ }
  return r;
}
const placeActuelle = () => { const r = lire(); const p = large.matches ? r.pc : r.tel; return PLACES.some(([id]) => id === p) ? p : (large.matches ? 'gauche' : 'bas'); };
function placer(p) { ecrire(large.matches ? { pc: p } : { tel: p }); appliquer(); }
function appliquer() {
  const h = document.documentElement, r = lire();
  h.dataset.rail = placeActuelle();
  h.dataset.railNoms = r.noms ? '1' : '0';
}

/* ---------- L'arborescence : lue dans l'arbre (noyau/arbre.js), modifiable dans l'administration ---------- */
const lienMalle = (id) => { const m = MALLES.find((x) => x.id === id); return m ? (m.lien || `#/malle/${id}`) : null; };
const RACINE = [{ nom: 'Ressources', lien: '#/ressources' }, { nom: 'Tableau de bord', lien: '#/' }, { nom: 'Administration', lien: '#/admin' }];
const ETIQ = { page: 'carnet', lien: '', app: 'app' };
function branche(n, ouverts, prof = 0) {
  if (n.type !== 'dossier') {
    const vide = n.type === 'page';
    return `<li><a class="arbre-ligne${vide ? ' carnet' : ''}" href="${esc(arbre.lienDe(n))}"><span class="arbre-malle" aria-hidden="true"></span><span>${esc(n.nom)}</span>${ETIQ[n.type] ? `<span class="tampon-avenir">${ETIQ[n.type]}</span>` : ''}</a></li>`;
  }
  const e = arbre.enfants(n.id), ouvert = !!ouverts[n.id];
  return `<li><div class="arbre-dossier-ligne">
      <button type="button" class="arbre-ligne dossier" data-dossier="${esc(n.id)}" aria-expanded="${ouvert}" style="--pastille:${arbre.couleurs(n.id).couleur}">
        <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg><span class="arbre-dossier" aria-hidden="true"></span><span>${esc(n.nom)}</span>
      </button>
      <a class="arbre-aller" href="${esc(arbre.lienDe(n))}" aria-label="Ouvrir ${esc(n.nom)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
    </div>
    <ul ${ouvert ? '' : 'hidden'}>${e.length ? e.map((x) => branche(x, ouverts, prof + 1)).join('') : '<li class="arbre-vide">Dossier vide</li>'}</ul></li>`;
}
function vueExplorer() {
  const ouverts = lire().ouverts || {};
  const ep = arbre.epingles();
  return `${ep.length ? `<p class="panneau-note panneau-epingles"><img src="${EPINGLE}" alt="" aria-hidden="true">Épinglé</p><ul class="arbre arbre-epingles">${ep.map((n) => `<li><a class="arbre-ligne" href="${esc(arbre.lienDe(n))}"><span class="arbre-malle" aria-hidden="true"></span><span>${esc(n.nom)}</span></a></li>`).join('')}</ul>` : ''}
  <p class="panneau-note">Toutes les pages, dossiers et applications. <a href="#/admin/arbre">Réorganiser</a></p>
  <ul class="arbre">${arbre.enfants(arbre.RACINE).map((n) => branche(n, ouverts)).join('')}
    ${RACINE.map((f) => `<li><a class="arbre-ligne" href="${f.lien}"><span class="arbre-malle" aria-hidden="true"></span><span>${esc(f.nom)}</span></a></li>`).join('')}</ul>`;
}

/* ---------- Rechercher : dans toutes les malles, sur l'appareil ---------- */
const CHAMPS = ['titre', 'nom', 'name', 'title', 'label', 'texte', 'text', 'marque', 'categorie'];
const libelle = (o) => { for (const k of CHAMPS) if (typeof o[k] === 'string' && o[k].trim()) return o[k].trim(); return ''; };
const dateFr = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return a ? new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const plat = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const OUTILS_GENRES = { habitude: 'Habitude', creneau: 'Créneau', objectif: 'Objectif', traitement: 'Traitement', sante: 'Santé', 'etape-routine': 'Routine', projet: 'Projet', idee: 'Idée', loisir: 'Loisir', formation: 'Formation', candidature: 'Candidature', pensee: 'Réflexion', personne: 'Social' };
async function sources() {
  const l = [];
  arbre.tous().filter((n) => n.id !== arbre.RACINE && !n.corbeille).forEach((n) => {
    const parent = arbre.noeud(n.parent);
    l.push({ t: n.nom, ou: n.parent === arbre.RACINE ? 'Grande page' : parent?.nom || '', lien: arbre.lienDe(n) });
  });
  const els = await store.tout().catch(() => []);
  const carnets = new Map(els.filter((e) => e.genre === 'carnet' && e.malle === 'personnel/journal').map((c) => [c.id, c.titre || 'Carnet']));
  els.forEach((e) => {
    if (e.migre) return; // ancienne note du Journal, rangée depuis dans une page de carnet
    // le Journal : les pages des carnets (titre puis texte, pour trouver un mot écrit dedans) et les carnets eux-mêmes
    if (e.type === 'donnee' && e.malle === 'personnel/journal') {
      if (e.genre === 'entree' && !e.jete) { const t = [e.titre, e.texte].filter((x) => String(x || '').trim()).join(' : '); if (t) l.push({ t, ou: `Journal, ${carnets.get(e.carnet) || 'carnet'}, ${dateFr(e.date)}`, lien: `#/journal/page/${encodeURIComponent(e.id)}` }); }
      else if (e.genre === 'carnet') l.push({ t: e.titre || 'Carnet', ou: 'Carnet du Journal', lien: `#/journal/carnet/${encodeURIComponent(e.id)}` });
      return;
    }
    const t = libelle(e); if (!t) return;
    if (e.type === 'donnee' && e.genre === 'humeur') { l.push({ t: `${t}${e.texte ? `, ${e.texte}` : ''}`, ou: `Piste d’humeurs, ${dateFr(e.date)}`, lien: arbre.pageDe(e.malle).lien || '#/cerveau' }); return; }
    if (e.malle === 'agenda') { const r = arbre.noeud('organisation/rendez-vous'); l.push({ t, ou: `Rendez-vous, ${dateFr(e.date)}${e.heure ? ` à ${e.heure}` : ''}`, lien: r && !r.corbeille ? arbre.lienDe(r) : '#/' }); return; }
    // les outils des pages (habitudes, créneaux, objectifs…) : on renvoie vers leur page
    if (e.type === 'donnee' && OUTILS_GENRES[e.genre]) { const p = arbre.pageDe(e.malle); l.push({ t, ou: `${OUTILS_GENRES[e.genre]}, ${p.nom}`, lien: p.lien }); return; }
    if (e.type === 'donnee') { if (e.malle === 'economie' && e.genre === 'mouvement') l.push({ t: `${t} (${((e.cts || 0) / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })})`, ou: `Économie, ${e.date || ''}`, lien: '#/economie/journal' }); return; }
    const p = arbre.pageDe(e.malle);
    l.push({ t, ou: p.nom, lien: p.lien });
  });
  (await store.lireTout('fichiers').catch(() => [])).filter((f) => !f.corbeille).forEach((f) => { const p = arbre.pageDe(f.parent); l.push({ t: f.nom, ou: `Fichier, ${p.nom}`, lien: p.lien }); });
  try {
    const c = lireCarnet();
    if (c) {
      (Array.isArray(c.items) ? c.items : []).forEach((i) => { const t = libelle(i); if (t) l.push({ t, ou: 'Achats et courses', lien: lienMalle('achats') }); });
      (c.wr && Array.isArray(c.wr.pieces) ? c.wr.pieces : []).forEach((i) => { const t = libelle(i); if (t) l.push({ t, ou: 'Garde-robe', lien: lienMalle('garde-robe') }); });
    }
  } catch (e) { /* Carnet illisible */ }
  return l;
}
let cache = null;
/** Cherche dans tout My memories (utilisé aussi par la page « Mon cerveau »). */
export async function chercherPartout(q) {
  const p = plat(q.trim());
  if (!p) return [];
  return (await sources()).filter((x) => plat(x.t).includes(p) || plat(x.ou).includes(p)).slice(0, 40);
}
async function chercher(q) {
  const p = plat(q.trim());
  const res = $('#rail-resultats');
  if (!res) return;
  const arbreVue = $('#rail-arbre');
  if (arbreVue) arbreVue.hidden = Boolean(p); // champ vide : l'arbre de toutes les pages ; un mot : les résultats
  if (!p) { res.innerHTML = ''; return; }
  cache ||= await sources();
  const t = cache.filter((x) => plat(x.t).includes(p)).slice(0, 40);
  res.innerHTML = t.length
    ? `<p class="panneau-note" role="status">${t.length === 40 ? 'Les 40 premiers résultats' : `${t.length} trouvé${t.length > 1 ? 's' : ''}`}</p><ul class="resultats">${t.map((x) => `<li>${x.lien ? `<a href="${esc(x.lien)}">` : '<span class="avenir">'}<b>${esc(x.t.length > 80 ? `${x.t.slice(0, 80)}…` : x.t)}</b><small>${esc(x.ou)}</small>${x.lien ? '</a>' : '</span>'}</li>`).join('')}</ul>`
    : `<p class="panneau-note" role="status">Rien ne contient « ${esc(q.trim())} ».</p>`;
}
function vueRecherche() {
  return `<label class="champ-recherche"><span>Chercher dans tout My memories</span>
    <input type="search" id="rail-q" autocomplete="off" placeholder="Une page, une note, une course…" enterkeyhint="search"></label>
    <div id="rail-resultats"></div>
    <div id="rail-arbre">${vueExplorer()}</div>`;
}

/* ---------- Réglages de la barre (affichés dans la page Réglages depuis la 1.12.0) ---------- */
function vueReglagesBarre() {
  const p = placeActuelle(), r = lire();
  return `<fieldset class="rail-places"><legend>Sa place ${large.matches ? 'sur cet écran large' : 'sur ce téléphone'}</legend>
    <div class="rail-places-grille">${PLACES.map(([id, nom]) => `<button type="button" data-place="${id}" aria-pressed="${p === id}">${nom}</button>`).join('')}</div></fieldset>
    <button type="button" class="rail-interrupteur" data-noms aria-pressed="${r.noms}"><span>Noms sous les icônes</span><span class="inter" aria-hidden="true"></span></button>`;
}
/** Pose les réglages de la barre dans un conteneur (page Réglages) et les fait marcher. */
export function brancherReglagesBarre(zone) {
  zone.innerHTML = vueReglagesBarre();
  zone.addEventListener('click', (e) => {
    const p = e.target.closest('[data-place]');
    if (p) { placer(p.dataset.place); zone.querySelectorAll('[data-place]').forEach((x) => x.setAttribute('aria-pressed', String(x === p))); return; }
    const n = e.target.closest('[data-noms]');
    if (n) { const v = !lire().noms; ecrire({ noms: v }); appliquer(); n.setAttribute('aria-pressed', String(v)); }
  });
}

/* ---------- Le panneau ---------- */
const TITRES = { recherche: 'Chercher' };
let ouvert = null;
// « explorer » et « recherche » ouvrent le même panneau depuis la 1.12.0 ; « parametres » mène à la page Réglages.
export function ouvrirPanneau(nom) {
  if (nom === 'parametres') { location.hash = '#/reglages'; return; }
  if (ouvert !== 'recherche') ouvrir('recherche');
}
function ouvrir(nom) {
  const pan = $('#panneau');
  if (ouvert === nom) return fermer();
  ouvert = nom;
  pan.innerHTML = `<div class="panneau-tete"><h2 id="panneau-titre">${TITRES[nom]}</h2>
    <button type="button" class="panneau-fermer" data-fermer aria-label="Fermer le panneau"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="panneau-corps">${vueRecherche()}</div>`;
  pan.hidden = false; $('#panneau-fond').hidden = false;
  majOnglets();
  cache = null;
  // au téléphone, on ne fait pas sortir le clavier tout de suite : l'arbre reste visible
  if (large.matches) setTimeout(() => $('#rail-q')?.focus(), 30);
  else $('#panneau-titre').tabIndex = -1, $('#panneau-titre').focus({ preventScroll: true });
}
function fermer(rendreFocus = true) {
  const avant = ouvert;
  ouvert = null;
  $('#panneau').hidden = true; $('#panneau-fond').hidden = true;
  majOnglets();
  if (rendreFocus && avant) $(`.rail [data-panneau="${avant}"]`)?.focus();
}
// Quel onglet s'allume pour quelle route : tout ce qui se range dans l'arbre allume Menu ; les réglages allument Réglages.
const ROUTES_ONGLET = {
  tableau: [''], accueil: ['accueil', 'n', 's', 'ressources', 'passions', 'economie', 'pc', 'cabinet', 'boite', 'malle'],
  reglages: ['reglages', 'admin', 'deco', 'nouveautes'],
};
function majOnglets() {
  const route = location.hash.replace(/^#\/?/, '').split('/')[0];
  document.querySelectorAll('.rail-onglet').forEach((b) => {
    if (b.dataset.panneau) { b.setAttribute('aria-expanded', String(ouvert === b.dataset.panneau)); b.classList.toggle('actif', ouvert === b.dataset.panneau); return; }
    const ici = !ouvert && (ROUTES_ONGLET[b.dataset.route] || [b.dataset.route]).includes(route);
    b.classList.toggle('actif', ici);
    if (ici) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

/* ---------- Déplacer : glisser la poignée vers un bord, ou toucher une des quatre places ---------- */
function montrerPlaces() {
  const v = $('#rail-placer');
  v.innerHTML = `<p>Glisse la barre vers un bord, ou touche une des quatre places.</p>${PLACES.map(([id, nom]) => `<button type="button" class="place-${id}" data-place="${id}" aria-pressed="${placeActuelle() === id}">${nom}</button>`).join('')}
    <button type="button" class="place-annuler" data-place-annuler>Laisser où elle est</button>`;
  v.hidden = false;
  v.querySelector(`[data-place="${placeActuelle()}"]`)?.focus();
}
function cacherPlaces() { $('#rail-placer').hidden = true; }
function brancherPoignee(b) {
  let depart = null, glisse = false;
  b.addEventListener('pointerdown', (e) => { depart = [e.clientX, e.clientY]; glisse = false; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', (e) => {
    if (!depart) return;
    if (!glisse && Math.hypot(e.clientX - depart[0], e.clientY - depart[1]) > 12) { glisse = true; document.documentElement.classList.add('rail-glisse'); montrerPlaces(); }
    if (glisse) {
      const p = bordProche(e.clientX, e.clientY);
      document.querySelectorAll('#rail-placer [data-place]').forEach((x) => x.classList.toggle('vise', x.dataset.place === p));
    }
  });
  const fin = (e) => {
    if (!depart) return;
    if (glisse) { placer(bordProche(e.clientX, e.clientY)); cacherPlaces(); navigator.vibrate?.(10); }
    document.documentElement.classList.remove('rail-glisse');
    depart = null;
  };
  b.addEventListener('pointerup', fin);
  b.addEventListener('pointercancel', () => { depart = null; document.documentElement.classList.remove('rail-glisse'); });
  b.addEventListener('click', () => { if (!glisse) montrerPlaces(); });
}
function bordProche(x, y) {
  const w = innerWidth, h = innerHeight;
  const d = { gauche: x / w, droite: (w - x) / w, haut: y / h, bas: (h - y) / h };
  return Object.entries(d).sort((a, b) => a[1] - b[1])[0][0];
}

/* ---------- Installation ---------- */
const ICONES = {
  accueil: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  menu: '<path d="M3 10h18v10H3z"/><path d="M4 10l2-6h12l2 6"/><path d="M10 13h4v3h-4z"/><path d="M3 15h7M14 15h7"/>',
  explorer: '<path d="M3 7h6l2 2h10v10H3z"/><path d="M3 7V5h6"/><path d="M8 14h8M8 17h5"/>',
  recherche: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
  parametres: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  cerveau: '<path d="M12 4.5c-1.2-1.3-3.6-1.4-4.8 0-1.8-.2-3.2 1.4-2.8 3.1-1.6.8-2 2.9-.8 4.2-.8 1.4-.1 3.3 1.5 3.7.2 1.8 2.1 2.8 3.7 2.2.9 1.2 2.4 1.4 3.2.3V4.5z"/><path d="M12 4.5c1.2-1.3 3.6-1.4 4.8 0 1.8-.2 3.2 1.4 2.8 3.1 1.6.8 2 2.9.8 4.2.8 1.4.1 3.3-1.5 3.7-.2 1.8-2.1 2.8-3.7 2.2-.9 1.2-2.4 1.4-3.2.3"/><path d="M8.5 9.5c1 .2 1.6 1 1.6 2M15.5 9.5c-1 .2-1.6 1-1.6 2M8 14.5c.9-.6 2-.5 2.6.2M16 14.5c-.9-.6-2-.5-2.6.2"/>',
  journal: '<path d="M6 3h11a2 2 0 0 1 2 2v15a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19M15 3v7l-2-1.5L11 10V3"/>',
  tableau: '<rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;

export function installerNavigation() {
  appliquer();
  const nav = document.createElement('nav');
  nav.className = 'rail'; nav.setAttribute('aria-label', 'Navigation de My memories');
  nav.innerHTML = `<button type="button" class="rail-poignee" aria-label="Déplacer la barre"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="6" r="1.8"/><circle cx="16" cy="6" r="1.8"/><circle cx="8" cy="12" r="1.8"/><circle cx="16" cy="12" r="1.8"/><circle cx="8" cy="18" r="1.8"/><circle cx="16" cy="18" r="1.8"/></svg></button>
    <a class="rail-onglet" data-route="tableau" href="#/">${ico('tableau')}<span class="nom-long">Tableau de bord</span><span class="nom-court" aria-hidden="true">Tableau</span></a>
    <a class="rail-onglet" data-route="accueil" href="#/accueil">${ico('menu')}<span>Menu</span></a>
    <button type="button" class="rail-onglet" data-panneau="recherche" aria-controls="panneau" aria-expanded="false">${ico('recherche')}<span>Chercher</span></button>
    <span class="rail-espace" aria-hidden="true"></span>
    <a class="rail-onglet" data-route="journal" href="#/journal">${ico('journal')}<span>Journal</span></a>
    <a class="rail-onglet" data-route="cerveau" href="#/cerveau">${ico('cerveau')}<span class="nom-long">Mon cerveau</span><span class="nom-court" aria-hidden="true">Cerveau</span></a>
    <a class="rail-onglet rail-large-seul" data-route="reglages" href="#/reglages">${ico('parametres')}<span>Réglages</span></a>`;
  const pan = document.createElement('aside');
  pan.id = 'panneau'; pan.className = 'panneau'; pan.hidden = true; pan.setAttribute('aria-labelledby', 'panneau-titre');
  const fond = document.createElement('div');
  fond.id = 'panneau-fond'; fond.className = 'panneau-fond'; fond.hidden = true;
  const placer_ = document.createElement('div');
  placer_.id = 'rail-placer'; placer_.className = 'rail-placer'; placer_.hidden = true; placer_.setAttribute('role', 'dialog'); placer_.setAttribute('aria-label', 'Placer la barre');
  document.body.prepend(nav, pan, fond, placer_);

  brancherPoignee($('.rail-poignee', nav));
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-panneau]');
    if (b) return ouvrir(b.dataset.panneau);
    if (e.target.closest('a.rail-onglet')) fermer(false);
  });
  fond.addEventListener('click', () => fermer());
  pan.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });
  placer_.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cacherPlaces(); $('.rail-poignee').focus(); } });
  placer_.addEventListener('click', (e) => {
    const p = e.target.closest('[data-place]');
    if (p) { placer(p.dataset.place); cacherPlaces(); $('.rail-poignee').focus(); return; }
    if (e.target.closest('[data-place-annuler]') || e.target === placer_) { cacherPlaces(); $('.rail-poignee').focus(); }
  });
  pan.addEventListener('click', (e) => {
    if (e.target.closest('[data-fermer]')) return fermer();
    const d = e.target.closest('[data-dossier]');
    if (d) {
      const liste = d.closest('li').querySelector(':scope > ul');
      const o = { ...(lire().ouverts || {}) }; o[d.dataset.dossier] = !o[d.dataset.dossier]; ecrire({ ouverts: o });
      d.setAttribute('aria-expanded', String(o[d.dataset.dossier])); liste.hidden = !o[d.dataset.dossier];
      return;
    }
    const p = e.target.closest('[data-place]');
    if (p) { placer(p.dataset.place); pan.querySelectorAll('[data-place]').forEach((x) => x.setAttribute('aria-pressed', String(x === p))); return; }
    const n = e.target.closest('[data-noms]');
    if (n) { const v = !lire().noms; ecrire({ noms: v }); appliquer(); n.setAttribute('aria-pressed', String(v)); return; }
    if (e.target.closest('a[href]')) fermer(false);
  });
  let attente = 0;
  pan.addEventListener('input', (e) => { if (e.target.id === 'rail-q') { clearTimeout(attente); attente = setTimeout(() => chercher(e.target.value), 140); } });
  large.addEventListener?.('change', () => { appliquer(); if (ouvert === 'parametres') { ouvert = null; ouvrir('parametres'); } });
  window.addEventListener('hashchange', () => { if (ouvert) fermer(false); else majOnglets(); });
  majOnglets();
}
