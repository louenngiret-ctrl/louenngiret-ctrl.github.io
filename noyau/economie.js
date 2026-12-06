// La page Économie (Gestion et administration) : le classeur de budget de Louenn, en carnet de comptes.
// Routes : #/economie/<onglet> (et #/n/gestion/economie). Données : noyau/budget.js. Ticket de saisie : noyau/bourse.js.
import * as b from './budget.js';
import * as store from './store.js';
import * as arbre from './arbre.js';
import { ouvrirSaisie, appliquerMasque, IMG } from './bourse.js';
import { esc, $ } from './commun.js';

const E = (cts, rond) => `<span class="eco-m">${b.euros(cts, rond)}</span>`;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const DATEC = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const jourLong = (iso) => { const [a, m, j] = iso.split('-').map(Number); return DATEC.format(new Date(a, m - 1, j)); };

export const ONGLETS = [
  ['mois', 'Le mois'], ['journal', 'Journal'], ['fixes', 'Fixes'], ['postes', 'Postes'], ['tirelire', 'Tirelire'],
  ['projets', 'Projets'], ['papiers', 'Papiers'], ['outils', 'Outils'], ['notes', 'Notes'],
];
let etat = { mois: b.moisISO(), filtre: '', cherche: '' };

/* ---------- Champs modifiables sur place ---------- */
// data-maj="<id>" data-champ="cts|titre|prix.lidl…" data-t="cts|num|txt|bool|date" ; data-reg="budgets.courses" pour les réglages
function champ(id, ch, val, t = 'txt', attrs = '') {
  const k = `${id}:${ch}`;
  if (t === 'bool') return `<input type="checkbox" data-maj="${esc(id)}" data-champ="${esc(ch)}" data-t="bool" data-k="${esc(k)}"${val ? ' checked' : ''} ${attrs}>`;
  const v = t === 'cts' ? b.pourSaisie(val) : val ?? '';
  const type = t === 'date' ? 'date' : 'text';
  const mode = t === 'cts' ? ' inputmode="decimal" placeholder="0"' : t === 'num' ? ' inputmode="numeric"' : '';
  return `<input class="eco-champ${t === 'cts' ? ' eco-cts' : ''}" type="${type}"${mode} data-maj="${esc(id)}" data-champ="${esc(ch)}" data-t="${t}" data-k="${esc(k)}" value="${esc(v)}" ${attrs}>`;
}
const reg = (ch, val, t = 'cts', attrs = '') => champ('eco-reglages', ch, val, t, attrs);
function valeur(el) {
  const t = el.dataset.t;
  if (t === 'bool') return el.checked;
  if (t === 'cts') { const n = b.lireMontant(el.value); return Number.isNaN(n) ? null : n; }
  if (t === 'num') { const n = Number(String(el.value).replace(',', '.')); return Number.isFinite(n) ? n : null; }
  return el.value.trim();
}
function poser(obj, chemin, v) {
  const k = chemin.split('.'); const r = structuredClone(obj ?? {}); let o = r;
  k.slice(0, -1).forEach((x) => { o[x] = { ...(o[x] || {}) }; o = o[x]; });
  o[k[k.length - 1]] = v; return r;
}

/* ---------- Dessins ---------- */
function billet(d) {
  const s = b.solde(d), st = b.stats(d, b.moisISO());
  return `<header class="eco-billet${s < 0 ? ' negatif' : ''}">
    <svg class="eco-guilloche" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<path d="M0 ${100 + Math.sin(i) * 6} ${Array.from({ length: 21 }, (_, x) => `L${x * 20} ${100 + Math.sin(x * 0.7 + i * 0.45) * (30 + i * 4)}`).join(' ')}"/>`).join('')}</svg>
    <img class="eco-pilastre g" src="${IMG('pilastre')}" alt="" aria-hidden="true"><img class="eco-pilastre d" src="${IMG('pilastre')}" alt="" aria-hidden="true">
    <div class="eco-medaillon" aria-hidden="true"><img src="${IMG('lune')}" alt=""></div>
    <nav class="eco-fil" aria-label="Fil d’Ariane"><a href="#/accueil">Menu</a> › <a href="#/n/gestion">Gestion et administration</a> › <span>Économie</span></nav>
    <h1 id="mm-titre">Économie</h1>
    <p class="eco-solde-l">Ce que j’ai sur le compte</p>
    <p class="eco-solde">${E(s)}</p>
    <p class="eco-sous">${b.MOIS[new Date().getMonth()]} : <span class="eco-m">${b.rentree(st.entrees)}</span> · <span class="eco-m">${b.sortie(st.depenses)}</span></p>
    <button type="button" class="eco-oeil" data-oeil aria-pressed="${b.prefs().masque}" aria-label="Flouter les montants">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${b.prefs().masque ? '<path d="M3 3l18 18"/>' : ''}</svg>
    </button>
    <span class="eco-numero" aria-hidden="true">N° ${esc(b.moisISO().replace('-', ' '))}</span>
  </header>`;
}
function intercalaires(o) {
  return `<nav class="intercalaires eco-onglets" aria-label="Parties du budget">${ONGLETS.map(([id, nom]) => `<a href="#/economie/${id}" class="eco-onglet${id === o ? ' actif' : ''}"${id === o ? ' aria-current="page"' : ''}>${nom}</a>`).join('')}</nav>`;
}
const frise = (n, cls = '') => `<img class="eco-frise ${cls}" src="${IMG(n)}" alt="" aria-hidden="true" loading="lazy">`;
const marque = (c) => `<i class="eco-washi" style="--c:${b.cat(c).coul}" aria-hidden="true"></i>`;
const TAMPON = { ok: 'ça va', attention: 'attention', depasse: 'dépassé', libre: 'sans budget', vide: '' };

function selecteurMois() {
  return `<div class="eco-mois-sel"><button type="button" class="eco-fleche" data-mois="-1" aria-label="Mois précédent">‹</button>
    <h2>${esc(b.nomMois(etat.mois))}</h2>
    <button type="button" class="eco-fleche" data-mois="1" aria-label="Mois suivant"${etat.mois >= b.moisISO() ? ' disabled' : ''}>›</button></div>`;
}
function anneau(parCat, total) {
  if (!total) return `<div class="eco-anneau vide"><p>Rien de dépensé ce mois-ci.</p></div>`;
  const R = 15.915; let cumul = 0;
  const parts = Object.entries(parCat).sort((a, c) => c[1] - a[1]);
  return `<figure class="eco-anneau"><svg viewBox="0 0 42 42" role="img" aria-label="Où part l’argent">${parts.map(([c, v]) => { const p = (v / total) * 100; const s = `<circle r="${R}" cx="21" cy="21" fill="none" stroke="${b.cat(c).coul}" stroke-width="7" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${25 - cumul}"/>`; cumul += p; return s; }).join('')}</svg>
    <figcaption><ul>${parts.map(([c, v]) => `<li>${marque(c)}<span>${esc(b.cat(c).nom)}</span><b>${Math.round((v / total) * 100)} %</b></li>`).join('')}</ul></figcaption></figure>`;
}
function barres(hist) {
  const max = Math.max(1, ...hist.map((h) => Math.max(h.entrees, h.depenses)));
  const W = 24, H = 90;
  return `<figure class="eco-barres"><svg viewBox="0 0 ${hist.length * W} ${H + 16}" role="img" aria-label="Rentrées et dépenses, de septembre à août">${hist.map((h, i) => {
    const he = (h.entrees / max) * H, hd = (h.depenses / max) * H;
    return `<g class="${h.mois === etat.mois ? 'courant' : ''}"><rect class="r-e" x="${i * W + 3}" y="${H - he}" width="8" height="${he}" rx="1"/><rect class="r-d" x="${i * W + 12}" y="${H - hd}" width="8" height="${hd}" rx="1"/>
      <text x="${i * W + 12}" y="${H + 12}">${b.MOIS[Number(h.mois.slice(5)) - 1].slice(0, 1).toUpperCase()}</text></g>`;
  }).join('')}</svg><figcaption><span class="lg-e">rentrées</span> <span class="lg-d">dépenses</span></figcaption></figure>`;
}

/* ---------- Le mois ---------- */
function vueMois(d) {
  const st = b.stats(d, etat.mois), bud = d.reglages.budgets || {};
  const courant = etat.mois === b.moisISO();
  const fx = courant ? b.fixesAPasser(d) : [];
  const auj = new Date(), jours = new Date(auj.getFullYear(), auj.getMonth() + 1, 0).getDate();
  const sol = b.solde(d), ds = b.detailSolde(d);
  const aVenir = fx.filter((x) => x.sens === 'depense').reduce((a, x) => a + x.cts, 0) - fx.filter((x) => x.sens === 'entree').reduce((a, x) => a + x.cts, 0);
  const resteAVivre = sol - aVenir;
  // prévision : avec un budget, ce qu'il reste si Louenn le tient ; sans budget, le rythme, seulement après une semaine de tickets
  const budTot = b.budgetTotal(d);
  const debut = Math.max(1, d.reglages.departDate && d.reglages.departDate.startsWith(etat.mois) ? Number(d.reglages.departDate.slice(8, 10)) : 1);
  const ecoules = auj.getDate() - debut + 1;
  const variables = st.mouvements.filter((m) => m.sens === 'depense' && m.categorie !== 'epargne' && !(m.source || '').startsWith('fixe:')).reduce((a, m) => a + m.cts, 0);
  let prevision = '';
  const encore = b.resteBudget(d, st, fx);
  if (courant && budTot) prevision = `Si tu tiens ton budget (encore ${E(encore)} à dépenser), il te restera environ <b>${E(resteAVivre - encore)}</b> à la fin du mois.`;
  else if (courant && ecoules >= 7 && variables) { const pj = Math.round(variables / ecoules); prevision = `À ce rythme (${E(pj)} par jour), il te restera environ <b>${E(resteAVivre - pj * (jours - auj.getDate()))}</b> à la fin du mois.`; }
  const lignes = b.CATS.filter((c) => bud[c.id] || st.parCat[c.id]);
  const hist = b.historique(d, etat.mois);
  let cumul = 0; const ep = hist.map((h) => (cumul += h.epargne));
  return `${frise('frise-a1')}
  ${selecteurMois()}
  <div class="eco-recu-l"><img class="eco-liasse" src="${IMG('liasse')}" alt="" aria-hidden="true">
  <section class="eco-recu" aria-label="Résumé du mois">
    <dl>
      <div><dt>Rentré</dt><dd>${E(st.entrees)}</dd></div>
      <div><dt>Dépensé</dt><dd>${E(st.depenses)}</dd></div>
      ${courant ? `<div class="total"><dt>Reste à vivre${aVenir ? '<small>ton solde moins les fixes à venir</small>' : '<small>ce que tu as sur le compte</small>'}</dt><dd class="${resteAVivre < 0 ? 'negatif' : ''}">${E(resteAVivre)}</dd></div>` : ''}
      <div${courant ? '' : ' class="total"'}><dt>Bilan du mois<small>rentré moins dépensé</small></dt><dd class="${st.reste < 0 ? 'negatif' : ''}">${st.reste > 0 ? '+' : ''}${E(st.reste)}</dd></div>
      <div><dt>Mis de côté</dt><dd>${E(st.epargne)}</dd></div>
    </dl>
    ${prevision ? `<p class="eco-prevision">${prevision}</p>` : ''}
  </section></div>
  ${courant ? `<details class="eco-carte eco-calcul"><summary>Comment ton solde est calculé</summary>
    <dl>
      <div><dt>Solde de départ${ds.depuis ? ` (le ${esc(ds.depuis.split('-').reverse().join('/'))})` : ''}</dt><dd>${E(ds.depart)}</dd></div>
      <div><dt>+ rentrées (${ds.nbEntrees})</dt><dd>${E(ds.entrees)}</dd></div>
      <div><dt>− dépenses (${ds.nbDepenses})</dt><dd>${E(ds.depenses)}</dd></div>
      ${ds.tirelire ? `<div><dt>− mis dans la tirelire</dt><dd>${E(ds.tirelire)}</dd></div>` : ''}
      <div class="total"><dt>= sur le compte</dt><dd>${E(sol)}</dd></div>
    </dl>
    ${ds.horsMois.length ? `<p class="petit">Dont ${ds.horsMois.length} ticket${ds.horsMois.length > 1 ? 's' : ''} d’un autre mois : ${ds.horsMois.slice(0, 6).map((m) => `${esc(m.titre)} (${esc(m.date.split('-').reverse().join('/'))}, ${m.sens === 'entree' ? '+' : '−'}${b.euros(m.cts)})`).join(', ')}. <a href="#/economie/journal">Voir le journal</a></p>` : ''}
    ${ds.ignores ? `<p class="petit">${ds.ignores} ticket${ds.ignores > 1 ? 's' : ''} d’avant ton solde de départ ne compte${ds.ignores > 1 ? 'nt' : ''} pas.</p>` : ''}
    <p class="petit"><a href="#/economie/outils">Changer mon solde de départ</a></p>
  </details>` : ''}
  ${fx.length ? `<section class="eco-carte eco-apasser"><h3>À passer ce mois</h3><ul>${fx.map((x) => `<li>${marque(x.categorie)}<span>${esc(x.titre)} <small>le ${x.jour}</small></span><b>${x.sens === 'entree' ? '+' : '−'}${E(x.cts)}</b>
    <button type="button" class="btn-sobre btn-petit" data-passer="${x.id}">C’est passé</button></li>`).join('')}</ul></section>` : ''}
  <section class="eco-carte eco-budgets"><h3>Budget par catégorie</h3>
    ${lignes.length ? `<ul class="eco-jauges">${lignes.map((c) => {
      const r = st.parCat[c.id] || 0, cible = bud[c.id] || 0, s = b.statut(r, cible);
      return `<li class="st-${s}">${marque(c.id)}<span class="eco-j-nom">${esc(c.nom)}</span>
        <span class="eco-j-val">${E(r)}${cible ? ` <small>sur ${b.euros(cible, true)}</small>` : ''}</span>
        <span class="eco-j-bas"><span class="eco-jauge" aria-hidden="true"><i style="width:${cible ? Math.min(100, (r / cible) * 100) : r ? 100 : 0}%;--c:${c.coul}"></i></span>
        ${TAMPON[s] ? `<span class="eco-tampon t-${s}">${TAMPON[s]}</span>` : ''}</span></li>`;
    }).join('')}</ul>` : '<p class="petit">Pas encore de budget ni de dépense ce mois-ci.</p>'}
    <p class="eco-lien-bas"><a href="#/economie/outils#budgets">Régler mes budgets</a></p>
  </section>
  <div class="eco-deux">
    <section class="eco-carte"><h3>Où part l’argent</h3>${anneau(st.parCat, st.depenses)}</section>
    <section class="eco-carte"><h3>L’année scolaire</h3>${barres(hist)}
      <p class="petit">Mis de côté depuis septembre : ${E(ep[ep.length - 1] || 0)}</p></section>
  </div>
  <button type="button" class="eco-noter" data-noter>Noter une dépense</button>`;
}

/* ---------- Journal ---------- */
function vueJournal(d) {
  const q = etat.cherche.toLowerCase();
  const l = d.mouvements.filter((m) => (m.date || '').startsWith(etat.mois) && (!etat.filtre || m.categorie === etat.filtre) && (!q || `${m.titre} ${m.sous} ${m.enseigne}`.toLowerCase().includes(q)));
  const parJour = new Map(); l.forEach((m) => { if (!parJour.has(m.date)) parJour.set(m.date, []); parJour.get(m.date).push(m); });
  const cats = [...new Set(d.mouvements.filter((m) => (m.date || '').startsWith(etat.mois)).map((m) => m.categorie))];
  return `${selecteurMois()}
  <div class="eco-filtres">
    <input class="eco-cherche" type="search" data-cherche value="${esc(etat.cherche)}" placeholder="Chercher un ticket" aria-label="Chercher un ticket">
    ${cats.length > 1 ? `<div class="puces puces-defile eco-puces" role="group" aria-label="Catégories"><button type="button" class="eco-puce${!etat.filtre ? ' actif' : ''}" data-filtre="">Tout</button>${cats.map((c) => `<button type="button" class="eco-puce${etat.filtre === c ? ' actif' : ''}" data-filtre="${c}" style="--c:${b.cat(c).coul}">${esc(b.cat(c).nom)}</button>`).join('')}</div>` : ''}
  </div>
  ${l.length ? `<div class="eco-journal">${[...parJour].map(([j, ms]) => `<section class="eco-jour"><h3>${esc(jourLong(j))}<span>${E(ms.reduce((a, m) => a + (m.sens === 'entree' ? m.cts : -m.cts), 0))}</span></h3>
    <ul>${ms.map((m) => `<li><button type="button" class="eco-ticket-l" data-ouvrir="${m.id}">${marque(m.categorie)}<span><b>${esc(m.titre)}</b><small>${esc([b.cat(m.categorie).nom, m.sous, m.enseigne, m.nb > 1 ? `${m.nb} repas` : '', m.source?.startsWith('carnet:') ? 'du Carnet' : '', m.rembourse && !m.rembourseRecu ? 'remboursement attendu' : ''].filter(Boolean).join(' · '))}</small></span>
      <b class="eco-montant ${m.sens}">${m.sens === 'entree' ? '+' : '−'}${E(m.cts)}</b></button></li>`).join('')}</ul></section>`).join('')}</div>`
    : `<div class="eco-vide"><img src="${IMG('lapin')}" alt="" aria-hidden="true"><p>${d.mouvements.length ? 'Aucun ticket ici.' : 'Le journal est vide. Note ta première dépense ou ta première rentrée.'}</p></div>`}
  <div class="eco-actions-bas"><button type="button" class="eco-noter" data-noter>Noter</button><button type="button" class="btn-sobre btn-petit" data-csv>Exporter en CSV</button></div>`;
}

/* ---------- Fixes ---------- */
function vueFixes(d) {
  const p = b.prevu(d);
  const ab = d.fixes.filter((x) => x.categorie === 'abonnements' && x.actif).reduce((a, x) => a + x.cts, 0);
  const ligne = (x) => `<li class="${x.actif ? '' : 'eteint'}">${marque(x.categorie)}
    <span class="eco-f-nom">${champ(x.id, 'titre', x.titre, 'txt', 'aria-label="Nom" maxlength="60"')}</span>
    <label class="eco-f-jour">le ${champ(x.id, 'jour', x.jour, 'num', 'aria-label="Jour du mois" size="2"')}</label>
    <label class="eco-f-cts">${champ(x.id, 'cts', x.cts, 'cts', `aria-label="Montant de ${esc(x.titre)}"`)} €</label>
    <label class="eco-f-actif" title="Actif">${champ(x.id, 'actif', x.actif, 'bool', 'aria-label="Actif"')}</label>
    <span class="eco-f-btns"><button type="button" class="eco-mini" data-agenda="${x.id}">au calendrier</button><button type="button" class="eco-mini jeter" data-jeter="${x.id}">jeter</button></span></li>`;
  return `<section class="eco-carte"><img class="eco-coin" src="${IMG('chat-bouclier')}" alt="" aria-hidden="true">
    <h3>Ce qui rentre chaque mois</h3><ul class="eco-fixes">${d.fixes.filter((x) => x.sens === 'entree').map(ligne).join('')}</ul>
    <h3>Ce qui part chaque mois</h3><ul class="eco-fixes">${d.fixes.filter((x) => x.sens === 'depense').map(ligne).join('')}</ul>
    <form class="eco-ajout" data-ajout-fixe><input name="titre" placeholder="Nouveau : Spotify, job…" aria-label="Nom" maxlength="60" required>
      <input name="cts" inputmode="decimal" placeholder="0" aria-label="Montant" class="eco-cts">
      <select name="sens" aria-label="Sens"><option value="depense">part</option><option value="entree">rentre</option></select>
      <select name="categorie" aria-label="Catégorie">${[...b.CATS, ...b.ENTREES].map((c) => `<option value="${c.id}"${c.id === 'abonnements' ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select>
      <button class="btn-sobre btn-petit">Ajouter</button></form>
  </section>
  <section class="eco-recu court"><dl>
    <div><dt>Rentre chaque mois</dt><dd>${E(p.entrees)}</dd></div><div><dt>Part chaque mois</dt><dd>${E(p.fixes)}</dd></div>
    <div class="total"><dt>Reste après les fixes</dt><dd>${E(p.entrees - p.fixes)}</dd></div>
    <div><dt>Abonnements sur un an</dt><dd>${E(ab * 12)}</dd></div></dl>
    <p class="petit">Appuie sur « C’est passé » dans Le mois quand un fixe arrive sur le compte : il compte une seule fois.</p></section>`;
}

/* ---------- Postes ---------- */
function vuePostes(d) {
  const r = d.reglages, st = b.stats(d, b.moisISO());
  const ms = st.mouvements;
  const somme = (f) => ms.filter(f).reduce((a, m) => a + m.cts, 0);
  const cn = b.carnetResume(), aImporter = b.carnetAImporter(d);
  const crous = ms.filter((m) => m.categorie === 'crous' && m.sens === 'depense');
  const repas = crous.reduce((a, m) => a + (m.nb || 1), 0);
  const t = r.transport, mensuel = t.mois ? Math.round(t.annuel / t.mois) : 0, apres = Math.round(mensuel * (1 - (t.rembourse || 0) / 100));
  const L = r.laverie, lav = Math.round((L.lavage + L.sechage) * (L.parMois || 0) + (L.lessive || 0));
  const attendus = d.mouvements.filter((m) => m.categorie === 'sante' && m.rembourse && !m.rembourseRecu);
  const loge = d.fixes.filter((x) => x.categorie === 'logement' && x.actif).reduce((a, x) => a + x.cts, 0);
  const apl = d.fixes.filter((x) => x.categorie === 'apl' && x.actif).reduce((a, x) => a + x.cts, 0);
  const comp = b.liste(d, 'comparateur');
  const COLS = [['lidl', 'Lidl ou Aldi'], ['carrefour', 'Carrefour ou Leclerc'], ['proxi', 'Franprix ou Monoprix']];
  return `<div class="eco-postes">
  <details class="eco-poste" open><summary><img src="${IMG('baies')}" alt="" aria-hidden="true"><span>Courses</span><b>${E(somme((m) => m.categorie === 'courses' && m.sens === 'depense'))}</b></summary>
    <table class="eco-table"><thead><tr><th>Rayon</th><th>Prévu</th><th>Ce mois</th></tr></thead><tbody>${b.SOUS.courses.map((s) => `<tr><td>${esc(s)}</td><td>${reg(`sousCourses.${s}`, r.sousCourses?.[s], 'cts', `aria-label="Budget ${esc(s)}"`)}</td><td>${E(somme((m) => m.categorie === 'courses' && m.sous === s))}</td></tr>`).join('')}</tbody></table>
    <div class="eco-carnet">${cn ? `<p><b>Dans le Carnet</b> : ${pluriel(cn.courses, 'article')} sur la liste${cn.coursesCts ? `, environ ${E(cn.coursesCts)}` : ''}.</p>
      ${aImporter.length ? `<button type="button" class="btn-sobre btn-petit" data-importer>Ajouter ${pluriel(aImporter.length, 'achat')} du Carnet au journal</button>` : '<p class="petit">Tous les achats notés dans le Carnet sont déjà dans le journal.</p>'}` : '<p class="petit">Le Carnet n’a encore rien noté sur cet appareil.</p>'}
      <a class="btn-sobre btn-petit" href="#/achats/list/course">Ouvrir la liste de courses</a></div>
    <h4>Comparateur de prix</h4>
    <div class="eco-defile"><table class="eco-table compare"><thead><tr><th>Article</th>${COLS.map(([, n]) => `<th>${n}</th>`).join('')}<th></th></tr></thead><tbody>${comp.map((c) => {
      const px = COLS.map(([k]) => c.prix?.[k] || 0); const min = Math.min(...px.filter(Boolean));
      return `<tr><td>${champ(c.id, 'titre', c.titre, 'txt', 'aria-label="Article"')}</td>${COLS.map(([k], i) => `<td class="${px[i] && px[i] === min ? 'moins-cher' : ''}">${champ(c.id, `prix.${k}`, c.prix?.[k], 'cts', `aria-label="${esc(c.titre)}, ${COLS[i][1]}"`)}</td>`).join('')}<td><button type="button" class="eco-mini jeter" data-jeter="${c.id}" aria-label="Jeter ${esc(c.titre)}">×</button></td></tr>`;
    }).join('')}</tbody></table></div>
    <button type="button" class="eco-mini" data-ligne="comparateur">+ un article</button>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">1 €</span><span>Resto CROUS</span><b>${pluriel(repas, 'repas')}</b></summary>
    <p class="eco-gros-btn-l"><button type="button" class="eco-gros-btn" data-repas>+1 repas</button></p>
    <div class="eco-grille2"><label>Prix du repas ${reg('crous.prix', r.crous.prix)} €</label><label>Ancien tarif ${reg('crous.ancien', r.crous.ancien)} €</label></div>
    <p>Ce mois : ${E(crous.reduce((a, m) => a + m.cts, 0))}. ${repas && r.crous.ancien > r.crous.prix ? `Au tarif d’avant, ça t’aurait coûté ${E(repas * r.crous.ancien)} : tu as gardé <b>${E(repas * (r.crous.ancien - r.crous.prix))}</b>.` : ''}</p>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">→</span><span>Transports</span><b>${E(somme((m) => m.categorie === 'transports' && m.sens === 'depense'))}</b></summary>
    <div class="eco-grille2"><label>Passe annuel ${reg('transport.annuel', t.annuel)} €</label><label>Payé en ${reg('transport.mois', t.mois, 'num')} fois</label>
      <label>Remboursé par l’employeur ${reg('transport.rembourse', t.rembourse, 'num')} %</label><label>Carte de réduction ${reg('transport.carte', t.carte)} €</label></div>
    <p>Par mois : ${E(mensuel)}${t.rembourse ? `, et ${E(apres)} une fois remboursé` : ''}.</p>
    <h4>Trajets des vacances</h4>
    <div class="eco-defile"><table class="eco-table"><thead><tr><th>Quand</th><th>Date</th><th>Prévu</th><th>Payé</th><th>Écart</th></tr></thead><tbody>${b.liste(d, 'trajets').map((x) => `<tr><td>${champ(x.id, 'titre', x.titre, 'txt', 'aria-label="Vacances"')}</td><td>${champ(x.id, 'date', x.date, 'date', 'aria-label="Date"')}</td><td>${champ(x.id, 'prevu', x.prevu, 'cts', 'aria-label="Prévu"')}</td><td>${champ(x.id, 'reel', x.reel, 'cts', 'aria-label="Payé"')}</td><td class="${x.reel > x.prevu ? 'negatif' : ''}">${x.reel ? E(x.prevu - x.reel) : '—'}</td></tr>`).join('')}</tbody></table></div>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">○</span><span>Laverie</span><b>${E(lav)} <small>par mois</small></b></summary>
    <p class="eco-gros-btn-l"><button type="button" class="eco-gros-btn" data-machine>+1 machine</button></p>
    <div class="eco-grille2"><label>Lavage ${reg('laverie.lavage', L.lavage)} €</label><label>Séchage ${reg('laverie.sechage', L.sechage)} €</label>
      <label>Lessive par mois ${reg('laverie.lessive', L.lessive)} €</label><label>Machines par mois ${reg('laverie.parMois', L.parMois, 'num')}</label></div>
    <p>Sur un an : ${E(lav * 12)}. Ce mois : ${E(somme((m) => m.categorie === 'laverie'))}.</p>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">+</span><span>Santé</span><b>${attendus.length ? pluriel(attendus.length, 'remboursement') : E(somme((m) => m.categorie === 'sante'))}</b></summary>
    ${attendus.length ? `<ul class="eco-liste">${attendus.map((m) => `<li><span>${esc(m.titre)} <small>${esc(m.date)}</small></span><b>${E(m.cts)}</b><button type="button" class="btn-sobre btn-petit" data-recu="${m.id}">Remboursé</button></li>`).join('')}</ul>` : '<p class="petit">Aucun remboursement attendu. Coche « J’attends un remboursement » sur un ticket Santé.</p>'}
    <p><a href="#/n/quotidien/sante">Mes notes de santé</a></p>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">⌂</span><span>Logement</span><b>${E(loge - apl)} <small>à ta charge</small></b></summary>
    <p>Loyer et charges : ${E(loge)} par mois. APL : ${E(apl)}. Les montants se règlent dans <a href="#/economie/fixes">Fixes</a>.</p>
    <div class="eco-grille2"><label>Dépôt de garantie ${reg('logement.depot', r.logement?.depot)} €</label><label>État des lieux ${reg('logement.edl', r.logement?.edl, 'date')}</label></div>
  </details>
  <details class="eco-poste"><summary><span class="eco-poste-ico">✿</span><span>Beauté et Loge</span><b>${E(somme((m) => m.categorie === 'beaute'))}</b></summary>
    <p>Coiffure, make-up, soins : note les achats en catégorie Beauté. <a href="#/loge/soin">Ouvrir la Loge</a></p>
  </details>
  </div>`;
}

/* ---------- Tirelire ---------- */
function tampons(d) {
  const n = b.joursSansDepense(d), tl = b.tirelire(d), st = b.stats(d);
  const repas = d.mouvements.filter((m) => m.categorie === 'crous').reduce((a, m) => a + (m.nb || 1), 0);
  const bud = d.reglages.budgets || {};
  const tenu = b.CATS.some((c) => bud[c.id] && (st.parCat[c.id] || 0) <= bud[c.id]) && new Date().getDate() > 20;
  return [
    ['Premier ticket', d.mouvements.length > 0], ['Première pièce', tl > 0], ['3 jours sans dépense', n >= 3], ['Une semaine sage', n >= 7],
    ['10 repas CROUS', repas >= 10], ['Budget tenu', tenu], ['100 € de côté', tl >= 10000], ['Objectif atteint', d.tirelires.some((t) => t.cible && b.tirelire(d, t.id) >= t.cible)],
  ];
}
function vueTirelire(d) {
  const t = d.tirelires[0] || { id: 'eco-tirelire', titre: 'Ma tirelire', cible: 0 };
  const tl = b.tirelire(d, t?.id), cible = t?.cible || 0;
  const cases = 20, pleines = cible ? Math.min(cases, Math.floor((tl / cible) * cases)) : 0;
  const n = b.joursSansDepense(d), cal = b.calendrierMois(d);
  return `<section class="eco-tirelire">
    <div class="eco-cochon" data-cochon><img src="${IMG('cochon')}" alt="Le cochon tirelire"><span class="eco-fente" aria-hidden="true"></span><i class="eco-piece" aria-hidden="true"></i></div>
    <p class="eco-tl-total">${E(tl)}</p>
    <p class="eco-tl-nom">${champ(t.id, 'titre', t.titre, 'txt', 'aria-label="Nom de la tirelire" maxlength="40"')}</p>
    <form class="eco-glisser" data-glisser><label><span class="sr">Montant</span><input name="cts" inputmode="decimal" placeholder="5" class="eco-cts" required></label>
      <button class="eco-gros-btn" name="sens" value="depense">Glisser une pièce</button><button class="btn-sobre btn-petit" name="sens" value="entree">Reprendre</button></form>
    <p class="eco-tl-btns"><button type="button" class="btn-sobre btn-petit" data-secouer>Secouer</button><button type="button" class="btn-sobre btn-petit btn-danger" data-casser>Casser la tirelire</button></p>
  </section>
  <section class="eco-carte"><h3>Mon objectif</h3>
    <div class="eco-grille2"><label>Pour quoi ${champ(t.id, 'pour', t.pour, 'txt', 'placeholder="un objectif, un voyage…" maxlength="60"')}</label><label>Combien ${champ(t.id, 'cible', t.cible, 'cts')} €</label></div>
    ${cible ? `<p>${E(tl)} sur ${E(cible)} : encore ${E(Math.max(0, cible - tl))}.</p>` : '<p class="petit">Donne un montant pour colorier la grille.</p>'}
    <div class="eco-cases" role="img" aria-label="${pleines} cases coloriées sur ${cases}">${Array.from({ length: cases }, (_, i) => `<i class="${i < pleines ? 'pleine' : ''}"></i>`).join('')}</div>
  </section>
  <section class="eco-carte"><h3>Jours sans dépense</h3>
    <p class="eco-serie"><b>${n}</b> ${n > 1 ? 'jours d’affilée' : 'jour'}</p>
    <div class="eco-cal" aria-label="Ce mois : jours avec et sans dépense">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((j) => `<span class="tete">${j}</span>`).join('')}${'<span></span>'.repeat(cal.premier)}${Array.from({ length: cal.n }, (_, i) => { const v = cal.par[i + 1]; const futur = i + 1 > new Date().getDate() || !d.mouvements.length; return `<span class="${futur ? 'futur' : v < 0 ? 'depense' : 'sage'}">${i + 1}</span>`; }).join('')}</div>${d.mouvements.length ? '' : '<p class="petit">Le calendrier se colore dès ton premier ticket.</p>'}<p class="petit"><a href="#/agenda/?seul=economie">Fixes, papiers et projets dans le calendrier</a></p>
  </section>
  <section class="eco-carte"><h3>Mes tampons</h3><ul class="eco-tampons">${tampons(d).map(([nom, ok]) => `<li class="${ok ? 'gagne' : ''}"><span>${esc(nom)}</span></li>`).join('')}</ul></section>
  <figure class="eco-fable"><img src="${IMG('cigale-fourmi')}" alt="La cigale et la fourmi, gravure de Grandville" loading="lazy">
    <figcaption><q>La cigale, ayant chanté tout l’été, se trouva fort dépourvue quand la bise fut venue.</q><small>La Fontaine, gravure de Grandville</small></figcaption></figure>`;
}

/* ---------- Projets ---------- */
function liste(d, nom, { prix = true, groupe = false } = {}) {
  const l = b.liste(d, nom);
  const tot = l.reduce((a, x) => a + (x.cts || 0), 0), fait = l.filter((x) => x.fait), reste = l.filter((x) => !x.fait).reduce((a, x) => a + (x.cts || 0), 0);
  return `<ul class="eco-coches">${l.map((x) => `<li class="${x.fait ? 'fait' : ''}"><label class="eco-coche">${champ(x.id, 'fait', x.fait, 'bool', `aria-label="${esc(x.titre)} : c’est fait"`)}</label>
    <span class="eco-c-nom">${champ(x.id, 'titre', x.titre, 'txt', 'aria-label="Article" maxlength="60"')}${groupe && x.groupe ? `<small>${esc(x.groupe)}</small>` : ''}</span>
    ${nom === 'bts' ? `<select data-maj="${x.id}" data-champ="priorite" data-t="txt" aria-label="Priorité" class="eco-prio p-${x.priorite}"><option value="urgent"${x.priorite === 'urgent' ? ' selected' : ''}>urgent</option><option value="moyenne"${x.priorite === 'moyenne' ? ' selected' : ''}>moyen</option><option value="basse"${x.priorite === 'basse' ? ' selected' : ''}>plus tard</option></select>` : ''}
    ${prix ? `<label class="eco-c-prix">${champ(x.id, 'cts', x.cts, 'cts', `aria-label="Prix de ${esc(x.titre)}"`)} €</label>` : ''}
    <button type="button" class="eco-mini jeter" data-jeter="${x.id}" aria-label="Jeter ${esc(x.titre)}">×</button></li>`).join('')}</ul>
    <p class="eco-total-l"><button type="button" class="eco-mini" data-ligne="${nom}">+ ajouter</button><span>${fait.length}/${l.length} · reste ${E(reste)} sur ${E(tot)}</span></p>`;
}
function vueProjets(d) {
  const cn = b.carnetResume();
  const pr = b.liste(d, 'projets');
  return `${frise('frise-b1')}
  <details class="eco-poste" open><summary><img src="${IMG('lievre-harpe')}" alt="" aria-hidden="true"><span>Matériel BTS</span></summary>${liste(d, 'bts')}
    <p><a href="malles/cours/index.html">Ouvrir les cours</a></p></details>
  <details class="eco-poste"><summary><img src="${IMG('phalene')}" alt="" aria-hidden="true"><span>Installation</span></summary>${liste(d, 'installation', { groupe: true })}</details>
  <details class="eco-poste" open><summary><img src="${IMG('oeil')}" alt="" aria-hidden="true"><span>Projets audiovisuels</span></summary>
    ${pr.length ? `<ul class="eco-projets">${pr.map((p) => {
      const dep = d.mouvements.filter((m) => m.projet === p.id && m.sens === 'depense').reduce((a, m) => a + m.cts, 0);
      return `<li><p>${champ(p.id, 'titre', p.titre, 'txt', 'aria-label="Nom du projet" maxlength="60"')}</p>
        <div class="eco-grille2"><label>Date ${champ(p.id, 'date', p.date, 'date')}</label><label>Budget ${champ(p.id, 'cts', p.cts, 'cts')} €</label><label>Recettes ${champ(p.id, 'recettes', p.recettes, 'cts')} €</label><label>Équipe ${champ(p.id, 'equipe', p.equipe, 'num')}</label></div>
        <p>Dépensé : ${E(dep)}${p.cts ? ` sur ${E(p.cts)}` : ''}. Bilan : <b class="${(p.recettes || 0) - dep < 0 ? 'negatif' : ''}">${E((p.recettes || 0) - dep)}</b>
        <button type="button" class="eco-mini jeter" data-jeter="${p.id}">jeter</button></p></li>`;
    }).join('')}</ul>` : '<p class="petit">Un court-métrage, un clip ? Ajoute-le, puis choisis-le sur tes tickets « Projets AV ».</p>'}
    <button type="button" class="eco-mini" data-ligne="projets">+ un projet</button></details>
  <details class="eco-poste"><summary><img src="${IMG('baies')}" alt="" aria-hidden="true"><span>Envies du Carnet</span><b>${cn ? cn.envies.length : 0}</b></summary>
    ${cn?.envies.length ? `<ul class="eco-liste">${cn.envies.slice(0, 30).map((e) => `<li><span>${esc(e.nom)}</span><b>${e.cts ? E(e.cts) : ''}</b></li>`).join('')}</ul><p>Total : ${E(cn.envies.reduce((a, e) => a + e.cts, 0))}</p>` : '<p class="petit">Aucune envie dans le Carnet.</p>'}
    <a class="btn-sobre btn-petit" href="#/achats">Ouvrir Achats et courses</a></details>`;
}

/* ---------- Papiers ---------- */
const STATUTS = [['a-faire', 'À faire'], ['en-cours', 'En cours'], ['fait', 'Fait'], ['bloque', 'Bloqué']];
function vuePapiers(d) {
  const l = b.liste(d, 'admin');
  return `<section class="eco-carte eco-papiers"><img class="eco-coin" src="${IMG('lion')}" alt="" aria-hidden="true"><h3>Démarches</h3>
    <ul>${l.map((x) => `<li class="st-${x.statut}"><p>${champ(x.id, 'titre', x.titre, 'txt', 'aria-label="Démarche" maxlength="80"')}</p>
      <div class="eco-p-ligne"><select data-maj="${x.id}" data-champ="statut" data-t="txt" aria-label="Où j’en suis">${STATUTS.map(([v, n]) => `<option value="${v}"${x.statut === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <label>avant le ${champ(x.id, 'echeance', x.echeance, 'date', 'aria-label="Échéance"')}</label></div>
      ${champ(x.id, 'note', x.note, 'txt', 'placeholder="note, numéro de dossier…" aria-label="Note" maxlength="140"')}
      <p class="eco-p-btns"><button type="button" class="eco-mini" data-agenda="${x.id}">au calendrier</button><button type="button" class="eco-mini" data-prio="${x.id}">dans mes priorités</button><button type="button" class="eco-mini jeter" data-jeter="${x.id}">jeter</button></p></li>`).join('')}</ul>
    <button type="button" class="eco-mini" data-ligne="admin">+ une démarche</button></section>`;
}

/* ---------- Outils ---------- */
function vueOutils(d) {
  const r = d.reglages, s = r.simu || {}, p = b.prevu(d);
  const v = (k, def) => (s[k] != null ? s[k] : def);
  const fx = (c) => d.fixes.filter((x) => x.actif && x.categorie === c).reduce((a, x) => a + x.cts, 0);
  const bud = r.budgets || {};
  const rev = [['bourse', 'Bourse', fx('bourse')], ['apl', 'APL', fx('apl')], ['autres', 'Autres revenus', p.entrees - fx('bourse') - fx('apl')]];
  const dep = [['loyer', 'Loyer et charges', fx('logement')], ['courses', 'Courses', bud.courses || 0], ['crous', 'Resto CROUS', bud.crous || 0], ['transport', 'Transport', fx('transports') || bud.transports || 0],
    ['laverie', 'Laverie', bud.laverie || 0], ['hygiene', 'Hygiène', bud.hygiene || 0], ['sante', 'Santé', fx('sante') || bud.sante || 0], ['abos', 'Abonnements', fx('abonnements') || bud.abonnements || 0], ['loisirs', 'Loisirs', bud.loisirs || 0], ['autres-dep', 'Autres', bud.autre || 0]];
  const R = rev.reduce((a, [k, , def]) => a + v(k, def), 0), D = dep.reduce((a, [k, , def]) => a + v(k, def), 0);
  const c = r.conversions;
  return `<section class="eco-carte" id="budgets"><h3>Mon solde de départ</h3>
    <div class="eco-grille2"><label>Sur le compte ${reg('depart', r.depart)} €</label><label>Depuis le ${reg('departDate', r.departDate, 'date')}</label></div>
    <p class="petit">Mets ce que tu as aujourd’hui : les tickets d’avant cette date ne changent plus le solde.</p></section>
  <section class="eco-carte"><h3>Mes budgets du mois</h3>
    <ul class="eco-reg-budgets">${b.CATS.map((c2) => `<li>${marque(c2.id)}<span>${esc(c2.nom)}</span><label>${reg(`budgets.${c2.id}`, bud[c2.id], 'cts', `aria-label="Budget ${esc(c2.nom)}"`)} €</label></li>`).join('')}</ul>
    <p>Total : ${E(b.budgetTotal(d))} par mois.</p></section>
  <section class="eco-carte eco-simu"><img class="eco-coin" src="${IMG('phalene')}" alt="" aria-hidden="true"><h3>Simulateur</h3>
    <p class="petit">Rempli avec tes fixes et tes budgets. Change un chiffre pour voir.</p>
    <div class="eco-simu-cols"><div><h4>Ce qui rentre</h4>${rev.map(([k, n, def]) => `<label>${n} ${reg(`simu.${k}`, v(k, def))} €</label>`).join('')}</div>
      <div><h4>Ce qui part</h4>${dep.map(([k, n, def]) => `<label>${n} ${reg(`simu.${k}`, v(k, def))} €</label>`).join('')}</div></div>
    <dl class="eco-simu-res"><div><dt>Reste à vivre par mois</dt><dd class="${R - D < 0 ? 'negatif' : ''}">${E(R - D)}</dd></div><div><dt>Sur l’année scolaire</dt><dd>${E((R - D) * 10)}</dd></div><div><dt>Si tu en gardes la moitié, en deux ans</dt><dd>${E(Math.max(0, R - D) / 2 * 24)}</dd></div></dl>
    <button type="button" class="eco-mini" data-simu-zero>Revenir à mes chiffres</button></section>
  <section class="eco-carte eco-combien"><h3>Ça fait combien de… ?</h3>
    <label class="eco-combien-in">Un prix ${champ('combien', 'x', '', 'cts', 'data-combien aria-label="Un prix en euros"')} €</label>
    <p data-combien-res class="eco-combien-res">Écris un prix pour le traduire en repas CROUS, en cafés ou en heures de job.</p>
    <details><summary>Mes repères</summary><div class="eco-grille2"><label>Une heure de job ${reg('conversions.heure', c.heure)} €</label><label>Un café ${reg('conversions.cafe', c.cafe)} €</label><label>Un ticket ${reg('conversions.ticket', c.ticket)} €</label></div></details></section>
  <section class="eco-carte eco-savoir"><h3>Bon à savoir</h3>
    <p class="petit">Notes reprises de ton classeur (vérifiées le 14/07/2026). Les montants changent : revérifie sur les sites officiels.</p>
    <ul><li>Bourse sur critères sociaux : de 145,40 € à 633,50 € par mois selon l’échelon, versée de septembre à juin.</li>
      <li>APL en résidence CROUS : souvent entre 100 € et 250 € par mois. Demande sur caf.fr dès l’entrée dans le logement.</li>
      <li>CVEC : les BTS préparés en lycée en sont exonérés.</li>
      <li>Repas CROUS à 1 € pour tous les étudiants depuis le 4 mai 2026.</li>
      <li>Passe Imagine R : 401,30 € par an, payable en 9 fois (environ 43,70 €).</li>
      <li>Carte Avantage Jeune SNCF : 49 € par an, −30 % sur les trains.</li>
      <li>En stage ou en alternance, l’employeur rembourse la moitié du passe transport.</li></ul></section>
  <section class="eco-carte"><h3>Cet appareil</h3>
    <label class="eco-ligne-coche"><input type="checkbox" data-pref="masque"${b.prefs().masque ? ' checked' : ''}> <span>Flouter les montants (en public)</span></label>
    <label class="eco-ligne-coche"><input type="checkbox" data-pref="affiche"${b.prefs().cache ? '' : ' checked'}> <span>Afficher l’étiquette « ma bourse » sur les autres pages</span></label>
    <p><button type="button" class="btn-sobre btn-petit" data-csv>Exporter le journal en CSV</button></p></section>`;
}

/* ---------- Notes (la feuille de blocs de la page, comme avant) ---------- */
async function monterNotes(vue, toast) {
  const n = arbre.noeud(b.NOEUD);
  const z = $('[data-eco-notes]', vue);
  if (!n || !z) return;
  const blocs = await import('./blocs.js');
  await blocs.monter(z, n, { toast });
}

/* ---------- Rendu et gestes ---------- */
export async function rendreEconomie(vue, { pied, toast, onglet = 'mois' }) {
  if (onglet === 'saisie') { history.replaceState(null, '', '#/economie'); onglet = 'mois'; setTimeout(() => ouvrirSaisie({ toast, fin: dessiner }), 200); }
  if (!ONGLETS.some(([id]) => id === onglet)) onglet = 'mois';
  const { couleur, encre } = arbre.noeud(b.NOEUD) ? arbre.couleurs(b.NOEUD) : { couleur: '#2b4669', encre: '#eef3fb' };
  let premier = true;
  async function dessiner() {
    const d = await b.charger();
    const k = document.activeElement?.dataset?.k, y = window.scrollY;
    const corps = { mois: vueMois, journal: vueJournal, fixes: vueFixes, postes: vuePostes, tirelire: vueTirelire, projets: vueProjets, papiers: vuePapiers, outils: vueOutils, notes: () => '<div class="bl-support" data-eco-notes></div>' }[onglet](d);
    vue.innerHTML = `<section class="eco-page" style="--c:${couleur};--e:${encre}" aria-labelledby="mm-titre">
      ${billet(d)}${intercalaires(onglet)}
      <div class="eco-feuille o-${onglet}">${corps}</div>
    </section>${pied}`;
    appliquerMasque();
    if (onglet === 'notes') await monterNotes(vue, toast);
    if (k) { const el = vue.querySelector(`[data-k="${CSS.escape(k)}"]`); if (el) { el.focus({ preventScroll: true }); } window.scrollTo(0, y); }
    // « Régler mes budgets » : on descend jusqu'aux réglages une seule fois, après le retour en haut de page du routeur
    if (premier && location.hash.endsWith('#budgets')) setTimeout(() => $('#budgets', vue)?.scrollIntoView({ block: 'start' }), 0);
    premier = false;
  }
  window.removeEventListener('mm:economie-redessiner', redessiner);
  redessiner = () => { if ($('.eco-page', vue)) dessiner(); };
  await dessiner();

  vue.onclick = async (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    const ds = t.dataset;
    // Les intercalaires remplacent l'étape courante : le retour du téléphone ne repasse pas par chaque onglet (lot G, P3.3)
    if (t.classList.contains('eco-onglet') && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); if (location.hash !== t.getAttribute('href')) location.replace(t.getAttribute('href')); return; }
    if ('noter' in ds) return ouvrirSaisie({ toast, fin: dessiner });
    if ('oeil' in ds) { b.ecrirePrefs({ masque: !b.prefs().masque }); return dessiner(); }
    if (ds.mois) { etat.mois = b.decalerMois(etat.mois, Number(ds.mois)); return dessiner(); }
    if ('filtre' in ds) { etat.filtre = ds.filtre; return dessiner(); }
    if (ds.ouvrir) { const d = await b.charger(); const m = d.mouvements.find((x) => x.id === ds.ouvrir); if (m) ouvrirSaisie({ toast, m, fin: dessiner }); return; }
    if (ds.passer) {
      const d = await b.charger(); const f = d.fixes.find((x) => x.id === ds.passer); if (!f) return;
      const auj = new Date(); const jour = b.jourISO(new Date(auj.getFullYear(), auj.getMonth(), Math.min(f.jour || 1, auj.getDate())));
      await b.ajouter('mouvement', { sens: f.sens, categorie: f.categorie, titre: f.titre, cts: f.cts, date: jour, source: `fixe:${f.id}:${b.moisISO()}` });
      toast(`${f.titre} : c’est noté`); return dessiner();
    }
    if (ds.jeter) {
      if (!ds.sur) { ds.sur = '1'; const avant = t.textContent; t.textContent = 'sûr ?'; setTimeout(() => { if (t.isConnected) { delete t.dataset.sur; t.textContent = avant; } }, 3000); return; }
      await b.jeter(ds.jeter); toast('Jeté'); return dessiner();
    }
    if (ds.ligne) {
      const n = ds.ligne;
      const base = { comparateur: { titre: 'Nouvel article', prix: {} }, admin: { titre: 'Nouvelle démarche', statut: 'a-faire', echeance: '', note: '' }, projets: { titre: 'Nouveau projet', date: '', cts: 0, recettes: 0 } }[n] || { titre: 'Nouvel article', cts: 0, fait: false, priorite: 'moyenne' };
      const el = await b.ajouter('ligne', { liste: n, ordre: Date.now(), ...base });
      await dessiner();
      const i = vue.querySelector(`[data-k="${CSS.escape(`${el.id}:titre`)}"]`); i?.focus(); i?.select(); return;
    }
    if ('repas' in ds) {
      const d = await b.charger();
      await b.ajouter('mouvement', { sens: 'depense', categorie: 'crous', titre: 'Repas CROUS', cts: d.reglages.crous.prix || 100, nb: 1, date: b.jourISO() });
      navigator.vibrate?.(10); toast('Bon appétit'); return dessiner();
    }
    if ('machine' in ds) {
      const d = await b.charger(); const L = d.reglages.laverie;
      const cts = (L.lavage || 0) + (L.sechage || 0);
      if (!cts) { toast('Indique d’abord le prix du lavage'); return; }
      await b.ajouter('mouvement', { sens: 'depense', categorie: 'laverie', titre: 'Machine à la laverie', cts, date: b.jourISO() });
      toast('Machine notée'); return dessiner();
    }
    if (ds.recu) {
      const d = await b.charger(); const m = d.mouvements.find((x) => x.id === ds.recu); if (!m) return;
      await b.modifier(m.id, { rembourseRecu: true });
      await b.ajouter('mouvement', { sens: 'entree', categorie: 'remboursement', titre: `Remboursement : ${m.titre}`, cts: m.cts, date: b.jourISO() });
      toast('Remboursement noté'); return dessiner();
    }
    if ('importer' in ds) {
      const d = await b.charger(); const l = b.carnetAImporter(d);
      await b.ajouterLot(l); toast(`${pluriel(l.length, 'achat')} du Carnet ajouté${l.length > 1 ? 's' : ''}`); return dessiner();
    }
    if (ds.agenda) {
      const d = await b.charger(); const x = [...d.fixes, ...d.lignes].find((y) => y.id === ds.agenda); if (!x) return;
      let date = x.echeance;
      if (!date) {
        // le jour du fixe, ramené au dernier jour du mois s'il n'existe pas (un 31 en novembre → le 30)
        const auj = new Date(), le = (a, m) => new Date(a, m, Math.min(x.jour || auj.getDate(), new Date(a, m + 1, 0).getDate()));
        let j = le(auj.getFullYear(), auj.getMonth());
        if (j < new Date(auj.getFullYear(), auj.getMonth(), auj.getDate())) j = le(auj.getFullYear(), auj.getMonth() + 1);
        date = b.jourISO(j);
      }
      await store.ajouter({ malle: 'agenda', type: 'evenement', titre: x.cts ? `${x.titre} (${b.euros(x.cts)})` : x.titre, heure: '', date });
      toast(`Au calendrier le ${date.split('-').reverse().join('/')}`); return;
    }
    if (ds.prio) {
      const d = await b.charger(); const x = d.lignes.find((y) => y.id === ds.prio); if (!x) return;
      const l = (await store.lireMeta('accueil.priorites').catch(() => null)) || [];
      l.push({ id: store.nouvelId(), texte: x.titre, fait: false });
      await store.ecrireMeta('accueil.priorites', l); toast('Ajouté à tes priorités'); return;
    }
    if ('secouer' in ds) {
      const c = $('[data-cochon]', vue); c?.classList.remove('secoue'); void c?.offsetWidth; c?.classList.add('secoue');
      navigator.vibrate?.([30, 40, 30, 40, 30]);
      const d = await b.charger(); const n = b.tirelire(d, d.tirelires[0]?.id);
      toast(n > 0 ? `Ça tinte : ${b.euros(n)} dedans` : 'Rien ne tinte. Glisse une pièce.'); return;
    }
    if ('casser' in ds) {
      const d = await b.charger(); const t0 = d.tirelires[0]; const n = b.tirelire(d, t0?.id);
      if (n <= 0) { toast('La tirelire est vide.'); return; }
      if (!ds.sur) { ds.sur = '1'; t.textContent = `Sûr ? ${b.euros(n)} reviennent sur le compte`; setTimeout(() => { if (t.isConnected) { delete t.dataset.sur; t.textContent = 'Casser la tirelire'; } }, 3500); return; }
      await b.ajouter('mouvement', { sens: 'entree', categorie: 'epargne', titre: `Tirelire cassée (${t0.titre})`, cts: n, date: b.jourISO(), tirelire: t0.id });
      toast('Crac ! L’argent est revenu sur le compte'); return dessiner();
    }
    if ('simuZero' in ds) { await b.reglages({ simu: {} }); return dessiner(); }
    if ('csv' in ds) return exporterCsv();
  };
  vue.onchange = async (e) => {
    const el = e.target;
    if (el.dataset.pref) {
      if (el.dataset.pref === 'masque') b.ecrirePrefs({ masque: el.checked }); else b.ecrirePrefs({ cache: !el.checked });
      return dessiner();
    }
    if (el.matches('[data-combien]')) return;
    const id = el.dataset.maj; if (!id) return;
    const v = valeur(el); if (v === null) { el.classList.add('faux'); return; }
    const ch = el.dataset.champ;
    if (id === 'eco-reglages') { const d = await b.charger(); const k = ch.split('.')[0]; await b.reglages({ [k]: poser({ [k]: d.reglages[k] }, ch, v)[k] }); }
    else if (ch.includes('.')) { const d = await b.charger(); const x = [...d.lignes, ...d.fixes].find((y) => y.id === id); const k = ch.split('.')[0]; await b.modifier(id, { [k]: poser({ [k]: x?.[k] }, ch, v)[k] }); }
    else await b.modifier(id, { [ch]: v });
    await dessiner();
  };
  vue.oninput = async (e) => {
    if (e.target.matches('[data-cherche]')) {
      etat.cherche = e.target.value; clearTimeout(vue._eco); vue._eco = setTimeout(dessiner, 250); return;
    }
    if (e.target.matches('[data-combien]')) {
      const d = await b.charger(); const c = d.reglages.conversions, x = b.lireMontant(e.target.value);
      const out = $('[data-combien-res]', vue); if (!out) return;
      if (!x || Number.isNaN(x)) { out.textContent = 'Écris un prix pour le traduire en repas CROUS, en cafés ou en heures de job.'; return; }
      const n = (u) => (u ? (x / u).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : null);
      out.innerHTML = [[n(d.reglages.crous.prix), 'repas CROUS'], [n(c.cafe), 'cafés'], [n(c.ticket), 'tickets de métro'], [n(c.heure), 'heures de job']].filter(([v]) => v).map(([v, m]) => `<span><b>${v}</b> ${m}</span>`).join('');
    }
  };
  vue.onsubmit = async (e) => {
    const f = e.target; e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    if ('ajoutFixe' in f.dataset) {
      const cts = b.lireMontant(v.cts) || 0;
      await b.ajouter('fixe', { titre: v.titre.trim(), cts, sens: v.sens, categorie: v.sens === 'entree' && b.CATS.some((c) => c.id === v.categorie) ? 'autre-entree' : v.categorie, jour: new Date().getDate(), actif: true });
      toast('Fixe ajouté'); return dessiner();
    }
    if ('glisser' in f.dataset) {
      const cts = b.lireMontant(v.cts); const sens = e.submitter?.value || 'depense';
      if (!cts || Number.isNaN(cts)) { toast('Écris un montant'); return; }
      const d = await b.charger(); const t0 = d.tirelires[0];
      if (sens === 'entree' && cts > b.tirelire(d, t0.id)) { toast('Il n’y a pas autant dedans'); return; }
      await b.ajouter('mouvement', { sens, categorie: 'epargne', titre: sens === 'depense' ? `Dans ${t0.titre}` : `Repris de ${t0.titre}`, cts, date: b.jourISO(), tirelire: t0.id });
      navigator.vibrate?.(15);
      await dessiner();
      if (sens === 'depense') $('[data-cochon]', vue)?.classList.add('tinte');
      toast(sens === 'depense' ? `${b.euros(cts)} glissés dans la tirelire` : `${b.euros(cts)} repris`);
    }
  };
}
let redessiner = () => {};

async function exporterCsv() {
  const d = await b.charger();
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const lignes = [['Date', 'Sens', 'Catégorie', 'Précision', 'Description', 'Enseigne', 'Montant'].join(';'),
    ...d.mouvements.slice().reverse().map((m) => [m.date, m.sens === 'entree' ? 'Rentrée' : 'Dépense', b.cat(m.categorie).nom, m.sous, m.titre, m.enseigne, ((m.sens === 'entree' ? 1 : -1) * m.cts / 100).toFixed(2).replace('.', ',')].map(q).join(';'))];
  const blob = new Blob([`﻿${lignes.join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Mon budget ${b.jourISO()}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
