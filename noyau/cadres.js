// Les pièces « en cadre » : Armoire, Achats et courses, la Loge (D26, voir docs/DECISIONS.md).
// Ces trois pièces sont des pages à part (Carnet V2 pour l'armoire et les achats, malles/loge pour la Loge). Avant la
// 1.14.0, les ouvrir faisait quitter My memories : autre en-tête, autre barre, autre recherche. Désormais elles
// s'ouvrent DANS l'appli : l'en-tête commun (fil d'Ariane, titre), une rangée d'intercalaires pour leurs parties, et
// la page posée dans un cadre (iframe de même origine, sans bac à sable : ce sont des pages livrées avec l'appli).
// La page sait qu'elle est encadrée (attribut data-dans-mm du cadre) : elle cache alors sa propre navigation.
// Routes : #/armoire[/<partie>], #/achats[/<partie>], #/loge[/<rayon>]. Registre : noyau/espaces.js.
import * as arbre from './arbre.js';
import { esc, $ } from './commun.js';
import { filAriane } from './menus.js';
import { visuel } from './plan.js';

const CARNET = 'malles/carnet/index.html';
/* Chaque pièce : sa page, ses intercalaires [partie, nom, hash intérieur], sa partie par défaut. */
export const PIECES = {
  armoire: {
    app: 'armoire', nom: 'Armoire', page: CARNET, defaut: 'armoire',
    parties: [['matin', 'Ce matin'], ['armoire', 'Armoire'], ['envies', 'Envies'], ['tri', 'Table de tri'], ['atelier', 'Atelier'],
      ['tenues', 'Lookbook'], ['carte', 'Carte'], ['nuancier', 'Nuancier'], ['settings', 'Réglages']],
  },
  achats: {
    app: 'achats', nom: 'Achats et courses', page: CARNET, defaut: 'home',
    parties: [['home', 'Accueil'], ['list/course', 'Courses'], ['list/achat', 'Achats'], ['express', 'Vite fait'], ['basket', 'Panier du jour'],
      ['list/all', 'Tout'], ['magasins', 'Magasins'], ['plan', 'Feuille de route'], ['history', 'Historique'], ['settings', 'Réglages']],
  },
  loge: {
    app: 'loge', nom: 'La Loge', page: 'malles/loge/index.html', defaut: 'coiffure', sansBarre: true,
    parties: [['coiffure', 'Coiffure'], ['makeup', 'Make-up'], ['soin', 'Soins'], ['ongles', 'Ongles'], ['piercing', 'Piercings'], ['tatouage', 'Tatouages']],
  },
};
// Carnet range ses parties sous #/<partie> ; la Loge sous #<rayon>.
const versInterieur = (id, partie) => (id === 'loge' ? `#${partie}` : `#/${partie}`);
const depuisInterieur = (id, hash) => hash.replace(id === 'loge' ? /^#/ : /^#\/?/, '');
// Une partie de Carnet qui appartient à l'autre pièce (un lien « Envies » vu depuis les achats, par exemple)
function pieceDe(partie) {
  const tete = partie.split('/')[0];
  if (['matin', 'armoire', 'envies', 'tri', 'atelier', 'tenues', 'carte', 'nuancier'].includes(tete)) return 'armoire';
  if (['home', 'list', 'cat', 'express', 'basket', 'magasins', 'plan', 'history'].includes(tete)) return 'achats';
  return null; // réglages, bureau : restent dans la pièce ouverte
}
function partieActive(p, partie) {
  if (p.parties.some(([x]) => x === partie)) return partie;
  const tete = partie.split('/')[0];
  if (tete === 'cat') return 'list/all';
  return p.parties.find(([x]) => x.split('/')[0] === tete)?.[0] || null;
}

/** Le nœud de l'arborescence qui porte la pièce (il peut avoir été déplacé ou renommé dans l'administration). */
export const noeudDe = (id) => arbre.tous().find((n) => n.type === 'app' && n.app === PIECES[id].app && !n.corbeille) || null;

let ouvert = null; // { id, cadre, ecoute }

export async function rendrePiece(id, vue, chemin) {
  const p = PIECES[id];
  await arbre.charger().catch(() => {});
  const n = noeudDe(id);
  let partie = (chemin || '').split('?')[0];
  const autre = partie && p.page === CARNET ? pieceDe(partie) : null;
  if (autre && autre !== id) { location.replace(`#/${autre}/${partie}`); return; }
  if (!partie || !partieActive(p, partie)) partie = p.defaut;
  // revenir sur la même pièce (intercalaire, retour arrière) : on garde le cadre et on change seulement sa partie
  if (ouvert?.id === id && ouvert.cadre.isConnected) { allerA(partie); return; }
  quitterPiece();
  const { couleur, encre } = n ? arbre.couleurs(n.id) : { couleur: '#5d4a3b', encre: '#fff3dc' };
  const fil = [['Menu', '#/accueil'], ...(n ? arbre.chemin(n.id).slice(0, -1).map((x) => [x.nom, arbre.lienDe(x)]) : []), [n?.nom || p.nom]];
  vue.innerHTML = `<section class="cadre-page cadre-${id}" style="--c:${couleur};--e:${encre}" aria-labelledby="mm-titre">
    <header class="mm-bandeau petit-bandeau cadre-tete">
      ${filAriane(fil)}
      <h1 id="mm-titre">${esc(n?.nom || p.nom)}</h1>
      ${n ? `<img class="mm-bandeau-img" src="${visuel(n)}" alt="" aria-hidden="true">` : ''}
    </header>
    <nav class="cadre-onglets" aria-label="Parties de ${esc(n?.nom || p.nom)}">${p.parties.map(([x, nom]) => `<a href="#/${id}/${x}" data-partie="${x}">${esc(nom)}</a>`).join('')}</nav>
    <div class="cadre-fond"><iframe class="cadre-piece" data-dans-mm title="${esc(n?.nom || p.nom)}" src="${p.page}${versInterieur(id, partie)}"></iframe></div>
  </section>`;
  const cadre = $('.cadre-piece', vue);
  ouvert = { id, cadre, ecoute: null };
  marquer(partie);
  cadre.addEventListener('load', () => {
    const w = cadre.contentWindow;
    if (!w || ouvert?.cadre !== cadre) return;
    // la page change de partie toute seule (un lien, un bouton) : on suit, sans recharger
    const suivre = () => {
      const x = depuisInterieur(id, w.location.hash) || '';
      if (p.page === CARNET && (!x || x === 'carnet')) { w.location.replace(versInterieur(id, p.defaut)); return; } // le « bureau » de Carnet n'a plus lieu d'être
      const autreP = p.page === CARNET ? pieceDe(x) : null;
      if (autreP && autreP !== id) { location.hash = `#/${autreP}/${x}`; return; }
      marquer(x);
      const voulu = `#/${id}/${x}`;
      if (location.hash !== voulu) history.replaceState(null, '', voulu);
    };
    w.addEventListener('hashchange', suivre);
    ouvert.ecoute = () => w.removeEventListener('hashchange', suivre);
    suivre();
  });
}
function allerA(partie) {
  const w = ouvert?.cadre.contentWindow;
  const voulu = versInterieur(ouvert.id, partie);
  marquer(partie);
  if (w && w.location.hash !== voulu) w.location.replace(voulu); // le pas d'historique est déjà celui de l'appli : pas de second
}
function marquer(partie) {
  const p = PIECES[ouvert.id], actif = partieActive(p, partie.split('?')[0]);
  const nav = ouvert.cadre.closest('.cadre-page')?.querySelector('.cadre-onglets');
  if (!nav) return;
  nav.querySelectorAll('a').forEach((a) => {
    const on = a.dataset.partie === actif;
    a.classList.toggle('actif', on);
    if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current');
  });
}
export function quitterPiece() {
  if (!ouvert) return;
  try { ouvert.ecoute?.(); } catch (e) { /* la page a pu partir */ }
  ouvert = null;
}
