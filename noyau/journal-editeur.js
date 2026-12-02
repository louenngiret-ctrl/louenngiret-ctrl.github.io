// L'éditeur d'une page du Journal : une vraie feuille de carnet.
//   - le texte : un traitement de texte (polices, tailles, encres, surligneurs, gras, italique, souligné, barré,
//     titres, citations, listes, cases à cocher, alignement, liens), mis en forme dans « html » ;
//   - les objets posés sur la feuille (stickers, papiers, scotch, photos, GIF, bougies, petits mots) : déplacés,
//     agrandis, tournés, devant ou derrière le texte. Leur place est gardée en fraction de la largeur de la feuille,
//     pour que la composition reste la même sur le PC et sur le téléphone.
// Deux façons de toucher la feuille : « Écrire » (le texte et les petits mots) et « Disposer » (les objets).
// Tout est enregistré tout seul sur l'appareil, une demi-seconde après la dernière modification.
import * as store from './store.js';
import * as arbre from './arbre.js';
import * as jd from './journal-donnees.js';
import { bougie, basculer, BOUGIES, srcBougie } from './bougies.js';
import { HUMEURS_LISTE } from './cerveau.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const J = new URL('../assets/journal/', import.meta.url).href;
const DECO = new URL('../assets/deco/', import.meta.url).href;

/* ---------- Le tiroir à décorations ---------- */
const NB_STICKERS = 39, NB_PAPIERS = 23, NB_WASHI = 14, NB_GIF = 4;
export const TIROIR = {
  stickers: { nom: 'Stickers', items: Array.from({ length: NB_STICKERS }, (_, i) => ({ k: 'sticker', src: `stickers/s${i}.webp`, w: 0.24 })) },
  papiers: {
    nom: 'Papiers et scotch',
    items: [...Array.from({ length: NB_WASHI }, (_, i) => ({ k: 'washi', src: `deco:washi/w${i}.webp`, w: 0.3 })),
      ...Array.from({ length: NB_PAPIERS }, (_, i) => ({ k: 'papier', src: `papiers/p${i}.webp`, w: i < 12 ? 0.5 : 0.42 }))],
  },
  bougies: { nom: 'Bougies', items: Object.keys(BOUGIES).map((n) => ({ k: 'bougie', src: n, w: n === 'coupe' ? 0.42 : n.startsWith('chand') || n.startsWith('bougie') ? 0.14 : 0.24 })) },
  mots: {
    nom: 'Petits mots',
    items: [['postit', 'Post-it'], ['etiquette', 'Étiquette'], ['ticket', 'Ticket'], ['dechire', 'Bout de papier'], ['machine', 'Bande tapée']].map(([s, n]) => ({ k: 'note', style: s, nom: n, w: s === 'machine' ? 0.5 : 0.36 })),
  },
  images: { nom: 'Images et GIF', items: Array.from({ length: NB_GIF }, (_, i) => ({ k: 'gif', src: `gif/g${i}.webp`, w: 0.46, style: 'polaroid' })) },
};
const srcDe = (o) => (o.k === 'bougie' ? srcBougie(o.src) : String(o.src || '').startsWith('deco:') ? DECO + o.src.slice(5) : J + o.src);

/* ---------- Nettoyer le HTML (ce qui est collé, ce qui est relu) ---------- */
const BALISES = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'SPAN', 'FONT', 'DIV', 'HR', 'MARK', 'SUB', 'SUP']);
const STYLES = ['color', 'background-color', 'font-family', 'font-size', 'text-align', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line'];
export function nettoyer(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
  const racine = doc.body.firstChild;
  const marcher = (n) => {
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1) { c.remove(); return; }
      if (!BALISES.has(c.tagName)) {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|IMG|svg|VIDEO|AUDIO|TEMPLATE|LINK|META)$/i.test(c.tagName)) { c.remove(); return; }
        marcher(c); c.replaceWith(...c.childNodes); return;
      }
      [...c.attributes].forEach((a) => {
        const nom = a.name.toLowerCase();
        if (nom === 'style') {
          const s = c.style, garde = STYLES.map((p) => (s.getPropertyValue(p) ? `${p}:${s.getPropertyValue(p)}` : '')).filter(Boolean).join(';');
          if (garde && !/url\(|expression/i.test(garde)) c.setAttribute('style', garde); else c.removeAttribute('style');
        } else if (nom === 'class') {
          const k = a.value.split(/\s+/).filter((x) => /^(jr-[a-z-]+|fait)$/.test(x)).join(' ');
          if (k) c.setAttribute('class', k); else c.removeAttribute('class');
        } else if (nom === 'href' && c.tagName === 'A') {
          if (!/^(https?:|mailto:|#)/i.test(a.value.trim())) c.removeAttribute('href');
        } else if (!(c.tagName === 'FONT' && ['face', 'color', 'size'].includes(nom))) c.removeAttribute(a.name);
      });
      if (c.tagName === 'A') { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
      marcher(c);
    });
  };
  marcher(racine);
  return racine.innerHTML;
}

/* ---------- Ce qui est relié à la page (Calendrier, Organisation, Projets…) ---------- */
const SORTES = [
  ['rdv', 'Rendez-vous'], ['tache', 'Tâche'], ['objectif', 'Objectif'], ['projet', 'Projet'], ['habitude', 'Habitude'], ['idee', 'Idée'], ['page', 'Page'],
];
async function reliables() {
  const tout = await store.tout().catch(() => []);
  const l = [];
  for (const e of tout) {
    if (e.malle === 'agenda' && e.type === 'evenement') l.push({ malle: 'agenda', id: e.id, titre: e.titre, sorte: 'rdv', date: e.date, detail: e.date ? new Date(`${e.date}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + (e.heure ? `, ${e.heure}` : '') : '' });
    else if (e.bloc === 'case' && String(e.texte || '').trim() && !e.migre && e.malle !== jd.MALLE) l.push({ malle: e.malle, id: e.id, titre: e.texte, sorte: 'tache', detail: e.coche ? 'faite' : 'à faire' });
    else if (e.type === 'donnee' && ['objectif', 'projet', 'habitude', 'idee'].includes(e.genre)) l.push({ malle: e.malle, id: e.id, titre: e.titre || e.texte, sorte: e.genre, detail: e.etat || e.echeance || '' });
  }
  arbre.tous().filter((n) => n.type === 'page' && !n.corbeille && n.id !== jd.MALLE).forEach((n) => l.push({ malle: n.id, id: `page:${n.id}`, titre: n.nom, sorte: 'page', detail: arbre.noeud(n.parent)?.nom || '' }));
  return l.filter((x) => String(x.titre || '').trim());
}
export function lienVers(x) {
  if (x.malle === 'agenda') { const r = arbre.noeud('organisation/rendez-vous'); return r && !r.corbeille ? arbre.lienDe(r) : '#/'; }
  const p = arbre.noeud(x.malle);
  return p && !p.corbeille ? arbre.lienDe(p) : '#/accueil';
}
const sorteNom = (s) => (SORTES.find((x) => x[0] === s) || ['', 'Lien'])[1];

/* ---------- Icônes de la trousse ---------- */
const I = {
  gras: '<b style="font:700 18px Georgia,serif">G</b>', italique: '<i style="font:italic 18px Georgia,serif">I</i>', souligne: '<u style="font:18px Georgia,serif">S</u>', barre: '<s style="font:18px Georgia,serif">ab</s>',
  puces: '<svg viewBox="0 0 24 24"><circle cx="5" cy="7" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="17" r="1.4"/><path d="M9 7h11M9 12h11M9 17h11"/></svg>',
  numeros: '<svg viewBox="0 0 24 24"><path d="M4 5h2v5M4 10h3M4 14h3l-3 4h3M10 7h10M10 12h10M10 17h10"/></svg>',
  cases: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="6" height="6" rx="1"/><path d="M4.5 7l1.2 1.3L8 5.6"/><rect x="3" y="14" width="6" height="6" rx="1"/><path d="M12 7h9M12 17h9"/></svg>',
  gauche: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>',
  centre: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>',
  droite: '<svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg>',
  lien: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  annuler: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  refaire: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg>',
  disposer: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  ecrire: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  decorer: '<svg viewBox="0 0 24 24"><path d="M12 3l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 15.2 7 18l1.2-5.6L4 8.6 9.6 8z"/></svg>',
  papier: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 15h7"/></svg>',
  devant: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>',
  derriere: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="12" height="12" rx="1.5"/><path d="M20 8v11a1 1 0 0 1-1 1H8"/></svg>',
  copier: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><rect x="4" y="4" width="12" height="12" rx="1.5"/></svg>',
  jeter: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  relier: '<svg viewBox="0 0 24 24"><path d="M8 7v9a4 4 0 0 0 8 0V6a3 3 0 0 0-6 0v9a1.5 1.5 0 0 0 3 0V8"/></svg>',
};
const bouton = (cmd, ico, nom, extra = '') => `<button type="button" class="jr-b" data-cmd="${cmd}" aria-label="${nom}" title="${nom}" ${extra}>${ico}</button>`;

/* ================================================================== */
export async function monterEditeur(hote, page0, { carnet, toast = () => {}, quandChange = () => {} } = {}) {
  let page = { objets: [], liens: [], etiquettes: [], ...page0 };
  const cats = await jd.categories();
  const tousEtiq = [...new Set((await jd.pagesEcrites()).flatMap((p) => p.etiquettes || []))].sort((a, b) => a.localeCompare(b, 'fr'));
  const papier = () => page.papier || carnet?.papier || 'ligne';
  const police = () => page.police || carnet?.police || 'Patrick Hand';
  // sur le papier noir, l'encre brune par défaut devient blanche
  const encre = () => page.encre || (papier() === 'nuit' && (!carnet?.encre || carnet.encre === '#2a1d14') ? '#efe4d0' : carnet?.encre) || '#2a1d14';
  let mode = 'ecrire', choisi = null, plage = null, minuterie = 0, detache = false;
  const humeur = await jd.humeurDu(page.date);

  hote.innerHTML = `<div class="jr-editeur">
    <div class="jr-trousse" role="toolbar" aria-label="Outils d’écriture">
      <div class="jr-t-defile">
        <div class="jr-t-groupe" data-pour="ecrire">
          <label class="sr" for="jr-police">Police</label>
          <select id="jr-police" class="jr-sel jr-sel-police" data-cmd="police">${jd.POLICES.map(([f, n]) => `<option value="${esc(f)}" style="font-family:'${esc(f)}'">${esc(n)}</option>`).join('')}</select>
          <label class="sr" for="jr-taille">Taille</label>
          <select id="jr-taille" class="jr-sel jr-sel-court" data-cmd="taille">${[14, 16, 18, 20, 24, 28, 34, 42, 54].map((t) => `<option value="${t}"${t === 20 ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <label class="sr" for="jr-bloc">Style du paragraphe</label>
          <select id="jr-bloc" class="jr-sel" data-cmd="bloc"><option value="p">Texte</option><option value="h2">Grand titre</option><option value="h3">Titre</option><option value="h4">Sous-titre</option><option value="blockquote">Citation</option></select>
        </div>
        <div class="jr-t-groupe" data-pour="ecrire">
          <button type="button" class="jr-b" data-pop="encre" aria-label="Couleur de l’encre" title="Encre"><span class="jr-pastille" style="--c:${esc(encre())}"></span><span class="jr-b-mot">A</span></button>
          <button type="button" class="jr-b" data-pop="surligneur" aria-label="Surligneur" title="Surligneur"><span class="jr-surl"></span></button>
          ${bouton('bold', I.gras, 'Gras')}${bouton('italic', I.italique, 'Italique')}${bouton('underline', I.souligne, 'Souligné')}${bouton('strikeThrough', I.barre, 'Barré')}
        </div>
        <div class="jr-t-groupe" data-pour="ecrire">
          ${bouton('insertUnorderedList', I.puces, 'Liste à puces')}${bouton('insertOrderedList', I.numeros, 'Liste numérotée')}${bouton('cases', I.cases, 'Cases à cocher')}
          ${bouton('justifyLeft', I.gauche, 'Aligner à gauche')}${bouton('justifyCenter', I.centre, 'Centrer')}${bouton('justifyRight', I.droite, 'Aligner à droite')}
          <button type="button" class="jr-b" data-pop="lien" aria-label="Lien" title="Lien">${I.lien}</button>
          ${bouton('undo', I.annuler, 'Annuler')}${bouton('redo', I.refaire, 'Rétablir')}
        </div>
        <div class="jr-t-groupe" data-pour="objet" hidden>
          <span class="jr-t-nom" data-objet-nom>Objet</span>
          ${bouton('devant', I.devant, 'Passer devant le texte')}${bouton('derriere', I.derriere, 'Passer derrière le texte')}
          ${bouton('copier', I.copier, 'Dupliquer')}
          <button type="button" class="jr-b jr-b-jeter" data-cmd="jeter" aria-label="Retirer de la page" title="Retirer">${I.jeter}</button>
        </div>
        <p class="jr-t-aide" data-pour="disposer" hidden>Touche un objet pour le déplacer, l’agrandir ou le tourner.</p>
      </div>
      <div class="jr-t-fixe">
        <button type="button" class="jr-b jr-b-mot" data-mode aria-pressed="false" title="Disposer les objets">${I.disposer}<span>Disposer</span></button>
        <button type="button" class="jr-b jr-b-mot jr-b-or" data-tiroir title="Décorer">${I.decorer}<span>Décorer</span></button>
        <button type="button" class="jr-b jr-b-mot" data-reglages title="Papier et encre">${I.papier}<span>Papier</span></button>
      </div>
      <div class="jr-pop" data-pop-zone hidden></div>
    </div>

    <article class="jr-feuille" data-papier="${esc(papier())}" data-mode="ecrire" style="--police:'${esc(police())}';--encre:${esc(encre())}">
      <div class="jr-marge" aria-hidden="true"></div>
      <header class="jr-entete">
        <label class="jr-date-tampon"><span class="sr">Date de la page</span><input type="date" data-champ="date" value="${esc(page.date)}" required></label>
        <label class="jr-cat" style="--k:${esc(jd.categorie(cats, page.categorie).teinte)}"><span class="sr">Catégorie</span>
          <select data-champ="categorie">${cats.map((c) => `<option value="${esc(c.id)}"${c.id === page.categorie ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}${cats.some((c) => c.id === page.categorie) || !page.categorie ? '' : `<option value="${esc(page.categorie)}" selected>${esc(page.categorie)}</option>`}</select></label>
        <label class="jr-titre-l"><span class="sr">Titre de la page</span><input class="jr-titre" data-champ="titre" value="${esc(page.titre)}" placeholder="Un titre, si tu veux" autocomplete="off" maxlength="120"></label>
        <div class="jr-humeurs" role="group" aria-label="Humeur du jour">
          ${HUMEURS_LISTE.map(([id, nom, c]) => `<button type="button" class="jr-hum" data-humeur="${id}" data-nom="${esc(nom)}" style="--c:${c}" aria-pressed="${humeur?.humeur === id}" title="${esc(nom)}"><span class="sr">${esc(nom)}</span></button>`).join('')}
        </div>
        <label class="jr-mot-l"><span>Mot du jour</span><input class="jr-mot" data-champ="mot" value="${esc(page.mot || '')}" maxlength="40" autocomplete="off" placeholder="…"></label>
      </header>
      <div class="jr-texte" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Ta page" data-texte>${nettoyer(page.html || '<p><br></p>')}</div>
      <footer class="jr-pied">
        <div class="jr-etiquettes" data-etiquettes></div>
        <div class="jr-liens" data-liens></div>
        <div class="jr-ce-jour" data-ce-jour></div>
      </footer>
      <div class="jr-objets" data-objets></div>
    </article>
    <p class="jr-sauve" data-sauve aria-live="polite"></p>
  </div>
  <dialog class="jr-tiroir" data-tiroir-dlg aria-label="Décorer la page"></dialog>
  <dialog class="jr-tiroir jr-relier" data-relier-dlg aria-label="Relier la page"></dialog>
  <dialog class="jr-tiroir jr-reglages" data-reglages-dlg aria-label="Papier et encre"></dialog>`;

  const ed = $('.jr-editeur', hote), feuille = $('.jr-feuille', hote), texte = $('[data-texte]', hote), objetsEl = $('[data-objets]', hote);
  const trousse = $('.jr-trousse', hote), pop = $('[data-pop-zone]', hote);
  $('#jr-police', hote).value = police();
  document.execCommand('defaultParagraphSeparator', false, 'p');

  /* ----- largeur de la feuille : les objets sont placés en fractions de cette largeur ----- */
  const ro = new ResizeObserver(() => { feuille.style.setProperty('--fw', `${feuille.clientWidth}px`); hauteur(); });
  ro.observe(feuille);
  function hauteur() {
    const fw = feuille.clientWidth || 1;
    let bas = 0;
    $$('.jr-objet', objetsEl).forEach((o) => { bas = Math.max(bas, o.offsetTop + o.offsetHeight); });
    feuille.style.minHeight = `${Math.max(fw * 1.25, bas + 40)}px`;
  }

  /* ----- enregistrer ----- */
  const sauve = $('[data-sauve]', hote);
  function changer(patch = {}) {
    Object.assign(page, patch);
    sauve.textContent = 'Écriture…'; sauve.classList.remove('fait');
    clearTimeout(minuterie);
    minuterie = setTimeout(enregistrer, 550);
  }
  async function enregistrer() {
    clearTimeout(minuterie);
    page.html = texte.innerHTML;
    page.texte = jd.enClair(page.html);
    page.extrait = jd.extrait(page.html);
    await jd.ecrire(page);
    sauve.textContent = 'Gardé sur cet appareil'; sauve.classList.add('fait');
    quandChange(page);
  }

  /* ----- étiquettes, liens, ce jour-là ----- */
  function dessinerEtiquettes() {
    $('[data-etiquettes]', hote).innerHTML = `${(page.etiquettes || []).map((t) => `<span class="jr-etiq">#${esc(t)}<button type="button" data-retirer-etiq="${esc(t)}" aria-label="Retirer l’étiquette ${esc(t)}">×</button></span>`).join('')}
      <form class="jr-etiq-ajout" data-etiq-form><label class="sr" for="jr-etiq">Ajouter une étiquette</label><input id="jr-etiq" name="t" list="jr-etiq-liste" placeholder="+ étiquette" autocomplete="off" maxlength="30"><datalist id="jr-etiq-liste">${tousEtiq.map((t) => `<option value="${esc(t)}">`).join('')}</datalist></form>`;
  }
  function dessinerLiens() {
    const l = page.liens || [];
    $('[data-liens]', hote).innerHTML = `${l.map((x) => `<span class="jr-trombone"><a href="${esc(lienVers(x))}"><small>${esc(sorteNom(x.sorte))}</small> ${esc(x.titre)}</a><button type="button" data-delier="${esc(x.id)}" aria-label="Défaire le lien avec ${esc(x.titre)}">×</button></span>`).join('')}
      <button type="button" class="jr-relier-b" data-relier>${I.relier}<span>${l.length ? 'Relier encore' : 'Relier à un rendez-vous, une tâche, un projet…'}</span></button>`;
  }
  async function dessinerCeJour() {
    const tout = await store.tout().catch(() => []);
    const rdv = tout.filter((e) => e.malle === 'agenda' && e.type === 'evenement' && e.date === page.date);
    const hab = tout.filter((e) => e.type === 'donnee' && e.genre === 'habitude' && (e.faits || []).includes(page.date));
    const bouts = [...rdv.map((e) => `<a href="${esc(lienVers({ malle: 'agenda' }))}">${esc(e.heure || 'journée')} · ${esc(e.titre)}</a>`), ...hab.map((e) => `<a href="${esc(lienVers({ malle: e.malle }))}">✓ ${esc(e.titre)}</a>`)];
    $('[data-ce-jour]', hote).innerHTML = bouts.length ? `<span class="jr-ce-jour-t">Ce jour-là</span>${bouts.join('')}` : '';
  }
  dessinerEtiquettes(); dessinerLiens(); dessinerCeJour();

  /* ----- objets posés ----- */
  async function htmlObjet(o) {
    let corps = '';
    if (o.k === 'bougie') corps = bougie(o.src, { allumee: o.allumee !== false });
    else if (o.k === 'note') corps = `<div class="jr-note n-${esc(o.style || 'postit')}" contenteditable="${mode === 'ecrire'}" spellcheck="true" data-note>${nettoyer(o.texte || '')}</div>`;
    else if (o.k === 'image') { const u = await jd.urlImage(o.img); corps = `<img src="${esc(u)}" alt="" draggable="false">`; }
    else corps = `<img src="${esc(srcDe(o))}" alt="" draggable="false" loading="lazy">`;
    const cadre = (o.k === 'image' || o.k === 'gif') ? ` cadre-${esc(o.style || 'polaroid')}` : '';
    return `<div class="jr-objet k-${esc(o.k)}${cadre}${o.devant === false ? ' derriere' : ''}" data-objet="${esc(o.id)}" style="left:${(o.x * 100).toFixed(2)}%;top:calc(var(--fw, 600px) * ${o.y.toFixed(4)});width:${(o.w * 100).toFixed(2)}%;--r:${o.r || 0}deg;z-index:${o.devant === false ? 1 : 10 + (o.z || 0)}">
      ${corps}<i class="jr-poignee tourner" data-poignee="tourner" aria-hidden="true"></i><i class="jr-poignee taille" data-poignee="taille" aria-hidden="true"></i></div>`;
  }
  async function dessinerObjets() {
    objetsEl.innerHTML = (await Promise.all((page.objets || []).map(htmlObjet))).join('');
    $$('img', objetsEl).forEach((im) => im.addEventListener('load', hauteur, { once: true }));
    if (choisi) $(`[data-objet="${CSS.escape(choisi)}"]`, objetsEl)?.classList.add('choisi');
    hauteur();
  }
  await dessinerObjets();

  function placeVisible() {
    // le milieu de ce qu'on voit de la feuille
    const r = feuille.getBoundingClientRect(), fw = feuille.clientWidth;
    const haut = Math.max(0, -r.top + 80), y = Math.min(r.height - 60, haut + Math.min(innerHeight, r.height) * 0.3);
    return Math.max(0.02, y / fw);
  }
  async function poser(item, extra = {}) {
    const zmax = Math.max(0, ...(page.objets || []).map((o) => o.z || 0));
    const o = { id: store.nouvelId(), k: item.k, src: item.src, style: item.style, w: item.w || 0.3, x: Math.max(0.02, 0.5 - (item.w || 0.3) / 2 + (Math.random() - 0.5) * 0.12), y: placeVisible(), r: Math.round((Math.random() - 0.5) * 10), z: zmax + 1, devant: true, ...extra };
    if (item.k === 'note') o.texte = '';
    page.objets = [...(page.objets || []), o];
    choisi = o.id;
    await dessinerObjets();
    changer();
    if (item.k === 'note') { passerEn('ecrire'); $(`[data-objet="${CSS.escape(o.id)}"] [data-note]`, objetsEl)?.focus(); }
    else passerEn('disposer');
  }

  /* ----- les deux façons de toucher la feuille ----- */
  function passerEn(m) {
    mode = m;
    feuille.dataset.mode = m;
    const b = $('[data-mode]', hote);
    b.setAttribute('aria-pressed', String(m === 'disposer'));
    b.innerHTML = m === 'disposer' ? `${I.ecrire}<span>Écrire</span>` : `${I.disposer}<span>Disposer</span>`;
    b.title = m === 'disposer' ? 'Revenir à l’écriture' : 'Disposer les objets';
    texte.contentEditable = String(m === 'ecrire');
    $$('[data-note]', objetsEl).forEach((n) => { n.contentEditable = String(m === 'ecrire'); });
    if (m === 'ecrire') choisir(null);
    majTrousse();
  }
  function choisir(id) {
    choisi = id;
    $$('.jr-objet', objetsEl).forEach((o) => o.classList.toggle('choisi', o.dataset.objet === id));
    majTrousse();
  }
  function majTrousse() {
    $$('[data-pour]', trousse).forEach((g) => {
      g.hidden = g.dataset.pour === 'ecrire' ? mode !== 'ecrire' : g.dataset.pour === 'objet' ? !(mode === 'disposer' && choisi) : !(mode === 'disposer' && !choisi);
    });
    if (choisi) {
      const o = page.objets.find((x) => x.id === choisi);
      const noms = { sticker: 'Sticker', papier: 'Papier', washi: 'Scotch', bougie: 'Bougie', note: 'Petit mot', image: 'Photo', gif: 'GIF' };
      $('[data-objet-nom]', trousse).textContent = noms[o?.k] || 'Objet';
      const j = $('[data-cmd="jeter"]', trousse); j.classList.remove('sur');
    }
    pop.hidden = true;
  }

  /* ----- garder la sélection quand on touche la trousse ----- */
  const dansTexte = (n) => n && (texte.contains(n) || $$('[data-note]', objetsEl).some((x) => x.contains(n)));
  const surSelection = () => { const s = getSelection(); if (s.rangeCount && dansTexte(s.anchorNode)) plage = s.getRangeAt(0).cloneRange(); };
  document.addEventListener('selectionchange', surSelection);
  const remettre = () => { if (!plage) { texte.focus(); return; } const s = getSelection(); s.removeAllRanges(); s.addRange(plage); };
  trousse.addEventListener('pointerdown', (e) => { if (e.target.closest('button') && !e.target.closest('[data-pop-zone] input')) e.preventDefault(); });

  function cmd(c, v = null) {
    remettre();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(c, false, v);
    surSelection();
    texteChange();
  }
  function taillePx(px) {
    remettre();
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) { toast('Sélectionne d’abord les mots à agrandir ou rapetisser'); return; }
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('fontSize', false, '7');
    const zone = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement)?.closest('[data-texte], [data-note]') || texte;
    $$('font[size="7"], span[style*="xxx-large"]', zone).forEach((el) => { el.removeAttribute('size'); el.style.fontSize = `${px}px`; });
    texteChange();
  }
  function cases() {
    remettre();
    const s = getSelection(); if (!s.rangeCount) return;
    let n = s.anchorNode; n = n.nodeType === 1 ? n : n.parentElement;
    const ul = n.closest('ul');
    if (ul && ul.classList.contains('jr-cases')) { ul.classList.remove('jr-cases'); texteChange(); return; }
    if (!ul) document.execCommand('insertUnorderedList');
    let m = getSelection().anchorNode; m = m.nodeType === 1 ? m : m.parentElement;
    m.closest('ul')?.classList.add('jr-cases');
    texteChange();
  }
  function texteChange() { changer(); }

  /* ----- petits panneaux de la trousse : encre, surligneur, lien ----- */
  function ouvrirPop(sorte, ancre) {
    if (!pop.hidden && pop.dataset.sorte === sorte) { pop.hidden = true; return; }
    pop.dataset.sorte = sorte;
    if (sorte === 'encre' || sorte === 'surligneur') {
      const l = sorte === 'encre' ? jd.ENCRES : jd.SURLIGNEURS;
      pop.innerHTML = `<p class="jr-pop-t">${sorte === 'encre' ? 'Encre' : 'Surligneur'}</p><div class="jr-nuancier">${l.map(([c, n]) => `<button type="button" class="jr-nuance${c === 'transparent' ? ' sans' : ''}" data-nuance="${c}" style="--c:${c}" aria-label="${esc(n)}" title="${esc(n)}"></button>`).join('')}
        <label class="jr-nuance autre" title="Autre couleur"><span class="sr">Autre couleur</span><input type="color" data-nuance-libre value="${sorte === 'encre' ? '#2a1d14' : '#f7e27c'}"></label></div>`;
    } else {
      let a = plage?.startContainer; a = a && (a.nodeType === 1 ? a : a.parentElement)?.closest('a');
      pop.innerHTML = `<form class="jr-lien-f" data-lien-f><label for="jr-url">Adresse du lien</label><input id="jr-url" name="u" type="url" inputmode="url" placeholder="https://…" value="${esc(a?.getAttribute('href') || '')}" required>
        <div class="jr-lien-b"><button class="btn">Poser</button>${a ? `<a class="btn-sobre" href="${esc(a.href)}" target="_blank" rel="noopener">Ouvrir</a><button type="button" class="btn-sobre" data-delien>Retirer</button>` : ''}</div></form>`;
    }
    const r = ancre.getBoundingClientRect(), t = trousse.getBoundingClientRect();
    pop.style.left = `${Math.max(4, Math.min(r.left - t.left, t.width - 280))}px`;
    pop.hidden = false;
    if (sorte === 'lien') setTimeout(() => $('#jr-url', pop)?.focus(), 30);
  }
  pop.addEventListener('click', (e) => {
    const n = e.target.closest('[data-nuance]');
    if (n) { cmd(pop.dataset.sorte === 'encre' ? 'foreColor' : 'hiliteColor', n.dataset.nuance); if (pop.dataset.sorte === 'encre') $('.jr-pastille', trousse).style.setProperty('--c', n.dataset.nuance); pop.hidden = true; }
    if (e.target.closest('[data-delien]')) { cmd('unlink'); pop.hidden = true; }
  });
  pop.addEventListener('change', (e) => { if (e.target.matches('[data-nuance-libre]')) { cmd(pop.dataset.sorte === 'encre' ? 'foreColor' : 'hiliteColor', e.target.value); pop.hidden = true; } });
  pop.addEventListener('submit', (e) => {
    e.preventDefault();
    let u = new FormData(e.target).get('u').trim(); if (!u) return;
    if (!/^(https?:|mailto:)/i.test(u)) u = `https://${u}`;
    remettre();
    const s = getSelection();
    if (s.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\//, ''))}</a>&nbsp;`);
    else { document.execCommand('createLink', false, u); $$('a', texte).forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; }); }
    pop.hidden = true; texteChange();
  });

  /* ----- la trousse ----- */
  trousse.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('[data-pop-zone]')) return;
    if (b.dataset.pop) return ouvrirPop(b.dataset.pop, b);
    if (b.hasAttribute('data-mode')) return passerEn(mode === 'ecrire' ? 'disposer' : 'ecrire');
    if (b.hasAttribute('data-tiroir')) return ouvrirTiroir();
    if (b.hasAttribute('data-reglages')) return ouvrirReglages();
    const c = b.dataset.cmd; if (!c) return;
    if (c === 'cases') return cases();
    if (['devant', 'derriere', 'copier', 'jeter'].includes(c)) return actionObjet(c, b);
    cmd(c);
  });
  trousse.addEventListener('change', (e) => {
    const s = e.target.closest('select[data-cmd]'); if (!s) return;
    if (s.dataset.cmd === 'police') cmd('fontName', s.value);
    else if (s.dataset.cmd === 'taille') taillePx(Number(s.value));
    else if (s.dataset.cmd === 'bloc') cmd('formatBlock', `<${s.value}>`);
  });

  async function actionObjet(c, b) {
    const i = page.objets.findIndex((x) => x.id === choisi); if (i < 0) return;
    const o = page.objets[i];
    if (c === 'jeter') {
      if (!b.classList.contains('sur')) { b.classList.add('sur'); b.setAttribute('aria-label', 'Sûr ? Touche encore pour retirer'); setTimeout(() => b.isConnected && b.classList.remove('sur'), 3000); return; }
      page.objets.splice(i, 1); choisi = null;
    } else if (c === 'copier') {
      const n = { ...o, id: store.nouvelId(), x: Math.min(0.9, o.x + 0.05), y: o.y + 0.05, z: Math.max(...page.objets.map((x) => x.z || 0)) + 1 };
      page.objets.push(n); choisi = n.id;
    } else if (c === 'devant') { o.devant = true; o.z = Math.max(...page.objets.map((x) => x.z || 0)) + 1; }
    else if (c === 'derriere') o.devant = false;
    await dessinerObjets(); majTrousse(); changer();
  }

  /* ----- écrire ----- */
  texte.addEventListener('input', texteChange);
  objetsEl.addEventListener('input', (e) => {
    const n = e.target.closest('[data-note]'); if (!n) return;
    const o = page.objets.find((x) => x.id === n.closest('[data-objet]').dataset.objet); if (o) { o.texte = n.innerHTML; changer(); }
  });
  texte.addEventListener('click', (e) => {
    const li = e.target.closest('ul.jr-cases > li');
    if (li && e.target === li && e.offsetX < 30) { li.classList.toggle('fait'); navigator.vibrate?.(8); texteChange(); }
    const a = e.target.closest('a[href]');
    if (a && (e.ctrlKey || e.metaKey)) window.open(a.href, '_blank', 'noopener');
  });
  texte.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); enregistrer(); }
  });
  const coller = async (e) => {
    const zone = e.target.closest('[data-texte], [data-note]'); if (!zone) return;
    const fichiers = [...(e.clipboardData?.files || [])].filter((f) => /^image\//.test(f.type));
    e.preventDefault();
    if (fichiers.length) { for (const f of fichiers) await ajouterImage(f); return; }
    const html = e.clipboardData.getData('text/html');
    if (html) document.execCommand('insertHTML', false, nettoyer(html));
    else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  };
  texte.addEventListener('paste', coller);
  objetsEl.addEventListener('paste', coller);
  // au téléphone : la trousse monte au-dessus du clavier pendant l'écriture
  const ecrit = (oui) => document.documentElement.classList.toggle('jr-ecrit', oui);
  feuille.addEventListener('focusin', (e) => { if (e.target.closest('[data-texte], [data-note], .jr-entete input')) ecrit(true); });
  feuille.addEventListener('focusout', () => setTimeout(() => { if (!feuille.contains(document.activeElement) && !trousse.contains(document.activeElement)) ecrit(false); }, 120));
  const vv = window.visualViewport;
  const clavier = () => { const bas = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; document.documentElement.style.setProperty('--jr-clavier', `${bas}px`); };
  vv?.addEventListener('resize', clavier); vv?.addEventListener('scroll', clavier); clavier();

  /* ----- l'en-tête : date, catégorie, titre, mot, humeur, étiquettes ----- */
  feuille.addEventListener('change', async (e) => {
    const c = e.target.closest('[data-champ]'); if (!c) return;
    if (c.dataset.champ === 'date' && !c.value) { c.value = page.date; return; }
    changer({ [c.dataset.champ]: c.value });
    if (c.dataset.champ === 'categorie') c.closest('.jr-cat').style.setProperty('--k', jd.categorie(cats, c.value).teinte);
    if (c.dataset.champ === 'date') {
      dessinerCeJour();
      const h = await jd.humeurDu(c.value);
      $$('[data-humeur]', feuille).forEach((b) => b.setAttribute('aria-pressed', String(h?.humeur === b.dataset.humeur)));
    }
  });
  feuille.addEventListener('input', (e) => { const c = e.target.closest('input[data-champ="titre"], input[data-champ="mot"]'); if (c) changer({ [c.dataset.champ]: c.value }); });
  feuille.addEventListener('click', async (e) => {
    const h = e.target.closest('[data-humeur]');
    if (h) {
      await jd.garderHumeur(page.date, h.dataset.humeur, h.dataset.nom);
      $$('[data-humeur]', feuille).forEach((b) => b.setAttribute('aria-pressed', String(b === h)));
      toast(`Humeur du ${new Date(`${page.date}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${h.dataset.nom}`);
      return;
    }
    const r = e.target.closest('[data-retirer-etiq]');
    if (r) { changer({ etiquettes: page.etiquettes.filter((t) => t !== r.dataset.retirerEtiq) }); dessinerEtiquettes(); return; }
    const d = e.target.closest('[data-delier]');
    if (d) { changer({ liens: page.liens.filter((x) => x.id !== d.dataset.delier) }); dessinerLiens(); return; }
    if (e.target.closest('[data-relier]')) return ouvrirRelier();
    const s = e.target.closest('[data-souffler]');
    if (s) { const o = page.objets.find((x) => x.id === s.closest('[data-objet]')?.dataset.objet); const etat = basculer(s); if (o) { o.allumee = etat; changer(); } }
  });
  feuille.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-etiq-form]')) return;
    e.preventDefault();
    const t = new FormData(e.target).get('t').trim().replace(/^#/, '');
    if (t && !page.etiquettes.includes(t)) { changer({ etiquettes: [...page.etiquettes, t] }); if (!tousEtiq.includes(t)) tousEtiq.push(t); }
    dessinerEtiquettes(); $('#jr-etiq', hote)?.focus();
  });

  /* ----- disposer : glisser, agrandir, tourner ----- */
  let geste = null;
  objetsEl.addEventListener('pointerdown', (e) => {
    if (mode !== 'disposer') return;
    const el = e.target.closest('.jr-objet'); if (!el) return;
    e.preventDefault();
    const o = page.objets.find((x) => x.id === el.dataset.objet); if (!o) return;
    if (choisi !== o.id) choisir(o.id);
    const fw = feuille.clientWidth, r = el.getBoundingClientRect();
    geste = { o, el, sorte: e.target.dataset.poignee || 'glisser', x0: e.clientX, y0: e.clientY, ox: o.x, oy: o.y, ow: o.w, or: o.r || 0, fw,
      cx: r.left + r.width / 2, cy: r.top + r.height / 2, a0: Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) };
    el.setPointerCapture(e.pointerId);
    el.classList.add('tenu');
  });
  objetsEl.addEventListener('pointermove', (e) => {
    if (!geste) return;
    const g = geste, dx = (e.clientX - g.x0) / g.fw, dy = (e.clientY - g.y0) / g.fw;
    if (g.sorte === 'glisser') { g.o.x = Math.min(0.98, Math.max(-0.2, g.ox + dx)); g.o.y = Math.max(-0.05, g.oy + dy); g.el.style.left = `${(g.o.x * 100).toFixed(2)}%`; g.el.style.top = `calc(var(--fw) * ${g.o.y.toFixed(4)})`; }
    else if (g.sorte === 'taille') {
      const d0 = Math.hypot(g.x0 - g.cx, g.y0 - g.cy), d1 = Math.hypot(e.clientX - g.cx, e.clientY - g.cy);
      g.o.w = Math.min(1.1, Math.max(0.05, g.ow * (d1 / Math.max(10, d0))));
      g.o.x = g.ox - (g.o.w - g.ow) / 2;
      g.el.style.width = `${(g.o.w * 100).toFixed(2)}%`; g.el.style.left = `${(g.o.x * 100).toFixed(2)}%`;
    } else {
      const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
      let r = g.or + ((a - g.a0) * 180) / Math.PI;
      if (Math.abs(r % 90) < 4) r = Math.round(r / 90) * 90; // un petit aimant sur le droit
      g.o.r = Math.round(r); g.el.style.setProperty('--r', `${g.o.r}deg`);
    }
  });
  const finGeste = () => { if (!geste) return; geste.el.classList.remove('tenu'); geste = null; hauteur(); changer(); };
  objetsEl.addEventListener('pointerup', finGeste);
  objetsEl.addEventListener('pointercancel', finGeste);
  feuille.addEventListener('pointerdown', (e) => { if (mode === 'disposer' && !e.target.closest('.jr-objet')) choisir(null); });
  // au clavier, l'objet choisi se déplace avec les flèches
  ed.addEventListener('keydown', (e) => {
    if (mode !== 'disposer' || !choisi) return;
    const o = page.objets.find((x) => x.id === choisi); const pas = e.shiftKey ? 0.05 : 0.01;
    const k = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
    if (!k || !o) return;
    e.preventDefault(); o.x += k[0]; o.y = Math.max(0, o.y + k[1]); dessinerObjets(); changer();
  });

  /* ----- le tiroir à décorations ----- */
  const tiroir = $('[data-tiroir-dlg]', hote);
  let tiroirOnglet = 'stickers';
  function ouvrirTiroir() {
    const t = TIROIR[tiroirOnglet];
    tiroir.innerHTML = `<div class="jr-tiroir-in">
      <header class="jr-tiroir-tete"><h2>Décorer</h2><button type="button" class="jr-fermer" data-fermer aria-label="Fermer">×</button></header>
      <nav class="jr-tiroir-onglets" aria-label="Sortes de décorations">${Object.entries(TIROIR).map(([id, x]) => `<button type="button" data-onglet="${id}" aria-pressed="${id === tiroirOnglet}">${esc(x.nom)}</button>`).join('')}</nav>
      ${tiroirOnglet === 'images' ? `<div class="jr-importer"><label class="btn"><input type="file" accept="image/*" multiple data-importer hidden>Ajouter une photo ou un GIF</label><p class="petit">Rangé sur cet appareil, avec la page.</p></div>` : ''}
      <div class="jr-tiroir-grille g-${tiroirOnglet}">${t.items.map((it, i) => `<button type="button" class="jr-tiroir-item" data-item="${i}" aria-label="${esc(it.nom || `${t.nom} ${i + 1}`)}">${it.k === 'note' ? `<span class="jr-note n-${it.style}">${esc(it.nom)}</span>` : it.k === 'bougie' ? `<img src="${esc(srcBougie(it.src))}" alt="" loading="lazy">` : `<img src="${esc(srcDe(it))}" alt="" loading="lazy">`}</button>`).join('')}</div>
    </div>`;
    if (!tiroir.open) tiroir.showModal();
  }
  tiroir.addEventListener('click', async (e) => {
    if (e.target === tiroir || e.target.closest('[data-fermer]')) return tiroir.close();
    const o = e.target.closest('[data-onglet]'); if (o) { tiroirOnglet = o.dataset.onglet; return ouvrirTiroir(); }
    const it = e.target.closest('[data-item]');
    if (it) { tiroir.close(); await poser(TIROIR[tiroirOnglet].items[Number(it.dataset.item)]); }
  });
  tiroir.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-importer]')) return;
    const fs = [...e.target.files]; tiroir.close();
    for (const f of fs) await ajouterImage(f);
  });
  async function ajouterImage(f) {
    if (!/^image\//.test(f.type)) return;
    let fichier = f;
    if (!/gif|webp|svg/.test(f.type) && f.size > 900e3) { try { const { compresserPhoto } = await import('./outils.js'); fichier = await compresserPhoto(f); } catch (err) { /* on garde l'original */ } }
    const id = await jd.garderImage(fichier, page.id);
    await poser({ k: 'image', w: 0.46, style: /gif/.test(f.type) ? 'nu' : 'polaroid' }, { img: id });
    toast(/gif/.test(f.type) ? 'GIF posé sur la page' : 'Photo posée sur la page');
  }

  /* ----- relier à Organisation, Calendrier, Projets… ----- */
  const relier = $('[data-relier-dlg]', hote);
  let tousReliables = [];
  async function ouvrirRelier(filtre = '') {
    if (!filtre) tousReliables = await reliables();
    const proche = (x) => (x.date ? Math.abs(new Date(x.date) - new Date(page.date)) : 9e12);
    const plat = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const l = tousReliables.filter((x) => !filtre || plat(`${x.titre} ${x.detail}`).includes(plat(filtre))).sort((a, b) => proche(a) - proche(b));
    const deja = new Set((page.liens || []).map((x) => x.id));
    const groupes = SORTES.map(([s, n]) => [n, l.filter((x) => x.sorte === s).slice(0, s === 'page' ? 12 : 30)]).filter(([, g]) => g.length);
    relier.innerHTML = `<div class="jr-tiroir-in">
      <header class="jr-tiroir-tete"><h2>Relier cette page</h2><button type="button" class="jr-fermer" data-fermer aria-label="Fermer">×</button></header>
      <label class="sr" for="jr-relier-q">Chercher</label><input id="jr-relier-q" class="jr-cherche" type="search" placeholder="Chercher un rendez-vous, une tâche, un projet…" value="${esc(filtre)}" autocomplete="off">
      <div class="jr-relier-liste">${groupes.length ? groupes.map(([n, g]) => `<h3>${esc(n)}</h3><ul>${g.map((x) => `<li><button type="button" data-lier="${esc(x.id)}" aria-pressed="${deja.has(x.id)}"><span>${esc(x.titre)}</span><small>${esc(x.detail || '')}</small></button></li>`).join('')}</ul>`).join('') : '<p class="petit">Rien à relier pour l’instant : les rendez-vous, tâches, objectifs, projets et habitudes apparaîtront ici.</p>'}</div>
    </div>`;
    if (!relier.open) relier.showModal();
    const q = $('#jr-relier-q', relier); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
  }
  relier.addEventListener('click', (e) => {
    if (e.target === relier || e.target.closest('[data-fermer]')) return relier.close();
    const b = e.target.closest('[data-lier]'); if (!b) return;
    const x = tousReliables.find((y) => y.id === b.dataset.lier); if (!x) return;
    const avant = page.liens || [];
    const lie = avant.some((y) => y.id === x.id);
    changer({ liens: lie ? avant.filter((y) => y.id !== x.id) : [...avant, { malle: x.malle, id: x.id, titre: String(x.titre).slice(0, 80), sorte: x.sorte }] });
    b.setAttribute('aria-pressed', String(!lie));
    dessinerLiens();
  });
  relier.addEventListener('input', (e) => { if (e.target.id === 'jr-relier-q') ouvrirRelier(e.target.value); });

  /* ----- papier et encre de cette page ----- */
  const regl = $('[data-reglages-dlg]', hote);
  function ouvrirReglages() {
    regl.innerHTML = `<div class="jr-tiroir-in">
      <header class="jr-tiroir-tete"><h2>Papier et encre</h2><button type="button" class="jr-fermer" data-fermer aria-label="Fermer">×</button></header>
      <h3>Le papier de cette page</h3>
      <div class="jr-papiers">${[['', `Celui du carnet`], ...jd.PAPIERS].map(([id, n]) => `<button type="button" class="jr-ech" data-papier-choix="${id}" aria-pressed="${(page.papier || '') === id}"><span class="jr-ech-p jr-feuille" data-papier="${id || carnet?.papier || 'ligne'}"></span>${esc(n)}</button>`).join('')}</div>
      <h3>L’écriture de cette page</h3>
      <div class="jr-polices">${[['', 'Celle du carnet'], ...jd.POLICES].map(([f, n]) => `<button type="button" data-police-choix="${esc(f)}" aria-pressed="${(page.police || '') === f}" style="${f ? `font-family:'${esc(f)}'` : ''}">${esc(n)}</button>`).join('')}</div>
      <h3>L’encre de cette page</h3>
      <div class="jr-nuancier">${[['', 'Celle du carnet'], ...jd.ENCRES].map(([c, n]) => `<button type="button" class="jr-nuance${c ? '' : ' sans'}" data-encre-choix="${c}" style="--c:${c || 'transparent'}" aria-pressed="${(page.encre || '') === c}" aria-label="${esc(n)}" title="${esc(n)}"></button>`).join('')}</div>
    </div>`;
    if (!regl.open) regl.showModal();
  }
  regl.addEventListener('click', (e) => {
    if (e.target === regl || e.target.closest('[data-fermer]')) return regl.close();
    const p = e.target.closest('[data-papier-choix]'), f = e.target.closest('[data-police-choix]'), c = e.target.closest('[data-encre-choix]');
    if (p) { changer({ papier: p.dataset.papierChoix }); feuille.dataset.papier = papier(); feuille.style.setProperty('--encre', encre()); }
    if (f) { changer({ police: f.dataset.policeChoix }); feuille.style.setProperty('--police', `'${police()}'`); $('#jr-police', hote).value = police(); }
    if (c) { changer({ encre: c.dataset.encreChoix }); feuille.style.setProperty('--encre', encre()); }
    if (p || f || c) ouvrirReglages();
  });

  passerEn('ecrire');
  return {
    page: () => page,
    async detacher() {
      if (detache) return; detache = true;
      document.removeEventListener('selectionchange', surSelection);
      ro.disconnect(); ecrit(false);
      if (minuterie) await enregistrer();
    },
  };
}
