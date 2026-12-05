// La palette Ctrl K (lot D de l'audit) : sur PC, un champ au milieu de l'écran pour aller n'importe où ou faire une action
// sans la souris. Ctrl K (ou Cmd K) l'ouvre de partout, Échap la ferme, les flèches choisissent, Entrée valide.
// Trois familles : les actions (écrire, noter, capturer…), les pages et espaces, puis tout ce que Chercher trouve.
// Rien n'est gardé : la palette relit les sources à chaque ouverture, comme le panneau Chercher.
import { chercherPartout } from './navigation.js';
import * as arbre from './arbre.js';
import { esc, plat } from './commun.js';

const deux = (n) => String(n).padStart(2, '0');
const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };
const lienNoeud = (id, repli) => { const n = arbre.noeud(id); return n && !n.corbeille ? arbre.lienDe(n) : repli; };

// Les actions : un nom, des mots pour les trouver, et ce qu'elles font (un lien, ou une fonction)
function actions(ctx) {
  return [
    { t: 'Écrire la page du jour', mots: 'journal ecrire page', lien: () => `#/journal/ecrire/${aujourdhui()}` },
    { t: 'Noter une dépense', mots: 'economie argent depense ticket bourse', faire: async () => { const { ouvrirSaisie } = await import('./bourse.js'); ouvrirSaisie({ toast: ctx.toast }); } },
    { t: 'Capturer une idée', mots: 'boite capture note idee plus', faire: () => window.dispatchEvent(new CustomEvent('mm:capture')) },
    { t: 'Ajouter un rendez-vous', mots: 'agenda calendrier rdv', lien: () => lienNoeud('organisation/rendez-vous', '#/') },
    { t: 'Ouvrir la To do list', mots: 'taches a faire todo', lien: () => lienNoeud('organisation/a-faire', '#/') },
    { t: 'Noter mon humeur', mots: 'humeur cerveau', lien: () => '#/cerveau' },
    { t: 'Changer le décor', mots: 'atelier deco ambiance fenetre horloge', lien: () => '#/deco' },
    { t: 'Faire une sauvegarde', mots: 'archive exporter donnees', lien: () => '#/admin/sauvegardes' },
    { t: 'Réorganiser les pages', mots: 'arbre administration dossiers', lien: () => '#/admin/arbre' },
    { t: 'Ouvrir la corbeille', mots: 'supprime restaurer', lien: () => '#/admin/corbeille' },
    { t: 'Quoi de neuf', mots: 'version nouveautes', lien: () => '#/nouveautes' },
  ];
}
// Les lieux : la barre et les grands espaces
const LIEUX = [
  ['Tableau de bord', '#/', 'aujourdhui accueil'], ['Menu', '#/accueil', 'malles pages'], ['Journal', '#/journal', 'carnets'],
  ['Mon cerveau', '#/cerveau', 'resume liens'], ['Calendrier', '#/agenda', 'agenda mois dates rendez-vous'], ['Économie', '#/economie', 'budget argent'], ['Passions et découvertes', '#/passions', 'loisirs films livres'],
  ['Réglages', '#/reglages', 'parametres barre'],
];

let dlg = null, choix = [], actif = 0, ctxCourant = null, attente = 0, tour = 0;

function ligne(x, i) {
  return `<li role="option" id="pal-${i}" aria-selected="${i === actif}" data-i="${i}"><span class="pal-sorte">${esc(x.sorte)}</span><b>${esc(x.t.length > 90 ? `${x.t.slice(0, 90)}…` : x.t)}</b>${x.ou ? `<small>${esc(x.ou)}</small>` : ''}</li>`;
}
function dessiner(note = '') {
  const l = $l();
  l.innerHTML = choix.map(ligne).join('');
  dlg.querySelector('.pal-note').textContent = note || (choix.length ? '' : 'Rien ne correspond.');
  dlg.querySelector('input').setAttribute('aria-activedescendant', choix.length ? `pal-${actif}` : '');
}
const $l = () => dlg.querySelector('.pal-liste');
function bouger(d) {
  if (!choix.length) return;
  actif = (actif + d + choix.length) % choix.length;
  $l().querySelectorAll('[role="option"]').forEach((o) => o.setAttribute('aria-selected', String(Number(o.dataset.i) === actif)));
  dlg.querySelector('input').setAttribute('aria-activedescendant', `pal-${actif}`);
  $l().querySelector(`#pal-${actif}`)?.scrollIntoView({ block: 'nearest' });
}
async function filtrer(q) {
  const p = plat(q.trim()), n = ++tour;
  const acts = actions(ctxCourant).map((a) => ({ ...a, sorte: 'action' }));
  const lieux = LIEUX.map(([t, lien, mots]) => ({ t, lien: () => lien, mots, sorte: 'aller' }));
  const proches = (x) => !p || plat(`${x.t} ${x.mots || ''}`).includes(p);
  actif = 0;
  choix = [...acts.filter(proches), ...lieux.filter(proches)];
  if (!p) { dessiner('Tape pour chercher dans tout My memories.'); return; }
  dessiner('Je cherche…');
  const trouves = await chercherPartout(q).catch(() => []);
  if (n !== tour) return; // une frappe plus récente est passée devant
  const vus = new Set(choix.map((x) => x.t));
  choix = [...choix, ...trouves.filter((x) => x.lien && !vus.has(x.t)).slice(0, 30).map((x) => ({ t: x.t, ou: x.ou, lien: () => x.lien, sorte: x.sorte || 'page' }))];
  dessiner();
}
async function valider(i = actif) {
  const x = choix[i];
  if (!x) return;
  dlg.close();
  if (x.faire) await x.faire();
  else location.hash = x.lien();
}

export function ouvrirPalette(ctx) {
  ctxCourant = ctx;
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'palette';
    dlg.setAttribute('aria-label', 'Palette : aller ou faire');
    dlg.innerHTML = `<div class="pal-champ"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>
      <input type="text" enterkeyhint="go" role="combobox" aria-expanded="true" aria-controls="pal-liste" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Aller à une page, chercher, ou faire quelque chose…" aria-label="Aller ou faire"><kbd>Échap</kbd></div>
      <p class="pal-note" role="status"></p>
      <ul class="pal-liste" id="pal-liste" role="listbox" aria-label="Choix"></ul>
      <p class="pal-aide"><kbd>↑</kbd><kbd>↓</kbd> choisir <kbd>Entrée</kbd> ouvrir <kbd>Ctrl K</kbd> refermer</p>`;
    document.body.append(dlg);
    const champ = dlg.querySelector('input');
    champ.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => { attente = 0; filtrer(champ.value); }, 110); });
    champ.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); bouger(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); bouger(-1); } else if (e.key === 'Enter') { e.preventDefault(); if (attente) { clearTimeout(attente); attente = 0; filtrer(champ.value).then(() => valider()); } else valider(); } else if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    });
    $l().addEventListener('click', (e) => { const o = e.target.closest('[data-i]'); if (o) valider(Number(o.dataset.i)); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // un clic à côté referme
    dlg.addEventListener('close', () => { if (rendre?.isConnected) rendre.focus({ preventScroll: true }); });
  }
  if (dlg.open) { dlg.close(); return; }
  rendre = document.activeElement;
  const champ = dlg.querySelector('input');
  champ.value = '';
  filtrer('');
  dlg.showModal();
  champ.focus();
}
let rendre = null;
