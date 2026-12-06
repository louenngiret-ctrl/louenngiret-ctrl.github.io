// Gabarits des composants communs (décision D29) : une nouvelle page les assemble au lieu de réécrire boutons,
// onglets, filtres et champs. Ils rendent du HTML (comme le reste de l'appli) ; l'allure vient de noyau/composants.css
// et des jetons de l'espace. Voir docs/COMPOSANTS.md et le catalogue vivant #/admin/composants.
import { esc } from './commun.js';

const attrs = (o = {}) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');
const donnees = (d = {}) => attrs(Object.fromEntries(Object.entries(d).map(([k, v]) => [`data-${k}`, v])));

/**
 * Un bouton. sorte : 'plein' (par défaut), 'sobre' ou 'lien' ; petit, danger : variantes ; lien : en faire un <a>.
 * bouton({ texte: 'Ajouter', sorte: 'sobre', petit: true, data: { ajouter: '' } })
 */
export function bouton({ texte, sorte = 'plein', petit = false, danger = false, lien, data, type = 'button', titre, desactive = false, classe = '' } = {}) {
  const c = [{ plein: 'btn', sobre: 'btn-sobre', lien: 'btn-lien' }[sorte] || 'btn', petit && 'btn-petit', danger && 'btn-danger', classe].filter(Boolean).join(' ');
  return lien
    ? `<a class="${c}" href="${esc(lien)}"${attrs({ title: titre })}${donnees(data)}>${esc(texte)}</a>`
    : `<button class="${c}"${attrs({ type, title: titre, disabled: desactive })}${donnees(data)}>${esc(texte)}</button>`;
}

/**
 * Des intercalaires (onglets en papier). Avec lien : des <a> et aria-current, sinon des <button> et aria-selected.
 * intercalaires([['mois', 'Le mois'], ['fixes', 'Fixes']], 'mois', { etiquette: 'Parties', lien: (id) => `#/x/${id}` })
 */
export function intercalaires(liste, actif, { etiquette, lien, classe = '', data = 'onglet' } = {}) {
  const items = liste.map(([id, nom]) => (lien
    ? `<a href="${esc(lien(id))}"${id === actif ? ' aria-current="page"' : ''}>${esc(nom)}</a>`
    : `<button type="button" role="tab" data-${data}="${esc(id)}" aria-selected="${id === actif}">${esc(nom)}</button>`)).join('');
  return lien
    ? `<nav class="intercalaires ${classe}"${attrs({ 'aria-label': etiquette })}>${items}</nav>`
    : `<div class="intercalaires ${classe}" role="tablist"${attrs({ 'aria-label': etiquette })}>${items}</div>`;
}

/**
 * Des puces (filtres qu'on allume). actifs : un id ou une liste d'ids ; compte : petit nombre à côté du nom ;
 * couleur : la teinte de la puce allumée.
 * puces([{ id: 'tout', nom: 'Tout', compte: 12 }, { id: 'vu', nom: 'Vus' }], 'tout', { etiquette: 'Montrer', data: 'filtre' })
 */
export function puces(liste, actifs, { etiquette, data = 'filtre', defile = false, classe = '' } = {}) {
  const on = new Set([].concat(actifs ?? []));
  return `<div class="puces${defile ? ' puces-defile' : ''} ${classe}" role="group"${attrs({ 'aria-label': etiquette })}>${liste.map((p) => `<button type="button" data-${data}="${esc(p.id)}" aria-pressed="${on.has(p.id)}"${p.couleur ? ` style="--puce-actif:${esc(p.couleur)}"` : ''}>${esc(p.nom)}${p.compte !== undefined ? ` <small>${esc(p.compte)}</small>` : ''}</button>`).join('')}</div>`;
}

/**
 * Un champ : une étiquette au-dessus d'une saisie. type : 'text' (par défaut), 'textarea', 'select' (options : [[valeur, nom]]), ou tout type d'<input>.
 * champ({ etiquette: 'Titre', nom: 'titre', valeur: '', aide: '60 lettres au plus', requis: true })
 */
export function champ({ etiquette, nom, type = 'text', valeur = '', options = [], aide, requis = false, place, lignes = 3, autres = {} } = {}) {
  const a = attrs({ name: nom, required: requis, placeholder: place, ...autres });
  const saisie = type === 'textarea' ? `<textarea${a} rows="${lignes}">${esc(valeur)}</textarea>`
    : type === 'select' ? `<select${a}>${options.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(valeur) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`
    : `<input type="${esc(type)}"${a} value="${esc(valeur)}">`;
  return `<label class="mm-champ"><span>${esc(etiquette)}</span>${saisie}${aide ? `<small>${esc(aide)}</small>` : ''}</label>`;
}

/** Le catalogue vivant (Administration > Composants) : chaque composant tel qu'il est rendu, dans l'ambiance du moment. */
export function catalogue() {
  const bloc = (titre, code, rendu) => `<section class="cmp-bloc"><h3>${esc(titre)}</h3><div class="cmp-rendu">${rendu}</div><pre class="cmp-code"><code>${esc(code)}</code></pre></section>`;
  return `<div class="cmp">
    <p class="petit">Les boutons, intercalaires, puces et champs de toute l’appli. Une nouvelle page les reprend tels quels ; un espace change leur allure par ses jetons (docs/COMPOSANTS.md).</p>
    ${bloc('Boutons', "bouton({ texte: 'Enregistrer' })\nbouton({ texte: 'Annuler', sorte: 'sobre' })\nbouton({ texte: 'Modifier', sorte: 'lien' })\nbouton({ texte: 'Jeter', sorte: 'sobre', petit: true, danger: true })",
      `<div class="cmp-ligne">${bouton({ texte: 'Enregistrer' })}${bouton({ texte: 'Annuler', sorte: 'sobre' })}${bouton({ texte: 'Modifier', sorte: 'lien' })}${bouton({ texte: 'Jeter', sorte: 'sobre', petit: true, danger: true })}${bouton({ texte: 'Petit', petit: true })}</div>`)}
    ${bloc('Intercalaires', "intercalaires([['mois', 'Le mois'], ['fixes', 'Fixes'], ['projets', 'Projets']], 'mois', { etiquette: 'Parties' })",
      intercalaires([['mois', 'Le mois'], ['fixes', 'Fixes'], ['projets', 'Projets'], ['notes', 'Notes']], 'mois', { etiquette: 'Exemple d’intercalaires', data: 'cmp-onglet' }))}
    ${bloc('Puces', "puces([{ id: 'tout', nom: 'Tout', compte: 12 }, { id: 'vu', nom: 'Vus', compte: 5 }], 'tout', { etiquette: 'Montrer' })",
      puces([{ id: 'tout', nom: 'Tout', compte: 12 }, { id: 'vu', nom: 'Vus', compte: 5 }, { id: 'envie', nom: 'Envies', compte: 7, couleur: '#2f5a44' }], 'tout', { etiquette: 'Exemple de puces', data: 'cmp-puce' }))}
    ${bloc('Champs', "champ({ etiquette: 'Titre', nom: 'titre', aide: '60 lettres au plus' })\nchamp({ etiquette: 'Sorte', nom: 'sorte', type: 'select', options: [['a', 'Film'], ['b', 'Livre']] })",
      `<div class="cmp-champs">${champ({ etiquette: 'Titre', nom: 'cmp-titre', place: 'Un titre', aide: '60 lettres au plus' })}${champ({ etiquette: 'Sorte', nom: 'cmp-sorte', type: 'select', options: [['a', 'Film'], ['b', 'Livre']] })}${champ({ etiquette: 'Note', nom: 'cmp-note', type: 'textarea', lignes: 2 })}</div>`)}
  </div>`;
}

/** Le catalogue rend ses exemples vivants : un clic allume la puce ou l'onglet, comme dans une vraie page. */
export function animerCatalogue(zone) {
  zone.addEventListener('click', (e) => {
    const p = e.target.closest('[data-cmp-puce]');
    if (p) p.setAttribute('aria-pressed', String(p.getAttribute('aria-pressed') !== 'true'));
    const o = e.target.closest('[data-cmp-onglet]');
    if (o) o.parentElement.querySelectorAll('[data-cmp-onglet]').forEach((x) => x.setAttribute('aria-selected', String(x === o)));
  });
}
