// Noyau du Grenier : navigation, accueil, capture rapide, ambiances, mises à jour.
import * as store from './store.js';
import { MALLES, malle } from './malles.js';
import { brancherDecor, appliquerDecor, lireDecor, UNIVERS } from './decor.js';
import { installerNavigation } from './navigation.js';
import * as arbre from './arbre.js';
import { esc, $, lireCarnet, feuille } from './commun.js';
import { espaceDeRoute } from './espaces.js';
// carton ouvert, dessiné pour la Boîte vide
const CARTON = `<svg class="carton-vide" viewBox="0 0 160 120" aria-hidden="true">
  <path d="M30 52 L80 64 L130 52 L130 104 L80 116 L30 104 Z" fill="#b98a55" stroke="#6e4a26" stroke-width="2"/>
  <path d="M80 64 L80 116" stroke="#6e4a26" stroke-width="2"/>
  <path d="M30 52 L80 64 L130 52 L80 40 Z" fill="#5d3f22"/>
  <path d="M30 52 L10 34 L58 24 L80 40 Z" fill="#c9a06a" stroke="#6e4a26" stroke-width="2"/>
  <path d="M130 52 L152 36 L104 24 L80 40 Z" fill="#d2ab75" stroke="#6e4a26" stroke-width="2"/>
  <path d="M38 76 L72 84" stroke="#e9dcc0" stroke-width="7" opacity=".75"/>
  <text x="105" y="94" text-anchor="middle" transform="rotate(-12 105 94)" font-family="Permanent Marker, cursive" font-size="11.5" fill="#3a2414">À TRIER</text>
</svg>`;


const vue = $('#vue');
let VERSION = '…';

/* ---------- Ambiances ---------- */
const AMBIANCES = [
  ['auto', 'Automatique', 'liège le jour, nuit le soir'],
  ['liege', 'Liège', 'le tableau en liège'],
  ['kraft', 'Kraft', 'papier brun et carton'],
  ['nuit', 'Nuit', 'à la bougie'],
];
function lireAmbiance() { try { return localStorage.getItem('grenier.ambiance') || 'auto'; } catch (e) { return 'auto'; } }
// l'ambiance réelle tient compte de l'univers choisi dans l'atelier de déco (voir decor.js)
function appliquerAmbiance() { appliquerDecor(); }
function choisirAmbiance(a) { try { localStorage.setItem('grenier.ambiance', a); } catch (e) { /* rien */ } appliquerAmbiance(); }

/* ---------- Petits outils ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
const JOURS = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const QUAND = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const estLien = (t) => /^https?:\/\/\S+$/i.test(t.trim());

function carteMalle(m, compte) {
  const tampon = { demenagement: 'en déménagement', vide: 'à remplir', preparation: 'en préparation', ouverte: compte ? `${compte} dedans` : 'vide pour l’instant' }[m.etat];
  return `
  <a class="malle malle-${m.etat}" href="${esc(m.lien || `#/malle/${m.id}`)}" style="--bois:${m.bois};--etiq:${m.etiquette}">
    <span class="malle-couvercle" aria-hidden="true"></span>
    <span class="malle-corps">
      <span class="etiquette">
        <span class="scotch" aria-hidden="true"></span>
        <b>${esc(m.nom)}</b>
        <small>${esc(m.sous)}</small>
      </span>
    </span>
    <span class="tampon">${esc(tampon)}</span>
  </a>`;
}

// Carnet V2 vit dans malles/carnet/ et garde son propre stockage (localStorage « carnet.state ») :
// on le lit seulement pour afficher combien chaque malle contient.
function comptesCarnet() {
  try {
    const s = lireCarnet();
    if (!s) return {};
    const items = Array.isArray(s.items) ? s.items.length : 0;
    const pieces = s.wr && Array.isArray(s.wr.pieces) ? s.wr.pieces.length : 0;
    return { achats: items, 'garde-robe': pieces };
  } catch (e) { return {}; }
}

async function vueAccueil(mode = 'tableau') {
  const [boite, loge] = await Promise.all([store.parMalle('boite').catch(() => []), store.parMalle('loge').catch(() => [])]);
  const comptes = { boite: boite.length, loge: loge.length, ...comptesCarnet() };
  const { rendreAccueil } = await import('./accueil.js');
  await rendreAccueil(vue, { malles: MALLES, carteMalle, comptes, pied: pied(), toast, mode });
  majBoutonInstaller();
}

function pied() {
  return `<footer class="pied">
    <a href="#/deco">Atelier de déco</a><span aria-hidden="true">·</span>
    <a href="#/cabinet">Cabinet</a><span aria-hidden="true">·</span>
    <a href="#/reglages">Réglages</a><span aria-hidden="true">·</span>
    <a href="#/nouveautes">Quoi de neuf</a><span aria-hidden="true">·</span>
    <span>version ${esc(VERSION)}</span>
  </footer>`;
}

// typographie française : « » : ; ! ? ne se retrouvent jamais seuls en début de ligne
const insecable = (t) => String(t ?? '').replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1');
// En-tête des écrans d'outils (Réglages, Administration, Atelier, Cabinet, Boîte, Quoi de neuf) : depuis la 1.12.0, le même
// bandeau que les pages, avec son fil d'Ariane (lot B de l'audit). Le bouton retour du téléphone fait le reste.
function barre(titre, retour = '#/accueil') {
  const fil = [['Menu', '#/accueil'], ...(retour && retour !== '#/accueil' ? [['Retour', retour]] : []), [titre]];
  return `<header class="mm-bandeau petit-bandeau entete-outil">
    <nav class="mm-fil" aria-label="Où tu es"><ol>${fil.map(([n, l]) => `<li>${l ? `<a href="${l}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>
    <h1>${esc(titre)}</h1></header>`;
}

/* ---------- Malles ---------- */
async function vueMalle(id) {
  if (id === 'boite') return vueBoite();
  const m = malle(id);
  if (!m) return go('#/');
  if (m.lien) { location.href = m.lien; return; }
  vue.innerHTML = `${barre(m.nom)}
  <section class="page">
    <div class="carton" style="--etiq:${m.etiquette}">
      <span class="scotch" aria-hidden="true"></span>
      <p class="carton-tampon">${m.etat === 'vide' ? 'place libre' : 'déménagement en cours'}</p>
      <p>${esc(m.message)}</p>
      ${m.etat === 'demenagement' ? `<p class="petit">En attendant, garde une sauvegarde à jour de Carnet V2 : dans Carnet, palette de commandes, « Sauvegarder mes données ». C'est ce fichier que My memories importera.</p>` : ''}
    </div>
  </section>${pied()}`;
}

async function vueBoite() {
  const items = await store.parMalle('boite').catch(() => []);
  libererPhotos();
  vue.innerHTML = `${barre('Boîte à trier')}
  <section class="page">
    <form class="ajout" id="ajout">
      <label for="ajout-texte" class="sr">Ajouter à la boîte</label>
      <input id="ajout-texte" type="text" autocomplete="off" placeholder="Une idée, un lien…">
      <button class="btn" type="submit">Ranger</button>
    </form>
    ${items.length ? `<ul class="postits">${items.map(postit).join('')}</ul>`
      : `<div class="vide">${CARTON}<p>La boîte est vide.</p><p class="petit">Tout ce que tu captures avec le bouton + arrive ici. Le tri vers les malles arrivera plus tard.</p></div>`}
  </section>${pied()}`;
  $('#ajout').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('#ajout-texte').value.trim();
    if (!t) return;
    await capturer(t);
    vueBoite().then(() => $('#ajout-texte').focus());
  });
}

// Les photos sont des Blob dans IndexedDB : on leur donne une adresse temporaire, libérée au rendu suivant.
let urlsPhotos = [];
function libererPhotos() { urlsPhotos.forEach((u) => URL.revokeObjectURL(u)); urlsPhotos = []; }

function postit(el, i) {
  const tourne = [-1.4, 1, -0.6, 1.6, -1][i % 5];
  const texte = el.texte || '';
  const url = (el.url || (el.type === 'lien' ? texte.trim() : '')).trim();
  const lienSur = /^https?:\/\/\S+$/i.test(url);
  const reste = lienSur ? texte.replace(url, '').trim() : texte;
  let image = '';
  if (el.type === 'photo' && el.fichier instanceof Blob) {
    const u = URL.createObjectURL(el.fichier);
    urlsPhotos.push(u);
    image = `<img src="${u}" alt="${esc(el.titre || 'Photo')}" loading="lazy">`;
  }
  const corps = (reste ? `<p>${esc(reste).replace(/\n/g, '<br>')}</p>` : '')
    + (lienSur ? `<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url.replace(/^https?:\/\/(www\.)?/, ''))}</a></p>` : '');
  const partage = (el.etiquettes || []).includes('partage') ? '<span class="partage">partagé</span>' : '';
  return `<li class="postit${image ? ' polaroid' : ''}" style="--tourne:${tourne}deg">
    ${image}${corps}
    <div class="postit-pied">
      <time datetime="${new Date(el.cree).toISOString()}">${esc(QUAND.format(el.cree))}</time>${partage}
      <button type="button" class="jeter" data-jeter="${esc(el.id)}">Jeter</button>
    </div>
  </li>`;
}

// Photo réduite à 1600 px de côté en JPEG ; si quelque chose échoue, on garde l'originale.
async function compresserPhoto(fichier) {
  try {
    const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    img.close?.();
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    return b && b.size < fichier.size ? b : fichier;
  } catch (e) { return fichier; }
}

async function capturer(texte, photo) {
  const t = (texte || '').trim();
  if (!t && !photo) return false;
  const titre = t.split('\n')[0].slice(0, 80);
  if (photo) {
    const fichier = await compresserPhoto(photo);
    await store.ajouter({ malle: 'boite', type: 'photo', texte: t, titre: titre || 'Photo', fichier });
  } else {
    const lien = estLien(t);
    await store.ajouter({ malle: 'boite', type: lien ? 'lien' : 'note', texte: t, titre, url: lien ? t : undefined });
  }
  store.demanderPersistance();
  navigator.vibrate?.(12);
  toast('Rangé dans la Boîte à trier');
  return true;
}

/* ---------- Quoi de neuf ---------- */
async function chargerVersion() {
  try {
    const r = await fetch('version.json', { cache: 'no-store' });
    const v = await r.json();
    VERSION = v.version;
    return v;
  } catch (e) { return null; }
}

// Quoi de neuf (lot G, P3.2) : les trois dernières versions dépliées, les autres repliées, une ligne chacune
const quand = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
async function vueNouveautes() {
  const v = await chargerVersion();
  const hist = v ? v.historique : [];
  vue.innerHTML = `${barre('Quoi de neuf')}
  <section class="page">
    ${hist.length ? `${hist.slice(0, 3).map((h) => `
      <article class="carton nouveaute" style="--etiq:#f2e6c4">
        <span class="scotch" aria-hidden="true"></span>
        <p class="carton-tampon">version ${esc(h.version)} · ${esc(quand(h.date))}</p>
        <h2>${esc(insecable(h.titre))}</h2>
        <ul>${h.notes.map((n) => `<li>${esc(insecable(n))}</li>`).join('')}</ul>
      </article>`).join('')}
      ${hist.length > 3 ? `<section class="carton nouveautes-avant" style="--etiq:#efe7d6" aria-labelledby="nv-avant">
        <h2 id="nv-avant">Les versions d’avant</h2>
        ${hist.slice(3).map((h) => `<details class="nv-version">
          <summary><small>${esc(h.version)} · ${esc(quand(h.date))}</small><span>${esc(insecable(h.titre))}</span></summary>
          <ul>${h.notes.map((n) => `<li>${esc(insecable(n))}</li>`).join('')}</ul>
        </details>`).join('')}
      </section>` : ''}` : '<p class="vide">Impossible de lire les nouveautés hors connexion.</p>'}
  </section>${pied()}`;
}

/* ---------- Réglages ---------- */
async function vueReglages() {
  const actuelle = lireAmbiance();
  let persiste = false;
  try { persiste = navigator.storage && (await navigator.storage.persisted()); } catch (e) { /* rien */ }
  const { WIDGETS, widgetsCaches, cacherWidgets } = await import('./accueil.js');
  const caches = new Set(widgetsCaches());
  const univers = UNIVERS.find((x) => x.id === lireDecor().univers);
  const impose = univers && univers.sombre !== null; // l'univers choisi dans l'atelier décide de l'ambiance : pas de bouton sans effet
  vue.innerHTML = `${barre('Réglages')}
  <section class="page reglages">
    <fieldset class="bloc">
      <legend>La barre</legend>
      <div id="reglages-barre"></div>
    </fieldset>
    <fieldset class="bloc">
      <legend>Ambiance</legend>
      ${impose ? `<p class="petit">L’univers ${esc(univers.nom)} impose l’ambiance ${univers.sombre ? 'nuit' : 'claire'}. Pour choisir entre liège, kraft et nuit, reprends l’univers Liège dans l’atelier.</p>
      <a class="btn-sobre" href="#/deco">Changer d’univers</a>` : `<div class="ambiances">${AMBIANCES.map(([id, nom, desc]) => `
        <label class="amb amb-${id}">
          <input type="radio" name="amb" value="${id}" ${id === actuelle ? 'checked' : ''}>
          <span class="amb-pastille" aria-hidden="true"></span>
          <span><b>${nom}</b><small>${desc}</small></span>
        </label>`).join('')}
      </div>`}
    </fieldset>
    <a class="bloc lien-atelier" href="#/deco"><b>L’atelier de déco</b><span>Univers, fenêtre, horloge, calendrier, attaches et stickers</span></a>
    <fieldset class="bloc">
      <legend>Le tableau de bord</legend>
      <p class="petit">Coche ce que tu veux voir sur le tableau de bord.</p>
      <div class="widgets-choix">${WIDGETS.map(([id, nom]) => `
        <label class="choix"><input type="checkbox" name="w" value="${id}" ${caches.has(id) ? '' : 'checked'}><span>${nom}</span></label>`).join('')}</div>
    </fieldset>
    <div class="bloc">
      <h2>Ranger My memories</h2>
      <ul class="reglages-liens">
        <li><a href="#/admin/arbre">Pages et dossiers : créer, renommer, déplacer</a></li>
        <li><a href="#/admin/apps">Applications</a></li>
        <li><a href="#/admin/corbeille">Corbeille</a></li>
        <li><a href="#/pc">Dossiers épinglés de cet appareil</a></li>
      </ul>
    </div>
    <div class="bloc">
      <h2>Appli</h2>
      <div id="installer-zone"></div>
      <p class="ligne"><span>Version installée</span><b>${esc(VERSION)}</b></p>
      <button type="button" class="btn-sobre" id="verifier">Chercher une mise à jour</button>
      <a class="btn-sobre" href="#/nouveautes">Quoi de neuf</a>
    </div>
    <div class="bloc">
      <h2>Mes données</h2>
      <p class="petit">Tout reste sur cet appareil${persiste ? ', protégé contre le nettoyage automatique du navigateur' : ''}. La synchronisation entre le PC et le téléphone n’existe pas encore : d’ici là, l’archive complète passe tout d’un appareil à l’autre.</p>
      <button type="button" class="btn" id="sauver">Télécharger l’archive complète</button>
      <a class="btn-sobre" href="#/admin/sauvegardes">Restaurer, points de restauration, sauvegarde auto</a>
    </div>
  </section>${pied()}`;
  import('./navigation.js').then((m) => m.brancherReglagesBarre($('#reglages-barre')));
  vue.querySelectorAll('input[name="amb"]').forEach((r) => r.addEventListener('change', () => choisirAmbiance(r.value)));
  vue.querySelectorAll('input[name="w"]').forEach((c) => c.addEventListener('change', () => {
    cacherWidgets([...vue.querySelectorAll('input[name="w"]')].filter((x) => !x.checked).map((x) => x.value));
  }));
  $('#sauver').addEventListener('click', async (e) => {
    const bt = e.currentTarget; bt.disabled = true;
    try {
      const sv = await import('./sauvegarde.js');
      const blob = await sv.fabriquerArchive();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = sv.nomArchive();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 8000);
      toast('Archive téléchargée');
    } catch (err) { toast(`Archive impossible : ${err.message}`); } finally { bt.disabled = false; }
  });
  $('#verifier').addEventListener('click', async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return toast('Mises à jour indisponibles ici');
    await reg.update();
    toast(reg.waiting || reg.installing ? 'Nouvelle version trouvée' : 'Tu as déjà la dernière version');
  });
  majBoutonInstaller();
}

/* ---------- Installation ---------- */
let invitation = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; majBoutonInstaller(); });
window.addEventListener('appinstalled', () => { invitation = null; majBoutonInstaller(); toast('My memories est installé'); });
function majBoutonInstaller() {
  const z = $('#installer-zone');
  if (!z) return;
  z.innerHTML = invitation ? '<button type="button" class="btn installer" id="installer">Installer My memories sur cet appareil</button>' : '';
  const b = $('#installer');
  if (b) b.addEventListener('click', async () => { invitation.prompt(); await invitation.userChoice; invitation = null; majBoutonInstaller(); });
}

/* ---------- Capture rapide : texte, dictée, photo ---------- */
const dlg = $('#capture');
let photoChoisie = null;
let urlApercu = null;
function retirerPhoto() {
  photoChoisie = null;
  if (urlApercu) URL.revokeObjectURL(urlApercu);
  urlApercu = null;
  $('#capture-apercu').hidden = true;
  $('#capture-photo').value = '';
}
$('#capture-photo').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  retirerPhoto();
  photoChoisie = f;
  urlApercu = URL.createObjectURL(f);
  $('#capture-apercu img').src = urlApercu;
  $('#capture-apercu').hidden = false;
});
$('#capture-retirer').addEventListener('click', retirerPhoto);

// Dictée : visible seulement si le navigateur sait faire. Sur Android, une phrase par appui.
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
const btnDicter = $('#capture-dicter');
let reco = null;
let ecoute = false;
function arreterDictee() { if (reco && ecoute) { try { reco.stop(); } catch (e) { /* rien */ } } }
if (Reco) {
  btnDicter.hidden = false;
  btnDicter.addEventListener('click', () => {
    if (ecoute) { arreterDictee(); return; }
    const zone = $('#capture-texte');
    const avant = zone.value.trim();
    reco = new Reco();
    reco.lang = 'fr-FR';
    reco.interimResults = true;
    reco.onresult = (ev) => {
      let dit = '';
      for (const r of ev.results) dit += r[0].transcript;
      zone.value = (avant ? avant + ' ' : '') + dit.trim();
    };
    reco.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('Micro refusé : autorise-le pour My memories');
      else if (ev.error === 'network') toast('La dictée a besoin d\'internet');
      else if (ev.error === 'no-speech') toast('Je n\'ai rien entendu');
    };
    reco.onend = () => {
      ecoute = false;
      btnDicter.classList.remove('actif');
      btnDicter.querySelector('span').textContent = 'Dicter';
    };
    try {
      reco.start();
      ecoute = true;
      btnDicter.classList.add('actif');
      btnDicter.querySelector('span').textContent = 'J\'écoute';
      navigator.vibrate?.(8);
    } catch (e) { toast('La dictée n\'a pas pu démarrer'); }
  });
}

function ouvrirCapture() {
  $('#capture-texte').value = '';
  retirerPhoto();
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  setTimeout(() => $('#capture-texte').focus(), 40);
}
// La page « Mon cerveau » (raccourcis du téléphone) ouvre la capture rapide directement sur la photo ou la dictée.
window.addEventListener('mm:capture', (e) => {
  ouvrirCapture();
  if (e.detail === 'photo') $('#capture-photo').click();
  else if (e.detail === 'dicter' && !btnDicter.hidden) btnDicter.click();
});
function fermerCapture() {
  arreterDictee();
  if (dlg.open) dlg.close();
}
$('#capture-btn').addEventListener('click', ouvrirCapture);
$('#capture-annuler').addEventListener('click', fermerCapture);
dlg.addEventListener('click', (e) => { if (e.target === dlg) fermerCapture(); });
$('#capture-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  arreterDictee();
  const ok = await capturer($('#capture-texte').value, photoChoisie);
  if (!ok) { toast('Écris, dicte ou ajoute une photo'); return; }
  retirerPhoto();
  fermerCapture();
  route();
});
$('#capture-texte').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#capture-form').requestSubmit();
});

/* La palette Ctrl K (lot D de l'audit) : de partout, même depuis un champ ; chargée seulement quand on s'en sert.
   Pas pendant la capture rapide, qui a sa propre fenêtre. */
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k' && !dlg.open) {
    e.preventDefault();
    import('./palette.js').then((m) => m.ouvrirPalette({ toast }));
  }
});
window.addEventListener('mm:palette', () => import('./palette.js').then((m) => m.ouvrirPalette({ toast })));

/* Jeter un post-it : deux appuis, sans fenêtre système */
vue.addEventListener('click', async (e) => {
  const b = e.target.closest('.postit [data-jeter]'); // seulement les post-it de la Boîte (d'autres vues ont leur propre « Jeter »)
  if (!b) return;
  if (!b.classList.contains('sur')) {
    b.classList.add('sur'); b.textContent = 'Sûr ?';
    setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = 'Jeter'; } }, 3000);
    return;
  }
  await store.supprimer(b.dataset.jeter);
  toast('Jeté');
  vueBoite();
});

/* ---------- Navigation ---------- */
let espaceOuvert = null; // l'espace du registre affiché (voir espaces.js)
function go(h) { if (location.hash !== h) location.hash = h; else route(); }

/* Fluidité (lot G de l'audit, P3.1) : chaque étape de l'historique reçoit un numéro (history.state.mm) et sa position
   est notée quand on la quitte. En revenant en arrière (ou en avant), on retrouve sa place ; une nouvelle page s'ouvre
   en haut. Les positions vivent le temps de l'onglet (sessionStorage). */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const POSITIONS = 'mm.positions';
let positions = {};
try { positions = JSON.parse(sessionStorage.getItem(POSITIONS) || '{}'); } catch (e) { /* onglet privé : en mémoire seulement */ }
let etapeCourante = history.state?.mm || null;
const noterPosition = () => {
  if (!etapeCourante) return;
  positions[etapeCourante] = Math.round(window.scrollY);
  try { sessionStorage.setItem(POSITIONS, JSON.stringify(positions)); } catch (e) { /* rien */ }
};
addEventListener('pagehide', noterPosition);
function etapeArrivee() {
  const deja = history.state?.mm;
  if (deja) { etapeCourante = deja; return positions[deja] ?? 0; }
  etapeCourante = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  try { history.replaceState({ ...(history.state || {}), mm: etapeCourante }, ''); } catch (e) { /* rien */ }
  return 0;
}
function placer(y) {
  window.scrollTo(0, y);
  if (!y) return;
  // Une partie de l'écran peut arriver un peu après (carte Aujourd'hui, images) : on réessaie tant que la page est trop courte
  const debut = performance.now(), etape = etapeCourante;
  let bouge = false;
  const stop = () => { bouge = true; };
  addEventListener('wheel', stop, { once: true, passive: true });
  addEventListener('touchstart', stop, { once: true, passive: true });
  const essai = () => {
    if (bouge || etape !== etapeCourante || Math.abs(window.scrollY - y) < 2) return;
    window.scrollTo(0, y);
    if (performance.now() - debut < 1200) requestAnimationFrame(essai);
  };
  requestAnimationFrame(essai);
}
// Un fondu bref à chaque changement d'écran, coupé si l'appareil demande moins d'animations (voir .vue-entre)
function entrer() {
  vue.classList.remove('vue-entre');
  void vue.offsetWidth; // relance l'animation
  vue.classList.add('vue-entre');
}
vue.addEventListener('animationend', (e) => { if (e.target === vue) vue.classList.remove('vue-entre'); });

async function route() {
  noterPosition();
  const y = etapeArrivee();
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  fermerCapture();
  vue.onclick = vue.onchange = vue.onsubmit = null; // gestionnaires posés par l'Accueil
  if (a !== 'app') import('./hote.js').then((m) => m.quitter()).catch(() => {});
  const espace = espaceDeRoute(a), chemin = h.split('/').slice(1).join('/');
  if (espaceOuvert && espaceOuvert !== espace) { const avant = espaceOuvert; espaceOuvert = null; if (avant.quitter) await avant.module().then((m) => avant.quitter(m)).catch(() => {}); }
  $('#capture-btn').hidden = a === 'app' || Boolean(espace?.sansCapture?.(chemin)); // dans une app, le bouton + ne cache pas son contenu
  if (a === 'capture') { await vueAccueil(); ouvrirCapture(); history.replaceState(null, '', '#/'); }
  else if (a === 'malle' && b) await vueMalle(b);
  else if (a === 'boite') await vueMalle('boite');
  else if (a === 'nouveautes') await vueNouveautes();
  else if (a === 'reglages') await vueReglages();
  else if (a === 'accueil') { const m = await import('./menus.js'); m.rendreMenu(vue, { pied: pied() }); }
  else if ((a === 'n' || a === 's') && b) { const m = await import('./menus.js'); await m.rendreNoeud(vue, decodeURIComponent(h.split('/').slice(1).join('/')), { pied: pied(), toast }); }
  else if (a === 'pc') { const { rendreDossiers } = await import('./dossiers.js'); await rendreDossiers(vue, h.split('/').slice(1).join('/'), { pied: pied(), toast }); }
  else if (a === 'app' && b) { const { rendreApp } = await import('./hote.js'); await rendreApp(vue, decodeURIComponent(b), { pied: pied(), toast }); }
  else if (a === 'admin') { const { rendreAdmin } = await import('./admin.js'); await rendreAdmin(vue, b, h.split('/').slice(2).join('/'), { barre, pied, toast }); }
  else if (a === 'ressources') { const m = await import('./menus.js'); await m.rendreRessources(vue, b, { pied: pied() }); }
  else if (a === 'deco') { const { rendreAtelier } = await import('./atelier.js'); await rendreAtelier(vue, { barre, pied, toast }); }
  else if (espace) { espaceOuvert = espace; const [m] = await Promise.all([espace.module(), ...(espace.styles || []).map(feuille)]); await espace.rendre(m, vue, { pied: pied(), toast }, chemin); }
  else if (a === 'cabinet') { const { rendreCabinet } = await import('./curiosites.js'); await rendreCabinet(vue, { barre, pied }); }
  else await vueAccueil();
  entrer();
  placer(y);
}
window.addEventListener('hashchange', route);

/* ---------- Mises à jour automatiques ---------- */
function proposerMaj(reg) {
  const bandeau = $('#maj');
  bandeau.hidden = false;
  $('#maj-go').onclick = () => { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); };
}
async function brancherServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    if (reg.waiting && navigator.serviceWorker.controller) proposerMaj(reg);
    reg.addEventListener('updatefound', () => {
      const nv = reg.installing;
      nv?.addEventListener('statechange', () => {
        if (nv.state === 'installed' && navigator.serviceWorker.controller) proposerMaj(reg);
      });
    });
    let recharge = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recharge) { recharge = true; location.reload(); } });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  } catch (e) { /* hors https ou navigateur sans service worker */ }
}

/* ---------- Partage reçu d'une autre appli (voir sw.js, recevoirPartage) ---------- */
function annoncerPartage() {
  const p = new URLSearchParams(location.search);
  if (!p.has('recu')) return;
  const n = Number(p.get('recu'));
  history.replaceState(null, '', location.pathname + (location.hash || '#/boite'));
  const msg = n > 1 ? `${n} choses reçues dans la Boîte à trier`
    : n === 1 ? 'Reçu dans la Boîte à trier'
    : n === 0 ? 'Rien à ranger dans ce partage'
    : 'Le partage n\'a pas pu être rangé';
  setTimeout(() => toast(msg), 350);
}

/* ---------- Démarrage ---------- */
annoncerPartage();
brancherDecor();
installerNavigation();
import('./bourse.js').then((m) => m.installerBourse(toast)).catch((e) => console.error('Étiquette du solde', e));
setInterval(appliquerAmbiance, 10 * 60 * 1000);
// l'arborescence (pages, dossiers, apps) est lue dans la base avant le premier affichage
Promise.all([chargerVersion(), arbre.charger().catch((e) => console.error('Arborescence illisible', e))]).finally(route);
window.addEventListener('mm:arbre', () => { if (/^#\/(accueil|n\/|s\/|ressources)/.test(location.hash)) route(); });
// sauvegardes automatiques (point de restauration du jour, dossier du PC), quand l'appli est au calme
setTimeout(() => import('./sauvegarde.js').then((m) => m.auto()), 6000);
brancherServiceWorker();
