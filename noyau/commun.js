// Petits outils communs à tout le noyau, sans dépendance (lot A de l'audit, voir docs/AUDIT.md).
// Avant d'écrire une fonction utilitaire dans un module, regarder ici ; si elle sert à deux modules, elle vient ici.

/** Échappe un texte avant de le mettre dans du HTML. */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Premier élément qui correspond au sélecteur. */
export const $ = (s, r = document) => r.querySelector(s);
/** Tous les éléments qui correspondent au sélecteur, en tableau. */
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/** Texte sans accents ni majuscules, pour comparer et chercher. */
export const plat = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** État de Carnet V2 (lu seulement). Carnet l'écrit dans IndexedDB « carnet » et dans localStorage « carnet.state » ;
 *  cette lecture rapide prend la copie du localStorage. Pour écrire dans Carnet, voir passions-donnees.js. */
export function lireCarnet() {
  try { return JSON.parse(localStorage.getItem('carnet.state') || 'null'); } catch (e) { return null; }
}

/** Charge une feuille de style du noyau une seule fois (lot F : chaque grand espace apporte ses styles en entrant).
    La promesse se résout quand la feuille est prête, ou en cas d'échec (l'écran s'affiche quand même). */
const feuilles = new Map();
export function feuille(nom) {
  if (!feuilles.has(nom)) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(`./${nom}`, import.meta.url).href; l.dataset.feuille = nom;
    feuilles.set(nom, new Promise((ok) => { l.onload = l.onerror = () => ok(); document.head.append(l); }));
  }
  return feuilles.get(nom);
}
