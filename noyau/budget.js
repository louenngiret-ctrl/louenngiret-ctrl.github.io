// L'argent de Louenn : les données de la page Économie (Gestion et administration).
// Tout vit dans la base « grenier », store elements, malle « economie », type « donnee » (invisible pour les blocs
// et la recherche générale, emporté par les sauvegardes). Les montants sont gardés en centimes (nombres entiers).
//   genre 'reglages'   un seul élément (eco-reglages) : solde de départ, budgets, paramètres des postes
//   genre 'mouvement'  { date, cts, sens: 'depense'|'entree', categorie, sous, titre, enseigne, rembourse, rembourseRecu, source, tirelire, nb }
//   genre 'fixe'       { titre, cts, sens, categorie, jour, actif } : loyer, bourse, abonnements…
//   genre 'ligne'      { liste, titre, ... } : matériel BTS, installation, papiers, trajets, comparateur, projets
//   genre 'tirelire'   { titre, cible }
// Les graines ont des identifiants fixes (eco-…) : un échange d'archives entre appareils ne crée pas de doublons.
import { lireCarnet } from './commun.js';
import * as store from './store.js';

export const MALLE = 'economie';
export const NOEUD = 'gestion/economie';

export const CATS = [
  { id: 'logement', nom: 'Logement', coul: '#8a5a3b' },
  { id: 'courses', nom: 'Courses', coul: '#6f7d3a' },
  { id: 'crous', nom: 'Resto CROUS', coul: '#c08a2e' },
  { id: 'transports', nom: 'Transports', coul: '#3f6475' },
  { id: 'laverie', nom: 'Laverie', coul: '#5f8796' },
  { id: 'hygiene', nom: 'Hygiène', coul: '#8d6f9a' },
  { id: 'sante', nom: 'Santé', coul: '#a2453c' },
  { id: 'etudes', nom: 'Études et BTS', coul: '#4f5a46' },
  { id: 'abonnements', nom: 'Abonnements', coul: '#5d4a6e' },
  { id: 'loisirs', nom: 'Loisirs', coul: '#c4623f' },
  { id: 'beaute', nom: 'Beauté', coul: '#c08680' },
  { id: 'maison', nom: 'Installation', coul: '#9a7a4a' },
  { id: 'projets', nom: 'Projets AV', coul: '#2e6b66' },
  { id: 'autre', nom: 'Autre', coul: '#7d7468' },
];
export const ENTREES = [
  { id: 'bourse', nom: 'Bourse' }, { id: 'apl', nom: 'APL' }, { id: 'job', nom: 'Job' }, { id: 'famille', nom: 'Famille' },
  { id: 'aide', nom: 'Aide' }, { id: 'vente', nom: 'Vente' }, { id: 'remboursement', nom: 'Remboursement' }, { id: 'autre-entree', nom: 'Autre' },
].map((c) => ({ coul: '#4d6b2e', ...c }));
export const SOUS = {
  courses: ['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Week-end', 'Boissons', 'Snacks', 'Produits ménagers', 'Produits hygiène', 'Congélateur', 'Frigo', 'Placard'],
  transports: ['Métro, bus, tram, RER', 'Ticket unitaire', 'Uber ou taxi', 'Vélo', 'Train', 'Autre'],
  sante: ['Médecin', 'Pharmacie', 'Mutuelle', 'Ordonnance', 'Vaccin', 'Optique', 'Autre'],
  abonnements: ['Téléphone', 'Musique', 'Adobe', 'Microsoft 365', 'Stockage en ligne', 'Vidéo', 'Discord', 'Autre'],
  loisirs: ['Cinéma', 'Restaurant', 'Sortie', 'Festival', 'Jeux vidéo', 'Achats', 'Autre'],
  hygiene: ['Gel douche', 'Shampoing', 'Dentifrice', 'Déodorant', 'Protections', 'Rasoir', 'Coton', 'Autre'],
  beaute: ['Coiffure', 'Maquillage', 'Soins', 'Ongles', 'Piercings'],
  maison: ['Literie', 'Cuisine', 'Salle de bain', 'Électricité', 'Papeterie', 'Nettoyage', 'Décoration', 'Informatique', 'Électroménager', 'Autre'],
  etudes: ['Stockage', 'Batteries', 'Optique', 'Son', 'Câbles', 'Impressions', 'Fournitures', 'Autre'],
};
export const ENSEIGNES = ['Lidl', 'Aldi', 'Carrefour', 'Leclerc', 'Franprix', 'Monoprix', 'Grand Frais', 'Autre'];
export const cat = (id) => CATS.find((c) => c.id === id) || ENTREES.find((c) => c.id === id) || { id, nom: id === 'epargne' ? 'Tirelire' : 'Autre', coul: '#7d7468' };

/* ---------- Montants ---------- */
const EUROS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const EUROS0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const euros = (cts, rond = false) => (rond && Math.abs(cts) >= 10000 ? EUROS0 : EUROS).format((cts || 0) / 100);
// une sortie (« −12,00 € ») ou une rentrée (« +12,00 € ») : pas de signe devant zéro
export const sortie = (cts, rond = false) => `${cts ? '−' : ''}${euros(cts, rond)}`;
export const rentree = (cts, rond = false) => `${cts ? '+' : ''}${euros(cts, rond)}`;
/** « 12,5 » ou « 12.50 € » → 1250 centimes ; NaN si illisible. */
export function lireMontant(t) {
  const s = String(t ?? '').replace(/\s|€/g, '').replace(',', '.');
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
export const pourSaisie = (cts) => (cts ? (cts / 100).toFixed(2).replace('.', ',').replace(/,00$/, '') : '');

/* ---------- Dates ---------- */
const deux = (n) => String(n).padStart(2, '0');
export const jourISO = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const moisISO = (d = new Date()) => jourISO(d).slice(0, 7);
export function decalerMois(m, k) { const [a, b] = m.split('-').map(Number); return moisISO(new Date(a, b - 1 + k, 1)); }
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const nomMois = (m) => { const [a, b] = m.split('-').map(Number); return `${MOIS[b - 1]} ${a}`; };
/** Les 12 mois de l'année scolaire (septembre → août) qui contient m. */
export function anneeScolaire(m = moisISO()) {
  const [a, b] = m.split('-').map(Number);
  const debut = b >= 9 ? a : a - 1;
  return Array.from({ length: 12 }, (_, i) => moisISO(new Date(debut, 8 + i, 1)));
}

/* ---------- Graine (toutes les sommes à 0 : Louenn met les siennes) ---------- */
const REGLAGES = {
  id: 'eco-reglages', genre: 'reglages', titre: 'Réglages du budget',
  depart: 0, departDate: '', budgets: {}, sousCourses: {},
  crous: { prix: 100, ancien: 330 },
  laverie: { lavage: 0, sechage: 0, lessive: 0, parMois: 4 },
  transport: { annuel: 0, mois: 9, rembourse: 0, carte: 0 },
  conversions: { heure: 0, cafe: 150, ticket: 250 },
  simu: {},
};
const f = (id, titre, sens, categorie, jour) => ({ id: `eco-fixe-${id}`, genre: 'fixe', titre, sens, categorie, jour, cts: 0, actif: true });
const FIXES = [
  f('loyer', 'Loyer', 'depense', 'logement', 5), f('assurance', 'Assurance logement', 'depense', 'logement', 5),
  f('electricite', 'Électricité', 'depense', 'logement', 10), f('internet', 'Internet', 'depense', 'logement', 10),
  f('telephone', 'Forfait téléphone', 'depense', 'abonnements', 12), f('transport', 'Passe transport', 'depense', 'transports', 1),
  f('mutuelle', 'Mutuelle', 'depense', 'sante', 5),
  f('bourse', 'Bourse', 'entree', 'bourse', 5), f('apl', 'APL', 'entree', 'apl', 5),
];
const l = (liste, i, titre, extra = {}) => ({ id: `eco-${liste}-${i}`, genre: 'ligne', liste, titre, ...extra });
const BTS = ['Cartes SD', 'SSD externe', 'Disque dur', 'Batteries', 'Objectif', 'Trépied', 'Sac', 'Micro', 'Casque', 'Câbles', 'Adaptateurs', 'Clés USB', 'PC de montage', 'Caméra', 'Impressions', 'Reliures', 'Stylos et carnets', 'Fournitures']
  .map((t, i) => l('bts', i, t, { cts: 0, fait: false, priorite: i < 4 ? 'urgent' : 'moyenne' }));
const INSTALL = [['Couette et oreiller', 'Literie'], ['Draps', 'Literie'], ['Casserole et poêle', 'Cuisine'], ['Assiettes, bols, verres', 'Cuisine'], ['Couverts', 'Cuisine'],
  ['Bouilloire', 'Électroménager'], ['Boîtes de conservation', 'Cuisine'], ['Torchons', 'Cuisine'], ['Serviettes de bain', 'Salle de bain'], ['Tapis de bain', 'Salle de bain'],
  ['Rideau de douche', 'Salle de bain'], ['Multiprise', 'Électricité'], ['Rallonge', 'Électricité'], ['Ampoules', 'Électricité'], ['Lampe de bureau', 'Électricité'],
  ['Cintres', 'Rangement'], ['Boîtes de rangement', 'Rangement'], ['Étendoir', 'Nettoyage'], ['Poubelle', 'Nettoyage'], ['Balai et pelle', 'Nettoyage'],
  ['Produits ménagers', 'Nettoyage'], ['Papeterie', 'Papeterie'], ['Décoration', 'Décoration'], ['Hub USB', 'Informatique'], ['Disque de sauvegarde', 'Informatique']]
  .map(([t, c], i) => l('installation', i, t, { cts: 0, fait: false, groupe: c }));
const ADMIN = ['CVEC', 'CAF : demande d’APL', 'CROUS : dossier et logement', 'Assurance logement', 'Banque', 'Carte Vitale', 'Impôts', 'Calendrier de l’établissement']
  .map((t, i) => l('admin', i, t, { statut: 'a-faire', echeance: '', note: '' }));
const TRAJETS = ['Toussaint', 'Noël', 'Hiver', 'Printemps', 'Été'].map((t, i) => l('trajets', i, `Vacances de ${t === 'Été' ? 'l’été' : t === 'Hiver' ? 'l’hiver' : t === 'Printemps' ? 'printemps' : t}`, { date: '', prevu: 0, reel: 0, carte: false }));
const COMPARE = ['Pâtes', 'Riz', 'Lait', 'Œufs', 'Pain de mie', 'Café', 'Lessive'].map((t, i) => l('comparateur', i, t, { prix: {} }));
const TIRELIRE = { id: 'eco-tirelire', genre: 'tirelire', titre: 'Ma tirelire', cible: 0 };
const GRAINE = [REGLAGES, ...FIXES, ...BTS, ...INSTALL, ...ADMIN, ...TRAJETS, ...COMPARE, TIRELIRE];

/* ---------- Lecture ---------- */
let cache = null;
export async function charger(forcer = false) {
  if (cache && !forcer) return cache;
  let tous = await store.parMalle(MALLE).catch(() => []);
  const etape = (await store.lireMeta('economie.graine').catch(() => null)) || 0;
  if (etape < 2) {
    // Une graine porte « modifie: 0 » : lors d'un échange d'archives, la moindre vraie saisie de l'autre appareil
    // passe devant (avant la 1.3.2, une graine plus récente écrasait les montants de Louenn par des zéros).
    const ici = new Set(tous.map((e) => e.id)), t = Date.now(), ids = new Set(GRAINE.map((g) => g.id));
    const neufs = etape < 1 ? GRAINE.filter((g) => !ici.has(g.id)).map((g) => ({ malle: MALLE, type: 'donnee', texte: '', etiquettes: [], liens: [], cree: t, modifie: 0, ...g })) : [];
    const jamaisTouches = tous.filter((e) => ids.has(e.id) && e.modifie && e.modifie === e.cree).map((e) => ({ ...e, modifie: 0 }));
    const ops = [...neufs, ...jamaisTouches].map((obj) => ({ store: 'elements', op: 'put', obj }));
    if (ops.length) await store.lot(ops);
    await store.ecrireMeta('economie.graine', 2);
    tous = await store.parMalle(MALLE).catch(() => []);
  }
  const r = tous.find((e) => e.genre === 'reglages') || { ...REGLAGES };
  cache = {
    reglages: { ...REGLAGES, ...r, crous: { ...REGLAGES.crous, ...r.crous }, laverie: { ...REGLAGES.laverie, ...r.laverie }, transport: { ...REGLAGES.transport, ...r.transport }, conversions: { ...REGLAGES.conversions, ...r.conversions } },
    mouvements: tous.filter((e) => e.genre === 'mouvement').sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.cree - a.cree),
    fixes: tous.filter((e) => e.genre === 'fixe').sort((a, b) => (a.sens === b.sens ? 0 : a.sens === 'entree' ? -1 : 1) || (a.jour || 0) - (b.jour || 0)),
    lignes: tous.filter((e) => e.genre === 'ligne'),
    tirelires: tous.filter((e) => e.genre === 'tirelire').sort((a, b) => a.cree - b.cree),
  };
  return cache;
}
export const liste = (d, nom) => d.lignes.filter((x) => x.liste === nom).sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree) || a.id.localeCompare(b.id, 'fr', { numeric: true }));
function prevenir() { cache = null; window.dispatchEvent(new CustomEvent('mm:economie')); }

/* ---------- Écriture ---------- */
export async function ajouter(genre, champs) {
  const el = await store.ajouter({ malle: MALLE, type: 'donnee', genre, ...champs });
  prevenir(); return el;
}
export async function modifier(id, ch) { const el = await store.modifier(id, ch); prevenir(); return el; }
export async function jeter(id) { await store.supprimer(id); prevenir(); }
export async function reglages(ch) {
  const d = await charger();
  const r = { ...d.reglages, ...ch, malle: MALLE, type: 'donnee', genre: 'reglages', id: 'eco-reglages', modifie: Date.now() };
  await store.ecrire('elements', r); prevenir(); return r;
}
/** Plusieurs mouvements d'un coup (import du Carnet). */
export async function ajouterLot(mvts) {
  const t = Date.now();
  await store.lot(mvts.map((m, i) => ({ store: 'elements', op: 'put', obj: { id: store.nouvelId(), malle: MALLE, type: 'donnee', genre: 'mouvement', texte: '', etiquettes: [], liens: [], cree: t + i, modifie: t + i, ...m } })));
  prevenir();
}

/* ---------- Calculs ---------- */
const signe = (m) => (m.sens === 'entree' ? 1 : -1) * (m.cts || 0);
export function solde(d) {
  const r = d.reglages;
  return (r.depart || 0) + d.mouvements.filter((m) => !r.departDate || (m.date || '') >= r.departDate).reduce((a, m) => a + signe(m), 0);
}
/** Le détail du solde, pour l'expliquer à Louenn. */
export function detailSolde(d) {
  const r = d.reglages, m0 = moisISO();
  const comptes = d.mouvements.filter((m) => !r.departDate || (m.date || '') >= r.departDate);
  const hors = comptes.filter((m) => m.categorie !== 'epargne');
  const e = hors.filter((m) => m.sens === 'entree'), dp = hors.filter((m) => m.sens === 'depense');
  return {
    depart: r.depart || 0, depuis: r.departDate || '',
    entrees: e.reduce((a, m) => a + m.cts, 0), nbEntrees: e.length,
    depenses: dp.reduce((a, m) => a + m.cts, 0), nbDepenses: dp.length,
    tirelire: comptes.filter((m) => m.categorie === 'epargne').reduce((a, m) => a - signe(m), 0),
    horsMois: hors.filter((m) => !(m.date || '').startsWith(m0)),
    ignores: d.mouvements.length - comptes.length,
  };
}
export function tirelire(d, id) {
  return d.mouvements.filter((m) => m.categorie === 'epargne' && (!id || m.tirelire === id)).reduce((a, m) => a - signe(m), 0);
}
/** Le mois : revenus, dépenses (épargne à part), par catégorie, reste. */
export function stats(d, m = moisISO()) {
  const du = d.mouvements.filter((x) => (x.date || '').startsWith(m));
  const hors = du.filter((x) => x.categorie !== 'epargne');
  const entrees = hors.filter((x) => x.sens === 'entree').reduce((a, x) => a + x.cts, 0);
  const depenses = hors.filter((x) => x.sens === 'depense').reduce((a, x) => a + x.cts, 0);
  const parCat = {};
  hors.filter((x) => x.sens === 'depense').forEach((x) => { parCat[x.categorie] = (parCat[x.categorie] || 0) + x.cts; });
  const epargne = du.filter((x) => x.categorie === 'epargne').reduce((a, x) => a - signe(x), 0);
  return { mois: m, entrees, depenses, reste: entrees - depenses, parCat, epargne, nb: du.length, mouvements: du };
}
export function budgetTotal(d) { return Object.values(d.reglages.budgets || {}).reduce((a, v) => a + (v || 0), 0); }
/** Ce qui a été dépensé ce mois dans les catégories qui ont un budget (pour comparer à budgetTotal). */
export function depenseBudgetee(d, st = stats(d)) {
  const bud = d.reglages.budgets || {};
  return Object.keys(bud).filter((c) => bud[c]).reduce((a, c) => a + (st.parCat[c] || 0), 0);
}
/** Ce qu'il reste à dépenser si Louenn tient ses budgets, catégorie par catégorie,
 *  sans compter deux fois les fixes à venir (déjà retirés du reste à vivre). */
export function resteBudget(d, st = stats(d), fx = fixesAPasser(d)) {
  const bud = d.reglages.budgets || {};
  return Object.keys(bud).filter((c) => bud[c]).reduce((a, c) => {
    const aVenir = fx.filter((x) => x.sens === 'depense' && x.categorie === c).reduce((s, x) => s + x.cts, 0);
    return a + Math.max(0, bud[c] - (st.parCat[c] || 0) - aVenir);
  }, 0);
}
export function statut(reel, cible) {
  if (!cible) return reel ? 'libre' : 'vide';
  const p = reel / cible;
  return p > 1 ? 'depasse' : p >= 0.8 ? 'attention' : 'ok';
}
/** Fixes du mois pas encore passés sur le compte. */
export function fixesAPasser(d, m = moisISO()) {
  const faits = new Set(d.mouvements.filter((x) => x.source && x.source.startsWith('fixe:') && x.source.endsWith(`:${m}`)).map((x) => x.source.split(':')[1]));
  return d.fixes.filter((x) => x.actif && x.cts > 0 && !faits.has(x.id));
}
export function prevu(d) {
  const e = d.fixes.filter((x) => x.actif && x.sens === 'entree').reduce((a, x) => a + x.cts, 0);
  const fx = d.fixes.filter((x) => x.actif && x.sens === 'depense').reduce((a, x) => a + x.cts, 0);
  return { entrees: e, fixes: fx };
}
/** Jours d'affilée sans dépense (hors fixes et épargne), jusqu'à aujourd'hui. */
export function joursSansDepense(d) {
  const avec = new Set(d.mouvements.filter((x) => x.sens === 'depense' && x.categorie !== 'epargne' && !(x.source || '').startsWith('fixe:')).map((x) => x.date));
  let n = 0; const j = new Date();
  while (n < 366 && !avec.has(jourISO(j))) { n++; j.setDate(j.getDate() - 1); if (d.mouvements.length && jourISO(j) < d.mouvements[d.mouvements.length - 1].date) break; }
  return d.mouvements.length ? n : 0;
}
/** Combien de jours ce mois avec au moins une dépense / sans. */
export function calendrierMois(d, m = moisISO()) {
  const [a, b] = m.split('-').map(Number);
  const n = new Date(a, b, 0).getDate();
  const par = {};
  // comme joursSansDepense : seules les dépenses du quotidien comptent (ni rentrées, ni fixes, ni tirelire)
  d.mouvements.filter((x) => (x.date || '').startsWith(m) && x.sens === 'depense' && x.categorie !== 'epargne' && !(x.source || '').startsWith('fixe:')).forEach((x) => { const k = Number(x.date.slice(8, 10)); par[k] = (par[k] || 0) + signe(x); });
  return { n, premier: (new Date(a, b - 1, 1).getDay() + 6) % 7, par };
}
export function historique(d, m = moisISO()) { return anneeScolaire(m).map((x) => stats(d, x)); }

/* ---------- Carnet V2 (lu seulement, localStorage « carnet.state ») ---------- */
export function carnet() {
  return lireCarnet();
}
/** Ce que le Carnet a noté comme acheté et qui n'est pas encore dans le journal. */
export function carnetAImporter(d) {
  const c = carnet(); if (!c || !Array.isArray(c.history)) return [];
  const deja = new Set(d.mouvements.map((x) => x.source).filter(Boolean));
  return c.history.filter((h) => h && h.id && !deja.has(`carnet:${h.id}`) && +h.amount > 0).map((h) => ({
    genre: 'mouvement', sens: 'depense', categorie: h.kind === 'course' ? 'courses' : 'autre', titre: h.name || (h.kind === 'course' ? 'Courses' : 'Achat'),
    cts: Math.round(+h.amount * 100), date: (h.date || '').slice(0, 10) || jourISO(), enseigne: h.shop || '', source: `carnet:${h.id}`,
  }));
}
export function carnetResume() {
  const c = carnet(); if (!c) return null;
  const kinds = new Map((c.cats || []).map((x) => [x.id, x.kind]));
  const items = c.items || [];
  const tot = (i) => (+i.price || 0) * (+i.qty || 1);
  const courses = items.filter((i) => kinds.get(i.cat) === 'course' && !i.checked);
  const envies = items.filter((i) => (kinds.get(i.cat) || 'achat') === 'achat' && i.status !== 'done');
  return {
    courses: courses.length, coursesCts: Math.round(courses.reduce((a, i) => a + tot(i), 0) * 100),
    envies: envies.map((i) => ({ nom: i.name || 'Sans nom', cts: Math.round(tot(i) * 100), statut: i.status })),
    budgetMois: Math.round((+c.settings?.budgetMonth || 0) * 100),
  };
}

/* ---------- Petits réglages de l'appareil (étiquette du solde) ---------- */
export function prefs() { try { return { cache: false, masque: false, ...JSON.parse(localStorage.getItem('grenier.bourse') || '{}') }; } catch (e) { return { cache: false, masque: false }; } }
export function ecrirePrefs(p) { const r = { ...prefs(), ...p }; try { localStorage.setItem('grenier.bourse', JSON.stringify(r)); } catch (e) { /* plein */ } window.dispatchEvent(new CustomEvent('mm:economie')); return r; }

/* ---------- Pour la carte Aujourd'hui du tableau de bord (noyau/aujourdhui.js) ---------- */
/** Les dépenses notées aujourd'hui (sans montant : la carte reste lisible par-dessus l'épaule) et les fixes du jour. */
export async function aujourdhui(date = jourISO()) {
  const d = await charger();
  const n = d.mouvements.filter((m) => m.date === date && m.sens === 'depense' && !(m.source || '').startsWith('fixe:')).length;
  const lignes = fixesAPasser(d, date.slice(0, 7)).filter((x) => Number(x.jour) === Number(date.slice(8)))
    .map((x) => ({ quand: x.sens === 'entree' ? 'rentrée prévue' : 'à passer', texte: x.titre, lien: '#/economie/fixes' }));
  if (n) lignes.unshift({ texte: `${n} dépense${n > 1 ? 's' : ''} notée${n > 1 ? 's' : ''} aujourd’hui`, lien: '#/economie/journal' });
  return { lignes, vide: 'Aucune dépense notée aujourd’hui.', action: { texte: 'Noter une dépense', ouvrir: 'depense' } };
}

/** Pour Chercher et la palette Ctrl K (lot D) : les tickets, les fixes et les lignes des listes (projets, papiers…). */
const LISTES = { bts: ['Matériel BTS', 'projets'], installation: ['Installation', 'projets'], projets: ['Projets', 'projets'], admin: ['Papiers', 'papiers'], trajets: ['Trajets', 'postes'], comparateur: ['Comparateur', 'postes'] };
export async function aChercher() {
  const d = await charger();
  return [
    ...d.mouvements.map((m) => ({ t: `${m.titre || cat(m.categorie).nom} (${m.sens === 'entree' ? rentree(m.cts) : sortie(m.cts)})`, ou: `Économie, ${m.sens === 'entree' ? 'rentrée' : 'dépense'}${m.date ? ` du ${m.date.split('-').reverse().join('/')}` : ''}`, lien: '#/economie/journal', sorte: 'ticket' })),
    ...d.fixes.filter((x) => x.titre).map((x) => ({ t: x.titre, ou: 'Économie, fixes', lien: '#/economie/fixes', sorte: 'fixe' })),
    ...d.lignes.filter((x) => x.titre).map((x) => ({ t: x.titre, ou: `Économie, ${(LISTES[x.liste] || [x.liste])[0]}`, lien: `#/economie/${(LISTES[x.liste] || [])[1] || 'mois'}`, sorte: 'ligne' })),
  ];
}

/** Pour le calendrier commun (#/agenda, lot E) : les fixes à leur jour, les échéances et dates des listes, et combien de
 *  dépenses chaque jour, toujours sans montant (le calendrier se lit par-dessus l'épaule, comme la carte Aujourd'hui). */
export async function agenda(debut, fin) {
  const d = await charger();
  const dans = (x) => x && x >= debut && x <= fin;
  const res = [];
  // les fixes, chaque mois de la période
  for (let m = debut.slice(0, 7); m <= fin.slice(0, 7); m = decalerMois(m, 1)) {
    const [a, b] = m.split('-').map(Number), n = new Date(a, b, 0).getDate();
    d.fixes.filter((x) => x.actif && x.cts > 0 && x.jour).forEach((x) => {
      const date = `${m}-${deux(Math.min(Number(x.jour), n))}`;
      if (dans(date)) res.push({ date, titre: x.titre, quoi: x.sens === 'entree' ? 'rentrée prévue' : 'fixe', lien: '#/economie/fixes' });
    });
  }
  d.lignes.forEach((x) => {
    if (x.liste === 'admin' && dans(x.echeance) && x.statut !== 'fait') res.push({ date: x.echeance, titre: x.titre, quoi: 'papier à rendre', lien: '#/economie/papiers' });
    else if (x.liste === 'projets' && dans(x.date)) res.push({ date: x.date, titre: x.titre, quoi: 'projet', lien: '#/economie/projets' });
    else if (x.liste === 'trajets' && dans(x.date)) res.push({ date: x.date, titre: x.titre, quoi: 'trajet', lien: '#/economie/postes' });
  });
  const parJour = {};
  d.mouvements.filter((m) => dans(m.date) && m.sens === 'depense' && !(m.source || '').startsWith('fixe:')).forEach((m) => { parJour[m.date] = (parJour[m.date] || 0) + 1; });
  Object.entries(parJour).forEach(([date, n]) => res.push({ date, titre: `${n} dépense${n > 1 ? 's' : ''} notée${n > 1 ? 's' : ''}`, quoi: 'dépenses', lien: '#/economie/journal' }));
  return res;
}
