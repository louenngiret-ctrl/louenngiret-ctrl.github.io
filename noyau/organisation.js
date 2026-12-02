// Les outils des pages d'Organisation : To do list, Rendez-vous, Habitudes, Emploi du temps, Objectifs.
// Chaque outil se pose au-dessus de la feuille en blocs de sa page (les notes restent dessous, rien n'est perdu).
// Les données sont de vrais éléments du store « elements », sur l'appareil, et partent dans les archives :
//   To do list      → les blocs « case » de la page (les mêmes que dans la feuille) ; les cases des autres pages sont lues
//   Rendez-vous     → malle « agenda », type « evenement » { titre, date, heure, lieu } : le calendrier du tableau de bord
//   Habitudes       → type « donnee », genre « habitude » { titre, faits: [AAAA-MM-JJ] }
//   Emploi du temps → type « donnee », genre « creneau » { jour: 1 (lundi) à 7, debut, fin, titre, lieu }
//   Objectifs       → type « donnee », genre « objectif » { titre, echeance, etapes: [{ id, texte, fait }] }
import * as store from './store.js';
import * as arbre from './arbre.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const deux = (n) => String(n).padStart(2, '0');
export const jour = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
const decale = (iso, n) => { const d = dateDe(iso); d.setDate(d.getDate() + n); return jour(d); };
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const COURT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const jourSemaine = (d = new Date()) => ((d.getDay() + 6) % 7) + 1; // 1 = lundi
const quand = (iso) => { const a = jour(); return iso === a ? 'aujourd’hui' : iso === decale(a, 1) ? 'demain' : iso === decale(a, -1) ? 'hier' : LONG.format(dateDe(iso)); };
const pluriel = (n, mot, s = 's') => `${n} ${mot}${n > 1 ? s : ''}`;

export const IDS = { afaire: 'organisation/a-faire', rdv: 'organisation/rendez-vous', habitudes: 'organisation/habitudes', edt: 'organisation/emploi-du-temps', objectifs: 'organisation/objectifs' };
/** Le lien vers une page d'outil, si elle existe encore (Louenn peut la déplacer ou la jeter). */
export const lienOutil = (id, secours = '#/') => { const n = arbre.noeud(id); return n && !n.corbeille ? arbre.lienDe(n) : secours; };

const donnees = async (page, genre) => (await store.parIndex('elements', 'malle', page).catch(() => [])).filter((e) => e.type === 'donnee' && e.genre === genre);
const nouvelle = (page, genre, champs) => store.ajouter({ malle: page, type: 'donnee', genre, ...champs });

// Jeter en deux appuis, sans fenêtre du navigateur
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent;
  b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}
function brancher(zone, dessiner, { clic, envoi, change } = {}) {
  zone.addEventListener('click', async (e) => { if (clic) await clic(e); });
  zone.addEventListener('submit', async (e) => { e.preventDefault(); if (envoi) await envoi(e); });
  zone.addEventListener('change', async (e) => { if (change) await change(e); });
  return dessiner();
}

/* ---------- To do list : un post-it au-dessus de la feuille, et les cases restées dans les autres pages ---------- */
export async function afaire(zone, page, { toast, rafraichirNotes }) {
  const dessiner = async () => {
    const tout = await store.tout().catch(() => []);
    const cases = tout.filter((e) => e.bloc === 'case' && String(e.texte || '').trim());
    const ici = cases.filter((e) => e.malle === page.id), reste = ici.filter((e) => !e.coche);
    const ailleurs = cases.filter((e) => e.malle !== page.id && !e.coche && arbre.noeud(e.malle) && !arbre.noeud(e.malle).corbeille);
    zone.innerHTML = `<section class="pm-objet pm-postit" aria-labelledby="pm-t-afaire">
      <h2 id="pm-t-afaire">Ce qui reste</h2>
      <p class="pm-tampon">${reste.length ? pluriel(reste.length, 'chose') + ' à faire' : 'rien en attente'}</p>
      <form class="pm-ajout" data-ajout><label class="sr" for="pm-af">Une chose à faire</label>
        <input id="pm-af" name="t" placeholder="Une chose à faire" autocomplete="off" maxlength="300" required>
        <button class="btn">Ajouter</button></form>
      <p class="pm-note">${ici.length - reste.length ? `${pluriel(ici.length - reste.length, 'case cochée')}. ` : ''}Elle s’ajoute en case à cocher dans la feuille juste en dessous.</p>
      ${ailleurs.length ? `<details class="pm-ailleurs"><summary>${pluriel(ailleurs.length, 'case')} à cocher dans tes autres pages</summary>
        <ul>${ailleurs.slice(0, 40).map((e) => { const p = arbre.pageDe(e.malle); return `<li><label><input type="checkbox" data-cocher="${esc(e.id)}"><span>${esc(e.texte)}</span></label><a href="${esc(p.lien)}">${esc(p.nom)}</a></li>`; }).join('')}</ul></details>` : ''}
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const champ = e.target.elements.t, t = champ.value.trim(); if (!t) return;
      const { attendre, lister } = await import('./blocs.js');
      await attendre();
      const l = await lister(page.id), dernier = l[l.length - 1];
      await store.ajouter({ malle: page.id, type: 'note', bloc: 'case', texte: t, coche: false, ordre: (dernier ? (dernier.ordre ?? dernier.cree ?? 0) : 0) + 1024 });
      await rafraichirNotes?.(); await dessiner(); $('#pm-af', zone)?.focus(); toast?.('Ajouté à la liste');
    },
    change: async (e) => {
      const c = e.target.closest('[data-cocher]'); if (!c) return;
      await store.modifier(c.dataset.cocher, { coche: c.checked });
      toast?.(c.checked ? 'Coché' : 'Décoché');
    },
  });
}

/* ---------- Rendez-vous : le carnet, les mêmes que le calendrier du tableau de bord ---------- */
export const lireRdv = async () => (await store.parMalle('agenda').catch(() => [])).filter((e) => e.type === 'evenement' && e.date)
  .sort((a, b) => (a.date + (a.heure || '99')).localeCompare(b.date + (b.heure || '99')));
export async function rdv(zone, page, { toast }) {
  const dessiner = async (garder = {}) => {
    const l = await lireRdv(), a = jour();
    const avenir = l.filter((e) => e.date >= a), passes = l.filter((e) => e.date < a).reverse();
    const ligne = (e) => `<li class="pm-rdv">
      <span class="pm-heure">${e.heure ? esc(e.heure) : '·'}</span>
      <span class="pm-quoi"><b>${esc(e.titre || 'Rendez-vous')}</b>${e.lieu ? `<small>${esc(e.lieu)}</small>` : ''}</span>
      <button type="button" class="pm-petit-btn" data-jeter="${esc(e.id)}" aria-label="Effacer « ${esc(e.titre)} »">Effacer</button></li>`;
    const parJour = (liste) => { const g = new Map(); liste.forEach((e) => { if (!g.has(e.date)) g.set(e.date, []); g.get(e.date).push(e); }); return [...g.entries()]; };
    zone.innerHTML = `<section class="pm-objet pm-cahier" aria-labelledby="pm-t-rdv">
      <h2 id="pm-t-rdv">À venir</h2>
      ${avenir.length ? parJour(avenir).map(([d, els]) => `<h3 class="pm-jour${d === a ? ' pm-auj' : ''}">${esc(quand(d))}</h3><ul class="pm-liste">${els.map(ligne).join('')}</ul>`).join('')
        : '<p class="pm-vide">Rien de prévu. Ce que tu notes ici s’affiche aussi dans le calendrier du tableau de bord.</p>'}
      ${passes.length ? `<details class="pm-passes"><summary>${pluriel(passes.length, 'rendez-vous passé')}</summary>
        ${parJour(passes.slice(0, 30)).map(([d, els]) => `<h3 class="pm-jour">${esc(quand(d))}</h3><ul class="pm-liste">${els.map(ligne).join('')}</ul>`).join('')}</details>` : ''}
      <h3 class="pm-sous">Noter un rendez-vous</h3>
      <form class="pm-form pm-form-bas" data-ajout>
        <label class="pm-large"><span>Quoi</span><input name="titre" required maxlength="140" autocomplete="off" placeholder="Dentiste, café avec…" value="${esc(garder.titre || '')}"></label>
        <label><span>Jour</span><input name="date" type="date" required value="${esc(garder.date || a)}"></label>
        <label><span>Heure</span><input name="heure" type="time" value="${esc(garder.heure || '')}"></label>
        <label class="pm-large"><span>Où (si tu veux)</span><input name="lieu" maxlength="140" autocomplete="off"></label>
        <button class="btn">Noter</button>
      </form>
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim();
      if (!v('titre') || !v('date')) return;
      await store.ajouter({ malle: 'agenda', type: 'evenement', titre: v('titre'), date: v('date'), heure: v('heure'), lieu: v('lieu') });
      await dessiner(); toast?.(`Noté pour ${quand(v('date'))}`);
    },
    clic: async (e) => {
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Rendez-vous effacé');
    },
  });
}

/* ---------- Habitudes : une carte de pointage, un trou par jour ---------- */
export const serie = (faits, auj = jour()) => { const s = new Set(faits || []); let d = s.has(auj) ? auj : decale(auj, -1), n = 0; while (s.has(d)) { n++; d = decale(d, -1); } return n; };
export const lireHabitudes = () => donnees(IDS.habitudes, 'habitude').then((l) => l.sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree)));
export async function habitudes(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await lireHabitudes(), a = jour();
    const jours = Array.from({ length: 7 }, (_, i) => decale(a, i - 6));
    const faitesAuj = l.filter((h) => (h.faits || []).includes(a)).length;
    zone.innerHTML = `<section class="pm-objet pm-pointage" aria-labelledby="pm-t-hab">
      <h2 id="pm-t-hab">Carte de pointage</h2>
      ${l.length ? `<p class="pm-tampon">${faitesAuj} sur ${l.length} aujourd’hui</p>` : ''}
      ${l.length ? `<div class="pm-grille-hab" role="table" aria-label="Les sept derniers jours">
        <div class="pm-hab-tete" role="row"><span role="columnheader" class="sr">Habitude</span>${jours.map((d) => `<span role="columnheader" class="${d === a ? 'pm-auj' : ''}" title="${esc(LONG.format(dateDe(d)))}">${JOURS[jourSemaine(dateDe(d)) - 1].slice(0, 1).toUpperCase()}<small>${dateDe(d).getDate()}</small></span>`).join('')}</div>
        ${l.map((h) => { const s = new Set(h.faits || []), n = serie(h.faits, a); return `<div class="pm-hab" role="row">
          <span class="pm-hab-nom" role="rowheader"><b>${esc(h.titre)}</b><small>${n > 1 ? `${n} jours d’affilée` : n === 1 ? '1 jour' : 'à reprendre'}</small>
            <button type="button" class="pm-petit-btn" data-jeter="${esc(h.id)}">Retirer</button></span>
          ${jours.map((d) => `<span role="cell"><button type="button" class="pm-trou${s.has(d) ? ' fait' : ''}${d === a ? ' pm-auj' : ''}" data-pointer="${esc(h.id)}" data-jour="${d}" aria-pressed="${s.has(d)}" aria-label="${esc(h.titre)}, ${esc(quand(d))}"></button></span>`).join('')}
        </div>`; }).join('')}
      </div>` : '<p class="pm-vide">Aucune habitude pour l’instant. Ajoute la première : boire de l’eau, marcher, lire dix pages…</p>'}
      <form class="pm-ajout" data-ajout><label class="sr" for="pm-hab">Nouvelle habitude</label>
        <input id="pm-hab" name="t" placeholder="Nouvelle habitude" autocomplete="off" maxlength="80" required>
        <button class="btn">Ajouter</button></form>
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const t = e.target.elements.t.value.trim(); if (!t) return;
      const l = await lireHabitudes();
      await nouvelle(IDS.habitudes, 'habitude', { titre: t, faits: [], ordre: l.length ? Math.max(...l.map((h) => h.ordre ?? 0)) + 1 : 1 });
      await dessiner(); $('#pm-hab', zone)?.focus(); toast?.('Habitude ajoutée');
    },
    clic: async (e) => {
      const p = e.target.closest('[data-pointer]');
      if (p) {
        const h = await store.lire('elements', p.dataset.pointer); if (!h) return;
        const s = new Set(h.faits || []), d = p.dataset.jour;
        if (s.has(d)) s.delete(d); else s.add(d);
        await store.modifier(h.id, { faits: [...s].sort().slice(-400) });
        await dessiner(); $(`[data-pointer="${CSS.escape(h.id)}"][data-jour="${d}"]`, zone)?.focus();
        return;
      }
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Habitude retirée');
    },
  });
}

/* ---------- Emploi du temps : la semaine type, punaisée ---------- */
export const lireCreneaux = () => donnees(IDS.edt, 'creneau').then((l) => l.sort((a, b) => (a.jour - b.jour) || String(a.debut).localeCompare(String(b.debut))));
let jourChoisi = 0;
export async function emploiDuTemps(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await lireCreneaux(), auj = jourSemaine(), maintenant = new Date().toTimeString().slice(0, 5);
    const choisi = jourChoisi || auj;
    zone.innerHTML = `<section class="pm-objet pm-planning" aria-labelledby="pm-t-edt" data-choisi="${choisi}">
      <h2 id="pm-t-edt">Ma semaine type</h2>
      <div class="pm-onglets" role="group" aria-label="Choisir un jour">${JOURS.map((j, i) => `<button type="button" data-voir="${i + 1}" aria-pressed="${choisi === i + 1}" class="${auj === i + 1 ? 'pm-auj' : ''}" aria-label="${j}">${j.slice(0, 3)}</button>`).join('')}</div>
      <div class="pm-semaine">${JOURS.map((j, i) => { const cs = l.filter((c) => c.jour === i + 1); return `<section class="pm-col${auj === i + 1 ? ' pm-auj' : ''}" data-col="${i + 1}" aria-label="${j}">
        <h3>${j}</h3>
        ${cs.length ? `<ul>${cs.map((c) => `<li class="pm-creneau${auj === i + 1 && c.debut <= maintenant && (c.fin || '24:00') > maintenant ? ' pm-maintenant' : ''}">
          <span class="pm-heure">${esc(c.debut)}${c.fin ? `<small>${esc(c.fin)}</small>` : ''}</span>
          <span class="pm-quoi"><b>${esc(c.titre)}</b>${c.lieu ? `<small>${esc(c.lieu)}</small>` : ''}</span>
          <button type="button" class="pm-petit-btn" data-jeter="${esc(c.id)}" aria-label="Retirer « ${esc(c.titre)} », ${j}">Retirer</button></li>`).join('')}</ul>` : '<p class="pm-vide">Libre</p>'}
      </section>`; }).join('')}</div>
      <form class="pm-form" data-ajout>
        <label class="pm-large"><span>Quoi</span><input name="titre" required maxlength="100" autocomplete="off" placeholder="Cours, travail, sport…"></label>
        <label><span>Jour</span><select name="jour">${JOURS.map((j, i) => `<option value="${i + 1}"${choisi === i + 1 ? ' selected' : ''}>${j}</option>`).join('')}</select></label>
        <label><span>De</span><input name="debut" type="time" required value="09:00"></label>
        <label><span>À</span><input name="fin" type="time" value="10:00"></label>
        <label class="pm-large"><span>Où (si tu veux)</span><input name="lieu" maxlength="100" autocomplete="off"></label>
        <button class="btn">Punaiser</button>
      </form>
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim();
      if (!v('titre') || !v('debut')) return;
      const fin = v('fin') && v('fin') > v('debut') ? v('fin') : '';
      jourChoisi = Number(v('jour')) || jourSemaine();
      await nouvelle(IDS.edt, 'creneau', { titre: v('titre'), jour: jourChoisi, debut: v('debut'), fin, lieu: v('lieu') });
      await dessiner(); toast?.(`Ajouté le ${JOURS[jourChoisi - 1]}`);
    },
    clic: async (e) => {
      const o = e.target.closest('[data-voir]');
      if (o) {
        jourChoisi = Number(o.dataset.voir);
        const s = $('.pm-planning', zone); s.dataset.choisi = jourChoisi;
        zone.querySelectorAll('[data-voir]').forEach((x) => x.setAttribute('aria-pressed', String(x === o)));
        const sel = $('select[name="jour"]', zone); if (sel) sel.value = String(jourChoisi);
        return;
      }
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Créneau retiré');
    },
  });
}

/* ---------- Objectifs : une fiche bristol par objectif, ses étapes à cocher ---------- */
export const lireObjectifs = () => donnees(IDS.objectifs, 'objectif').then((l) => l.sort((a, b) => (a.cree || 0) - (b.cree || 0)));
export async function objectifs(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await lireObjectifs(), a = jour();
    zone.innerHTML = `<section class="pm-objectifs" aria-labelledby="pm-t-obj">
      <h2 id="pm-t-obj" class="pm-titre-seul">Ce que je vise</h2>
      ${l.length ? '' : '<p class="pm-vide pm-objet">Aucun objectif pour l’instant. Écris-en un, puis découpe-le en petites étapes.</p>'}
      <div class="pm-fiches">${l.map((o, i) => { const et = o.etapes || [], f = et.filter((x) => x.fait).length; const fini = et.length && f === et.length; return `<article class="pm-fiche${fini ? ' fini' : ''}" style="--r:${[-1.2, 0.8, -0.5, 1.1][i % 4]}deg">
        <h3>${esc(o.titre)}</h3>
        ${fini ? '<p class="pm-tampon">atteint</p>' : ''}
        <p class="pm-meta">${et.length ? `${f} étape${f > 1 ? 's' : ''} sur ${et.length}` : 'pas encore d’étape'}${o.echeance ? `, pour le ${esc(COURT.format(dateDe(o.echeance)))}${o.echeance < a && !fini ? ' (date passée)' : ''}` : ''}</p>
        ${et.length ? `<div class="pm-jauge" role="progressbar" aria-valuemin="0" aria-valuemax="${et.length}" aria-valuenow="${f}" aria-label="Avancée"><span style="width:${Math.round(f / et.length * 100)}%"></span></div>` : ''}
        <ul class="pm-etapes">${et.map((x) => `<li><label><input type="checkbox" data-etape="${esc(o.id)}" value="${esc(x.id)}"${x.fait ? ' checked' : ''}><span>${esc(x.texte)}</span></label></li>`).join('')}</ul>
        <form class="pm-ajout pm-ajout-etape" data-etape-ajout="${esc(o.id)}"><label class="sr" for="pm-et-${esc(o.id)}">Nouvelle étape pour « ${esc(o.titre)} »</label>
          <input id="pm-et-${esc(o.id)}" name="t" placeholder="Une étape" autocomplete="off" maxlength="160" required><button class="btn-sobre">Ajouter</button></form>
        <button type="button" class="pm-petit-btn" data-jeter="${esc(o.id)}">Retirer l’objectif</button>
      </article>`; }).join('')}</div>
      <form class="pm-form pm-objet" data-ajout>
        <label class="pm-large"><span>Nouvel objectif</span><input name="titre" required maxlength="120" autocomplete="off" placeholder="Finir mon court-métrage…"></label>
        <label><span>Pour quand (si tu veux)</span><input name="echeance" type="date"></label>
        <button class="btn">Ajouter</button>
      </form>
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const ea = e.target.closest('[data-etape-ajout]');
      if (ea) {
        const t = ea.elements.t.value.trim(), o = await store.lire('elements', ea.dataset.etapeAjout); if (!t || !o) return;
        await store.modifier(o.id, { etapes: [...(o.etapes || []), { id: store.nouvelId(), texte: t, fait: false }] });
        await dessiner(); $(`#pm-et-${CSS.escape(o.id)}`, zone)?.focus(); return;
      }
      const f = new FormData(e.target), t = String(f.get('titre') || '').trim(); if (!t) return;
      await nouvelle(IDS.objectifs, 'objectif', { titre: t, echeance: String(f.get('echeance') || ''), etapes: [] });
      await dessiner(); toast?.('Objectif ajouté');
    },
    change: async (e) => {
      const c = e.target.closest('[data-etape]'); if (!c) return;
      const o = await store.lire('elements', c.dataset.etape); if (!o) return;
      const etapes = (o.etapes || []).map((x) => (x.id === c.value ? { ...x, fait: c.checked } : x));
      await store.modifier(o.id, { etapes });
      await dessiner(); $(`[data-etape="${CSS.escape(o.id)}"][value="${CSS.escape(c.value)}"]`, zone)?.focus();
      if (etapes.length && etapes.every((x) => x.fait)) toast?.('Objectif atteint !');
    },
    clic: async (e) => {
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b, 'Sûr ? Ses étapes partent aussi')) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Objectif retiré');
    },
  });
}

/** Les outils, par page (id du nœud). */
export const OUTILS = { [IDS.afaire]: afaire, [IDS.rdv]: rdv, [IDS.habitudes]: habitudes, [IDS.edt]: emploiDuTemps, [IDS.objectifs]: objectifs };
