// Trois salles de Passions et découvertes qui font avancer des choses :
//   Mes loisirs (le salon de thé) : des parcours d'apprentissage par discipline (théâtre, échecs, danse…), modules et leçons
//     à cocher, séances de pratique, et le lien avec la page Formations d'Apprentissage ;
//   Creative Bucket List : des projets et défis créatifs reliés à la To do list (une tâche par envie ou par étape)
//     et au calendrier, avec le défi créatif de la semaine ;
//   Wishlist : des envies rangées en listes, par priorité, envoyées vers la To do list ou vers Achats et courses (Carnet).
import { esc, sur, jour, dateDe, COURT, pluriel, lire, ajouter, modifier, jeter, lireUn, meta, ecrireMeta, reduireImage,
  PARCOURS_DEPART, DIFFICULTES, DUREES, ETATS_BUCKET, CATEGORIES_ENVIE, PRIORITES, defiDeLaSemaine,
  versTodo, etatTaches, versAgenda, versFormations, lireFormations, categoriesCarnet, versCarnet } from './passions-donnees.js';
import { IMG } from './passions.js';
import { THEIERE, TASSE, FEUILLAGE } from './passions-ornements.js';
import { lienOutil } from './organisation.js';

const $ = (s, r = document) => r.querySelector(s);
const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}

export async function rendre(zone, quoi, ctx) {
  if (quoi === 'loisirs') return salon(zone, ctx);
  if (quoi === 'bucket') return bucket(zone, ctx);
  return wishlist(zone, ctx);
}

/* ---------- Mes loisirs : le salon de thé ---------- */
const SUGGESTIONS = ['Dessin', 'Photographie', 'Piano', 'Violon', 'Chant', 'Couture', 'Poterie', 'Une langue', 'Cuisine', 'Yoga', 'Calligraphie', 'Montage vidéo'];
const TEINTES = ['#7a1d22', '#2b2a28', '#a2475a', '#2f5a44', '#2f3b5c', '#8c5a1f', '#5b3a6e', '#3f6b6a'];
async function salon(zone, { toast }) {
  if (!(await meta('parcours.semes'))) {
    if (!(await lire('parcours')).length) for (const p of PARCOURS_DEPART) await ajouter('parcours', { ...p, modules: p.modules.map((m) => ({ id: id(), titre: m.titre, lecons: m.lecons.map((t) => ({ id: id(), titre: t, fait: false })) })), seances: [] });
    await ecrireMeta('parcours.semes', true);
  }
  const ouverts = new Set();
  const dessiner = async () => {
    const ps = (await lire('parcours')).sort((a, b) => (a.cree || 0) - (b.cree || 0));
    const formations = await lireFormations();
    const total = (p) => (p.modules || []).reduce((a, m) => a + m.lecons.length, 0), faites = (p) => (p.modules || []).reduce((a, m) => a + m.lecons.filter((x) => x.fait).length, 0);
    const minutes = ps.reduce((a, p) => a + (p.seances || []).reduce((b, s) => b + (Number(s.minutes) || 0), 0), 0);
    zone.innerHTML = `<div class="ps-salle ps-salon">
      <div class="ps-decor-salle" aria-hidden="true">${['masques-theatre', 'violon', 'couple-danse', 'piano', 'cadre-lys', 'gif-mare', 'horloge-molle', 'timbre-fleurs', 'mains'].map((d, i) => `<img class="ps-d ps-d${i}" src="${IMG(d)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-outil ps-comptoir" aria-labelledby="ps-salon-t">
        <span class="ps-comptoir-the" aria-hidden="true">${THEIERE}${TASSE}</span>
        <h2 id="ps-salon-t" class="ps-h">Le salon de thé</h2>
        <p class="ps-intro">Une table par discipline : des modules, des leçons à cocher, et tes séances de pratique. Ce que tu suis ici peut aussi apparaître dans <a href="${lienOutil('apprentissage/formations', '#/accueil')}">Formations</a>, dans Apprentissage.</p>
        <ul class="ps-stats"><li><b>${ps.length}</b><span>disciplines</span></li><li><b>${ps.reduce((a, p) => a + faites(p), 0)}</b><span>leçons faites</span></li><li><b>${Math.round(minutes / 6) / 10}</b><span>heures de pratique</span></li></ul>
      </section>
      <div class="ps-tables">${ps.map((p, i) => {
        const t = total(p), f = faites(p), pc = t ? Math.round(f / t * 100) : 0, form = formations.find((x) => x.id === p.formation);
        const derniere = (p.seances || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
        return `<article class="ps-table" style="--c:${esc(p.couleur || TEINTES[i % TEINTES.length])};--r:${[-0.8, 0.6, -0.4, 0.9][i % 4]}deg" aria-labelledby="ps-p-${esc(p.id)}">
          <header class="ps-table-tete">
            <span class="ps-anneau" style="--p:${pc}" role="img" aria-label="${pc} % du parcours"><b>${pc}%</b></span>
            <div><h3 id="ps-p-${esc(p.id)}">${esc(p.titre)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}
              <small>${f} leçon${f > 1 ? 's' : ''} sur ${t}${derniere ? `, dernière séance le ${esc(COURT.format(dateDe(derniere.date)))}` : ''}</small></div>
          </header>
          <div class="ps-modules">${(p.modules || []).map((m) => `<details class="ps-module"${ouverts.has(m.id) ? ' open' : ''} data-module="${esc(m.id)}">
            <summary><span>${esc(m.titre)}</span><small>${m.lecons.filter((x) => x.fait).length}/${m.lecons.length}</small></summary>
            <ul>${m.lecons.map((x) => `<li><label><input type="checkbox" data-lecon="${esc(p.id)}|${esc(m.id)}|${esc(x.id)}"${x.fait ? ' checked' : ''}><span>${esc(x.titre)}</span></label></li>`).join('')}</ul>
            <form class="ps-mini" data-ajout-lecon="${esc(p.id)}|${esc(m.id)}"><label class="sr" for="l-${esc(m.id)}">Nouvelle leçon</label><input id="l-${esc(m.id)}" name="t" maxlength="160" placeholder="Une leçon, un exercice" required><button class="btn-sobre">Ajouter</button></form>
          </details>`).join('')}</div>
          <form class="ps-mini" data-ajout-module="${esc(p.id)}"><label class="sr" for="m-${esc(p.id)}">Nouveau module</label><input id="m-${esc(p.id)}" name="t" maxlength="120" placeholder="Un nouveau module" required><button class="btn-sobre">Ajouter</button></form>
          <form class="ps-seance" data-seance="${esc(p.id)}">
            <h4>J’ai pratiqué</h4>
            <label><span>Le</span><input type="date" name="date" value="${jour()}" required></label>
            <label><span>Minutes</span><input type="number" name="minutes" min="1" max="600" value="30" required></label>
            <label class="ps-large"><span>Quoi</span><input name="quoi" maxlength="140" placeholder="Une scène, une partie, un cours…"></label>
            <button class="btn">Noter</button>
          </form>
          ${(p.seances || []).length ? `<details class="ps-seances"><summary>${pluriel(p.seances.length, 'séance')}</summary><ul>${p.seances.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20).map((s) => `<li><b>${esc(COURT.format(dateDe(s.date)))}</b> ${esc(s.minutes)} min${s.quoi ? `, ${esc(s.quoi)}` : ''}</li>`).join('')}</ul></details>` : ''}
          <footer class="ps-table-pied">
            ${form ? `<a class="pm-petit-btn" href="${lienOutil('apprentissage/formations', '#/accueil')}">Dans Formations : ${esc({ 'a-suivre': 'à suivre', 'en-cours': 'en cours', finie: 'finie' }[form.etat] || form.etat)}</a>` : `<button type="button" class="pm-petit-btn" data-formation="${esc(p.id)}">Suivre dans Apprentissage</button>`}
            <button type="button" class="pm-petit-btn" data-jeter-p="${esc(p.id)}">Retirer la discipline</button>
          </footer>
        </article>`; }).join('')}
        <article class="ps-table ps-table-nouvelle">
          <h3>Une nouvelle discipline</h3>
          <form class="ps-mini" data-ajout-p><label class="sr" for="ps-np">Nom de la discipline</label><input id="ps-np" name="t" maxlength="80" placeholder="Dessin, piano, couture…" required list="ps-sugg"><datalist id="ps-sugg">${SUGGESTIONS.map((s) => `<option value="${esc(s)}">`).join('')}</datalist><button class="btn">Ouvrir la table</button></form>
          <p class="ps-petit">Idées : ${SUGGESTIONS.slice(0, 8).map((s) => `<button type="button" class="ps-lien" data-sugg="${esc(s)}">${esc(s)}</button>`).join(', ')}.</p>
          <span class="ps-feuilles-table" aria-hidden="true">${FEUILLAGE}</span>
        </article>
      </div>
      ${formations.length ? `<section class="ps-formations" aria-labelledby="ps-form-t"><h2 id="ps-form-t" class="ps-h">Depuis Apprentissage</h2><ul>${formations.map((f) => `<li><b>${esc(f.titre)}</b><small>${esc(f.organisme || '')}${f.organisme ? ', ' : ''}${esc({ 'a-suivre': 'à suivre', 'en-cours': 'en cours', finie: 'finie' }[f.etat] || f.etat)}</small></li>`).join('')}</ul><a class="pm-petit-btn" href="${lienOutil('apprentissage/formations', '#/accueil')}">Ouvrir Formations</a></section>` : ''}
    </div>`;
  };
  const maj = async (pid, fn) => { const p = await lireUn(pid); if (!p) return null; const m = structuredClone(p.modules || []); const r = fn(m, p); await modifier(pid, { modules: m, ...(r || {}) }); return p; };
  zone.addEventListener('toggle', (e) => { const d = e.target.closest?.('[data-module]'); if (d) { if (d.open) ouverts.add(d.dataset.module); else ouverts.delete(d.dataset.module); } }, true);
  zone.addEventListener('change', async (e) => {
    const c = e.target.closest('[data-lecon]'); if (!c) return;
    const [pid, mid, lid] = c.dataset.lecon.split('|');
    await maj(pid, (m) => { const l = m.find((x) => x.id === mid)?.lecons.find((x) => x.id === lid); if (l) l.fait = c.checked; });
    await dessiner(); $(`[data-lecon="${CSS.escape(c.dataset.lecon)}"]`, zone)?.focus(); toast?.(c.checked ? 'Leçon faite' : 'Leçon à refaire');
  });
  zone.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, t = f.elements.t?.value.trim();
    if (f.matches('[data-ajout-p]')) { if (!t) return; const n = (await lire('parcours')).length; await ajouter('parcours', { titre: t, couleur: TEINTES[n % TEINTES.length], desc: '', modules: [{ id: id(), titre: 'Premiers pas', lecons: [] }], seances: [] }); await dessiner(); toast?.(`Table « ${t} » ouverte`); return; }
    if (f.matches('[data-ajout-module]')) { if (!t) return; const m2 = id(); ouverts.add(m2); await maj(f.dataset.ajoutModule, (m) => { m.push({ id: m2, titre: t, lecons: [] }); }); await dessiner(); return; }
    if (f.matches('[data-ajout-lecon]')) { if (!t) return; const [pid, mid] = f.dataset.ajoutLecon.split('|'); ouverts.add(mid); await maj(pid, (m) => { m.find((x) => x.id === mid)?.lecons.push({ id: id(), titre: t, fait: false }); }); await dessiner(); $(`#l-${CSS.escape(mid)}`, zone)?.focus(); return; }
    if (f.matches('[data-seance]')) {
      const p = await lireUn(f.dataset.seance); if (!p) return;
      const s = { date: f.elements.date.value || jour(), minutes: Number(f.elements.minutes.value) || 0, quoi: f.elements.quoi.value.trim() };
      await modifier(p.id, { seances: [...(p.seances || []), s] }); await dessiner(); toast?.(`${s.minutes} minutes de ${p.titre.toLowerCase()} notées`);
    }
  });
  zone.addEventListener('click', async (e) => {
    const sg = e.target.closest('[data-sugg]'); if (sg) { const i = $('#ps-np', zone); i.value = sg.dataset.sugg; i.focus(); return; }
    const fo = e.target.closest('[data-formation]'); if (fo) { const p = await lireUn(fo.dataset.formation); const fid = await versFormations(p.titre); await modifier(p.id, { formation: fid }); await dessiner(); toast?.(`« ${p.titre} » ajouté à Formations`); return; }
    const jp = e.target.closest('[data-jeter-p]'); if (jp) { if (!surDeuxAppuis(jp, 'Sûr ? Tout son parcours partira')) return; await jeter(jp.dataset.jeterP); await dessiner(); toast?.('Discipline retirée'); }
  });
  return dessiner();
}

/* ---------- Creative Bucket List ---------- */
async function bucket(zone, { toast }) {
  let filtre = 'tout';
  const urls = [];
  const dessiner = async () => {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const l = (await lire('bucket')).sort((a, b) => (b.modifie || 0) - (a.modifie || 0));
    const etats = new Map(); for (const b of l) etats.set(b.id, await etatTaches(b.taches || []));
    const defi = defiDeLaSemaine(), d = (await lire('defi')).find((x) => x.semaine === defi.cle);
    const vus = filtre === 'tout' ? l : l.filter((b) => b.etat === filtre);
    const faits = l.filter((b) => b.etat === 'fait');
    const progres = (b) => { const et = b.etapes || [], t = etats.get(b.id); const tot = et.length + t.total, ok = et.filter((x) => x.fait).length + t.faites; return { tot, ok, pc: tot ? Math.round(ok / tot * 100) : (b.etat === 'fait' ? 100 : 0) }; };
    zone.innerHTML = `<div class="ps-salle ps-bucket">
      <div class="ps-decor-salle" aria-hidden="true">${['appareil-photo', 'cadre-lys', 'time', 'badge-1990', 'levres', 'etoile-rayee', 'sceau-prune', 'timbre-florida', 'boite-popcorn'].map((x, i) => `<img class="ps-d ps-d${i}" src="${IMG(x)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-outil ps-defi" aria-labelledby="ps-defi-t">
        <h2 id="ps-defi-t" class="ps-h">Le défi créatif de la semaine</h2>
        <p class="ps-defi-texte">${esc(defi.texte)}</p>
        <p class="ps-petit">Semaine ${defi.n}. Un nouveau défi chaque lundi.</p>
        <div class="ps-actions">${d?.fait ? '<span class="ps-tampon-fixe">relevé !</span>' : `<button type="button" class="btn" data-defi-fait>Défi relevé</button>`}
          ${d?.tache ? '<span class="ps-petit">Dans ta To do list.</span>' : '<button type="button" class="btn-sobre" data-defi-todo>À ma To do list</button>'}
          <button type="button" class="btn-sobre" data-defi-bucket>Le garder dans ma bucket list</button></div>
      </section>
      <section class="ps-collection" aria-labelledby="ps-b-t">
        <h2 id="ps-b-t" class="ps-h">Ma bucket list créative <small>${faits.length} réalisé${faits.length > 1 ? 's' : ''} sur ${l.length}</small></h2>
        <form class="ps-ajout" data-ajout>
          <label class="ps-large"><span class="sr">Ton envie</span><input name="titre" required maxlength="160" autocomplete="off" placeholder="Réaliser un court-métrage, peindre une fresque…"></label>
          <label><span class="sr">Difficulté</span><select name="difficulte">${DIFFICULTES.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>
          <label><span class="sr">Durée</span><select name="duree">${DUREES.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>
          <button class="btn">Ajouter</button>
        </form>
        <div class="ps-filtres"><div role="group" aria-label="Montrer">${[['tout', 'Tout', l.length], ...ETATS_BUCKET.map(([i, n]) => [i, n, l.filter((b) => b.etat === i).length])].filter((x, i) => !i || x[2]).map(([i, n, k]) => `<button type="button" data-filtre="${i}" aria-pressed="${filtre === i}">${esc(n)} <small>${k}</small></button>`).join('')}</div></div>
        ${vus.length ? `<ul class="ps-polaroids">${vus.map((b, i) => {
          const p = progres(b), t = etats.get(b.id), toutCoche = t.total && t.faites === t.total && (b.etapes || []).every((x) => x.fait) && b.etat !== 'fait';
          let u = ''; if (b.image instanceof Blob) { u = URL.createObjectURL(b.image); urls.push(u); }
          return `<li class="ps-polaroid ps-b-${esc(b.etat)} ps-diff-${esc(b.difficulte)}" style="--r:${[-1.6, 1.1, -0.6, 1.4, -1, 0.5][i % 6]}deg">
            <span class="scotch" aria-hidden="true"></span>
            ${u ? `<img class="ps-polaroid-img" src="${u}" alt="Ce que tu as réalisé : ${esc(b.titre)}">` : ''}
            <h3>${esc(b.titre)}</h3>
            <p class="ps-meta">${esc((DIFFICULTES.find((x) => x[0] === b.difficulte) || DIFFICULTES[0])[1])} · ${esc((DUREES.find((x) => x[0] === b.duree) || DUREES[0])[1])}${b.date ? ` · prévu le ${esc(COURT.format(dateDe(b.date)))}` : ''}${b.fait ? ` · réalisé le ${esc(COURT.format(dateDe(b.fait)))}` : ''}</p>
            ${p.tot ? `<span class="ps-jauge" role="progressbar" aria-valuemin="0" aria-valuemax="${p.tot}" aria-valuenow="${p.ok}" aria-label="Avancement"><span style="width:${p.pc}%"></span></span><small class="ps-petit">${p.ok} sur ${p.tot} (étapes et tâches)${t.absentes ? `, ${pluriel(t.absentes, 'tâche effacée', 'tâches effacées')} de la To do list` : ''}</small>` : ''}
            ${(b.etapes || []).length ? `<ul class="ps-etapes">${b.etapes.map((x) => `<li><label><input type="checkbox" data-etape="${esc(b.id)}|${esc(x.id)}"${x.fait ? ' checked' : ''}><span>${esc(x.texte)}</span></label>${x.tache ? '<small>dans la To do list</small>' : `<button type="button" class="pm-petit-btn" data-etape-todo="${esc(b.id)}|${esc(x.id)}">en tâche</button>`}</li>`).join('')}</ul>` : ''}
            <form class="ps-mini" data-ajout-etape="${esc(b.id)}"><label class="sr" for="e-${esc(b.id)}">Une étape</label><input id="e-${esc(b.id)}" name="t" maxlength="160" placeholder="Une étape" required><button class="btn-sobre">Ajouter</button></form>
            ${toutCoche ? `<p class="ps-bravo">Tout est coché dans ta To do list. <button type="button" class="btn" data-fait="${esc(b.id)}">C’est réalisé !</button></p>` : ''}
            <div class="ps-actions">
              <label><span class="sr">État</span><select data-etat="${esc(b.id)}">${ETATS_BUCKET.map(([i, n]) => `<option value="${i}"${b.etat === i ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
              <button type="button" class="pm-petit-btn" data-todo="${esc(b.id)}">${(b.taches || []).length ? 'Encore une tâche' : 'En faire une tâche'}</button>
              <label class="ps-planning"><span>Au planning</span><input type="date" data-planning="${esc(b.id)}" value="${esc(b.date || '')}"></label>
              ${b.etat === 'fait' ? `<label class="pm-petit-btn ps-photo-btn"><input type="file" accept="image/*" data-photo="${esc(b.id)}" hidden><span>${u ? 'Changer la photo' : 'Une photo du résultat'}</span></label>` : `<button type="button" class="pm-petit-btn" data-fait="${esc(b.id)}">Réalisé</button>`}
              <button type="button" class="pm-petit-btn" data-jeter="${esc(b.id)}">Retirer</button>
            </div>
          </li>`; }).join('')}</ul>` : `<p class="ps-vide">${l.length ? 'Rien dans cet état.' : 'Ta bucket list est vide. Une première envie folle ?'}</p>`}
      </section>
    </div>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    if (f.matches('[data-ajout]')) { const t = f.elements.titre.value.trim(); if (!t) return; await ajouter('bucket', { titre: t, difficulte: f.elements.difficulte.value, duree: f.elements.duree.value, etat: 'envie', etapes: [], taches: [] }); filtre = 'tout'; await dessiner(); toast?.('Ajouté à ta bucket list'); return; }
    if (f.matches('[data-ajout-etape]')) { const t = f.elements.t.value.trim(), b = await lireUn(f.dataset.ajoutEtape); if (!t || !b) return; await modifier(b.id, { etapes: [...(b.etapes || []), { id: id(), texte: t, fait: false }], etat: b.etat === 'envie' ? 'en-cours' : b.etat }); await dessiner(); $(`#e-${CSS.escape(b.id)}`, zone)?.focus(); }
  });
  zone.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.matches('[data-etape]')) { const [bid, eid] = t.dataset.etape.split('|'), b = await lireUn(bid); const et = (b.etapes || []).map((x) => (x.id === eid ? { ...x, fait: t.checked } : x)); await modifier(bid, { etapes: et }); if (b.etapes.find((x) => x.id === eid)?.tache) { const { modifier: m } = await import('./store.js'); await m(b.etapes.find((x) => x.id === eid).tache, { coche: t.checked }).catch(() => {}); } await dessiner(); return; }
    if (t.matches('[data-etat]')) { await modifier(t.dataset.etat, { etat: t.value, ...(t.value === 'fait' ? { fait: jour() } : {}) }); await dessiner(); toast?.('Rangé'); return; }
    if (t.matches('[data-planning]')) {
      const b = await lireUn(t.dataset.planning); if (!t.value) { await modifier(b.id, { date: '' }); await dessiner(); return; }
      const rdv = await versAgenda({ titre: `Bucket list : ${b.titre}`, date: t.value }); await modifier(b.id, { date: t.value, rdv, etat: b.etat === 'envie' ? 'planifie' : b.etat }); await dessiner(); toast?.(`Au calendrier le ${COURT.format(dateDe(t.value))}`); return;
    }
    if (t.matches('[data-photo]')) { const bl = await reduireImage(t.files[0]); if (bl) { await modifier(t.dataset.photo, { image: bl }); await dessiner(); toast?.('Photo gardée'); } }
  });
  zone.addEventListener('click', async (e) => {
    const t = e.target;
    const fi = t.closest('[data-filtre]'); if (fi) { filtre = fi.dataset.filtre; await dessiner(); return; }
    const td = t.closest('[data-todo]'); if (td) { const b = await lireUn(td.dataset.todo); const c = await versTodo(`${b.titre} (bucket list)`); await modifier(b.id, { taches: [...(b.taches || []), c], etat: b.etat === 'envie' ? 'en-cours' : b.etat }); await dessiner(); toast?.('Ajouté à ta To do list'); return; }
    const et = t.closest('[data-etape-todo]'); if (et) { const [bid, eid] = et.dataset.etapeTodo.split('|'), b = await lireUn(bid), x = b.etapes.find((y) => y.id === eid); const c = await versTodo(`${x.texte} (${b.titre})`); await modifier(bid, { etapes: b.etapes.map((y) => (y.id === eid ? { ...y, tache: c } : y)) }); await dessiner(); toast?.('Étape ajoutée à ta To do list'); return; }
    const fa = t.closest('[data-fait]'); if (fa) { await modifier(fa.dataset.fait, { etat: 'fait', fait: jour() }); await dessiner(); toast?.('Réalisé. Bravo !'); return; }
    const j = t.closest('[data-jeter]'); if (j) { if (!surDeuxAppuis(j)) return; await jeter(j.dataset.jeter); await dessiner(); toast?.('Retiré'); return; }
    const defi = defiDeLaSemaine();
    const garder = async (patch) => { const d = (await lire('defi')).find((x) => x.semaine === defi.cle); if (d) await modifier(d.id, patch); else await ajouter('defi', { semaine: defi.cle, texte: defi.texte, ...patch }); };
    if (t.closest('[data-defi-fait]')) { await garder({ fait: jour() }); await dessiner(); toast?.('Défi relevé !'); return; }
    if (t.closest('[data-defi-todo]')) { const c = await versTodo(`Défi de la semaine : ${defi.texte}`); await garder({ tache: c }); await dessiner(); toast?.('Ajouté à ta To do list'); return; }
    if (t.closest('[data-defi-bucket]')) { await ajouter('bucket', { titre: defi.texte, difficulte: 'facile', duree: 'heures', etat: 'envie', etapes: [], taches: [] }); await dessiner(); toast?.('Gardé dans ta bucket list'); }
  });
  return dessiner();
}

/* ---------- Wishlist ---------- */
async function wishlist(zone, { toast }) {
  let liste = '', voirObtenus = false;
  const dessiner = async () => {
    const tout = await lire('envie');
    const listes = [...new Set(tout.map((e) => e.liste).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    const ordreP = { haute: 0, moyenne: 1, basse: 2 };
    const vus = tout.filter((e) => (!liste || e.liste === liste) && !!e.obtenu === voirObtenus).sort((a, b) => (ordreP[a.priorite] ?? 1) - (ordreP[b.priorite] ?? 1) || (b.cree || 0) - (a.cree || 0));
    const somme = vus.filter((e) => !e.obtenu).reduce((a, e) => a + (Number(String(e.prix || '').replace(',', '.')) || 0), 0);
    const [achats, courses] = await Promise.all([categoriesCarnet('achat').catch(() => []), categoriesCarnet('course').catch(() => [])]);
    zone.innerHTML = `<div class="ps-salle ps-wish">
      <div class="ps-decor-salle" aria-hidden="true">${['coeur-bois', 'sceau-rose', 'bouton', 'chaussettes-montre', 'montre-gousset', 'pack-cola', 'timbre-costa-rica', 'capsules', 'canette-ecrasee'].map((x, i) => `<img class="ps-d ps-d${i}" src="${IMG(x)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-collection" aria-labelledby="ps-w-t">
        <h2 id="ps-w-t" class="ps-h">La vitrine <small>${pluriel(tout.filter((e) => !e.obtenu).length, 'envie')}${somme ? `, ${somme.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} pour celles-ci` : ''}</small></h2>
        <form class="ps-ajout ps-ajout-wish" data-ajout>
          <label class="ps-large"><span class="sr">Ton envie</span><input name="titre" required maxlength="160" autocomplete="off" placeholder="Un livre, un jeu, un objet, une expérience…"></label>
          <label><span class="sr">Catégorie</span><select name="categorie">${CATEGORIES_ENVIE.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>
          <label><span class="sr">Priorité</span><select name="priorite">${PRIORITES.map(([i, n]) => `<option value="${i}"${i === 'moyenne' ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <label><span class="sr">Liste</span><input name="liste" list="ps-listes" maxlength="60" placeholder="Liste (Noël, anniversaire…)" value="${esc(liste)}"><datalist id="ps-listes">${listes.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
          <label><span class="sr">Prix</span><input name="prix" inputmode="decimal" maxlength="12" placeholder="Prix"></label>
          <label class="ps-large"><span class="sr">Lien</span><input name="lien" type="url" maxlength="400" placeholder="Lien (si tu veux)"></label>
          <button class="btn">Ajouter</button>
        </form>
        <div class="ps-filtres"><div role="group" aria-label="Mes listes"><button type="button" data-liste="" aria-pressed="${!liste}">toutes</button>${listes.map((x) => `<button type="button" data-liste="${esc(x)}" aria-pressed="${liste === x}">${esc(x)} <small>${tout.filter((e) => e.liste === x && !e.obtenu).length}</small></button>`).join('')}</div>
          <div role="group" aria-label="Montrer"><button type="button" data-obtenus="0" aria-pressed="${!voirObtenus}">à avoir</button><button type="button" data-obtenus="1" aria-pressed="${voirObtenus}">déjà à moi <small>${tout.filter((e) => e.obtenu).length}</small></button></div></div>
        ${vus.length ? `<ul class="ps-etiquettes">${vus.map((e, i) => `<li class="ps-etiquette ps-p-${esc(e.priorite)}" style="--r:${[-1.5, 1, -0.5, 1.3, -1, 0.6][i % 6]}deg">
          <span class="ps-oeillet" aria-hidden="true"></span>
          <h3>${esc(e.titre)}</h3>
          <p class="ps-meta">${esc((CATEGORIES_ENVIE.find((x) => x[0] === e.categorie) || CATEGORIES_ENVIE[0])[1])}${e.liste ? ` · ${esc(e.liste)}` : ''}${e.prix ? ` · <b>${esc(e.prix)} €</b>` : ''}</p>
          <span class="ps-tampon">${esc((PRIORITES.find((x) => x[0] === e.priorite) || PRIORITES[1])[1])}</span>
          ${sur(e.lien) ? `<a class="pm-petit-btn" href="${esc(sur(e.lien))}" target="_blank" rel="noopener">voir</a>` : ''}
          <div class="ps-actions">
            <button type="button" class="pm-petit-btn" data-obtenu="${esc(e.id)}">${e.obtenu ? 'Remettre en envie' : 'Je l’ai !'}</button>
            ${e.tache ? '<small class="ps-petit">dans la To do list</small>' : `<button type="button" class="pm-petit-btn" data-todo="${esc(e.id)}">To do list</button>`}
            ${e.carnet ? `<small class="ps-petit">dans ${esc(e.carnet)}</small>` : (achats.length || courses.length) ? `<label class="ps-vers-carnet"><span class="sr">Envoyer vers Achats et courses</span><select data-carnet="${esc(e.id)}"><option value="">vers Achats et courses…</option>${achats.length ? `<optgroup label="Achats">${achats.map((c) => `<option value="achat|${esc(c.id)}|${esc(c.nom)}">${esc(c.nom)}</option>`).join('')}</optgroup>` : ''}${courses.length ? `<optgroup label="Liste de courses">${courses.map((c) => `<option value="course|${esc(c.id)}|${esc(c.nom)}">${esc(c.nom)}</option>`).join('')}</optgroup>` : ''}</select></label>` : '<a class="pm-petit-btn" href="malles/carnet/index.html#/home" title="Ouvre Achats et courses une fois pour pouvoir y envoyer tes envies">Achats et courses</a>'}
            <button type="button" class="pm-petit-btn" data-jeter="${esc(e.id)}">Retirer</button>
          </div></li>`).join('')}</ul>` : `<p class="ps-vide">${tout.length ? 'Rien ici.' : 'Ta vitrine est vide. Une envie à garder ?'}</p>`}
      </section>
    </div>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; if (!f.matches('[data-ajout]')) return;
    const d = new FormData(f), s = (k) => String(d.get(k) || '').trim(); if (!s('titre')) return;
    await ajouter('envie', { titre: s('titre'), categorie: s('categorie'), priorite: s('priorite'), liste: s('liste'), prix: s('prix'), lien: s('lien'), obtenu: false });
    liste = s('liste') && liste ? s('liste') : liste; voirObtenus = false; await dessiner(); toast?.('Dans ta vitrine');
  });
  zone.addEventListener('click', async (e) => {
    const t = e.target;
    const li = t.closest('[data-liste]'); if (li) { liste = li.dataset.liste; await dessiner(); return; }
    const ob = t.closest('[data-obtenus]'); if (ob) { voirObtenus = ob.dataset.obtenus === '1'; await dessiner(); return; }
    const o = t.closest('[data-obtenu]'); if (o) { const x = await lireUn(o.dataset.obtenu); await modifier(x.id, { obtenu: !x.obtenu, ...(x.obtenu ? {} : { obtenuLe: jour() }) }); await dessiner(); toast?.(x.obtenu ? 'De nouveau en envie' : 'À toi !'); return; }
    const td = t.closest('[data-todo]'); if (td) { const x = await lireUn(td.dataset.todo); const c = await versTodo(`${x.categorie === 'experience' || x.categorie === 'activite' ? 'Faire' : 'Avoir'} : ${x.titre}`); await modifier(x.id, { tache: c }); await dessiner(); toast?.('Ajouté à ta To do list'); return; }
    const j = t.closest('[data-jeter]'); if (j) { if (!surDeuxAppuis(j)) return; await jeter(j.dataset.jeter); await dessiner(); toast?.('Retiré'); }
  });
  zone.addEventListener('change', async (e) => {
    const s = e.target.closest('[data-carnet]'); if (!s || !s.value) return;
    const [sorte, cat, nom] = s.value.split('|'), x = await lireUn(s.dataset.carnet);
    try {
      await versCarnet({ nom: x.titre, cat, prix: Number(String(x.prix || '').replace(',', '.')) || null, lien: sur(x.lien), notes: 'Depuis ta wishlist', prio: { haute: 'high', moyenne: 'mid', basse: 'low' }[x.priorite] || 'mid' });
      await modifier(x.id, { carnet: `${sorte === 'course' ? 'la liste de courses' : 'Achats'}, ${nom}` }); await dessiner(); toast?.(`Envoyé dans ${sorte === 'course' ? 'ta liste de courses' : 'tes achats'}`);
    } catch (err) { toast?.(err.message); s.value = ''; }
  });
  return dessiner();
}
