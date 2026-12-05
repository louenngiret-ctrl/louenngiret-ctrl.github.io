// Le calendrier commun (#/agenda[/AAAA-MM], lot E de l'audit) : une seule vue du temps pour tout My memories.
// Les sources : le quotidien, lu ici (rendez-vous, anniversaires), puis chaque espace du registre (noyau/espaces.js) qui
// déclare agenda(debut, fin) : Journal (pages, humeurs), Passions (œuvres finies, sorties prévues, souvenirs, bucket
// list), Économie (fixes à leur jour, papiers à rendre, projets, trajets, nombre de dépenses, jamais de montant).
// Chaque source est un filtre qu'on allume ou éteint (gardé sur l'appareil : localStorage « grenier.agenda »).
// Les calendriers du Journal, de Passions et de l'Économie gardent leur décor et renvoient ici, filtre déjà posé.
import * as store from './store.js';
import * as arbre from './arbre.js';
import { ESPACES } from './espaces.js';
import { esc, $ } from './commun.js';

const deux = (n) => String(n).padStart(2, '0');
const jourISO = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const dateDe = (iso) => { const [a, m, j] = String(iso).split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const coupe = (t, n = 70) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const lienNoeud = (id, repli) => { const n = arbre.noeud(id); return n && !n.corbeille ? arbre.lienDe(n) : repli; };

// Une teinte par source, prise dans la palette du Grenier (encre rouge, vert mousse, bleu nuit, laiton)
const TEINTES = { quotidien: '#a3271c', journal: '#5b3a24', passions: '#2f5a44', economie: '#8c6a1f' };
const NOMS = { quotidien: 'Rendez-vous' };
const CLE = 'grenier.agenda';
const lireFiltres = () => { try { return { ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) { return {}; } };
const ecrireFiltres = (f) => { try { localStorage.setItem(CLE, JSON.stringify(f)); } catch (e) { /* plein */ } };

/** Le quotidien : rendez-vous de l'agenda et anniversaires de la page Social (chaque année). */
async function quotidien(debut, fin) {
  const [rdv, social] = await Promise.all([store.parMalle('agenda').catch(() => []), store.parMalle('personnel/social').catch(() => [])]);
  const dans = (d) => d && d >= debut && d <= fin;
  const lr = lienNoeud('organisation/rendez-vous', '#/');
  const res = rdv.filter((e) => e.type === 'evenement' && dans(e.date)).map((e) => ({ date: e.date, heure: e.heure || '', titre: e.titre, quoi: e.lieu ? `rendez-vous, ${e.lieu}` : 'rendez-vous', lien: lr, id: e.id }));
  const ls = lienNoeud('personnel/social', '#/');
  social.filter((p) => p.genre === 'personne' && /\d{2}-\d{2}$/.test(p.anniversaire || '')).forEach((p) => {
    for (let a = Number(debut.slice(0, 4)); a <= Number(fin.slice(0, 4)); a++) {
      const date = `${a}-${p.anniversaire.slice(-5)}`;
      if (dans(date)) res.push({ date, titre: p.titre, quoi: 'anniversaire', lien: ls });
    }
  });
  return res;
}

/** Toutes les sources entre deux dates : [{ id, nom, evts: [{ date, heure, titre, quoi, lien }] }]. Une source en panne est ignorée. */
export async function sources(debut, fin) {
  const liste = [{ id: 'quotidien', nom: NOMS.quotidien, lire: () => quotidien(debut, fin) },
    ...ESPACES.filter((e) => e.agenda).map((e) => ({ id: e.id, nom: e.nom, lire: () => e.agenda(debut, fin) }))];
  const r = await Promise.all(liste.map((s) => s.lire().then((evts) => ({ id: s.id, nom: s.nom, evts }), () => null)));
  return r.filter(Boolean);
}

// Les styles du calendrier se chargent à la première visite (premier pas vers le lot F : styles chargés par espace)
function styles() {
  if (document.querySelector('link[data-agenda]')) return Promise.resolve();
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'noyau/agenda.css'; l.dataset.agenda = '1';
  return new Promise((ok) => { l.onload = l.onerror = ok; document.head.append(l); });
}

let etat = { mois: '', choisi: '' };
export async function rendreAgenda(vue, { pied, toast }, chemin = '') {
  const [m0, requete = ''] = String(chemin || '').split('?');
  const auj = jourISO();
  const mois = /^\d{4}-\d{2}$/.test(m0) ? m0 : auj.slice(0, 7);
  // ?seul=journal : venu d'un calendrier d'espace, on n'allume que lui (sans toucher aux filtres gardés)
  const seul = new URLSearchParams(requete).get('seul');
  if (etat.mois !== mois) etat = { mois, choisi: mois === auj.slice(0, 7) ? auj : `${mois}-01` };
  const premier = dateDe(`${mois}-01`), nb = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate();
  const debut = `${mois}-01`, fin = `${mois}-${deux(nb)}`;
  // pour « Bientôt » : les 30 jours qui suivent aujourd'hui, même au-delà du mois montré
  const finBientot = jourISO(new Date(Date.now() + 30 * 864e5));
  const [srcs, proches] = await Promise.all([sources(debut, fin), sources(auj, finBientot), styles()]);
  const gardes = lireFiltres();
  const allume = (id) => (seul ? id === seul : gardes[id] !== false);
  const decale = (k) => { const d = new Date(premier.getFullYear(), premier.getMonth() + k, 1); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}`; };

  const dessiner = () => {
    const actifs = srcs.filter((s) => allume(s.id));
    const parJour = new Map();
    actifs.forEach((s) => s.evts.forEach((e) => { if (!parJour.has(e.date)) parJour.set(e.date, []); parJour.get(e.date).push({ ...e, src: s.id }); }));
    const dec = (premier.getDay() + 6) % 7;
    let cases = '';
    for (let i = 0; i < dec; i++) cases += '<span class="ag-c vide" aria-hidden="true"></span>';
    for (let j = 1; j <= nb; j++) {
      const iso = `${mois}-${deux(j)}`, l = parJour.get(iso) || [];
      const pastilles = [...new Set(l.map((e) => e.src))];
      cases += `<button type="button" class="ag-c${iso === auj ? ' auj' : ''}" data-jour="${iso}" aria-pressed="${iso === etat.choisi}" aria-label="${j} ${MOIS[premier.getMonth()]}${l.length ? `, ${l.length} chose${l.length > 1 ? 's' : ''}` : ''}"><span class="ag-n">${j}</span>${pastilles.length ? `<span class="ag-p">${pastilles.map((s) => `<i style="--t:${TEINTES[s] || '#5d4a3b'}"></i>`).join('')}</span>` : ''}</button>`;
    }
    const duJour = (parJour.get(etat.choisi) || []).sort((a, b) => (a.heure || '99').localeCompare(b.heure || '99'));
    const bientot = proches.filter((s) => allume(s.id)).flatMap((s) => s.evts.filter((e) => e.date > auj && s.id !== 'journal' && e.quoi !== 'dépenses').map((e) => ({ ...e, src: s.id })))
      .sort((a, b) => (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || ''))).slice(0, 8);
    const ligne = (e, avecDate) => `<li style="--t:${TEINTES[e.src] || '#5d4a3b'}"><a href="${esc(e.lien || '#/agenda')}"><small>${avecDate ? `${esc(COURT.format(dateDe(e.date)))}${e.heure ? `, ${esc(e.heure)}` : ''} · ` : e.heure ? `${esc(e.heure)} · ` : ''}${esc(e.quoi)}</small><span>${esc(coupe(e.titre))}</span></a></li>`;
    $('[data-ag-corps]', vue).innerHTML = `
      <div class="ag-filtres" role="group" aria-label="Ce que montre le calendrier">${srcs.map((s) => `<button type="button" class="ag-filtre" data-filtre="${esc(s.id)}" aria-pressed="${allume(s.id)}" style="--t:${TEINTES[s.id] || '#5d4a3b'}"><i aria-hidden="true"></i>${esc(s.nom)}<small>${s.evts.length}</small></button>`).join('')}</div>
      ${seul ? `<p class="ag-seul">Seulement ${esc(srcs.find((s) => s.id === seul)?.nom || seul)}. <a href="#/agenda/${mois}">Tout montrer</a></p>` : ''}
      <div class="ag-feuille">
        <header class="ag-tete">
          <a class="ag-fl" href="#/agenda/${decale(-1)}${seul ? `?seul=${seul}` : ''}" aria-label="Mois précédent">‹</a>
          <h2>${cap(MOIS[premier.getMonth()])} ${premier.getFullYear()}</h2>
          <a class="ag-fl" href="#/agenda/${decale(1)}${seul ? `?seul=${seul}` : ''}" aria-label="Mois suivant">›</a>
        </header>
        ${mois !== auj.slice(0, 7) ? `<p class="ag-retour"><a href="#/agenda/${seul ? `?seul=${seul}` : ''}">Revenir à aujourd’hui</a></p>` : ''}
        <div class="ag-grille"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>${cases}</div>
      </div>
      <section class="ag-jour" aria-labelledby="ag-jour-t" aria-live="polite">
        <h3 id="ag-jour-t">${esc(cap(LONG.format(dateDe(etat.choisi))))}</h3>
        ${duJour.length ? `<ul class="ag-liste">${duJour.map((e) => ligne(e, false)).join('')}</ul>` : '<p class="ag-vide">Rien ce jour-là.</p>'}
        <form class="ag-ajout" data-ag-rdv><label class="sr" for="ag-t">Rendez-vous</label><input id="ag-t" name="titre" placeholder="Ajouter un rendez-vous ce jour" required autocomplete="off" maxlength="90"><label class="sr" for="ag-h">Heure</label><input id="ag-h" name="heure" type="time"><button class="btn">Noter</button></form>
        <p class="ag-liens"><a href="#/journal/ecrire/${etat.choisi}">Écrire ce jour dans le Journal</a></p>
      </section>
      ${bientot.length ? `<section class="ag-bientot" aria-labelledby="ag-b-t"><h3 id="ag-b-t">Dans les trente prochains jours</h3><ul class="ag-liste">${bientot.map((e) => ligne(e, true)).join('')}</ul></section>` : ''}`;
  };

  const fil = [['Menu', '#/accueil'], ['Tableau de bord', '#/'], ['Calendrier']];
  vue.innerHTML = `<header class="mm-bandeau petit-bandeau entete-outil ag-bandeau">
      <nav class="mm-fil" aria-label="Où tu es"><ol>${fil.map(([n, l]) => `<li>${l ? `<a href="${l}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>
      <h1 id="mm-titre">Calendrier</h1><p>Tout ce qui a une date, au même endroit : rendez-vous, journal, passions, argent.</p></header>
    <section class="ag" aria-labelledby="mm-titre" data-ag-corps></section>${pied}`;
  dessiner();

  vue.onclick = (e) => {
    const f = e.target.closest('[data-filtre]');
    if (f) {
      const id = f.dataset.filtre;
      if (seul) { location.hash = `#/agenda/${mois}`; return; } // on quitte le filtre « seul » pour régler les siens
      const g = lireFiltres(); g[id] = !allume(id); ecrireFiltres(g); Object.assign(gardes, g);
      dessiner(); $(`[data-filtre="${CSS.escape(id)}"]`, vue)?.focus(); return;
    }
    const j = e.target.closest('[data-jour]');
    if (j) { etat.choisi = j.dataset.jour; dessiner(); $(`[data-jour="${etat.choisi}"]`, vue)?.focus(); }
  };
  vue.onsubmit = async (e) => {
    const f = e.target.closest('[data-ag-rdv]');
    if (!f) return;
    e.preventDefault();
    const d = new FormData(f), titre = String(d.get('titre') || '').trim();
    if (!titre) return;
    await store.ajouter({ malle: 'agenda', type: 'evenement', titre, date: etat.choisi, heure: String(d.get('heure') || ''), lieu: '' });
    toast?.('Rendez-vous noté');
    await rendreAgenda(vue, { pied, toast }, chemin);
    $('#ag-t', vue)?.focus();
  };
  vue.onchange = null;
}
