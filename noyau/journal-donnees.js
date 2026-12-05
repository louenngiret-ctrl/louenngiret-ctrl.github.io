// Les données du Journal (onglet #/journal) : carnets, pages écrites, images, catégories et étiquettes.
// Tout est dans le store « elements » de la base « grenier », sur l'appareil, et part dans les archives :
//   carnet → { malle: 'personnel/journal', type: 'donnee', genre: 'carnet', titre, couverture, teinte, papier, police, encre, ruban, ordre, archive }
//   page   → { malle: 'personnel/journal', type: 'donnee', genre: 'entree', carnet, titre, date (AAAA-MM-JJ), categorie, etiquettes: [],
//              mot, html (le texte mis en forme), texte (le même en clair, pour Rechercher et Mon cerveau), papier, police,
//              objets: [{ id, k, src|img, x, y, w, r, z, devant, texte, style, allumee }], liens: [{ malle, id, titre, sorte }], jete }
//   image  → { malle: 'personnel/journal', type: 'donnee', genre: 'image', entree, fichier: Blob } (photos et GIF ajoutés aux pages)
// Les anciennes notes de la page Journal (blocs) sont recopiées une fois en pages, jour par jour (meta « journal.migre ») ;
// elles restent dans la base, marquées « migre » (l'id de la page), pour que rien ne se perde.
import * as store from './store.js';
import { esc } from './commun.js';

export const MALLE = 'personnel/journal';
export const HUMEURS = 'personnel/humeurs';
const deux = (n) => String(n).padStart(2, '0');
export const jour = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const jourDe = (t) => jour(new Date(t || 0));

/* ---------- Catégories (reprises du Notion « Mon journal » de Louenn) et leurs modèles ---------- */
const q = (t) => `<h3>${t}</h3><p><br></p>`;
const l3 = (t) => `<h3>${t}</h3><ul><li><br></li><li><br></li><li><br></li></ul>`;
export const MODELES = {
  general: `<h2>Journal du jour</h2><p><b>État d’esprit (1 à 10) :</b> </p><p><b>Mot du jour :</b> </p>
    <h3>Matin</h3><ul><li><b>Une chose qui m’inspire aujourd’hui :</b> </li><li><b>Objectifs de la journée :</b> </li><li><b>Énergie du matin (1 à 10) :</b> </li></ul>
    <h3>Pensées et réflexions</h3><ul><li><b>Ce qui m’a marqué :</b> </li><li><b>Ce que j’ai appris :</b> </li><li><b>Un moment de gratitude :</b> </li><li><b>Idées à explorer :</b> </li></ul>
    <h3>Soir</h3><ul><li><b>Ce que j’ai accompli :</b> </li><li><b>Ce que je ferais différemment demain :</b> </li><li><b>Humeur du soir (1 à 10) :</b> </li></ul>
    <h3>Pour demain</h3><ul class="jr-cases"><li><br></li><li><br></li><li><br></li></ul><p><b>Pensées finales ou rêves :</b> </p>`,
  matin: `<h2>Page du matin</h2>${q('Comment je me réveille')}${l3('Ce que je veux faire aujourd’hui')}${q('Une chose qui m’inspire')}`,
  soir: `<h2>Page du soir</h2>${q('Ce qui s’est passé')}${q('Ce que j’ai accompli')}${q('Ce que je ferais différemment')}${q('Un mot pour résumer la journée')}`,
  decharge: `<h2>Décharge du cerveau</h2><p><i>Tout ce qui te passe par la tête, sans trier.</i></p><p><br></p>`,
  gratitude: `<h2>Gratitude</h2>${l3('Aujourd’hui, je suis reconnaissant·e pour…')}${l3('Demain, j’ai hâte de…')}`,
  affirmations: `<h2>Affirmations</h2><blockquote>Je suis…</blockquote><blockquote>Je peux…</blockquote><blockquote>Je vais…</blockquote><blockquote>Je crois…</blockquote><blockquote>J’aime…</blockquote>`,
  reflexion: `<h2>Réflexion</h2>${q('Quelque chose dont je suis fier·e')}${q('Aujourd’hui, j’ai appris…')}${q('Comment j’ai été gentil·le aujourd’hui')}${q('Comment rendre demain meilleur')}`,
  reves: `<h2>Rêve de la nuit</h2>${q('Ce dont j’ai rêvé')}${q('Ce que j’ai ressenti')}${q('Les symboles, les personnes, les lieux')}`,
  blabla: `<h2>Blabla</h2><p><b>Aujourd’hui, j’ai envie de parler de :</b> </p><p><b>Ce qui m’a fait rire ou sourire :</b> </p><p><b>Un truc que je veux absolument noter :</b> </p>`,
  bienetre: `<h2>Bien-être</h2><h3>Mes bonnes habitudes du jour</h3><ul class="jr-cases"><li><br></li><li><br></li><li><br></li></ul>${q('Ce qui a bien marché')}${q('Ce que je peux améliorer')}`,
};
export const CATEGORIES_DEPART = [
  { id: 'general', nom: 'Général', teinte: '#8c4f2e', modele: 'general' },
  { id: 'matin', nom: 'Page du matin', teinte: '#d29a2e', modele: 'matin' },
  { id: 'soir', nom: 'Pages du soir', teinte: '#3d4f7a', modele: 'soir' },
  { id: 'decharge', nom: 'Décharge du cerveau', teinte: '#7d4f7e', modele: 'decharge' },
  { id: 'gratitude', nom: 'Gratitude', teinte: '#5f7d36', modele: 'gratitude' },
  { id: 'affirmations', nom: 'Affirmations', teinte: '#b3261e', modele: 'affirmations' },
  { id: 'reflexion', nom: 'Réflexion', teinte: '#2e6b66', modele: 'reflexion' },
  { id: 'reves', nom: 'Rêves', teinte: '#5a4a8a', modele: 'reves' },
];
export async function categories() {
  const l = await store.lireMeta('journal.categories').catch(() => null);
  return Array.isArray(l) && l.length ? l : CATEGORIES_DEPART;
}
export const ecrireCategories = (l) => store.ecrireMeta('journal.categories', l);
export const categorie = (l, id) => l.find((c) => c.id === id) || { id: id || '', nom: id ? id : 'Sans catégorie', teinte: '#7a6a58' };

/* ---------- Apparences ---------- */
export const COUVERTURES = [
  ['cuir', 'Cuir et élastique'], ['vert', 'Toile verte dorée'], ['orne', 'Reliure ornée'], ['relie', 'Cousu main'], ['rouge', 'Toile rouge'],
];
export const PAPIERS = [
  ['ligne', 'Ligné'], ['quadrille', 'Petits carreaux'], ['points', 'Pointillé'], ['uni', 'Uni crème'], ['ancien', 'Vieux papier'], ['kraft', 'Kraft'], ['calque', 'Rose poudré'], ['nuit', 'Papier noir'],
];
export const POLICES = [
  ['Patrick Hand', 'Manuscrite'], ['Caveat', 'Plume rapide'], ['Homemade Apple', 'Écriture liée'], ['Special Elite', 'Machine à écrire'],
  ['IM Fell English', 'Vieux livre'], ['Cormorant Garamond', 'Élégante'], ['Permanent Marker', 'Feutre'], ['UnifrakturMaguntia', 'Gothique'],
];
export const ENCRES = [
  ['#2a1d14', 'Encre brune'], ['#1f2a44', 'Encre bleue'], ['#b3261e', 'Rouge tampon'], ['#4f6b2f', 'Vert mousse'], ['#6e4a78', 'Violet fané'],
  ['#b9727f', 'Rose poussiéreux'], ['#8a6a2a', 'Sépia'], ['#f3e9d6', 'Encre blanche'],
];
export const SURLIGNEURS = [['#f7e27c', 'Jaune'], ['#f4c2c2', 'Rose'], ['#c9e4b4', 'Vert'], ['#c4d7ee', 'Bleu'], ['#e3cff0', 'Lilas'], ['transparent', 'Sans']];

/* ---------- Lire ---------- */
export async function tout() {
  const l = await store.parIndex('elements', 'malle', MALLE).catch(() => []);
  const carnets = l.filter((e) => e.type === 'donnee' && e.genre === 'carnet').sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree));
  const pages = l.filter((e) => e.type === 'donnee' && e.genre === 'entree');
  return { carnets, pages: pages.filter((p) => !p.jete).sort(parDate), jetees: pages.filter((p) => p.jete), anciennes: l.filter((e) => e.type !== 'donnee') };
}
export const parDate = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.cree || 0) - (a.cree || 0);
export const lire = (id) => store.lire('elements', id).catch(() => null);
export const ecrire = (el) => store.ecrire('elements', { ...el, modifie: Date.now() });
/** Le texte en clair d'une page (pour Rechercher, Mon cerveau, les aperçus). */
export function enClair(html) {
  const d = document.createElement('div');
  d.innerHTML = String(html || '').replace(/<\/(p|h\d|li|blockquote|div)>/g, ' </$1>').replace(/<br\s*\/?>/g, ' ');
  return (d.textContent || '').replace(/\s+/g, ' ').trim();
}

/** Ce que Louenn a vraiment écrit (sans les titres et les amorces des modèles) : pour les aperçus. */
export function extrait(html) {
  const d = document.createElement('div');
  d.innerHTML = String(html || '');
  d.querySelectorAll('h2, h3, h4, b, strong').forEach((x) => x.remove());
  return enClair(d.innerHTML);
}

/* ---------- Créer ---------- */
export async function nouveauCarnet(champs = {}) {
  const { carnets } = await tout();
  return store.ajouter({ malle: MALLE, type: 'donnee', genre: 'carnet', titre: 'Mon carnet', couverture: 'cuir', teinte: 0, papier: 'ligne', police: 'Patrick Hand', encre: '#2a1d14', ruban: '#b3261e', ordre: (carnets.at(-1)?.ordre ?? carnets.length) + 1, archive: false, ...champs });
}
export async function carnetParDefaut() {
  const { carnets } = await tout();
  return carnets.find((c) => !c.archive) || nouveauCarnet({ titre: 'Journal général' });
}
export async function nouvellePage({ carnet, date, categorie: cat = 'general', modele = true } = {}) {
  const c = carnet ? await lire(carnet) : await carnetParDefaut();
  const cats = await categories();
  const k = categorie(cats, cat);
  const html = modele && k.modele && MODELES[k.modele] ? MODELES[k.modele].replace(/\n\s*/g, '') : '<p><br></p>';
  return store.ajouter({ malle: MALLE, type: 'donnee', genre: 'entree', carnet: c.id, titre: '', date: date || jour(), categorie: k.id, etiquettes: [], mot: '', html, texte: '', papier: '', police: '', objets: [], liens: [], jete: false });
}

/* ---------- Images des pages (photos, GIF) ---------- */
export async function garderImage(fichier, entree) {
  const el = await store.ajouter({ malle: MALLE, type: 'donnee', genre: 'image', entree, fichier, titre: fichier.name || 'Image du journal' });
  return el.id;
}
const urls = new Map();
export async function urlImage(id) {
  if (urls.has(id)) return urls.get(id);
  const el = await lire(id);
  if (!el?.fichier) return '';
  const u = URL.createObjectURL(el.fichier); urls.set(id, u); return u;
}

/* ---------- Humeur du jour (la même que dans Mon cerveau et la Piste d'humeurs) ---------- */
export async function humeurDu(date) { return lire(`humeur-${date}`); }
export async function garderHumeur(date, h, nom) {
  const cle = `humeur-${date}`, t = Date.now();
  const avant = await lire(cle);
  await store.ecrire('elements', { etiquettes: [], liens: [], texte: '', ...(avant || {}), id: cle, malle: HUMEURS, type: 'donnee', genre: 'humeur', date, humeur: h, titre: `Humeur : ${nom}`, cree: avant?.cree || t, modifie: t });
}

/* ---------- Une fois : les anciennes notes du Journal deviennent des pages ---------- */
const BLOC_HTML = {
  titre: (t) => `<h2>${t}</h2>`, 'sous-titre': (t) => `<h3>${t}</h3>`, citation: (t) => `<blockquote>${t}</blockquote>`,
};
export async function migrer() {
  if (await store.lireMeta('journal.migre').catch(() => false)) return 0;
  const { anciennes } = await tout();
  const aMigrer = anciennes.filter((e) => !e.migre && (String(e.texte || '').trim() || e.type === 'photo'));
  let n = 0;
  if (aMigrer.length) {
    const carnet = await carnetParDefaut();
    const jours = new Map();
    for (const e of aMigrer) { const j = jourDe(e.cree); if (!jours.has(j)) jours.set(j, []); jours.get(j).push(e); }
    for (const [date, els] of jours) {
      els.sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree));
      let html = '', liste = null;
      const objets = [];
      const fermer = () => { if (liste) { html += `</${liste}>`; liste = null; } };
      for (const e of els) {
        const t = esc(e.texte || '').replace(/\n/g, '<br>');
        if (e.type === 'photo' && e.fichier) {
          fermer();
          const img = await store.ajouter({ malle: MALLE, type: 'donnee', genre: 'image', entree: '', fichier: e.fichier, titre: e.titre || 'Photo' });
          objets.push({ id: store.nouvelId(), k: 'image', img: img.id, x: 0.12 + (objets.length % 2) * 0.4, y: 0.25 + objets.length * 0.3, w: 0.42, r: objets.length % 2 ? 3 : -3, z: objets.length + 1, devant: true });
          if (t) html += `<p>${t}</p>`;
          continue;
        }
        const g = e.bloc || 'texte';
        const sorte = g === 'liste' ? 'ul' : g === 'numero' ? 'ol' : g === 'case' ? 'ul class="jr-cases"' : null;
        if (sorte) {
          const balise = sorte.split(' ')[0];
          if (liste !== balise) { fermer(); html += `<${sorte}>`; liste = balise; }
          html += `<li${g === 'case' && e.coche ? ' class="fait"' : ''}>${t}</li>`; continue;
        }
        fermer();
        if (g === 'separateur') { html += '<hr>'; continue; }
        html += BLOC_HTML[g] ? BLOC_HTML[g](t) : t ? `<p>${t}</p>` : '';
      }
      fermer();
      const premier = els[0];
      const page = await store.ajouter({ malle: MALLE, type: 'donnee', genre: 'entree', carnet: carnet.id, titre: '', date, categorie: 'general', etiquettes: ['ancienne note'], mot: '', html: html || '<p><br></p>', texte: enClair(html), extrait: extrait(html), papier: '', police: '', objets, liens: [], jete: false, cree: premier.cree });
      for (const o of objets) { const im = await lire(o.img); if (im) await store.ecrire('elements', { ...im, entree: page.id }); }
      for (const e of els) await store.ecrire('elements', { ...e, migre: page.id });
      n++;
    }
  }
  await store.ecrireMeta('journal.migre', Date.now());
  return n;
}

/* ---------- Pour les autres pages : Mon cerveau, le calendrier du tableau de bord, Rechercher ---------- */
export async function pagesEcrites() {
  const l = await store.parIndex('elements', 'malle', MALLE).catch(() => []);
  return l.filter((e) => e.type === 'donnee' && e.genre === 'entree' && !e.jete).sort(parDate);
}
export const lienPage = (p) => `#/journal/page/${encodeURIComponent(p.id)}`;

/* ---------- Pour la carte Aujourd'hui du tableau de bord (noyau/aujourdhui.js, lot C de l'audit) ---------- */
/** Les pages du jour, l'humeur notée, et les pages écrites le même jour les années passées. */
export async function aujourdhui(date = jour()) {
  const [pages, h] = await Promise.all([pagesEcrites(), humeurDu(date).catch(() => null)]);
  const titre = (p) => p.titre || p.extrait || 'Une page décorée';
  const lignes = pages.filter((p) => p.date === date).map((p) => ({ texte: titre(p), lien: lienPage(p) }));
  if (h?.titre) lignes.push({ quand: 'humeur', texte: h.titre.replace(/^Humeur : /, '') });
  // le même jour, une autre année : un souvenir qui refait surface
  pages.filter((p) => p.date && p.date !== date && p.date.slice(5) === date.slice(5)).slice(0, 2).forEach((p) => {
    const n = Number(date.slice(0, 4)) - Number(p.date.slice(0, 4));
    lignes.push({ quand: `il y a ${n} an${n > 1 ? 's' : ''}`, texte: titre(p), lien: lienPage(p) });
  });
  const ecrit = pages.some((p) => p.date === date);
  return { lignes, vide: 'Pas encore de page aujourd’hui.', action: ecrit ? null : { texte: 'Écrire la page du jour', lien: `#/journal/ecrire/${date}` } };
}

/* ---------- Pour Chercher et la palette Ctrl K (lot D de l'audit) ---------- */
const LONGUE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const dateLisible = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return a ? LONGUE.format(new Date(a, m - 1, j)) : ''; };
/** Ce que le Journal donne à chercher : les pages (titre, puis texte) et les carnets. */
export async function aChercher() {
  const l = await store.parIndex('elements', 'malle', MALLE).catch(() => []);
  const carnets = new Map(l.filter((e) => e.type === 'donnee' && e.genre === 'carnet').map((c) => [c.id, c.titre || 'Carnet']));
  const res = [];
  l.forEach((e) => {
    if (e.type !== 'donnee' || e.jete) return;
    if (e.genre === 'entree') {
      const t = [e.titre, e.texte].filter((x) => String(x || '').trim()).join(' : ');
      if (t) res.push({ t, ou: `Journal, ${carnets.get(e.carnet) || 'carnet'}${e.date ? `, ${dateLisible(e.date)}` : ''}`, lien: lienPage(e), sorte: 'page du journal' });
    } else if (e.genre === 'carnet') res.push({ t: e.titre || 'Carnet', ou: 'Carnet du Journal', lien: `#/journal/carnet/${encodeURIComponent(e.id)}`, sorte: 'carnet' });
  });
  return res;
}

/* ---------- Pour le calendrier commun (#/agenda, lot E de l'audit) ---------- */
/** Les pages et les humeurs entre deux dates (AAAA-MM-JJ, bornes comprises). */
export async function agenda(debut, fin) {
  const [pages, hum] = await Promise.all([pagesEcrites(), store.parIndex('elements', 'malle', HUMEURS).catch(() => [])]);
  const dans = (d) => d && d >= debut && d <= fin;
  return [
    ...pages.filter((p) => dans(p.date)).map((p) => ({ date: p.date, titre: p.titre || p.extrait || 'Une page décorée', quoi: 'page', lien: lienPage(p) })),
    ...hum.filter((h) => h.genre === 'humeur' && dans(h.date)).map((h) => ({ date: h.date, titre: String(h.titre || '').replace(/^Humeur : /, '') || 'humeur', quoi: 'humeur', lien: `#/journal/calendrier/${h.date.slice(0, 7)}` })),
  ];
}
