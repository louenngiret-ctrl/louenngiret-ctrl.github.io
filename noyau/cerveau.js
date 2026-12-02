// « Mon cerveau » : la page centrale de My memories, à côté du tableau de bord.
// Un cerveau 3D au milieu d'un fond génératif qui change sans cesse d'esthétique. Chaque région du cerveau ouvre
// une fonction qui relie tout le site, à partir des vraies données de l'appareil (rien n'est inventé) :
//   lobe frontal   → Résumé vivant (Journal, To do list, Économie, prochain rendez-vous)
//   lobe pariétal  → Fil des liens (ce qui se recoupe : même jour, même mot)
//   lobe occipital → Recherche dans tout le site
//   lobe temporal  → Ce que mon cerveau retient (souvenirs anciens remontés au hasard)
//   cervelet       → Raccourcis selon l'appareil (photo et dictée sur téléphone, vue d'ensemble sur PC)
//   tronc cérébral → Humeur du jour (rangée dans « Piste d'humeurs », reprise à côté des entrées du Journal)
import * as store from './store.js';
import * as arbre from './arbre.js';
import * as bud from './budget.js';
import { chercherPartout } from './navigation.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const deux = (n) => String(n).padStart(2, '0');
const jour = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const jourDe = (t) => jour(new Date(t || 0));
const DATE = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const DATEC = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const dateLisible = (iso) => { const [a, m, j] = (iso || '').split('-').map(Number); return a ? DATE.format(new Date(a, m - 1, j)) : ''; };
const coupe = (t, n = 110) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const ilYa = (t) => { const j = Math.round((Date.now() - t) / 864e5); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : j < 60 ? `il y a ${j} jours` : j < 730 ? `il y a ${Math.round(j / 30)} mois` : `il y a ${Math.round(j / 365)} ans`; };

const JOURNAL = 'personnel/journal', AFAIRE = 'organisation/a-faire', HUMEURS = 'personnel/humeurs';
const RDV = 'organisation/rendez-vous', EDT = 'organisation/emploi-du-temps', HABITUDES = 'organisation/habitudes', ROUTINE = 'quotidien/routine', SOCIAL = 'personnel/social';

export const FONCTIONS = {
  frontal: { nom: 'Résumé vivant', region: 'lobe frontal', role: 'Là où on prévoit : ta journée en un coup d’œil.' },
  parietal: { nom: 'Fil des liens', region: 'lobe pariétal', role: 'Il relie ce qui arrive de partout : ce qui se recoupe dans ton site.' },
  occipital: { nom: 'Recherche', region: 'lobe occipital', role: 'Celui qui regarde : un mot, et tout ce qui s’y rapporte.' },
  temporal: { nom: 'Ce que mon cerveau retient', region: 'lobe temporal', role: 'L’hippocampe range les souvenirs : en voici qui refont surface.' },
  cervelet: { nom: 'Raccourcis', region: 'cervelet', role: 'Les gestes devenus automatiques.' },
  tronc: { nom: 'Humeur du jour', region: 'tronc cérébral', role: 'Le rythme du corps : comment tu te sens aujourd’hui.' },
};
const ORDRE = ['frontal', 'parietal', 'occipital', 'temporal', 'cervelet', 'tronc'];

export const HUMEURS_LISTE = [
  ['rayonnante', 'rayonnant', '#f2b233'], ['sereine', 'serein', '#7fb069'], ['douce', 'tendre', '#e79fb6'], ['fatiguee', 'fatigué', '#8d8fb8'],
  ['nerveuse', 'nerveux', '#de7440'], ['triste', 'triste', '#4f72a6'], ['colere', 'en colère', '#c4302b'], ['vide', 'vide', '#a39788'],
];
const humeur = (id) => HUMEURS_LISTE.find((h) => h[0] === id);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/* ---------- Les données, lues sur l'appareil ---------- */
async function lireDonnees() {
  const [tout, prio] = await Promise.all([store.tout().catch(() => []), store.lireMeta('accueil.priorites').catch(() => null)]);
  const budget = await bud.charger().catch(() => null);
  const par = (m) => tout.filter((e) => e.malle === m);
  const ecrit = (e) => e.type !== 'donnee' && e.type !== 'bloc' && (String(e.texte || '').trim() || e.type === 'photo');
  // anciennes notes du Journal pas encore rangées dans un carnet (la migration se fait à la première ouverture du Journal)
  const journal = par(JOURNAL).filter((e) => ecrit(e) && !e.migre).sort((a, b) => (b.cree || 0) - (a.cree || 0));
  const jours = new Map();
  for (const e of journal) { const j = jourDe(e.cree); if (!jours.has(j)) jours.set(j, []); jours.get(j).push(e); }
  const lj = lienPage(JOURNAL) || '#/journal';
  const entrees = [...jours.entries()].map(([date, els]) => ({ k: `j${date}`, date, els: els.sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree)), texte: els.map((e) => e.texte || '').join(' '), lien: lj }));
  // les pages des carnets du Journal (noyau/journal-donnees.js)
  par(JOURNAL).filter((e) => e.type === 'donnee' && e.genre === 'entree' && !e.jete && (String(e.texte || '').trim() || String(e.titre || '').trim() || e.objets?.length))
    .forEach((p) => entrees.push({ k: p.id, date: p.date || jourDe(p.cree), titre: p.titre || '', texte: [p.titre, p.extrait ?? p.texte].filter(Boolean).join(' : '), lien: `#/journal/page/${encodeURIComponent(p.id)}` }));
  entrees.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const cases = par(AFAIRE).filter((e) => e.bloc === 'case' && !e.coche && String(e.texte || '').trim()).sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree));
  const humeurs = par(HUMEURS).filter((e) => e.genre === 'humeur').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const agenda = par('agenda').filter((e) => e.type === 'evenement' && e.date).sort((a, b) => (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || '')));
  // Emploi du temps et Habitudes (noyau/organisation.js) : les créneaux d'aujourd'hui, les habitudes pas encore pointées
  const js = ((new Date().getDay() + 6) % 7) + 1;
  const creneaux = par(EDT).filter((e) => e.genre === 'creneau' && e.jour === js).sort((a, b) => String(a.debut).localeCompare(String(b.debut)));
  const habitudes = par(HABITUDES).filter((e) => e.genre === 'habitude');
  const routine = par(ROUTINE).filter((e) => e.genre === 'etape-routine');
  // anniversaires d'aujourd'hui et de demain (page Social)
  const auj = jour(), dem = jour(new Date(Date.now() + 864e5));
  const annivs = par(SOCIAL).filter((e) => e.genre === 'personne' && /\d{2}-\d{2}$/.test(e.anniversaire || '')).map((e) => ({ nom: e.titre, quand: e.anniversaire.slice(-5) === auj.slice(5) ? 'aujourd’hui' : e.anniversaire.slice(-5) === dem.slice(5) ? 'demain' : '' })).filter((x) => x.quand);
  return { annivs, tout, journal, entrees, cases, prio: Array.isArray(prio) ? prio.filter((p) => !p.fait) : [], humeurs, agenda, budget, creneaux, habitudes, routine };
}
const lienPage = (id) => { const n = arbre.noeud(id); return n && !n.corbeille ? arbre.lienDe(n) : null; };
const nomPage = (malle) => arbre.pageDe(malle)?.nom || '';

/* ---------- Résumé vivant ---------- */
function vueResume(d) {
  const auj = jour();
  const humeurDu = new Map(d.humeurs.map((h) => [h.date, h]));
  const lt = lienPage(AFAIRE);
  const prochain = d.agenda.find((e) => e.date >= auj);
  const tache = d.cases[0], prio = d.prio[0];
  const s = d.budget ? bud.solde(d.budget) : null, st = d.budget ? bud.stats(d.budget) : null;
  const pastille = (date) => { const h = humeurDu.get(date); const x = h && humeur(h.humeur); return x ? `<i class="cv-pastille" style="--c:${x[2]}" title="${esc(x[1])}"></i>` : ''; };
  return `
  <article class="cv-carte cv-carte-journal"><h3>Journal</h3>
    ${d.entrees.length ? `<ul class="cv-entrees">${d.entrees.slice(0, 3).map((x) => `<li><span class="cv-date">${pastille(x.date)}${esc(dateLisible(x.date))}</span><a class="cv-entree" href="${esc(x.lien)}">${esc(coupe(x.texte, 120)) || '<em>une page décorée</em>'}</a></li>`).join('')}</ul>`
      : '<p class="cv-vide">Rien d’écrit dans le Journal pour l’instant.</p>'}
    <a class="cv-lien" href="#/journal">Ouvrir le Journal</a></article>
  <article class="cv-carte"><h3>Prochaine tâche</h3>
    ${tache ? `<p class="cv-gros">${esc(coupe(tache.texte, 90))}</p>${d.cases.length > 1 ? `<p class="cv-petit">et ${d.cases.length - 1} autre${d.cases.length > 2 ? 's' : ''} dans la To do list</p>` : ''}`
      : prio ? `<p class="cv-gros">${esc(coupe(prio.texte, 90))}</p><p class="cv-petit">dans tes priorités du tableau de bord</p>`
        : '<p class="cv-vide">Aucune case à cocher en attente.</p>'}
    ${lt ? `<a class="cv-lien" href="${esc(lt)}">Ouvrir la To do list</a>` : ''}</article>
  ${s !== null ? `<article class="cv-carte cv-carte-eco"><h3>Économie</h3>
    <p class="cv-gros"><span class="eco-m">${bud.euros(s)}</span></p>
    <p class="cv-petit">ce mois-ci : <span class="eco-m">${bud.sortie(st.depenses, true)}</span> dépensés, <span class="eco-m">${bud.euros(st.entrees || 0, true)}</span> rentrés</p>
    <a class="cv-lien" href="#/economie">Ouvrir l’Économie</a></article>` : ''}
  <article class="cv-carte"><h3>Prochain rendez-vous</h3>
    ${prochain ? `<p class="cv-gros">${esc(coupe(prochain.titre, 80))}</p><p class="cv-petit">${prochain.date === auj ? 'aujourd’hui' : esc(dateLisible(prochain.date))}${prochain.heure ? `, ${esc(prochain.heure)}` : ''}</p>`
      : '<p class="cv-vide">Rien de prévu dans le calendrier.</p>'}
    <a class="cv-lien" href="${esc(lienPage(RDV) || '#/')}">Ouvrir les rendez-vous</a></article>
  ${d.annivs.length ? `<article class="cv-carte"><h3>Anniversaire${d.annivs.length > 1 ? 's' : ''}</h3>
    ${d.annivs.map((a) => `<p class="cv-gros">${esc(a.nom)}</p><p class="cv-petit">${a.quand}</p>`).join('')}
    ${lienPage(SOCIAL) ? `<a class="cv-lien" href="${esc(lienPage(SOCIAL))}">Ouvrir Social</a>` : ''}</article>` : ''}
  ${d.creneaux.length || d.habitudes.length || d.routine.length ? `<article class="cv-carte"><h3>Aujourd’hui</h3>
    ${d.creneaux.length ? `<ul class="cv-entrees">${d.creneaux.slice(0, 4).map((c) => `<li><span class="cv-date">${esc(c.debut)}${c.fin ? ` à ${esc(c.fin)}` : ''}</span><span>${esc(coupe(c.titre, 60))}</span></li>`).join('')}</ul>` : ''}
    ${d.habitudes.length ? `<p class="cv-petit">${(() => { const k = d.habitudes.filter((h) => (h.faits || []).includes(auj)).length; return `${k} habitude${k > 1 ? 's' : ''} pointée${k > 1 ? 's' : ''} sur ${d.habitudes.length}`; })()}</p>` : ''}
    ${d.routine.length ? `<p class="cv-petit">routine : ${d.routine.filter((x) => (x.faits || []).includes(auj)).length} étape${d.routine.length > 1 ? 's' : ''} faite${d.routine.length > 1 ? 's' : ''} sur ${d.routine.length}</p>` : ''}
    ${lienPage(EDT) && d.creneaux.length ? `<a class="cv-lien" href="${esc(lienPage(EDT))}">Ouvrir l’emploi du temps</a>` : lienPage(HABITUDES) ? `<a class="cv-lien" href="${esc(lienPage(HABITUDES))}">Pointer mes habitudes</a>` : ''}</article>` : ''}`;
}

/* ---------- Fil des liens ---------- */
const MOTS_VIDES = new Set('avoir avais avait avec aussi alors apres autre autres avant bien cette ceci cela celle celles celui chez comme dans depuis donc elles encore entre etait etais etre faire fait faites leurs leur meme mais moins notre nous parce pendant plus pour quand quelle quelque quoi sans sera serai sont sous tous tout toute toutes tres trop vers votre vous jamais encore aujourd aujourdhui demain hier juste vraiment beaucoup choses chose petit petite grand grande faut quelques ainsi assez pourquoi comment toujours enfin'.split(' '));
const plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// les mots d'un texte : forme sans accents (pour comparer) → forme écrite (pour l'afficher)
function motsDe(t) {
  const r = new Map();
  for (const m of String(t || '').toLowerCase().split(/[^\p{L}\p{N}]+/u)) { const p = plat(m); if (p.length >= 5 && !MOTS_VIDES.has(p) && !/^\d+$/.test(p) && !r.has(p)) r.set(p, m); }
  return r;
}
const GENRES = { journal: 'Journal', depense: 'Dépense', entree: 'Rentrée', rdv: 'Rendez-vous', tache: 'To do', note: 'Note', boite: 'Boîte à trier' };

function filDesLiens(d) {
  const items = [];
  d.entrees.forEach((x) => items.push({ k: x.k, genre: 'journal', date: x.date, texte: x.texte, lien: x.lien }));
  (d.budget?.mouvements || []).forEach((m) => items.push({ k: m.id, genre: m.sens === 'entree' ? 'entree' : 'depense', date: m.date || '', texte: m.titre || bud.cat(m.categorie).nom, montant: m.cts, lien: '#/economie/journal' }));
  d.agenda.forEach((e) => items.push({ k: e.id, genre: 'rdv', date: e.date, texte: e.titre, lien: lienPage(RDV) || '#/' }));
  d.cases.forEach((e) => items.push({ k: e.id, genre: 'tache', date: jourDe(e.cree), texte: e.texte, lien: lienPage(AFAIRE) }));
  d.tout.filter((e) => e.type === 'note' && e.malle !== JOURNAL && e.malle !== AFAIRE && String(e.texte || '').trim()).forEach((e) => {
    const p = arbre.pageDe(e.malle);
    items.push({ k: e.id, genre: e.malle === 'boite' ? 'boite' : 'note', page: e.malle === 'boite' ? '' : p.nom, date: jourDe(e.cree), texte: e.texte, lien: e.malle === 'boite' ? '#/boite' : p.lien });
  });
  const paires = new Map();
  const relier = (a, b, raison, poids) => {
    if (a.k === b.k || a.genre === b.genre) return;
    const [x, y] = a.k < b.k ? [a, b] : [b, a];
    const c = `${x.k}|${y.k}`;
    const p = paires.get(c) || { a: x, b: y, raisons: [], score: 0 };
    if (!p.raisons.includes(raison)) { p.raisons.push(raison); p.score += poids; }
    paires.set(c, p);
  };
  // même jour : une page du Journal et une dépense, un rendez-vous ; un rendez-vous et une dépense
  const parJour = new Map();
  items.filter((i) => ['journal', 'depense', 'entree', 'rdv'].includes(i.genre) && i.date).forEach((i) => { if (!parJour.has(i.date)) parJour.set(i.date, []); parJour.get(i.date).push(i); });
  for (const l of parJour.values()) {
    const j = l.filter((i) => i.genre === 'journal' || i.genre === 'rdv');
    for (const a of j) for (const b of l) if (b !== a && (b.genre !== 'journal' || a.genre === 'rdv')) relier(a, b, 'le même jour', 2);
  }
  // même mot rare : on ne garde que les mots présents dans peu d'éléments
  const index = new Map(), ecrit = new Map();
  items.forEach((i) => motsDe(i.texte).forEach((forme, m) => { if (!index.has(m)) { index.set(m, []); ecrit.set(m, forme); } index.get(m).push(i); }));
  for (const [m, l] of index) {
    if (l.length < 2 || l.length > 6) continue;
    for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) relier(l[x], l[y], `« ${ecrit.get(m)} »`, 1);
  }
  return [...paires.values()].sort((p, q) => q.score - p.score || (q.a.date > q.b.date ? q.a.date : q.b.date).localeCompare(p.a.date > p.b.date ? p.a.date : p.b.date)).slice(0, 14);
}
function ticket(i) {
  const montant = i.montant ? ` <span class="eco-m">${i.genre === 'entree' ? '+' : '−'}${bud.euros(i.montant)}</span>` : '';
  const tete = `${GENRES[i.genre]}${i.page ? ` · ${esc(i.page)}` : ''}`;
  const corps = `<small>${tete}${i.date ? ` · ${esc(DATEC.format(new Date(`${i.date}T12:00`)))}` : ''}</small><span>${esc(coupe(i.texte, 70))}${montant}</span>`;
  return i.lien ? `<a class="cv-ticket cv-t-${i.genre}" href="${esc(i.lien)}">${corps}</a>` : `<span class="cv-ticket cv-t-${i.genre}">${corps}</span>`;
}
function vueLiens(d) {
  const l = filDesLiens(d);
  if (!l.length) return '<p class="cv-vide">Pas encore de connexion : elles apparaissent quand une page du Journal, une dépense, un rendez-vous ou une note se recoupent (le même jour, ou un même mot peu courant).</p>';
  return `<p class="cv-petit">${l.length} connexion${l.length > 1 ? 's' : ''}, les plus fortes d’abord.</p>
  <ul class="cv-liens">${l.map((p, i) => `<li style="--t:${[-1.2, 0.8, -0.4, 1.4][i % 4]}deg">${ticket(p.a)}<span class="cv-raison"><svg viewBox="0 0 24 60" aria-hidden="true"><path d="M12 0 C 0 18, 24 34, 12 60"/></svg>${p.raisons.map(esc).join(', ')}</span>${ticket(p.b)}</li>`).join('')}</ul>`;
}

/* ---------- Recherche ---------- */
function vueRecherche() {
  return `<label class="cv-champ"><span>Un mot, et tout ce qui s’y rapporte</span>
    <input type="search" id="cv-q" autocomplete="off" enterkeyhint="search" placeholder="Une malle, une entrée, un ticket…"></label>
    <div id="cv-res" aria-live="polite"></div>`;
}
async function chercher(q, boite) {
  const t = q.trim();
  if (!t) { boite.innerHTML = ''; return; }
  const r = await chercherPartout(t);
  boite.innerHTML = r.length
    ? `<p class="cv-petit">${r.length >= 40 ? 'Les 40 premiers' : `${r.length} trouvé${r.length > 1 ? 's' : ''}`}</p><ul class="cv-resultats">${r.map((x) => `<li>${x.lien ? `<a href="${esc(x.lien)}">` : '<span>'}<b>${esc(coupe(x.t, 90))}</b><small>${esc(x.ou)}</small>${x.lien ? '</a>' : '</span>'}</li>`).join('')}</ul>`
    : `<p class="cv-vide">Rien ne contient « ${esc(t)} ».</p>`;
}

/* ---------- Ce que mon cerveau retient ---------- */
function graine(n) { let s = n >>> 0 || 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let urls = [];
const liberer = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
function souvenirs(d, hasard) {
  const exclus = new Set(['economie', 'agenda', HUMEURS]);
  const tous = d.tout.filter((e) => !exclus.has(e.malle) && (e.type === 'note' || e.type === 'photo') && (String(e.texte || '').trim().length > 3 || e.fichier instanceof Blob));
  const vieux = (j) => tous.filter((e) => Date.now() - (e.cree || 0) > j * 864e5);
  const pool = vieux(7).length >= 3 ? vieux(7) : vieux(1).length >= 3 ? vieux(1) : tous;
  const r = hasard ? Math.random : graine(Number(jour().replace(/-/g, ''))); // le même tirage toute la journée, sauf si tu en demandes d'autres
  const l = [...pool]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.slice(0, 3);
}
function vueSouvenirs(d, hasard = false) {
  liberer();
  const l = souvenirs(d, hasard);
  if (!l.length) return '<p class="cv-vide">Ta mémoire est encore neuve : écris dans le Journal, une page ou la Boîte à trier, et les souvenirs remonteront ici.</p>';
  return `<ul class="cv-souvenirs">${l.map((e, i) => {
    let img = '';
    if (e.fichier instanceof Blob) { const u = URL.createObjectURL(e.fichier); urls.push(u); img = `<img src="${u}" alt="${esc(e.titre || 'Photo')}">`; }
    const p = e.malle === 'boite' ? { nom: 'Boîte à trier', lien: '#/boite' } : arbre.pageDe(e.malle);
    return `<li style="--t:${[-2, 1.5, -0.8][i]}deg"><a href="${esc(p.lien || '#/')}">${img}<span class="cv-souv-texte">${esc(coupe(e.texte, 160))}</span><small>${esc(p.nom || '')} · ${esc(ilYa(e.cree))}</small></a></li>`;
  }).join('')}</ul>
  <button type="button" class="cv-bouton" data-cv-autres>Faire remonter d’autres souvenirs</button>`;
}

/* ---------- Raccourcis ---------- */
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
function vueRaccourcis(tel) {
  if (tel) {
    return `<div class="cv-raccourcis">
      <button type="button" data-cv-capture="photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>Photo</span></button>
      ${Reco ? '<button type="button" data-cv-capture="dicter"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>Dictée</span></button>' : ''}
      <button type="button" data-cv-capture="texte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg><span>Écrire</span></button>
      <a href="#/economie/journal"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg><span>Une dépense</span></a>
    </div><p class="cv-petit">Tout ce que tu captures arrive dans la Boîte à trier.</p>`;
  }
  const grandes = arbre.enfants(arbre.RACINE);
  return `<ul class="cv-ensemble">${grandes.map((n) => {
    const e = arbre.enfants(n.id);
    return `<li style="--pastille:${arbre.couleurs(n.id).couleur}"><a href="${esc(arbre.lienDe(n))}"><b>${esc(n.nom)}</b><small>${e.length} sous-page${e.length > 1 ? 's' : ''}</small></a></li>`;
  }).join('')}</ul>
  <p class="cv-raccourcis-pc"><button type="button" data-cv-capture="texte">Capture rapide</button><a href="#/">Tableau de bord</a><a href="#/pc">Dossiers épinglés</a><a href="#/economie">Économie</a><a href="#/admin/sauvegardes">Sauvegardes</a></p>`;
}

/* ---------- Humeur du jour ---------- */
function vueHumeur(d) {
  const auj = jour(), h = d.humeurs.find((x) => x.date === auj);
  const jours = [];
  for (let i = 20; i >= 0; i--) { const t = new Date(); t.setDate(t.getDate() - i); jours.push(jour(t)); }
  const parDate = new Map(d.humeurs.map((x) => [x.date, x]));
  return `<form class="cv-humeur" data-cv-humeur>
    <fieldset><legend>Aujourd’hui, tu te sens…</legend>
      <div class="cv-humeurs">${HUMEURS_LISTE.map(([id, nom, c], i) => `<label style="--c:${c};--t:${[-2, 1, -1, 2, -1.5, 1.5, -0.5, 0.8][i]}deg"><input type="radio" name="humeur" value="${id}"${h?.humeur === id ? ' checked' : ''}><span>${esc(nom)}</span></label>`).join('')}</div>
    </fieldset>
    <label class="cv-champ"><span>Un mot pour aujourd’hui (facultatif)</span><input name="mot" maxlength="80" autocomplete="off" value="${esc(h?.texte || '')}" placeholder="ce qui pèse, ce qui porte"></label>
    <button class="cv-bouton">${h ? 'Changer l’humeur du jour' : 'Garder l’humeur du jour'}</button>
  </form>
  <h3 class="cv-sous">Les trois dernières semaines</h3>
  <ol class="cv-piste">${jours.map((j) => { const x = parDate.get(j), hu = x && humeur(x.humeur); return `<li style="--c:${hu ? hu[2] : 'transparent'}" title="${esc(dateLisible(j))}${hu ? ` : ${esc(hu[1])}${x.texte ? `, ${esc(x.texte)}` : ''}` : ''}"><span class="sr">${esc(dateLisible(j))} : ${hu ? esc(hu[1]) : 'rien de noté'}</span></li>`; }).join('')}</ol>
  <p class="cv-petit">Ton humeur colore le fond de cette page, et sa pastille s’affiche à côté du jour dans le Résumé du Journal. Elle est rangée dans ${lienPage(HUMEURS) ? `<a href="${esc(lienPage(HUMEURS))}">Piste d’humeurs</a>, avec tout ton mois en couleurs` : '« Piste d’humeurs »'}.</p>`;
}
async function garderHumeur(id, mot) {
  const auj = jour(), maintenant = Date.now(), cle = `humeur-${auj}`;
  const avant = await store.lire('elements', cle).catch(() => null);
  const x = humeur(id);
  await store.ecrire('elements', { etiquettes: [], liens: [], ...(avant || {}), id: cle, malle: HUMEURS, type: 'donnee', genre: 'humeur', date: auj, humeur: id, titre: `Humeur : ${x[1]}`, texte: mot, cree: avant?.cree || maintenant, modifie: maintenant });
}

/* ---------- La page ---------- */
const VUES = { frontal: vueResume, parietal: vueLiens, occipital: vueRecherche, temporal: (d) => vueSouvenirs(d), tronc: vueHumeur };
let enCours = null; // pour tout arrêter en quittant la page

export async function rendreCerveau(vue, { toast }) {
  enCours?.(); enCours = null;
  const tel = matchMedia('(pointer: coarse)').matches && innerWidth < 900;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  vue.innerHTML = `<section class="cerveau" data-appareil="${tel ? 'tel' : 'pc'}" aria-labelledby="cv-titre">
    <div class="cv-scene">
      <canvas class="cv-fond" aria-hidden="true"></canvas>
      <canvas class="cv-3d" aria-label="Cerveau en 3D : fais-le tourner, touche une région pour ouvrir sa fonction" role="img"></canvas>
      <svg class="cv-fils" aria-hidden="true"></svg>
      <header class="cv-tete"><h1 id="cv-titre"><span class="scotch" aria-hidden="true"></span>Mon cerveau</h1>
        <p class="cv-aide">${tel ? 'Fais-le tourner du doigt, pince pour zoomer, touche une région.' : 'Fais-le tourner à la souris, molette pour zoomer, clique une région.'}</p></header>
      <nav class="cv-etiquettes" aria-label="Les régions du cerveau">${ORDRE.map((z, i) => `<button type="button" class="cv-etiq" data-zone="${z}" style="--t:${[-2, 1.5, -1, 2, -1.5, 1][i]}deg" aria-pressed="false"><b>${esc(FONCTIONS[z].nom)}</b><small>${esc(FONCTIONS[z].region)}</small></button>`).join('')}</nav>
      <p class="cv-chargement" role="status">Le cerveau se réveille…</p>
    </div>
    <aside class="cv-fiche" hidden aria-labelledby="cv-fiche-titre" tabindex="-1">
      <span class="scotch" aria-hidden="true"></span>
      <div class="cv-fiche-tete"><div><small class="cv-region"></small><h2 id="cv-fiche-titre"></h2></div>
        <button type="button" class="cv-fermer" aria-label="Fermer la fiche"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <p class="cv-role"></p>
      <div class="cv-fiche-corps"></div>
    </aside>
  </section>`;
  const sec = $('.cerveau', vue), fiche = $('.cv-fiche', sec), corps = $('.cv-fiche-corps', sec), svg = $('.cv-fils', sec);
  let zoneOuverte = null, cerveau = null, fond = null;
  // tout s'arrête dès qu'on quitte la page, même si le cerveau n'a pas fini de se réveiller
  const nettoyages = [];
  const tout_arreter = () => {
    fond?.arreter(); cerveau?.arreter(); liberer();
    window.removeEventListener('hashchange', surHash); nettoyages.splice(0).forEach((f) => f());
    if (enCours === tout_arreter) enCours = null;
  };
  const surHash = () => setTimeout(() => { if (!sec.isConnected) tout_arreter(); }, 0);
  enCours = tout_arreter;
  window.addEventListener('hashchange', surHash);
  const parti = () => !sec.isConnected;

  let d = await lireDonnees();
  if (parti()) return tout_arreter();

  // le fond
  try { const { lancerFond } = await import('./fond-cerveau.js'); if (parti()) return tout_arreter(); fond = lancerFond($('.cv-fond', sec), { calme, leger: tel }); } catch (e) { console.error('Fond', e); }
  const teinterHumeur = () => { const h = d.humeurs.find((x) => x.date === jour()); const x = h && humeur(h.humeur); fond?.teinte(x ? rgb(x[2]) : [1, 1, 1], x ? 0.22 : 0); };
  teinterHumeur();

  // la fiche d'une région
  function ouvrir(z, { depuisCerveau = false } = {}) {
    zoneOuverte = z;
    const f = FONCTIONS[z];
    $('.cv-region', fiche).textContent = f.region;
    $('#cv-fiche-titre', fiche).textContent = f.nom;
    $('.cv-role', fiche).textContent = f.role;
    corps.innerHTML = z === 'cervelet' ? vueRaccourcis(tel) : VUES[z](d);
    fiche.hidden = false; sec.classList.add('avec-fiche');
    sec.querySelectorAll('.cv-etiq').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.zone === z)));
    cerveau?.viser(z);
    if (z === 'occipital') setTimeout(() => $('#cv-q', fiche)?.focus(), 60);
    else if (!depuisCerveau || !tel) fiche.focus({ preventScroll: true });
  }
  function fermer() {
    zoneOuverte = null; fiche.hidden = true; sec.classList.remove('avec-fiche'); liberer();
    sec.querySelectorAll('.cv-etiq').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    cerveau?.relacher();
  }
  sec.addEventListener('click', async (e) => {
    const et = e.target.closest('.cv-etiq');
    if (et) return et.dataset.zone === zoneOuverte ? fermer() : ouvrir(et.dataset.zone);
    if (e.target.closest('.cv-fermer')) { const z = zoneOuverte; fermer(); $(`.cv-etiq[data-zone="${z}"]`, sec)?.focus(); return; }
    if (e.target.closest('[data-cv-autres]')) { corps.innerHTML = vueSouvenirs(d, true); return; }
    const c = e.target.closest('[data-cv-capture]');
    if (c) window.dispatchEvent(new CustomEvent('mm:capture', { detail: c.dataset.cvCapture }));
  });
  const surTouche = (e) => {
    if (e.key !== 'Escape' || !zoneOuverte || !sec.isConnected || document.querySelector('dialog[open]')) return;
    const z = zoneOuverte; fermer(); $(`.cv-etiq[data-zone="${z}"]`, sec)?.focus();
  };
  document.addEventListener('keydown', surTouche);
  nettoyages.push(() => document.removeEventListener('keydown', surTouche));
  sec.addEventListener('mouseover', (e) => { const et = e.target.closest('.cv-etiq'); cerveau?.allumer(et ? et.dataset.zone : null); });
  let attente = 0;
  sec.addEventListener('input', (e) => { if (e.target.id === 'cv-q') { clearTimeout(attente); attente = setTimeout(() => chercher(e.target.value, $('#cv-res', fiche)), 140); } });
  sec.addEventListener('submit', async (e) => {
    if (!e.target.matches('[data-cv-humeur]')) return;
    e.preventDefault();
    const f = new FormData(e.target);
    if (!f.get('humeur')) { toast?.('Choisis d’abord une humeur'); return; }
    await garderHumeur(f.get('humeur'), String(f.get('mot') || '').trim());
    d = await lireDonnees();
    teinterHumeur();
    corps.innerHTML = vueHumeur(d);
    fiche.focus({ preventScroll: true });
    toast?.('Humeur du jour gardée');
  });

  // les fils entre les étiquettes et les régions (sur PC)
  const etiquettes = Object.fromEntries(ORDRE.map((z) => [z, $(`.cv-etiq[data-zone="${z}"]`, sec)]));
  svg.innerHTML = ORDRE.map((z) => `<path data-fil="${z}"/><circle data-point="${z}" r="4"/>`).join('');
  const fils = Object.fromEntries(ORDRE.map((z) => [z, [$(`[data-fil="${z}"]`, svg), $(`[data-point="${z}"]`, svg)]]));
  // les cadres des étiquettes ne sont relus que quand la scène change de taille (pas à chaque image)
  let cadres = null;
  const relire = () => { cadres = null; };
  const obs = !tel && 'ResizeObserver' in window ? new ResizeObserver(relire) : null;
  obs?.observe($('.cv-scene', sec));
  window.addEventListener('resize', relire);
  nettoyages.push(() => { obs?.disconnect(); window.removeEventListener('resize', relire); });
  function ancres(l) {
    if (tel) return;
    if (!cadres) cadres = { svg: svg.getBoundingClientRect(), ...Object.fromEntries(ORDRE.map((z) => [z, etiquettes[z].getBoundingClientRect()])) };
    const r = cadres.svg;
    for (const a of l) {
      const b = cadres[a.id], [p, c] = fils[a.id];
      const gauche = b.left + b.width / 2 < a.x;
      const x0 = (gauche ? b.right : b.left) - r.left, y0 = b.top + b.height / 2 - r.top, x1 = a.x - r.left, y1 = a.y - r.top;
      const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 30; // le fil pend un peu, comme un vrai fil
      p.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`);
      c.setAttribute('cx', x1.toFixed(1)); c.setAttribute('cy', y1.toFixed(1));
      const o = a.face > 0.05 ? 1 : 0.25;
      p.style.opacity = o; c.style.opacity = o;
      p.classList.toggle('actif', a.id === zoneOuverte); c.classList.toggle('actif', a.id === zoneOuverte);
    }
  }

  // le cerveau
  try {
    const { monterCerveau } = await import('./cerveau-3d.js');
    cerveau = await monterCerveau($('.cv-3d', sec), {
      calme, leger: tel, ancres,
      surZone: (z) => ouvrir(z, { depuisCerveau: true }),
      survol: (z) => sec.querySelectorAll('.cv-etiq').forEach((b) => b.classList.toggle('survol', b.dataset.zone === z)),
    });
    if (parti()) return tout_arreter();
    $('.cv-chargement', sec).remove();
  } catch (e) {
    console.error('Cerveau 3D', e);
    $('.cv-chargement', sec).textContent = 'Le cerveau 3D ne s’affiche pas sur cet appareil. Les six fonctions restent là, sur les étiquettes.';
  }
  if (!tel && innerWidth >= 1000 && sec.isConnected) ouvrir('frontal'); // sur PC, le résumé est ouvert d'emblée

}
