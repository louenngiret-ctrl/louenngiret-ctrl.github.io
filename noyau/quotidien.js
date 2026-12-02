// Les outils des pages Piste d'humeurs, Santé et Routine (même principe que noyau/organisation.js, décision D19) :
//   Piste d'humeurs → type « donnee », genre « humeur », id « humeur-AAAA-MM-JJ » (les mêmes que l'Humeur du jour de Mon cerveau)
//   Santé           → genre « traitement » { titre, detail, faits: [dates] } et genre « sante » { date, sorte, texte }
//   Routine         → genre « etape-routine » { titre, moment: 'matin' | 'soir', faits: [dates], ordre }
import * as store from './store.js';
import { HUMEURS_LISTE } from './cerveau.js';
import { jour, lienOutil } from './organisation.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const quand = (iso) => (iso === jour() ? 'aujourd’hui' : LONG.format(dateDe(iso)));

export const IDS = { humeurs: 'personnel/humeurs', sante: 'quotidien/sante', routine: 'quotidien/routine' };
const donnees = async (page, genre) => (await store.parIndex('elements', 'malle', page).catch(() => [])).filter((e) => e.type === 'donnee' && e.genre === genre);
const nouvelle = (page, genre, champs) => store.ajouter({ malle: page, type: 'donnee', genre, ...champs });
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}
function brancher(zone, dessiner, { clic, envoi, change } = {}) {
  zone.addEventListener('click', async (e) => { if (clic) await clic(e); });
  zone.addEventListener('submit', async (e) => { e.preventDefault(); if (envoi) await envoi(e); });
  zone.addEventListener('change', async (e) => { if (change) await change(e); });
  return dessiner();
}
const basculer = async (id, d) => { const x = await store.lire('elements', id); if (!x) return null; const s = new Set(x.faits || []); if (s.has(d)) s.delete(d); else s.add(d); return store.modifier(id, { faits: [...s].sort().slice(-400) }); };

/* ---------- Piste d'humeurs : le mois en couleurs, chaque jour se remplit d'une encre ---------- */
const humeur = (id) => HUMEURS_LISTE.find((h) => h[0] === id);
let moisVu = null, jourVu = null;
export async function humeurs(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await donnees(IDS.humeurs, 'humeur'), parDate = new Map(l.map((h) => [h.date, h])), auj = jour();
    if (!moisVu) moisVu = auj.slice(0, 7);
    if (!jourVu) jourVu = auj;
    const [a, m] = moisVu.split('-').map(Number), premier = new Date(a, m - 1, 1), nb = new Date(a, m, 0).getDate();
    const decal = (premier.getDay() + 6) % 7;
    const cases = [];
    for (let i = 0; i < decal; i++) cases.push('<span aria-hidden="true"></span>');
    for (let j = 1; j <= nb; j++) {
      const d = `${moisVu}-${String(j).padStart(2, '0')}`, x = parDate.get(d), hu = x && humeur(x.humeur), futur = d > auj;
      cases.push(`<button type="button" class="pm-pastille${hu ? ' teinte' : ''}${d === auj ? ' pm-auj' : ''}" style="--c:${hu ? hu[2] : 'transparent'};--t:${((j * 37) % 7) - 3}deg" data-jour="${d}" aria-pressed="${d === jourVu}"${futur ? ' disabled' : ''} aria-label="${esc(quand(d))}${hu ? ` : ${esc(hu[1])}` : ''}">${j}</button>`);
    }
    const duMois = l.filter((h) => h.date.startsWith(moisVu));
    const compte = HUMEURS_LISTE.map(([id, nom, c]) => [nom, c, duMois.filter((h) => h.humeur === id).length]).filter((x) => x[2]).sort((x, y) => y[2] - x[2]);
    const choisi = parDate.get(jourVu);
    const suivant = (() => { const d = new Date(a, m, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
    zone.innerHTML = `<section class="pm-objet pm-nuancier" aria-labelledby="pm-t-hum">
      <h2 id="pm-t-hum">Mon mois en couleurs</h2>
      <div class="pm-mois-nav"><button type="button" class="pm-petit-btn" data-mois="-1" aria-label="Mois d’avant">‹ avant</button>
        <b>${esc(MOIS.format(premier))}</b>
        <button type="button" class="pm-petit-btn" data-mois="1" aria-label="Mois d’après"${suivant > auj.slice(0, 7) ? ' disabled' : ''}>après ›</button></div>
      <div class="pm-mois" role="group" aria-label="Les jours de ${esc(MOIS.format(premier))}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span class="pm-jsem" aria-hidden="true">${x}</span>`).join('')}${cases.join('')}</div>
      ${compte.length ? `<p class="pm-bilan">${compte.map(([nom, c, k]) => `<span><i style="--c:${c}"></i>${esc(nom)} ${k}</span>`).join('')}</p>` : '<p class="pm-vide">Aucune couleur ce mois-ci pour l’instant.</p>'}
      <form class="pm-choix-humeur" data-humeur>
        <fieldset><legend>${esc(quand(jourVu)).replace(/^./, (c) => c.toUpperCase())}, tu te sentais…</legend>
          <div class="pm-encres">${HUMEURS_LISTE.map(([id, nom, c]) => `<label style="--c:${c}"><input type="radio" name="humeur" value="${id}"${choisi?.humeur === id ? ' checked' : ''}><span>${esc(nom)}</span></label>`).join('')}</div>
        </fieldset>
        <label class="pm-mot"><span>Un mot (si tu veux)</span><input name="mot" maxlength="80" autocomplete="off" value="${esc(choisi?.texte || '')}"></label>
        <div class="pm-actions"><button class="btn">${choisi ? 'Changer la couleur' : 'Garder cette couleur'}</button>${choisi ? `<button type="button" class="pm-petit-btn" data-effacer="${esc(choisi.id)}">Effacer ce jour</button>` : ''}</div>
      </form>
      <p class="pm-note">Touche un jour pour le colorier après coup. L’humeur d’aujourd’hui est la même que dans Mon cerveau.</p>
    </section>`;
  };
  return brancher(zone, dessiner, {
    clic: async (e) => {
      const j = e.target.closest('[data-jour]');
      if (j) { jourVu = j.dataset.jour; await dessiner(); $(`[data-jour="${jourVu}"]`, zone)?.focus(); return; }
      const mo = e.target.closest('[data-mois]');
      if (mo) { const [a, m] = moisVu.split('-').map(Number), d = new Date(a, m - 1 + Number(mo.dataset.mois), 1); moisVu = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        jourVu = moisVu === jour().slice(0, 7) ? jour() : jour(new Date(d.getFullYear(), d.getMonth() + 1, 0)); await dessiner(); $(`[data-mois="${mo.dataset.mois}"]`, zone)?.focus(); return; }
      const ef = e.target.closest('[data-effacer]');
      if (ef && surDeuxAppuis(ef)) { await store.supprimer(ef.dataset.effacer); await dessiner(); toast?.('Couleur effacée'); }
    },
    envoi: async (e) => {
      const f = new FormData(e.target), id = f.get('humeur');
      if (!id) { toast?.('Choisis d’abord une couleur'); return; }
      const cle = `humeur-${jourVu}`, avant = await store.lire('elements', cle).catch(() => null), x = humeur(id), t = Date.now();
      await store.ecrire('elements', { etiquettes: [], liens: [], ...(avant || {}), id: cle, malle: IDS.humeurs, type: 'donnee', genre: 'humeur', date: jourVu, humeur: id, titre: `Humeur : ${x[1]}`, texte: String(f.get('mot') || '').trim(), cree: avant?.cree || t, modifie: t });
      await dessiner(); toast?.(`${quand(jourVu).replace(/^./, (c) => c.toUpperCase())} : ${x[1]}`);
    },
  });
}

/* ---------- Santé : le carnet (traitements en cours, notes datées) ---------- */
const SORTES = [['symptome', 'Symptôme'], ['soin', 'Soin'], ['medecin', 'Consultation'], ['mesure', 'Mesure'], ['autre', 'Autre']];
const nomSorte = (s) => (SORTES.find((x) => x[0] === s) || SORTES[4])[1];
export async function sante(zone, page, { toast }) {
  const dessiner = async () => {
    const [tr, notes] = await Promise.all([donnees(IDS.sante, 'traitement'), donnees(IDS.sante, 'sante')]);
    const auj = jour();
    tr.sort((a, b) => (a.cree || 0) - (b.cree || 0));
    notes.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.cree || 0) - (a.cree || 0));
    zone.innerHTML = `<section class="pm-objet pm-carnet-sante" aria-labelledby="pm-t-sante">
      <h2 id="pm-t-sante">Mon carnet de santé</h2>
      <p class="pm-note pm-prive">Tout reste sur cet appareil (et dans tes sauvegardes).</p>
      <h3 class="pm-sous pm-sous-haut">Traitements en cours</h3>
      ${tr.length ? `<ul class="pm-liste">${tr.map((t) => { const pris = (t.faits || []).includes(auj); return `<li class="pm-traitement">
        <label><input type="checkbox" data-pris="${esc(t.id)}"${pris ? ' checked' : ''}><span><b>${esc(t.titre)}</b>${t.detail ? `<small>${esc(t.detail)}</small>` : ''}</span></label>
        <span class="pm-pris">${pris ? 'pris aujourd’hui' : ''}</span>
        <button type="button" class="pm-petit-btn" data-jeter="${esc(t.id)}">Arrêter</button></li>`; }).join('')}</ul>` : '<p class="pm-vide">Aucun traitement noté.</p>'}
      <form class="pm-form" data-traitement>
        <label><span>Traitement</span><input name="titre" required maxlength="80" autocomplete="off"></label>
        <label><span>Dose</span><input name="detail" maxlength="80" autocomplete="off" placeholder="1 le matin"></label>
        <button class="btn-sobre">Ajouter</button>
      </form>
      <h3 class="pm-sous">Ce qui se passe</h3>
      <form class="pm-form" data-note>
        <label><span>Jour</span><input name="date" type="date" required value="${auj}" max="${auj}"></label>
        <label><span>Sorte</span><select name="sorte">${SORTES.map(([id, nom]) => `<option value="${id}">${nom}</option>`).join('')}</select></label>
        <label class="pm-large"><span>Ce que tu veux garder</span><input name="texte" required maxlength="400" autocomplete="off" placeholder="Mal de tête depuis ce matin…"></label>
        <button class="btn">Noter</button>
      </form>
      ${notes.length ? `<ul class="pm-liste pm-notes-sante">${notes.slice(0, 60).map((n) => `<li>
        <span class="pm-quoi"><small class="pm-ligne-sorte"><span class="pm-sorte pm-sorte-${esc(n.sorte)}">${esc(nomSorte(n.sorte))}</span>${esc(quand(n.date))}</small><b>${esc(n.texte)}</b></span>
        <button type="button" class="pm-petit-btn" data-jeter="${esc(n.id)}">Effacer</button></li>`).join('')}</ul>` : '<p class="pm-vide">Rien de noté pour l’instant.</p>'}
      <p class="pm-note"><a href="${esc(lienOutil('organisation/rendez-vous'))}">Noter un rendez-vous médical</a> dans ton carnet de rendez-vous.</p>
    </section>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim();
      if (e.target.matches('[data-traitement]')) { if (!v('titre')) return; await nouvelle(IDS.sante, 'traitement', { titre: v('titre'), detail: v('detail'), faits: [] }); await dessiner(); toast?.('Traitement ajouté'); return; }
      if (!v('texte')) return;
      await nouvelle(IDS.sante, 'sante', { date: v('date') || jour(), sorte: v('sorte'), texte: v('texte'), titre: `${nomSorte(v('sorte'))} : ${v('texte').slice(0, 60)}` });
      await dessiner(); toast?.('Noté');
    },
    change: async (e) => {
      const c = e.target.closest('[data-pris]'); if (!c) return;
      await basculer(c.dataset.pris, jour()); await dessiner(); $(`[data-pris="${CSS.escape(c.dataset.pris)}"]`, zone)?.focus();
    },
    clic: async (e) => {
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Retiré');
    },
  });
}

/* ---------- Routine : le matin et le soir, tout recommence chaque jour ---------- */
const MOMENTS = [['matin', 'Le matin'], ['soir', 'Le soir']];
export const lireRoutine = () => donnees(IDS.routine, 'etape-routine').then((l) => l.sort((a, b) => (a.ordre ?? a.cree) - (b.ordre ?? b.cree)));
export async function routine(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await lireRoutine(), auj = jour();
    zone.innerHTML = `<div class="pm-routine">${MOMENTS.map(([m, nom], i) => { const et = l.filter((x) => x.moment === m), f = et.filter((x) => (x.faits || []).includes(auj)).length; return `<section class="pm-objet pm-etiquette-routine pm-${m}" aria-labelledby="pm-t-${m}" style="--r:${i ? 0.7 : -0.6}deg">
      <h2 id="pm-t-${m}">${nom}</h2>
      ${et.length ? `<p class="pm-tampon">${f === et.length ? 'fait' : `${f} sur ${et.length}`}</p>
      <ul class="pm-etapes">${et.map((x) => `<li><label><input type="checkbox" data-faire="${esc(x.id)}"${(x.faits || []).includes(auj) ? ' checked' : ''}><span>${esc(x.titre)}</span></label><button type="button" class="pm-petit-btn" data-jeter="${esc(x.id)}" aria-label="Retirer « ${esc(x.titre)} »">Retirer</button></li>`).join('')}</ul>` : `<p class="pm-vide">${m === 'matin' ? 'Un verre d’eau, ouvrir la fenêtre…' : 'Préparer ses affaires, lire un peu…'}</p>`}
      <form class="pm-ajout" data-ajout="${m}"><label class="sr" for="pm-r-${m}">Nouvelle étape, ${nom.toLowerCase()}</label>
        <input id="pm-r-${m}" name="t" placeholder="Une étape" autocomplete="off" maxlength="80" required><button class="btn-sobre">Ajouter</button></form>
    </section>`; }).join('')}</div>
    <p class="pm-note pm-note-seule">Les cases se décochent toutes seules chaque matin.</p>`;
  };
  return brancher(zone, dessiner, {
    envoi: async (e) => {
      const m = e.target.dataset.ajout, t = e.target.elements.t.value.trim(); if (!t || !m) return;
      const l = await lireRoutine();
      await nouvelle(IDS.routine, 'etape-routine', { titre: t, moment: m, faits: [], ordre: l.length ? Math.max(...l.map((x) => x.ordre ?? 0)) + 1 : 1 });
      await dessiner(); $(`#pm-r-${m}`, zone)?.focus();
    },
    change: async (e) => {
      const c = e.target.closest('[data-faire]'); if (!c) return;
      await basculer(c.dataset.faire, jour()); await dessiner(); $(`[data-faire="${CSS.escape(c.dataset.faire)}"]`, zone)?.focus();
    },
    clic: async (e) => {
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Étape retirée');
    },
  });
}

export const OUTILS = { [IDS.humeurs]: humeurs, [IDS.sante]: sante, [IDS.routine]: routine };
