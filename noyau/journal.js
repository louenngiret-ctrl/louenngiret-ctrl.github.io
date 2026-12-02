// Le Journal : un grand onglet de My memories (#/journal), comme Mon cerveau et le tableau de bord.
// Pensé à partir du Notion « Mon journal » de Louenn (Écrits, catégories de journaux, modèles, affirmation, rappels,
// calendrier de journaling, humeurs), en carnet de papier :
//   #/journal                 le bureau : la page du jour à la bougie, l'étagère des carnets, les dernières pages
//   #/journal/carnet/<id>     un carnet ouvert : son sommaire, sa couverture, son papier
//   #/journal/page/<id>       une page, dans son carnet (l'éditeur : noyau/journal-editeur.js)
//   #/journal/ecrire/<date>   écrire une nouvelle page à cette date (?cat=<catégorie>&carnet=<id>)
//   #/journal/ecrits          retrouver : chercher, trier par carnet, catégorie, étiquette, humeur, mois
//   #/journal/calendrier      le calendrier de journaling : les pages et les humeurs de chaque jour
// Données : noyau/journal-donnees.js. Bougies : noyau/bougies.js.
import * as store from './store.js';
import * as jd from './journal-donnees.js';
import { bougie, basculer } from './bougies.js';
import { HUMEURS_LISTE } from './cerveau.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const J = new URL('../assets/journal/', import.meta.url).href;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a || 2000, (m || 1) - 1, j || 1); };
const dateLongue = (iso) => { const d = dateDe(iso); return `${cap(JOURS[d.getDay()])} ${d.getDate()} ${MOIS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}`; };
const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dateCourte = (iso) => { const d = dateDe(iso); return `${d.getDate()} ${MOIS_C[d.getMonth()]}`; };
const apercu = (p) => p.extrait ?? p.texte;
const coupe = (t, n = 140) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const humeur = (id) => HUMEURS_LISTE.find((h) => h[0] === id);
const AFFIRMATION = 'Je suis capable de surmonter chaque défi avec force et confiance, et chaque jour, je progresse vers mes objectifs.';

export const ONGLETS = [['bureau', 'Le bureau', '#/journal'], ['ecrits', 'Mes écrits', '#/journal/ecrits'], ['calendrier', 'Calendrier', '#/journal/calendrier']];

let editeur = null; // l'éditeur ouvert, détaché quand on change de page
let ctxG = {};

/* ---------- Le bandeau commun ---------- */
function tete(onglet, { fil = [], titre = 'Journal', sous = 'Ce que tu as vécu, à ta façon.' } = {}) {
  return `<header class="jr-tete">
    <nav class="jr-fil" aria-label="Fil d’Ariane"><a href="#/accueil">Accueil</a> › <a href="#/n/personnel">Personnel</a> › ${fil.length ? `<a href="#/journal">Journal</a>${fil.map(([n, l]) => ` › ${l ? `<a href="${esc(l)}">${esc(n)}</a>` : `<span>${esc(n)}</span>`}`).join('')}` : '<span>Journal</span>'}</nav>
    <h1 id="mm-titre">${esc(titre)}</h1>
    ${sous ? `<p class="jr-sous">${esc(sous)}</p>` : ''}
    <nav class="jr-intercalaires" aria-label="Le Journal">${ONGLETS.map(([id, n, l]) => `<a href="${l}"${id === onglet ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}<a href="#/n/personnel/humeurs" class="jr-inter-hum">Humeurs</a></nav>
  </header>`;
}

/* ---------- Couverture d'un carnet ---------- */
function couverture(c, { n = null, petite = false } = {}) {
  return `<span class="jr-couv c-${esc(c.couverture || 'cuir')}${petite ? ' petite' : ''}" style="--teinte:${Number(c.teinte) || 0}deg;--ruban:${esc(c.ruban || '#b3261e')}">
    <img src="${J}couvertures/${esc(c.couverture || 'cuir')}.webp" alt="" draggable="false">
    <span class="jr-couv-etiq"><b>${esc(c.titre || 'Carnet')}</b>${n !== null ? `<small>${pluriel(n, 'page')}</small>` : ''}</span>
    <i class="jr-couv-ruban" aria-hidden="true"></i>
  </span>`;
}

/* ================= Le bureau ================= */
async function rendreBureau(vue, { pied }) {
  const { carnets, pages } = await jd.tout();
  const cats = await jd.categories();
  const auj = jd.jour();
  const duJour = pages.filter((p) => p.date === auj);
  const hum = await jd.humeurDu(auj);
  const h = hum && humeur(hum.humeur);
  const affirmation = (await store.lireMeta('journal.affirmation').catch(() => null)) || AFFIRMATION;
  const rappels = (await store.lireMeta('journal.rappels').catch(() => null)) || [];
  // ce jour-là, les années ou les mois d'avant
  const souvenir = pages.find((p) => p.date !== auj && p.date.slice(5) === auj.slice(5)) || pages.find((p) => p.date < auj && p.date.slice(8) === auj.slice(8) && p.texte);
  const actifs = carnets.filter((c) => !c.archive), ranges = carnets.filter((c) => c.archive);
  const nb = (c) => pages.filter((p) => p.carnet === c.id).length;
  const d = new Date();

  vue.innerHTML = `<section class="jr jr-bureau" aria-labelledby="mm-titre">
    ${tete('bureau')}
    <div class="jr-scene">
      <div class="jr-col-princ">
        <section class="jr-du-jour" aria-labelledby="jr-dj-t">
          <div class="jr-bougie-g">${bougie('chandelier')}</div>
          <div class="jr-feuillet">
            <span class="scotch" data-cle="journal-jour" aria-hidden="true"></span>
            <p class="jr-dj-date"><span>${cap(JOURS[d.getDay()])}</span> ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}</p>
            <h2 id="jr-dj-t">${duJour.length ? 'Ta page du jour' : 'Écrire la page du jour'}</h2>
            ${h ? `<p class="jr-dj-hum"><span class="jr-pastille" style="--c:${h[2]}"></span>Aujourd’hui, tu te sens ${esc(h[1])}${hum.texte ? ` : « ${esc(hum.texte)} »` : ''}.</p>` : ''}
            ${duJour.length ? `<ul class="jr-dj-pages">${duJour.map((p) => `<li><a href="${jd.lienPage(p)}"><span class="jr-cat-pt" style="--k:${esc(jd.categorie(cats, p.categorie).teinte)}"></span>${esc(p.titre || jd.categorie(cats, p.categorie).nom)}<small>${esc(coupe(apercu(p), 70))}</small></a></li>`).join('')}</ul>` : ''}
            <p class="jr-dj-q">${duJour.length ? 'Ajouter une autre page :' : 'Quelle sorte de page ?'}</p>
            <div class="jr-onglets-cat">${cats.map((c) => `<a class="jr-cat-onglet" href="#/journal/ecrire/${auj}?cat=${encodeURIComponent(c.id)}" style="--k:${esc(c.teinte)}">${esc(c.nom)}</a>`).join('')}
              <a class="jr-cat-onglet blanche" href="#/journal/ecrire/${auj}?cat=general&vide=1">Page blanche</a></div>
          </div>
          <div class="jr-bougie-d">${bougie('pot-ambre')}</div>
        </section>

        <section class="jr-etagere-s" aria-labelledby="jr-et-t">
          <h2 id="jr-et-t" class="jr-h">Mes carnets</h2>
          <div class="jr-etagere">
            ${actifs.map((c) => `<a class="jr-livre" href="#/journal/carnet/${encodeURIComponent(c.id)}" aria-label="${esc(c.titre)}, ${pluriel(nb(c), 'page')}">${couverture(c, { n: nb(c) })}</a>`).join('')}
            <button type="button" class="jr-livre jr-livre-neuf" data-nouveau-carnet><span>+</span>Nouveau carnet</button>
            <img class="jr-etagere-deco" src="${J}decor/pile.webp" alt="" aria-hidden="true">
          </div>
          ${ranges.length ? `<details class="jr-ranges"><summary>Carnets rangés (${ranges.length})</summary><div class="jr-etagere petite">${ranges.map((c) => `<a class="jr-livre" href="#/journal/carnet/${encodeURIComponent(c.id)}">${couverture(c, { n: nb(c), petite: true })}</a>`).join('')}</div></details>` : ''}
        </section>

        <section class="jr-dernieres" aria-labelledby="jr-der-t">
          <h2 id="jr-der-t" class="jr-h">Dernières pages</h2>
          ${pages.length ? `<div class="jr-fiches">${pages.slice(0, 6).map((p) => fiche(p, cats, carnets)).join('')}</div><p class="jr-plus"><a href="#/journal/ecrits">Toutes mes pages (${pages.length})</a></p>`
            : '<p class="jr-vide">Pas encore de page. La première s’écrit juste au-dessus.</p>'}
        </section>
      </div>

      <aside class="jr-col-cote" aria-label="Sur le bureau">
        <figure class="jr-polaroid"><img src="${J}gif/g0.webp" alt="Une main qui écrit dans un carnet, en dessin animé" loading="lazy"><figcaption>écrire, un peu chaque jour</figcaption></figure>
        <section class="jr-affirmation" aria-labelledby="jr-aff-t">
          <h2 id="jr-aff-t">Affirmation</h2>
          <blockquote contenteditable="true" spellcheck="true" data-affirmation aria-label="Ton affirmation, modifiable">${esc(affirmation)}</blockquote>
        </section>
        <section class="jr-rappels" aria-labelledby="jr-rap-t">
          <h2 id="jr-rap-t">Rappels</h2>
          <ul>${rappels.map((r) => `<li><label><input type="checkbox" data-rappel="${esc(r.id)}"${r.fait ? ' checked' : ''}><span>${esc(r.texte)}</span></label><button type="button" data-rappel-x="${esc(r.id)}" aria-label="Retirer ${esc(r.texte)}">×</button></li>`).join('')}</ul>
          <form data-rappel-f><label class="sr" for="jr-rap">Nouveau rappel</label><input id="jr-rap" name="t" placeholder="+ un rappel" autocomplete="off" maxlength="80"></form>
        </section>
        ${souvenir ? `<section class="jr-souvenir"><h2>Ce jour-là</h2><a href="${jd.lienPage(souvenir)}"><b>${esc(dateLongue(souvenir.date))}</b><span>${esc(coupe(apercu(souvenir), 120)) || 'Une page sans mots, mais pleine d’images.'}</span></a></section>` : ''}
        <div class="jr-bougie-coupe">${bougie('coupe')}</div>
      </aside>
    </div>
  </section>${pied}`;

  vue.onclick = async (e) => {
    if (e.target.closest('[data-souffler]')) { basculer(e.target.closest('[data-souffler]')); return; }
    if (e.target.closest('[data-nouveau-carnet]')) { const c = await jd.nouveauCarnet({ titre: carnets.length ? 'Nouveau carnet' : 'Journal général' }); location.hash = `#/journal/carnet/${encodeURIComponent(c.id)}?reglages=1`; return; }
    const x = e.target.closest('[data-rappel-x]');
    if (x) { await store.ecrireMeta('journal.rappels', rappels.filter((r) => r.id !== x.dataset.rappelX)); rendreBureau(vue, { pied }); }
  };
  vue.onchange = async (e) => {
    const r = e.target.closest('[data-rappel]'); if (!r) return;
    const l = rappels.map((x) => (x.id === r.dataset.rappel ? { ...x, fait: r.checked } : x));
    await store.ecrireMeta('journal.rappels', l); navigator.vibrate?.(8);
  };
  vue.onsubmit = async (e) => {
    if (!e.target.matches('[data-rappel-f]')) return;
    e.preventDefault();
    const t = new FormData(e.target).get('t').trim(); if (!t) return;
    await store.ecrireMeta('journal.rappels', [...rappels, { id: store.nouvelId(), texte: t, fait: false }]);
    await rendreBureau(vue, { pied }); $('#jr-rap', vue)?.focus();
  };
  const aff = $('[data-affirmation]', vue);
  aff.addEventListener('blur', () => store.ecrireMeta('journal.affirmation', aff.textContent.trim() || AFFIRMATION));
  aff.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aff.blur(); } });
}

function fiche(p, cats, carnets) {
  const k = jd.categorie(cats, p.categorie), c = carnets.find((x) => x.id === p.carnet);
  return `<a class="jr-fiche" href="${jd.lienPage(p)}" style="--k:${esc(k.teinte)}">
    <span class="jr-fiche-date">${esc(dateCourte(p.date))}<small>${dateDe(p.date).getFullYear()}</small></span>
    <span class="jr-fiche-corps"><span class="jr-tampon-cat">${esc(k.nom)}</span><b>${esc(p.titre || coupe(apercu(p), 40) || 'Page sans titre')}</b>
      <span class="jr-fiche-ext">${esc(coupe(apercu(p), 110))}</span>
      <small>${esc(c?.titre || '')}${(p.etiquettes || []).length ? ` · ${p.etiquettes.map((t) => `#${esc(t)}`).join(' ')}` : ''}${(p.objets || []).length ? ` · ${pluriel(p.objets.length, 'décoration')}` : ''}</small></span>
  </a>`;
}

/* ================= Un carnet ouvert (et une de ses pages) ================= */
async function rendreCarnet(vue, { pied, toast }, carnetId, pageId, opts = {}) {
  const { carnets, pages } = await jd.tout();
  let page = pageId ? await jd.lire(pageId) : null;
  if (page && page.jete) page = null;
  const carnet = carnets.find((c) => c.id === (page?.carnet || carnetId)) || (page ? await jd.carnetParDefaut() : null);
  if (!carnet) { vue.innerHTML = `<section class="jr">${tete('bureau', { fil: [['Introuvable']] , titre: 'Carnet introuvable', sous: '' })}<p class="jr-vide"><a href="#/journal">Revenir au bureau</a></p></section>${pied}`; return; }
  const cats = await jd.categories();
  const siennes = pages.filter((p) => p.carnet === carnet.id);
  const filtre = opts.cat || '';
  const vues = siennes.filter((p) => !filtre || p.categorie === filtre);
  // le sommaire, mois par mois
  const parMois = new Map();
  vues.forEach((p) => { const k = p.date.slice(0, 7); if (!parMois.has(k)) parMois.set(k, []); parMois.get(k).push(p); });
  const auj = jd.jour();

  vue.innerHTML = `<section class="jr jr-carnet${page ? ' avec-page' : ''}" aria-labelledby="mm-titre">
    ${tete('', { fil: [[carnet.titre, page ? `#/journal/carnet/${encodeURIComponent(carnet.id)}` : null], ...(page ? [[page.titre || dateLongue(page.date)]] : [])], titre: page ? (page.titre || dateLongue(page.date)) : carnet.titre, sous: '' })}
    <div class="jr-livre-ouvert" style="--ruban:${esc(carnet.ruban || '#b3261e')}">
      <aside class="jr-sommaire" aria-label="Sommaire du carnet">
        <div class="jr-som-tete">
          <a class="jr-som-couv" href="#/journal/carnet/${encodeURIComponent(carnet.id)}" aria-label="Le carnet ${esc(carnet.titre)}">${couverture(carnet, { petite: true })}</a>
          <div><h2>${esc(carnet.titre)}</h2><p>${pluriel(siennes.length, 'page')}${carnet.archive ? ' · rangé' : ''}</p>
            <button type="button" class="btn-sobre jr-perso" data-perso aria-expanded="false">Personnaliser</button></div>
        </div>
        <form class="jr-perso-f" data-perso-f hidden></form>
        <div class="jr-som-nouv">
          <label class="sr" for="jr-nv-cat">Sorte de page</label>
          <select id="jr-nv-cat">${cats.map((c) => `<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}<option value="__vide">Page blanche</option></select>
          <button type="button" class="btn" data-nouvelle-page>Nouvelle page</button>
        </div>
        <nav class="jr-som-filtres" aria-label="Catégories">${[['', 'Toutes'], ...cats.filter((c) => siennes.some((p) => p.categorie === c.id)).map((c) => [c.id, c.nom])].map(([id, n]) => `<a href="#/journal/carnet/${encodeURIComponent(carnet.id)}${id ? `?cat=${encodeURIComponent(id)}` : ''}"${filtre === id ? ' aria-current="true"' : ''}>${esc(n)}</a>`).join('')}</nav>
        ${parMois.size ? [...parMois].map(([m, l]) => `<h3 class="jr-som-mois">${cap(MOIS[Number(m.slice(5)) - 1])} ${m.slice(0, 4)}</h3><ol class="jr-som-liste">${l.map((p) => `<li><a href="${jd.lienPage(p)}"${p.id === page?.id ? ' aria-current="page"' : ''} style="--k:${esc(jd.categorie(cats, p.categorie).teinte)}"><span class="jr-som-j">${dateDe(p.date).getDate()}</span><span class="jr-som-t">${esc(p.titre || jd.categorie(cats, p.categorie).nom)}<small>${esc(coupe(apercu(p), 60))}</small></span>${p.date === auj ? '<span class="jr-som-auj">aujourd’hui</span>' : ''}</a></li>`).join('')}</ol>`).join('')
          : `<p class="jr-vide">${filtre ? 'Aucune page de cette catégorie ici.' : 'Ce carnet est encore vierge.'}</p>`}
      </aside>
      <div class="jr-page-zone">${page ? '<div data-editeur></div>' : `<div class="jr-page-vide"><div class="jr-feuille" data-papier="${esc(carnet.papier || 'ligne')}"><p>Choisis une page dans le sommaire,<br>ou commence-en une nouvelle.</p><a class="btn" href="#/journal/ecrire/${auj}?carnet=${encodeURIComponent(carnet.id)}&cat=general">Écrire la page du jour</a></div></div>`}</div>
    </div>
    ${page ? `<div class="jr-page-actions">
      <a class="btn-sobre" href="#/journal/carnet/${encodeURIComponent(carnet.id)}">Retour au sommaire</a>
      <label class="jr-deplacer"><span>Carnet</span><select data-deplacer>${carnets.map((c) => `<option value="${esc(c.id)}"${c.id === carnet.id ? ' selected' : ''}>${esc(c.titre)}</option>`).join('')}</select></label>
      <button type="button" class="btn-sobre jr-jeter" data-jeter-page>Jeter cette page</button>
    </div>` : ''}
  </section>${pied}`;

  if (page) {
    editeur = await (await import('./journal-editeur.js')).monterEditeur($('[data-editeur]', vue), page, { carnet, toast });
  }

  const persoF = $('[data-perso-f]', vue);
  function dessinerPerso() {
    persoF.innerHTML = `<label>Nom du carnet<input name="titre" value="${esc(carnet.titre)}" maxlength="50" required></label>
      <fieldset><legend>Couverture</legend><div class="jr-couvs">${jd.COUVERTURES.map(([id, n]) => `<label class="jr-couv-choix"><input type="radio" name="couverture" value="${id}"${carnet.couverture === id ? ' checked' : ''}><img src="${J}couvertures/${id}.webp" alt="" style="filter:hue-rotate(${Number(carnet.teinte) || 0}deg)"><span>${esc(n)}</span></label>`).join('')}</div></fieldset>
      <label>Teinte de la couverture<input type="range" name="teinte" min="-180" max="180" step="5" value="${Number(carnet.teinte) || 0}"></label>
      <label>Papier<select name="papier">${jd.PAPIERS.map(([id, n]) => `<option value="${id}"${carnet.papier === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>Écriture<select name="police">${jd.POLICES.map(([f, n]) => `<option value="${esc(f)}"${carnet.police === f ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>Encre<select name="encre">${jd.ENCRES.map(([c, n]) => `<option value="${c}"${carnet.encre === c ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>Ruban (signet)<input type="color" name="ruban" value="${esc(carnet.ruban || '#b3261e')}"></label>
      <div class="jr-perso-b"><button class="btn">Garder</button>
        <button type="button" class="btn-sobre" data-ranger>${carnet.archive ? 'Ressortir le carnet' : 'Ranger le carnet'}</button>
        ${siennes.length ? '' : '<button type="button" class="btn-sobre jr-jeter" data-jeter-carnet>Jeter ce carnet vide</button>'}</div>`;
  }
  const ouvrirPerso = () => { dessinerPerso(); persoF.hidden = false; $('[data-perso]', vue).setAttribute('aria-expanded', 'true'); persoF.querySelector('input')?.focus(); };
  if (opts.reglages) ouvrirPerso();
  persoF.addEventListener('input', (e) => { if (e.target.name === 'teinte') $$('.jr-couv-choix img', persoF).forEach((im) => { im.style.filter = `hue-rotate(${e.target.value}deg)`; }); });
  persoF.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(persoF);
    Object.assign(carnet, { titre: f.get('titre').trim() || carnet.titre, couverture: f.get('couverture') || carnet.couverture, teinte: Number(f.get('teinte')) || 0, papier: f.get('papier'), police: f.get('police'), encre: f.get('encre'), ruban: f.get('ruban') });
    await jd.ecrire(carnet);
    toast('Carnet gardé');
    route(vue, ctxG, page ? 'page' : 'carnet', page ? page.id : carnet.id);
  });

  vue.onclick = async (e) => {
    if (e.target.closest('[data-souffler]')) return;
    if (e.target.closest('[data-perso]')) { if (persoF.hidden) ouvrirPerso(); else { persoF.hidden = true; e.target.closest('[data-perso]').setAttribute('aria-expanded', 'false'); } return; }
    if (e.target.closest('[data-ranger]')) { carnet.archive = !carnet.archive; await jd.ecrire(carnet); toast(carnet.archive ? 'Carnet rangé (il reste sur le bureau, en bas de l’étagère)' : 'Carnet ressorti'); location.hash = '#/journal'; return; }
    const jc = e.target.closest('[data-jeter-carnet]');
    if (jc) { if (!jc.classList.contains('sur')) { jc.classList.add('sur'); jc.textContent = 'Sûr ? Touche encore'; return; } await store.supprimer(carnet.id); location.hash = '#/journal'; return; }
    if (e.target.closest('[data-nouvelle-page]')) {
      const v = $('#jr-nv-cat', vue).value;
      location.hash = `#/journal/ecrire/${auj}?carnet=${encodeURIComponent(carnet.id)}&cat=${encodeURIComponent(v === '__vide' ? 'general' : v)}${v === '__vide' ? '&vide=1' : ''}`;
      return;
    }
    const jp = e.target.closest('[data-jeter-page]');
    if (jp) {
      if (!jp.classList.contains('sur')) { jp.classList.add('sur'); jp.textContent = 'Sûr ? Elle ira dans les pages jetées'; setTimeout(() => { if (jp.isConnected) { jp.classList.remove('sur'); jp.textContent = 'Jeter cette page'; } }, 3500); return; }
      const p = editeur?.page() || page; await editeur?.detacher(); editeur = null;
      await jd.ecrire({ ...p, jete: true, jeteLe: Date.now() });
      toast('Page jetée : tu la retrouves dans « Mes écrits », tout en bas');
      location.hash = `#/journal/carnet/${encodeURIComponent(carnet.id)}`;
    }
  };
  vue.onchange = async (e) => {
    const d = e.target.closest('[data-deplacer]'); if (!d || !page) return;
    const p = editeur?.page() || page; await editeur?.detacher(); editeur = null;
    await jd.ecrire({ ...p, carnet: d.value });
    toast('Page rangée dans un autre carnet');
    route(vue, ctxG, 'page', p.id);
  };
  vue.onsubmit = null;
}

/* ================= Mes écrits : retrouver ================= */
async function rendreEcrits(vue, { pied, toast }, f = {}) {
  const { carnets, pages, jetees } = await jd.tout();
  const cats = await jd.categories();
  const etiqs = [...new Set(pages.flatMap((p) => p.etiquettes || []))].sort((a, b) => a.localeCompare(b, 'fr'));
  const humeurs = new Map(((await store.parIndex('elements', 'malle', jd.HUMEURS).catch(() => [])) || []).filter((e) => e.genre === 'humeur').map((e) => [e.date, e.humeur]));
  const mois = [...new Set(pages.map((p) => p.date.slice(0, 7)))];
  const plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const filtrer = () => pages.filter((p) => (!f.q || plat(`${p.titre} ${p.texte} ${p.mot} ${(p.etiquettes || []).join(' ')}`).includes(plat(f.q)))
    && (!f.carnet || p.carnet === f.carnet) && (!f.cat || p.categorie === f.cat) && (!f.etiq || (p.etiquettes || []).includes(f.etiq))
    && (!f.hum || humeurs.get(p.date) === f.hum) && (!f.mois || p.date.startsWith(f.mois)));
  const anciensFichiers = await import('./fichiers.js').then((m) => m.lister(jd.MALLE)).catch(() => []);

  const sel = (nom, l, v, tous) => `<label><span>${tous}</span><select name="${nom}"><option value="">Tous</option>${l.map(([id, n]) => `<option value="${esc(id)}"${id === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  vue.innerHTML = `<section class="jr jr-ecrits" aria-labelledby="mm-titre">
    ${tete('ecrits', { titre: 'Mes écrits', sous: 'Toutes tes pages, de tous tes carnets.' })}
    <div class="jr-tiroir-fiches">
      <form class="jr-filtres" data-filtres role="search">
        <label class="jr-q"><span class="sr">Chercher dans mes pages</span><input type="search" name="q" value="${esc(f.q || '')}" placeholder="Chercher un mot, un souvenir…" autocomplete="off"></label>
        <div class="jr-filtres-sel">
          ${sel('carnet', carnets.map((c) => [c.id, c.titre]), f.carnet, 'Carnet')}
          ${sel('cat', cats.map((c) => [c.id, c.nom]), f.cat, 'Catégorie')}
          ${sel('etiq', etiqs.map((t) => [t, `#${t}`]), f.etiq, 'Étiquette')}
          ${sel('hum', HUMEURS_LISTE.map(([id, n]) => [id, n]), f.hum, 'Humeur')}
          ${sel('mois', mois.map((m) => [m, `${cap(MOIS[Number(m.slice(5)) - 1])} ${m.slice(0, 4)}`]), f.mois, 'Mois')}
        </div>
      </form>
      <div data-resultats></div>
    </div>
    <details class="jr-cats-g">
      <summary>Catégories de pages</summary>
      <p class="petit">Les sortes de pages proposées sur le bureau. Chacune garde son modèle de départ.</p>
      <form data-cats-f><ul class="jr-cats-l">${cats.map((c, i) => `<li><input type="color" name="t${i}" value="${esc(c.teinte)}" aria-label="Couleur de ${esc(c.nom)}"><input name="n${i}" value="${esc(c.nom)}" maxlength="30" aria-label="Nom de la catégorie">${cats.length > 1 ? `<button type="button" data-cat-x="${i}" aria-label="Retirer ${esc(c.nom)}">×</button>` : ''}</li>`).join('')}</ul>
        <div class="jr-cats-b"><input name="nouvelle" placeholder="Nouvelle catégorie" maxlength="30"><button class="btn">Garder</button></div></form>
    </details>
    ${jetees.length ? `<details class="jr-jetees"><summary>Pages jetées (${jetees.length})</summary><ul>${jetees.sort((a, b) => (b.jeteLe || 0) - (a.jeteLe || 0)).map((p) => `<li><span>${esc(dateLongue(p.date))} · ${esc(p.titre || coupe(p.texte, 40) || 'sans titre')}</span><button type="button" class="btn-sobre" data-reprendre="${esc(p.id)}">Reprendre</button><button type="button" class="btn-sobre jr-jeter" data-effacer="${esc(p.id)}">Effacer</button></li>`).join('')}</ul></details>` : ''}
    ${anciensFichiers.length ? `<details class="jr-jetees"><summary>Fichiers de l’ancienne page Journal (${anciensFichiers.length})</summary><ul>${anciensFichiers.map((x) => `<li><span>${esc(x.nom)}</span><a class="btn-sobre" data-fichier="${esc(x.id)}" href="#" download="${esc(x.nom)}">Ouvrir</a></li>`).join('')}</ul></details>` : ''}
  </section>${pied}`;

  const res = $('[data-resultats]', vue);
  const dessiner = () => {
    const l = filtrer();
    res.innerHTML = l.length ? `<p class="jr-compte">${pluriel(l.length, 'page')}</p><div class="jr-fiches">${l.slice(0, 200).map((p) => fiche(p, cats, carnets)).join('')}</div>`
      : `<p class="jr-vide">${pages.length ? 'Aucune page ne correspond.' : 'Pas encore de page écrite.'}</p>`;
  };
  dessiner();
  const form = $('[data-filtres]', vue);
  const lireF = () => { const d = new FormData(form); Object.assign(f, Object.fromEntries(['q', 'carnet', 'cat', 'etiq', 'hum', 'mois'].map((k) => [k, d.get(k) || '']))); };
  form.addEventListener('input', () => { lireF(); dessiner(); });
  form.addEventListener('submit', (e) => e.preventDefault());

  vue.onclick = async (e) => {
    const r = e.target.closest('[data-reprendre]');
    if (r) { const p = await jd.lire(r.dataset.reprendre); await jd.ecrire({ ...p, jete: false }); toast('Page reprise'); return rendreEcrits(vue, { pied, toast }, f); }
    const x = e.target.closest('[data-effacer]');
    if (x) { if (!x.classList.contains('sur')) { x.classList.add('sur'); x.textContent = 'Sûr ?'; return; } await store.supprimer(x.dataset.effacer); return rendreEcrits(vue, { pied, toast }, f); }
    const cx = e.target.closest('[data-cat-x]');
    if (cx) { const l = cats.filter((_, i) => i !== Number(cx.dataset.catX)); await jd.ecrireCategories(l); return rendreEcrits(vue, { pied, toast }, f); }
    const fi = e.target.closest('[data-fichier]');
    if (fi) { e.preventDefault(); const x2 = anciensFichiers.find((y) => y.id === fi.dataset.fichier); if (x2) { const u = URL.createObjectURL(x2.blob); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60e3); } }
  };
  vue.onsubmit = async (e) => {
    if (!e.target.matches('[data-cats-f]')) return;
    e.preventDefault();
    const d = new FormData(e.target);
    const l = cats.map((c, i) => ({ ...c, nom: (d.get(`n${i}`) || c.nom).trim() || c.nom, teinte: d.get(`t${i}`) || c.teinte }));
    const n = (d.get('nouvelle') || '').trim();
    if (n) l.push({ id: `c-${store.nouvelId().slice(0, 8)}`, nom: n, teinte: '#7a6a58', modele: '' });
    await jd.ecrireCategories(l); toast('Catégories gardées');
    rendreEcrits(vue, { pied, toast }, f);
  };
  vue.onchange = null;
}

/* ================= Le calendrier de journaling ================= */
async function rendreCalendrier(vue, { pied }, moisISO) {
  const { pages } = await jd.tout();
  const cats = await jd.categories();
  const humeurs = new Map(((await store.parIndex('elements', 'malle', jd.HUMEURS).catch(() => [])) || []).filter((e) => e.genre === 'humeur').map((e) => [e.date, e]));
  const auj = jd.jour();
  const m = /^\d{4}-\d{2}$/.test(moisISO || '') ? moisISO : auj.slice(0, 7);
  const premier = dateDe(`${m}-01`), dec = (premier.getDay() + 6) % 7, nbj = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate();
  const decale = (k) => { const d = new Date(premier.getFullYear(), premier.getMonth() + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const parJour = new Map(); pages.forEach((p) => { if (!parJour.has(p.date)) parJour.set(p.date, []); parJour.get(p.date).push(p); });
  const duMois = pages.filter((p) => p.date.startsWith(m));
  const joursEcrits = new Set(duMois.map((p) => p.date)).size;
  // série : jours d'affilée avec au moins une page, jusqu'à aujourd'hui (ou hier)
  let serie = 0; { const d = new Date(); if (!parJour.has(jd.jour(d))) d.setDate(d.getDate() - 1); while (parJour.has(jd.jour(d))) { serie++; d.setDate(d.getDate() - 1); } }
  let cases = '';
  for (let i = 0; i < dec; i++) cases += '<span class="jr-cal-c vide" aria-hidden="true"></span>';
  for (let j = 1; j <= nbj; j++) {
    const iso = `${m}-${String(j).padStart(2, '0')}`, l = parJour.get(iso) || [], h = humeurs.get(iso), hh = h && humeur(h.humeur);
    cases += `<button type="button" class="jr-cal-c${iso === auj ? ' auj' : ''}${l.length ? ' ecrit' : ''}" data-jour="${iso}" style="${hh ? `--h:${hh[2]}` : ''}" aria-label="${j} ${MOIS[premier.getMonth()]}${l.length ? `, ${pluriel(l.length, 'page')}` : ''}${hh ? `, humeur ${hh[1]}` : ''}">
      <span class="jr-cal-n">${j}</span>${l.length ? `<span class="jr-cal-pages">${l.slice(0, 4).map((p) => `<i style="--k:${esc(jd.categorie(cats, p.categorie).teinte)}"></i>`).join('')}</span>` : ''}</button>`;
  }
  vue.innerHTML = `<section class="jr jr-calendrier" aria-labelledby="mm-titre">
    ${tete('calendrier', { titre: 'Calendrier du journal', sous: 'Un jour, une couleur, des pages.' })}
    <div class="jr-cal">
      <header class="jr-cal-tete">
        <a class="jr-cal-fl" href="#/journal/calendrier/${decale(-1)}" aria-label="Mois précédent">‹</a>
        <h2>${cap(MOIS[premier.getMonth()])} ${premier.getFullYear()}</h2>
        <a class="jr-cal-fl" href="#/journal/calendrier/${decale(1)}" aria-label="Mois suivant">›</a>
      </header>
      <p class="jr-cal-bilan">${pluriel(joursEcrits, 'jour')} écrit${joursEcrits > 1 ? 's' : ''} ce mois-ci${serie > 1 ? ` · ${serie} jours d’affilée` : ''}</p>
      <div class="jr-cal-grille"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${cases}</div>
      <p class="jr-cal-legende">Le fond du jour prend la couleur de ton humeur. Les petits traits sont les pages, à la couleur de leur catégorie.</p>
    </div>
    <div class="jr-cal-jour" data-cal-jour aria-live="polite"></div>
  </section>${pied}`;
  const dessinerJour = (iso) => {
    const l = parJour.get(iso) || [], h = humeurs.get(iso), hh = h && humeur(h.humeur);
    $$('.jr-cal-c', vue).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.jour === iso)));
    $('[data-cal-jour]', vue).innerHTML = `<h3>${esc(dateLongue(iso))}</h3>
      ${hh ? `<p class="jr-dj-hum"><span class="jr-pastille" style="--c:${hh[2]}"></span>${esc(cap(hh[1]))}${h.texte ? ` : « ${esc(h.texte)} »` : ''}</p>` : ''}
      ${l.length ? `<div class="jr-fiches">${l.map((p) => fiche(p, cats, [])).join('')}</div>` : '<p class="jr-vide">Aucune page ce jour-là.</p>'}
      <div class="jr-onglets-cat">${cats.map((c) => `<a class="jr-cat-onglet" href="#/journal/ecrire/${iso}?cat=${encodeURIComponent(c.id)}" style="--k:${esc(c.teinte)}">${esc(c.nom)}</a>`).join('')}</div>`;
  };
  dessinerJour(m === auj.slice(0, 7) ? auj : `${m}-01`);
  vue.onclick = (e) => { const b = e.target.closest('[data-jour]'); if (b) dessinerJour(b.dataset.jour); };
  vue.onchange = vue.onsubmit = null;
}

/* ================= Aiguillage ================= */
async function route(vue, ctx, a, b) {
  if (editeur) { await editeur.detacher(); editeur = null; }
  const [chemin, requete = ''] = String(a || '').split('?');
  const p = new URLSearchParams(requete || (String(b || '').split('?')[1] || ''));
  const arg = String(b || '').split('?')[0];
  vue.onclick = vue.onchange = vue.onsubmit = null;
  if (chemin === 'carnet') return rendreCarnet(vue, ctx, decodeURIComponent(arg), null, { cat: p.get('cat') || '', reglages: p.has('reglages') });
  if (chemin === 'page') return rendreCarnet(vue, ctx, null, decodeURIComponent(arg));
  if (chemin === 'ecrits') return rendreEcrits(vue, ctx, { q: p.get('q') || '', etiq: p.get('etiq') || '' });
  if (chemin === 'calendrier') return rendreCalendrier(vue, ctx, arg);
  if (chemin === 'ecrire') {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(arg) ? arg : jd.jour();
    const page = await jd.nouvellePage({ date, carnet: p.get('carnet') || undefined, categorie: p.get('cat') || 'general', modele: !p.has('vide') });
    history.replaceState(null, '', jd.lienPage(page));
    return rendreCarnet(vue, ctx, null, page.id);
  }
  return rendreBureau(vue, ctx);
}

/** Point d'entrée (noyau/app.js) : h = ce qui suit « #/journal/ ». */
export async function rendreJournal(vue, ctx, h = '') {
  ctxG = ctx;
  const n = await jd.migrer().catch(() => 0);
  if (n) ctx.toast?.(`${pluriel(n, 'ancienne note')} du Journal ${n > 1 ? 'sont devenues' : 'est devenue'} des pages, dans « Journal général »`);
  const [a, ...reste] = String(h || '').split('/');
  await route(vue, ctx, a, reste.join('/'));
}
// quitter le Journal (autre onglet) : la page ouverte est gardée
export async function quitterJournal() { if (editeur) { await editeur.detacher(); editeur = null; } }
