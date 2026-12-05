// Passions et découvertes (#/passions) : les données, les liens vers les autres outils et les imports.
// Tout est rangé dans la page « personnel/loisirs » (id gardé depuis la 1.0), en éléments « donnee » :
//   loisir   { titre, sorte, etat, note (0,5 à 5), critique, auteur, annee, genres[], date (fini le), debut, saison, episode,
//              pages, page, heures, progression (%), plateforme, lieu, prix, avec, lien, revoir, favori, listes[], citations[],
//              image (Blob), source (letterboxd, goodreads, spotify), cle (pour ne pas importer deux fois) }
//   parcours { titre, couleur, desc, modules: [{ id, titre, lecons: [{ id, titre, fait, note }] }], seances: [{ date, minutes, quoi }], formation }
//   bucket   { titre, difficulte, duree, etat, etapes: [{ id, texte, fait }], taches: [id], rdv, date, fait (date) }
//   envie    { titre, categorie, liste, priorite, prix, lien, note, obtenu, tache, carnet }
//   souvenir { titre, sorte, date, lieu, avec, note, image (Blob) }
//   roue     { titre, parts: [] }
//   defi     { semaine (AAAA-Sxx), fait, tache }
// Les fiches de l'ancienne page Loisirs (1.7.0, genre « loisir », sortes film, série, livre, musique, jeu, sortie, autre)
// sont lues telles quelles : rien à migrer.
import * as store from './store.js';
import { jour } from './organisation.js';
import { esc } from './commun.js';
export { esc };

export const PAGE = 'personnel/loisirs';
export const sur = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; } };
export { jour };
export const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
export const COURT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
export const pluriel = (n, mot, pl) => `${n} ${n > 1 ? (pl || `${mot}s`) : mot}`;

/* ---------- Les neuf onglets ---------- */
// etats : [id, nom] ; les ids sont communs (envie, en-cours, fini, abandon) pour qu'une fiche change d'onglet sans rien perdre
export const ONGLETS = [
  { id: 'watching', nom: 'Watching', sous: 'Films, séries et animés', objet: 'la salle de projection', sortes: ['film', 'serie', 'anime'],
    etats: [['envie', 'à voir'], ['en-cours', 'en cours'], ['fini', 'vu'], ['abandon', 'abandonné']], img: 'clap', deco: 'popcorn-seau', teinte: '#7a1d22' },
  { id: 'reading', nom: 'Reading', sous: 'Livres, romans, mangas et BD', objet: 'la bibliothèque', sortes: ['livre', 'roman', 'manga', 'bd'],
    etats: [['envie', 'à lire'], ['en-cours', 'en train de lire'], ['fini', 'lu'], ['abandon', 'abandonné']], img: 'pile-livres', deco: 'livre-alice', teinte: '#5b3a24' },
  { id: 'listening', nom: 'Listening', sous: 'Musique, albums, artistes et podcasts', objet: 'le tourne-disque', sortes: ['album', 'artiste', 'morceau', 'playlist', 'podcast', 'musique'],
    etats: [['envie', 'à écouter'], ['en-cours', 'en boucle'], ['fini', 'écouté'], ['abandon', 'pas pour moi']], img: 'vinyle', deco: 'cassette-basf', teinte: '#2f3b5c' },
  { id: 'gaming', nom: 'Gaming', sous: 'Jeux vidéo', objet: 'la borne d’arcade', sortes: ['jeu'],
    etats: [['envie', 'à découvrir'], ['en-cours', 'en cours'], ['fini', 'terminé'], ['abandon', 'abandonné']], img: 'de', deco: 'creature-bleue', teinte: '#3c2a5e' },
  { id: 'going-out', nom: 'Going Out', sous: 'Sorties, expos, musées, concerts, festivals, spectacles', objet: 'le guichet', sortes: ['sortie', 'expo', 'musee', 'concert', 'festival', 'spectacle', 'lieu'],
    etats: [['envie', 'envie'], ['en-cours', 'prévu'], ['fini', 'fait'], ['abandon', 'annulé']], img: 'tickets-rouges', deco: 'boussole-carte', teinte: '#8c3b1f' },
  { id: 'discoveries', nom: 'Discoveries', sous: 'Artistes, créateurs, documentaires, curiosités', objet: 'le cabinet du jardin', sortes: ['decouverte', 'createur', 'documentaire', 'curiosite', 'autre'],
    etats: [['envie', 'à explorer'], ['en-cours', 'en cours'], ['fini', 'découvert'], ['abandon', 'laissé de côté']], img: 'bouteille-message', deco: 'saturne', teinte: '#2f5a44' },
  { id: 'loisirs', nom: 'Mes loisirs', sous: 'Danse, théâtre, échecs : apprendre une discipline', objet: 'le salon de thé', grand: true, img: 'masques-theatre', deco: 'violon', teinte: '#6b2f4a' },
  { id: 'bucket', nom: 'Creative Bucket List', sous: 'Projets, expériences et défis créatifs à concrétiser', objet: 'le carnet de défis', img: 'appareil-photo', deco: 'cadre-lys', teinte: '#9a6a34' },
  { id: 'wishlist', nom: 'Wishlist', sous: 'Œuvres, livres, jeux, objets, expériences', objet: 'la vitrine', img: 'coeur-bois', deco: 'sceau-rose', teinte: '#a2475a' },
];
export const onglet = (id) => ONGLETS.find((o) => o.id === id) || null;

export const SORTES = {
  film: 'film', serie: 'série', anime: 'animé', livre: 'livre', roman: 'roman', manga: 'manga', bd: 'BD',
  album: 'album', artiste: 'artiste', morceau: 'morceau', playlist: 'playlist', podcast: 'podcast', musique: 'musique',
  jeu: 'jeu', sortie: 'sortie', expo: 'expo', musee: 'musée', concert: 'concert', festival: 'festival', spectacle: 'spectacle', lieu: 'lieu à explorer',
  decouverte: 'découverte', createur: 'créateur', documentaire: 'documentaire', curiosite: 'curiosité', autre: 'autre',
};
export const ongletDeSorte = (s) => (ONGLETS.find((o) => o.sortes?.includes(s)) || onglet('discoveries')).id;
// Les genres repris de ton Notion (films, séries, animés, jeux)
export const GENRES = ['drame', 'comédie', 'romance', 'fantasy', 'science-fiction', 'mystère', 'horreur', 'action', 'animé', 'historique', 'documentaire',
  'true crime', 'politique', 'teen', 'coming of age', 'LGBTQ', 'stand-up', 'RPG', 'roguelike', 'monde ouvert', 'jeu mobile', 'développement perso', 'classique', 'poésie'];

/* ---------- Lire et écrire ---------- */
const tous = () => store.parIndex('elements', 'malle', PAGE).catch(() => []);
export const lire = async (genre) => (await tous()).filter((e) => e.type === 'donnee' && e.genre === genre && !e.jete);
export const lireTout = async () => (await tous()).filter((e) => e.type === 'donnee' && !e.jete);
export const ajouter = (genre, champs) => store.ajouter({ malle: PAGE, type: 'donnee', genre, ...champs });
export const modifier = (id, champs) => store.modifier(id, champs);
export const jeter = (id) => store.supprimer(id);
export const lireUn = (id) => store.lire('elements', id);
export const meta = (cle) => store.lireMeta(`passions.${cle}`);
export const ecrireMeta = (cle, v) => store.ecrireMeta(`passions.${cle}`, v);

/** Une image choisie par Louenn, réduite (couverture, ticket, photo) : gardée en Blob dans la fiche. */
export async function reduireImage(fichier, max = 900) {
  if (!fichier || !/^image\//.test(fichier.type)) return null;
  try {
    const bmp = await createImageBitmap(fichier);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close?.();
    return await new Promise((ok) => c.toBlob((b) => ok(b || fichier), 'image/webp', 0.82));
  } catch (e) { return fichier; }
}

/* ---------- Les liens vers les autres outils de My memories ---------- */
export const TODO = 'organisation/a-faire';
/** Ajoute une case à cocher dans la To do list (comme son propre champ « Une chose à faire »). Renvoie l'id de la case. */
export async function versTodo(texte) {
  const { attendre, lister } = await import('./blocs.js');
  await attendre();
  const l = await lister(TODO), dernier = l[l.length - 1];
  const c = await store.ajouter({ malle: TODO, type: 'note', bloc: 'case', texte, coche: false, ordre: (dernier ? (dernier.ordre ?? dernier.cree ?? 0) : 0) + 1024 });
  return c.id;
}
/** L'état des cases liées : { faites, total, absentes } (une case effacée de la To do list compte comme absente). */
export async function etatTaches(ids = []) {
  let faites = 0, total = 0, absentes = 0;
  for (const id of ids) { const c = await store.lire('elements', id).catch(() => null); if (!c) { absentes++; continue; } total++; if (c.coche) faites++; }
  return { faites, total, absentes };
}
/** Un rendez-vous dans le calendrier du tableau de bord (les mêmes que la page Rendez-vous). */
export async function versAgenda({ titre, date, heure = '', lieu = '' }) {
  const e = await store.ajouter({ malle: 'agenda', type: 'evenement', titre, date, heure, lieu });
  return e.id;
}
/** Une formation dans Apprentissage, reliée à un parcours de Mes loisirs. */
export async function versFormations(titre, organisme = 'Mes loisirs') {
  const e = await store.ajouter({ malle: 'apprentissage/formations', type: 'donnee', genre: 'formation', etat: 'en-cours', titre, organisme, lien: '' });
  return e.id;
}
export const lireFormations = async () => (await store.parIndex('elements', 'malle', 'apprentissage/formations').catch(() => [])).filter((e) => e.type === 'donnee' && e.genre === 'formation');

/* Achats et courses vivent dans Carnet (son état : IndexedDB « carnet », clé kv/state, et une copie dans localStorage
   « carnet.state »). Carnet garde la copie la plus récente des deux (savedAt). On ajoute un article aux deux copies, sans
   toucher au reste. Si Carnet est ouvert dans un autre onglet au même moment, il faut le recharger pour voir l'article. */
function ouvrirCarnet() {
  return new Promise((ok) => {
    try {
      const r = indexedDB.open('carnet', 1);
      r.onupgradeneeded = () => { const d = r.result; ['kv', 'thumb', 'full'].forEach((n) => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch (e) { ok(null); }
  });
}
const kv = (db, mode, fn) => new Promise((ok, ko) => { const t = db.transaction('kv', mode); const r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r?.result); t.onerror = () => ko(t.error); });
async function etatCarnet() {
  const db = await ouvrirCarnet();
  let a = null, b = null;
  if (db) a = await kv(db, 'readonly', (s) => s.get('state')).catch(() => null);
  try { const raw = localStorage.getItem('carnet.state'); if (raw) b = JSON.parse(raw); } catch (e) { /* rien */ }
  const st = a && b ? ((b.savedAt || 0) > (a.savedAt || 0) ? b : a) : (a || b);
  return { db, st };
}
/** Les catégories de Carnet d'une sorte (« achat » pour les envies, « course » pour la liste de courses). */
export async function categoriesCarnet(sorte) {
  const { db, st } = await etatCarnet(); db?.close();
  return (st?.cats || []).filter((c) => (c.kind || 'achat') === sorte).map((c) => ({ id: c.id, nom: c.name || c.nom || 'Sans nom' }));
}
export async function versCarnet({ nom, cat, prix = null, lien = '', notes = '', prio = 'mid' }) {
  const { db, st } = await etatCarnet();
  if (!st || !Array.isArray(st.items)) { db?.close(); throw new Error('Ouvre Achats et courses une première fois, puis réessaie.'); }
  const id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/-/g, '').slice(0, 12);
  st.items.push({ id, name: nom, cat, brand: '', ref: '', price: prix, qty: 1, prio, status: 'todo', shop: '', url: lien, due: '', paid: null, boughtAt: '', notes,
    img: null, imgUrl: '', recurring: false, checked: false, offers: [], created: Date.now(), demo: false, cart: 0, pen: '' });
  st.savedAt = Date.now();
  if (db) { await kv(db, 'readwrite', (s) => s.put(st, 'state')).catch(() => {}); db.close(); }
  try { localStorage.setItem('carnet.state', JSON.stringify(st)); } catch (e) { /* plein : la copie IndexedDB suffit */ }
  return id;
}

/* ---------- Les imports : de vrais fichiers exportés par les services, rien de simulé ---------- */
// Un ZIP lu dans le navigateur (export Letterboxd, export Spotify) : on lit le répertoire central et on décompresse
// chaque fichier avec DecompressionStream (« deflate-raw »). Renvoie Map nom → Uint8Array.
export async function lireZip(fichier) {
  const buf = new Uint8Array(await fichier.arrayBuffer()), dv = new DataView(buf.buffer);
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
  if (fin < 0) throw new Error('Ce fichier n’est pas un ZIP lisible.');
  const n = dv.getUint16(fin + 10, true); let p = dv.getUint32(fin + 16, true);
  const sortie = new Map(), dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const methode = dv.getUint16(p + 10, true), taille = dv.getUint32(p + 20, true);
    const ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const nom = dec.decode(buf.subarray(p + 46, p + 46 + ln));
    p += 46 + ln + le + lc;
    if (nom.endsWith('/')) continue;
    const debut = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true), brut = buf.subarray(debut, debut + taille);
    if (methode === 0) sortie.set(nom, brut);
    else if (methode === 8 && 'DecompressionStream' in window) {
      const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      sortie.set(nom, new Uint8Array(await new Response(flux).arrayBuffer()));
    }
  }
  return sortie;
}
/** Un CSV (virgules, guillemets doublés, retours à la ligne dans les champs) → tableau d'objets par en-tête. */
export function lireCsv(texte) {
  const lignes = []; let l = [], champ = '', q = false;
  const t = texte.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { champ += '"'; i++; } else q = false; } else champ += c; continue; }
    if (c === '"') q = true; else if (c === ',') { l.push(champ); champ = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; l.push(champ); lignes.push(l); l = []; champ = ''; } else champ += c;
  }
  if (champ || l.length) { l.push(champ); lignes.push(l); }
  const [tete, ...reste] = lignes.filter((x) => x.some((v) => v.trim()));
  if (!tete) return [];
  return reste.map((x) => Object.fromEntries(tete.map((h, i) => [h.trim(), (x[i] ?? '').trim()])));
}
const texteDe = (u8) => new TextDecoder().decode(u8);
/** Les fichiers choisis (ZIP ou CSV/JSON en vrac) → Map nom court → texte. */
export async function fichiersTexte(fichiers) {
  const m = new Map();
  for (const f of fichiers) {
    if (/\.zip$/i.test(f.name)) { for (const [n, u8] of await lireZip(f)) if (/\.(csv|json)$/i.test(n)) m.set(n.split('/').pop(), texteDe(u8)); }
    else m.set(f.name, await f.text());
  }
  return m;
}
// Fusion : une fiche déjà là (même clé) est complétée, sinon créée.
async function fusionner(fiches) {
  const deja = new Map((await lire('loisir')).filter((e) => e.cle).map((e) => [e.cle, e]));
  let crees = 0, maj = 0;
  for (const f of fiches) {
    const e = deja.get(f.cle);
    if (e) {
      const patch = {};
      for (const [k, v] of Object.entries(f)) if (v !== '' && v != null && !(Array.isArray(v) && !v.length) && (e[k] == null || e[k] === '' || k === 'etat' && e.etat === 'envie' && v !== 'envie' || k === 'note' && !e.note)) patch[k] = v;
      if (Object.keys(patch).length) { await modifier(e.id, patch); maj++; }
    } else { const n = await ajouter('loisir', f); deja.set(f.cle, n); crees++; }
  }
  return { crees, maj };
}
/** Letterboxd : export de compte (Settings, Data, Export your data) = un ZIP de CSV (diary, ratings, reviews, watched, watchlist). */
export async function importerLetterboxd(fichiers) {
  const m = await fichiersTexte(fichiers), parCle = new Map();
  const cle = (r) => `letterboxd:${r['Letterboxd URI'] || `${r.Name}|${r.Year}`}`;
  const prendre = (r, plus) => { const k = cle(r); const f = parCle.get(k) || { cle: k, titre: r.Name, annee: r.Year || '', sorte: 'film', source: 'letterboxd', lien: sur(r['Letterboxd URI']) }; Object.assign(f, plus); parCle.set(k, f); };
  const csv = (n) => (m.has(n) ? lireCsv(m.get(n)) : []);
  if (![...m.keys()].some((n) => /^(diary|ratings|reviews|watched|watchlist)\.csv$/.test(n))) throw new Error('Je ne trouve pas les fichiers de Letterboxd (diary.csv, watched.csv…). Choisis le ZIP de l’export.');
  csv('watchlist.csv').forEach((r) => prendre(r, { etat: 'envie' }));
  csv('watched.csv').forEach((r) => prendre(r, { etat: 'fini', date: r.Date || '' }));
  csv('ratings.csv').forEach((r) => prendre(r, { etat: 'fini', note: Number(r.Rating) || 0 }));
  csv('diary.csv').forEach((r) => prendre(r, { etat: 'fini', date: r['Watched Date'] || r.Date || '', ...(Number(r.Rating) ? { note: Number(r.Rating) } : {}), ...(r.Rewatch === 'Yes' ? { revoir: true } : {}) }));
  csv('reviews.csv').forEach((r) => prendre(r, { etat: 'fini', critique: r.Review || '', ...(Number(r.Rating) ? { note: Number(r.Rating) } : {}) }));
  return fusionner([...parCle.values()]);
}
/** Goodreads : My Books, Import and export, Export Library = un CSV. */
export async function importerGoodreads(fichiers) {
  const m = await fichiersTexte(fichiers), lignes = [];
  for (const [n, t] of m) if (/\.csv$/i.test(n)) lignes.push(...lireCsv(t));
  if (!lignes.length || !('Exclusive Shelf' in lignes[0] || 'My Rating' in lignes[0])) throw new Error('Ce CSV ne ressemble pas à l’export de Goodreads.');
  const etat = { read: 'fini', 'currently-reading': 'en-cours', 'to-read': 'envie' };
  return fusionner(lignes.map((r) => ({
    cle: `goodreads:${r['Book Id'] || r.Title}`, titre: r.Title, auteur: r.Author || '', sorte: 'livre', source: 'goodreads',
    etat: etat[r['Exclusive Shelf']] || 'envie', note: Number(r['My Rating']) || 0, critique: r['My Review'] || '',
    pages: Number(r['Number of Pages']) || 0, annee: r['Original Publication Year'] || r['Year Published'] || '',
    date: (r['Date Read'] || '').replace(/\//g, '-'), isbn: (r.ISBN13 || '').replace(/[^0-9X]/gi, ''),
    lien: r['Book Id'] ? `https://www.goodreads.com/book/show/${encodeURIComponent(r['Book Id'])}` : '',
  })));
}
/** Spotify : Compte, Confidentialité, « Télécharger vos données » = un ZIP de JSON (YourLibrary, Playlist, StreamingHistory). */
export async function importerSpotify(fichiers) {
  const m = await fichiersTexte(fichiers), fiches = [];
  const json = (n) => { try { return JSON.parse(m.get(n)); } catch (e) { return null; } };
  const noms = [...m.keys()];
  if (!noms.some((n) => /^(YourLibrary|Playlist|StreamingHistory)/i.test(n))) throw new Error('Je ne trouve pas les fichiers de Spotify (YourLibrary.json, Playlist1.json…). Choisis le ZIP reçu par mail.');
  const lib = json('YourLibrary.json');
  (lib?.albums || []).forEach((a) => fiches.push({ cle: `spotify:album:${a.artist}|${a.album}`, titre: a.album, auteur: a.artist, sorte: 'album', etat: 'fini', source: 'spotify', lien: a.uri ? `https://open.spotify.com/album/${a.uri.split(':').pop()}` : '' }));
  (lib?.artists || []).forEach((a) => fiches.push({ cle: `spotify:artiste:${a.name}`, titre: a.name, sorte: 'artiste', etat: 'fini', source: 'spotify', lien: a.uri ? `https://open.spotify.com/artist/${a.uri.split(':').pop()}` : '' }));
  (lib?.shows || []).forEach((a) => fiches.push({ cle: `spotify:podcast:${a.name}`, titre: a.name, auteur: a.publisher || '', sorte: 'podcast', etat: 'en-cours', source: 'spotify' }));
  noms.filter((n) => /^Playlist\d*\.json$/i.test(n)).forEach((n) => (json(n)?.playlists || []).forEach((p) => fiches.push({
    cle: `spotify:playlist:${p.name}`, titre: p.name, sorte: 'playlist', etat: 'en-cours', source: 'spotify',
    critique: (p.items || []).slice(0, 30).map((i) => (i.track ? `${i.track.trackName} (${i.track.artistName})` : '')).filter(Boolean).join('\n'),
  })));
  // l'historique d'écoute : les dix artistes les plus écoutés deviennent des fiches « en boucle »
  const temps = new Map();
  noms.filter((n) => /^StreamingHistory/i.test(n)).forEach((n) => (json(n) || []).forEach((h) => { const a = h.artistName || h.master_metadata_album_artist_name; if (a) temps.set(a, (temps.get(a) || 0) + (h.msPlayed || h.ms_played || 0)); }));
  [...temps.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([a, ms]) => fiches.push({ cle: `spotify:artiste:${a}`, titre: a, sorte: 'artiste', etat: 'en-cours', source: 'spotify', heures: Math.round(ms / 36e5) }));
  if (!fiches.length) throw new Error('Rien à reprendre dans ces fichiers Spotify.');
  return fusionner(fiches);
}
// Des liens directs vers les services (pages publiques, pas de connexion de compte)
export const LIENS = {
  letterboxd: (t) => `https://letterboxd.com/search/${encodeURIComponent(t)}/`,
  spotify: (t) => `https://open.spotify.com/search/${encodeURIComponent(t)}`,
  steam: (t) => `https://store.steampowered.com/search/?term=${encodeURIComponent(t)}`,
  goodreads: (t) => `https://www.goodreads.com/search?q=${encodeURIComponent(t)}`,
  babelio: (t) => `https://www.babelio.com/resrecherche.php?Recherche=${encodeURIComponent(t)}`,
};

/* ---------- Le contenu de départ ---------- */
// Mes loisirs : les parcours repris de tes pages Notion « Art du théâtre » et « Art des échecs », plus la danse
const m = (titre, ...lecons) => ({ titre, lecons });
export const PARCOURS_DEPART = [
  { titre: 'Théâtre', couleur: '#7a1d22', desc: 'Le théâtre est avant tout une aventure humaine, d’expression et de créativité.', modules: [
    m('Les fondamentaux', 'Les genres théâtraux : comédie, tragédie, drame, farce', 'Les rôles : acteur, metteur en scène, dramaturge', 'Les bases du jeu : diction, gestuelle, émotions', 'Le corps et la voix'),
    m('Techniques', 'La méthode Stanislavski', 'L’Actors Studio', 'Le mime et l’expression corporelle'),
    m('Exercices', 'Lire une scène à voix haute, trois émotions différentes', 'Improviser deux minutes sur un objet', 'Apprendre un monologue court'),
    m('Pièces à lire et à voir', 'Cyrano de Bergerac (Edmond Rostand)', 'Le Malade imaginaire (Molière)', 'Antigone (Jean Anouilh)', 'Roméo et Juliette (Shakespeare)'),
    m('Pratiquer près de chez moi', 'Trouver un cours ou un atelier amateur', 'Voir une représentation ce mois-ci'),
  ] },
  { titre: 'Échecs', couleur: '#2b2a28', desc: 'Apprendre et progresser, une partie après l’autre.', modules: [
    m('Introduction', 'L’histoire du jeu', 'Le but et les règles de base'),
    m('Les pièces', 'Le déplacement de chaque pièce', 'La valeur relative des pièces'),
    m('Ouvertures essentielles', 'Ouverture italienne', 'Gambit dame', 'Défense sicilienne'),
    m('Milieu de partie', 'Créer un plan', 'Contrôler le centre', 'Développer ses pièces'),
    m('Tactiques', 'La fourchette', 'Le clouage', 'L’attaque à la découverte'),
    m('Finales', 'Mats élémentaires : roi et dame, roi et tour', 'Finales de pions'),
    m('Ressources', 'Un livre ou un site pour progresser', 'Dix problèmes par semaine'),
  ] },
  { titre: 'Danse', couleur: '#a2475a', desc: 'Bouger, écouter la musique, oser.', modules: [
    m('Les bases', 'Posture et équilibre', 'Rythme et musicalité', 'S’échauffer sans se blesser'),
    m('Styles à essayer', 'Classique', 'Contemporain', 'Hip-hop', 'Salsa ou bachata'),
    m('Pratique', 'Apprendre une chorégraphie courte', 'Se filmer et se revoir', 'Prendre un cours d’essai'),
  ] },
  { titre: 'Écriture', couleur: '#2f5a44', desc: 'Tes projets et tes fictions, repris de « écriture & projet ».', modules: [
    m('Mes fictions', 'Noter l’idée de départ', 'Construire les personnages', 'Écrire une première scène'),
    m('Exercices', 'Une page par jour pendant une semaine', 'Réécrire une scène d’un film que j’aime'),
  ] },
];
// La bucket list créative : difficultés et durées de ton Notion
export const DIFFICULTES = [['facile', 'facile'], ['moyen', 'moyen'], ['difficile', 'difficile'], ['tres-dur', 'vraiment dur'], ['extreme', 'extrêmement dur']];
export const DUREES = [['heures', 'en quelques heures'], ['jour', 'en un jour'], ['long', 'sur la durée']];
export const ETATS_BUCKET = [['envie', 'à faire'], ['planifie', 'planifié'], ['en-cours', 'en cours'], ['fait', 'réalisé']];
export const CATEGORIES_ENVIE = [['oeuvre', 'œuvre'], ['livre', 'livre'], ['jeu', 'jeu'], ['objet', 'objet'], ['experience', 'expérience'], ['activite', 'activité']];
export const PRIORITES = [['haute', 'très envie'], ['moyenne', 'envie'], ['basse', 'un jour']];
export const SORTES_SOUVENIR = [['cinema', 'ticket de cinéma'], ['spectacle', 'billet de spectacle'], ['musee', 'entrée de musée'], ['concert', 'concert'], ['voyage', 'voyage'], ['autre', 'autre']];

// Un défi créatif par semaine (la semaine de l'année choisit le défi : le même toute la semaine, sur tous les appareils)
export const DEFIS = [
  'Dessine la même tasse de thé trois fois, avec trois outils différents.', 'Filme une minute de ton quotidien sans un seul mot.', 'Écris une lettre à un personnage de film.',
  'Fais un collage avec uniquement des tickets, billets et emballages.', 'Photographie dix choses rouges de ta rue.', 'Recrée l’affiche d’un film que tu aimes avec ce que tu as chez toi.',
  'Écris un poème de huit vers sur une odeur.', 'Invente la bande-son d’une journée : cinq morceaux, dans l’ordre.', 'Dessine une fleur chaque jour de la semaine.',
  'Fais un mini-zine de huit pages, plié dans une seule feuille.', 'Raconte une histoire en six photos.', 'Écris la scène d’ouverture d’un court-métrage.',
  'Brode, couds ou répare un vêtement pour lui donner une nouvelle vie.', 'Peins avec du thé ou du café.', 'Fais le storyboard d’un clip pour une chanson que tu aimes.',
  'Dessine ta chambre vue d’en haut.', 'Apprends un pas de danse et filme-le.', 'Joue une scène de théâtre seule, à voix haute.',
  'Écris un dialogue entre deux objets de ta cuisine.', 'Fais un autoportrait sans montrer ton visage.', 'Compose une playlist pour un personnage de livre.',
  'Crée un marque-page illustré.', 'Prends une photo à la même heure chaque jour.', 'Recopie et illustre ta citation préférée.',
  'Construis un petit décor de théâtre dans une boîte à chaussures.', 'Écris une critique de film en cent mots exactement.', 'Dessine un plan de ton jardin rêvé.',
  'Fabrique une carte postale et envoie-la pour de vrai.', 'Invente une recette et dessine son étiquette.', 'Filme un plan-séquence de trente secondes.',
  'Écris le résumé du film de ta vie, version bande-annonce.', 'Fais un moodboard pour une saison que tu inventes.', 'Dessine dix visages en dix minutes.',
  'Apprends une ouverture d’échecs et joue-la trois fois.', 'Réalise une nature morte avec ce qu’il y a sur ta table.', 'Écris une chanson, même juste le refrain.',
  'Fais une photo inspirée d’un tableau célèbre.', 'Crée un petit carnet de voyage d’un endroit près de chez toi.', 'Dessine une affiche pour un concert imaginaire.',
  'Fabrique un objet avec du papier uniquement.', 'Raconte un souvenir d’enfance en bande dessinée de quatre cases.', 'Peins un paysage sans utiliser de vert.',
  'Écris un haïku par jour.', 'Monte une vidéo de dix secondes sur un son que tu as enregistré.', 'Imagine le costume d’un personnage de théâtre.',
  'Fais une série de trois photos sur le thème « attendre ».', 'Écris une histoire qui commence par « La bobine s’est arrêtée ».', 'Décore un pot pour une plante.',
  'Dessine les mains de quelqu’un que tu aimes.', 'Fais une fanart d’un livre que tu lis.', 'Organise une petite projection pour quelqu’un, avec un ticket fait main.', 'Termine un projet commencé il y a longtemps.',
];
export function semaineIso(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), j = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - j);
  const an = t.getUTCFullYear(), n = Math.ceil(((t - Date.UTC(an, 0, 1)) / 864e5 + 1) / 7);
  return { cle: `${an}-S${String(n).padStart(2, '0')}`, n, an };
}
export const defiDeLaSemaine = (d = new Date()) => { const s = semaineIso(d); return { ...s, texte: DEFIS[(s.n + s.an * 7) % DEFIS.length] }; };

// Le générateur de soirées à thème : des soirées complètes (les films proposés viennent d'abord de ta liste « à voir »)
export const SOIREES = [
  { titre: 'Soirée Ghibli au jardin', genres: ['animé', 'fantasy'], ambiance: 'Lumières douces, plaids, une théière fumante.', films: ['Le Voyage de Chihiro', 'Mon voisin Totoro', 'Le Château ambulant', 'Ponyo sur la falaise'],
    musique: 'Les musiques de Joe Hisaishi au piano', deco: 'Des feuillages, des lanternes en papier, une nappe à fleurs', activite: 'Dessiner chacun son esprit de la forêt', repas: 'Bento, onigiri et thé vert' },
  { titre: 'Vieux cinéma', genres: ['classique', 'drame'], ambiance: 'Noir et blanc, lumière tamisée, rideau tiré.', films: ['Casablanca', 'Les Enfants du paradis', 'Chantons sous la pluie', 'Vertigo'],
    musique: 'Jazz des années 40 et crooners', deco: 'Tickets faits main, affiches imprimées, bougies', activite: 'Fabriquer les tickets avant la séance', repas: 'Popcorn maison, cola en bouteille, bonbons' },
  { titre: 'Nuit d’horreur', genres: ['horreur', 'mystère'], ambiance: 'Tout éteint, une seule lampe, les couvertures prêtes.', films: ['Scream', 'Get Out', 'The Others', 'Shining'],
    musique: 'Bandes originales de films d’horreur', deco: 'Bougies, crânes, toiles d’araignée en coton', activite: 'Raconter chacun une légende urbaine', repas: 'Pizza, bonbons acidulés, chocolat chaud' },
  { titre: 'Teen movie et pyjama', genres: ['teen', 'comédie', 'coming of age'], ambiance: 'Matelas au sol, guirlandes, vernis à ongles.', films: ['10 bonnes raisons de te larguer', 'Freaky Friday', 'Juno', 'Lolita malgré moi'],
    musique: 'Pop des années 2000', deco: 'Polaroids, coussins, posters de magazine', activite: 'Masques et vernis, quiz de culture pop', repas: 'Glace, cookies, pâtes au fromage' },
  { titre: 'Salon de thé romantique', genres: ['romance', 'historique'], ambiance: 'Porcelaine, fleurs fraîches, lumière dorée.', films: ['Orgueil et Préjugés', 'Marie-Antoinette', 'Little Women', 'Emma'],
    musique: 'Musique classique légère, valses', deco: 'Tasses dépareillées, napperons, fleurs séchées', activite: 'Écrire une lettre à l’ancienne', repas: 'Scones, petits sandwichs, thé Earl Grey' },
  { titre: 'Théâtre à la maison', genres: ['drame', 'comédie'], ambiance: 'Un drap en rideau, une lampe en projecteur.', films: ['Cyrano de Bergerac', 'Le Prénom', 'Le Dîner de cons', 'Amadeus'],
    musique: 'Ouvertures d’opéra', deco: 'Masques, programme imprimé, chaises en rang', activite: 'Lire une scène à plusieurs voix', repas: 'Entracte : champagne sans alcool et petits fours' },
  { titre: 'Arcade et pixels', genres: ['RPG', 'action'], ambiance: 'Néons doux, manettes chargées.', films: ['Scott Pilgrim', 'Les Mondes de Ralph', 'Ready Player One'],
    musique: 'Musiques de jeux vidéo, chiptune', deco: 'Cartes à jouer, dés, guirlande lumineuse', activite: 'Tournoi de jeu à deux, ou partie d’échecs en speed', repas: 'Nachos, sodas, bonbons' },
  { titre: 'Voyage dans l’espace', genres: ['science-fiction'], ambiance: 'Lumière bleue, projecteur d’étoiles.', films: ['Interstellar', 'Wall-E', 'Le Cinquième Élément', 'Premier Contact'],
    musique: 'Musique ambient et synthés', deco: 'Planètes en papier, lune, étoiles phosphorescentes', activite: 'Observer le ciel, nommer les constellations', repas: 'Cuisine du monde au hasard, thé glacé' },
  { titre: 'Mystère et enquête', genres: ['mystère', 'true crime'], ambiance: 'Lampe de bureau, carnets, loupe.', films: ['À couteaux tirés', 'Le Crime de l’Orient-Express', 'Zodiac', 'Gone Girl'],
    musique: 'Jazz noir', deco: 'Fils rouges sur un tableau en liège', activite: 'Jeu d’enquête, chacun un rôle', repas: 'Plateau de fromages et raisins' },
  { titre: 'Dimanche douillet', genres: ['comédie', 'romance', 'animé'], ambiance: 'Pyjama, plaid, pluie à la fenêtre.', films: ['Le Fabuleux Destin d’Amélie Poulain', 'Paddington', 'Coraline', 'Mamma Mia'],
    musique: 'Folk acoustique', deco: 'Bougies, plantes, coussins', activite: 'Puzzle ou coloriage', repas: 'Crêpes, chocolat chaud, soupe' },
  { titre: 'Festival de courts-métrages', genres: ['documentaire', 'drame'], ambiance: 'Comme dans une petite salle d’art et essai.', films: ['Une sélection de courts sur un site de festival', 'Tes propres films de BTS'],
    musique: 'Musique de générique', deco: 'Programme imprimé, petites étoiles à décerner', activite: 'Voter pour le meilleur court', repas: 'Popcorn sucré-salé, limonade' },
  { titre: 'Concert dans le salon', genres: [], ambiance: 'Lumière chaude, le casque ou les enceintes à fond.', films: ['Un film concert', 'Bohemian Rhapsody', 'Whiplash'],
    musique: 'L’album que tu écoutes en boucle, en entier', deco: 'Pochettes de vinyles au mur', activite: 'Danser, chanter, faire une playlist commune', repas: 'Burger maison et frites' },
];
// La roue : des idées de départ (Louenn en fait les siennes)
export const ROUE_DEPART = ['Un film de ma liste', 'Lire trente minutes', 'Une sortie expo', 'Dessiner', 'Une partie d’échecs', 'Danser sur un album', 'Un épisode d’animé', 'Le défi de la semaine'];
// Surprends-moi, quand les listes sont encore vides
export const IDEES_SURPRISE = [
  ['activité', 'Faire un pique-nique avec un livre'], ['sortie', 'Aller voir un film au hasard des horaires'], ['activité', 'Visiter un musée gratuit près de chez toi'],
  ['activité', 'Apprendre trois accords de guitare ou de piano'], ['sortie', 'Un salon de thé jamais essayé'], ['activité', 'Écouter un album en entier, sans rien faire d’autre'],
  ['activité', 'Faire une partie d’échecs en ligne'], ['sortie', 'Une balade dans un jardin botanique'], ['activité', 'Regarder un court-métrage d’animation'],
];

/* ---------- Pour la carte Aujourd'hui du tableau de bord (noyau/aujourdhui.js) ---------- */
/** Ce qui est en cours (lecture, série, jeu…), ce qui est prévu ce jour, et le défi créatif de la semaine. */
export async function aujourdhui(date = jour()) {
  const tout = (await tous()).filter((e) => e.type === 'donnee' && !e.jete);
  const fiche = (e) => `#/passions/${ongletDeSorte(e.sorte)}?fiche=${encodeURIComponent(e.id)}`;
  const lignes = [];
  tout.filter((e) => e.genre === 'bucket' && e.etat !== 'fait' && e.date === date).forEach((e) => lignes.push({ quand: 'prévu', texte: e.titre, lien: '#/passions/bucket' }));
  tout.filter((e) => e.genre === 'loisir' && e.etat === 'en-cours' && e.sorte !== 'podcast')
    .sort((a, b) => (b.modifie || b.cree || 0) - (a.modifie || a.cree || 0)).slice(0, 3)
    .forEach((e) => lignes.push({ quand: 'en cours', texte: e.titre, lien: fiche(e) }));
  const defi = defiDeLaSemaine(dateDe(date));
  const releve = tout.some((e) => e.genre === 'defi' && e.semaine === defi.cle && e.fait);
  if (!releve) lignes.push({ quand: 'défi de la semaine', texte: defi.texte, lien: '#/passions/bucket' });
  return { lignes, vide: 'Rien en cours.' };
}

/* ---------- Pour Chercher et la palette Ctrl K (lot D de l'audit) ---------- */
// Chaque résultat mène à sa fiche : ?fiche= pour une œuvre (la fiche s'ouvre), ?voir= pour le reste (la carte est montrée).
const voir = (salle, id) => `#/passions/${salle}?voir=${encodeURIComponent(id)}`;
export async function aChercher() {
  const res = [];
  (await tous()).filter((e) => e.type === 'donnee' && !e.jete).forEach((e) => {
    if (e.genre === 'loisir' && e.titre) {
      const o = onglet(ongletDeSorte(e.sorte));
      res.push({ t: [e.titre, e.auteur].filter(Boolean).join(', '), ou: `${o.nom}, ${SORTES[e.sorte] || e.sorte}`, lien: `#/passions/${o.id}?fiche=${encodeURIComponent(e.id)}`, sorte: 'œuvre' });
    } else if (e.genre === 'bucket' && e.titre) res.push({ t: e.titre, ou: 'Creative Bucket List', lien: voir('bucket', e.id), sorte: 'défi' });
    else if (e.genre === 'envie' && e.titre) res.push({ t: e.titre, ou: `Wishlist${e.obtenu ? ', obtenu' : ''}`, lien: voir('wishlist', e.id), sorte: 'envie' });
    else if (e.genre === 'souvenir' && e.titre) res.push({ t: e.titre, ou: `Boîte à souvenirs${e.lieu ? `, ${e.lieu}` : ''}`, lien: voir('souvenirs', e.id), sorte: 'souvenir' });
    else if (e.genre === 'parcours' && e.titre) {
      res.push({ t: e.titre, ou: 'Mes loisirs, discipline', lien: voir('loisirs', e.id), sorte: 'discipline' });
      (e.modules || []).forEach((m) => (m.lecons || []).forEach((x) => { if (x.titre) res.push({ t: x.titre, ou: `Mes loisirs, ${e.titre}`, lien: voir('loisirs', e.id), sorte: 'leçon' }); }));
    }
  });
  return res;
}

/* ---------- Pour les calendriers (le calendrier de Passions et #/agenda, lot E de l'audit) ---------- */
/** Les œuvres finies, les sorties prévues, les souvenirs et la bucket list, entre deux dates (sans bornes : tout). */
export async function agenda(debut = '0000', fin = '9999') {
  const tout = (await tous()).filter((e) => e.type === 'donnee' && !e.jete);
  const dans = (d) => d && d >= debut && d <= fin;
  const fiche = (e) => `#/passions/${ongletDeSorte(e.sorte)}?fiche=${encodeURIComponent(e.id)}`;
  const res = [];
  tout.forEach((e) => {
    if (e.genre === 'loisir') {
      if (e.etat === 'fini' && dans(e.date)) res.push({ date: e.date, titre: e.titre, quoi: SORTES[e.sorte] || '', salle: ongletDeSorte(e.sorte), lien: fiche(e) });
      if (e.etat !== 'fini' && dans(e.prevu)) res.push({ date: e.prevu, heure: e.heure || '', titre: e.titre, quoi: `${SORTES[e.sorte] || 'sortie'} prévue`, salle: 'going-out', lien: fiche(e) });
    } else if (e.genre === 'souvenir' && dans(e.date)) res.push({ date: e.date, titre: e.titre, quoi: 'souvenir', salle: 'souvenirs', lien: `#/passions/souvenirs?voir=${encodeURIComponent(e.id)}` });
    else if (e.genre === 'bucket') {
      const lien = `#/passions/bucket?voir=${encodeURIComponent(e.id)}`;
      if (dans(e.fait)) res.push({ date: e.fait, titre: e.titre, quoi: 'bucket list réalisée', salle: 'bucket', lien });
      else if (!e.fait && dans(e.date)) res.push({ date: e.date, titre: e.titre, quoi: 'bucket list prévue', salle: 'bucket', lien });
    }
  });
  return res;
}
