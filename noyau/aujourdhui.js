// La carte « Aujourd'hui » en tête du tableau de bord (lot C de l'audit, voir docs/AUDIT.md, P1.5).
// Elle répond à une question : qu'est-ce qui m'attend aujourd'hui ? Deux sources :
//   - le quotidien, lu ici : rendez-vous, emploi du temps, anniversaires, To do list, priorités, habitudes ;
//   - les grands espaces du registre (noyau/espaces.js) qui déclarent aujourdhui(date) : Journal, Économie, Passions.
// Chaque source renvoie { lignes: [{ quand, texte, lien }], vide, action } ; une source qui échoue est simplement
// laissée de côté (la carte ne casse jamais le tableau de bord). Lectures ciblées par malle, jamais store.tout().
import * as store from './store.js';
import * as arbre from './arbre.js';
import { ESPACES } from './espaces.js';
import { esc } from './commun.js';

const deux = (n) => String(n).padStart(2, '0');
export const jour = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const coupe = (t, n = 80) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const IDS = { afaire: 'organisation/a-faire', rdv: 'organisation/rendez-vous', edt: 'organisation/emploi-du-temps', habitudes: 'organisation/habitudes', social: 'personnel/social' };
const lienPage = (id) => { const n = arbre.noeud(id); return n && !n.corbeille ? arbre.lienDe(n) : null; };
const malle = (id) => store.parMalle(id).catch(() => []);

/** Le quotidien : ce qui est daté d'aujourd'hui ou à faire maintenant. */
async function quotidien(date) {
  const [agenda, cases, edt, habitudes, social, prio] = await Promise.all([
    malle('agenda'), malle(IDS.afaire), malle(IDS.edt), malle(IDS.habitudes), malle(IDS.social),
    store.lireMeta('accueil.priorites').catch(() => null),
  ]);
  const js = ((new Date(`${date}T12:00`).getDay() + 6) % 7) + 1;
  const prevu = [
    ...agenda.filter((e) => e.type === 'evenement' && e.date === date).map((e) => ({ h: e.heure || '', texte: e.titre, lien: lienPage(IDS.rdv) || '#/' })),
    ...edt.filter((e) => e.genre === 'creneau' && e.jour === js).map((e) => ({ h: e.debut || '', texte: e.titre, lien: lienPage(IDS.edt) })),
  ].sort((a, b) => (a.h || '99').localeCompare(b.h || '99'));
  const lignes = prevu.map((x) => ({ quand: x.h || 'journée', texte: x.texte, lien: x.lien }));
  social.filter((e) => e.genre === 'personne' && /\d{2}-\d{2}$/.test(e.anniversaire || '') && e.anniversaire.slice(-5) === date.slice(5))
    .forEach((e) => lignes.push({ quand: 'anniversaire', texte: e.titre, lien: lienPage(IDS.social) }));
  const aFaire = cases.filter((e) => e.bloc === 'case' && !e.coche && String(e.texte || '').trim()).sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree));
  const prios = Array.isArray(prio) ? prio.filter((p) => !p.fait) : [];
  prios.slice(0, 2).forEach((p) => lignes.push({ quand: 'priorité', texte: p.texte }));
  aFaire.slice(0, 3).forEach((c) => lignes.push({ quand: 'à faire', texte: c.texte, lien: lienPage(IDS.afaire) }));
  if (aFaire.length > 3) lignes.push({ quand: '', texte: `et ${aFaire.length - 3} autre${aFaire.length > 4 ? 's' : ''} dans la To do list`, lien: lienPage(IDS.afaire) });
  const hab = habitudes.filter((h) => h.genre === 'habitude');
  if (hab.length) {
    const k = hab.filter((h) => (h.faits || []).includes(date)).length;
    lignes.push({ quand: 'habitudes', texte: `${k} pointée${k > 1 ? 's' : ''} sur ${hab.length}`, lien: lienPage(IDS.habitudes) });
  }
  return { lignes, vide: 'Rien de prévu, rien à cocher.', action: { texte: 'Ajouter un rendez-vous', lien: lienPage(IDS.rdv) || '#/' } };
}

/** Toutes les sources, dans l'ordre : le quotidien, puis les espaces du registre. */
export async function sources(date = jour()) {
  const liste = [{ id: 'quotidien', nom: 'Au programme', lire: () => quotidien(date) },
    ...ESPACES.filter((e) => e.aujourdhui).map((e) => ({ id: e.id, nom: e.nom, lien: `#/${e.route}`, lire: () => e.aujourdhui(date) }))];
  const res = await Promise.all(liste.map((s) => s.lire().then((r) => ({ ...s, ...r }), () => null)));
  return res.filter(Boolean);
}

const ligne = (l) => {
  const corps = `${l.quand ? `<small>${esc(l.quand)}</small>` : ''}<span>${esc(coupe(l.texte))}</span>`;
  return `<li>${l.lien ? `<a href="${esc(l.lien)}">${corps}</a>` : `<p>${corps}</p>`}</li>`;
};
const action = (a) => (!a ? '' : a.ouvrir
  ? `<button type="button" class="aj-action" data-aj-ouvrir="${esc(a.ouvrir)}">${esc(a.texte)}</button>`
  : a.lien ? `<a class="aj-action" href="${esc(a.lien)}">${esc(a.texte)}</a>` : '');

/** Le contenu de la carte (la carte elle-même est posée par accueil.js, puis remplie sans retarder le reste). */
export function rendre(liste, date = jour()) {
  const d = new Date(`${date}T12:00`);
  return `<header class="aj-tete"><h2 class="t-titre" id="aj-titre">Aujourd’hui</h2><p class="aj-date">${esc(LONG.format(d))}</p></header>
    <div class="aj-groupes">${liste.map((s) => `<section class="aj-groupe aj-${esc(s.id)}" aria-labelledby="aj-${esc(s.id)}-t">
      <h3 id="aj-${esc(s.id)}-t">${s.lien ? `<a href="${esc(s.lien)}">${esc(s.nom)}</a>` : esc(s.nom)}</h3>
      ${s.lignes?.length ? `<ul>${s.lignes.map(ligne).join('')}</ul>` : `<p class="aj-vide">${esc(s.vide || 'Rien pour aujourd’hui.')}</p>`}
      ${action(s.action)}
    </section>`).join('')}</div>`;
}
