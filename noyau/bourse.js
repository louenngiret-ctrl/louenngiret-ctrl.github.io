// « Ma bourse » : l'étiquette du solde qui pend en haut de chaque écran (hors page Économie et apps),
// son petit panneau, et le ticket de saisie partagé avec la page Économie (noyau/economie.js).
// Réglages de l'appareil : localStorage « grenier.bourse » { cache, masque }.
import * as b from './budget.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RACINE = new URL('../', import.meta.url).href;
const ICI = new URL('../assets/economie/', import.meta.url).href;
export const lienEco = (o = '') => (location.href.startsWith(`${RACINE}index.html`) || location.href.replace(/[#?].*$/, '') === RACINE ? `#/economie${o ? `/${o}` : ''}` : `${RACINE}index.html#/economie${o ? `/${o}` : ''}`);

function css() {
  if (document.querySelector('link[data-bourse]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./bourse.css', import.meta.url).href; l.dataset.bourse = '1';
  document.head.appendChild(l);
}
export function appliquerMasque() { document.documentElement.classList.toggle('eco-masque', !!b.prefs().masque); }

/* ---------- Le ticket de saisie ---------- */
let surFin = null;
function puces(liste, nom, choisi) {
  return liste.map((c) => `<label class="tk-puce" style="--c:${c.coul || '#6f7d3a'}"><input type="radio" name="${nom}" value="${c.id}"${c.id === choisi ? ' checked' : ''}><span>${esc(c.nom)}</span></label>`).join('');
}
function champsSelon(catId, m, d) {
  const sous = b.SOUS[catId];
  let h = sous ? `<label class="tk-ligne"><span>Précision</span><select name="sous"><option value="">—</option>${sous.map((s) => `<option${m.sous === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>` : '';
  if (catId === 'courses') h += `<label class="tk-ligne"><span>Enseigne</span><select name="enseigne"><option value="">—</option>${b.ENSEIGNES.map((s) => `<option${m.enseigne === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>`;
  if (catId === 'crous') h += `<label class="tk-ligne"><span>Repas</span><input name="nb" type="number" min="1" max="60" inputmode="numeric" value="${esc(m.nb || 1)}"></label>`;
  if (catId === 'sante') h += `<label class="tk-coche"><input type="checkbox" name="rembourse"${m.rembourse ? ' checked' : ''}><span>J'attends un remboursement</span></label>`;
  if (catId === 'projets') {
    const pr = b.liste(d, 'projets');
    if (pr.length) h += `<label class="tk-ligne"><span>Projet</span><select name="projet"><option value="">—</option>${pr.map((p) => `<option value="${p.id}"${m.projet === p.id ? ' selected' : ''}>${esc(p.titre)}</option>`).join('')}</select></label>`;
  }
  return h;
}
/** Ouvre le ticket. m : un mouvement à modifier, ou des valeurs de départ { sens, categorie, titre… }. */
export async function ouvrirSaisie({ toast, m = {}, fin } = {}) {
  css();
  surFin = fin || null;
  const d = await b.charger();
  let dlg = document.getElementById('eco-ticket');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'eco-ticket'; dlg.className = 'eco-ticket'; document.body.appendChild(dlg); }
  const sens = m.sens || 'depense';
  const catDef = m.categorie || (sens === 'entree' ? 'bourse' : 'courses');
  const titres = [...new Set(d.mouvements.map((x) => x.titre).filter(Boolean))].slice(0, 60);
  const dessiner = (s, c) => {
    // un ticket de la tirelire garde sa catégorie (sinon « Garder » le changeait en Logement ou en Bourse)
    const tirelire = c === 'epargne' ? [{ id: 'epargne', nom: 'Tirelire', coul: '#c08a2e' }] : [];
    const liste = [...tirelire, ...(s === 'entree' ? b.ENTREES : b.CATS)];
    if (!liste.some((x) => x.id === c)) c = liste[0].id;
    dlg.innerHTML = `<form method="dialog" class="tk-papier" data-tk>
      <p class="tk-entete"><span>${m.id ? 'Modifier' : 'Nouveau'} ticket</span><button type="button" class="tk-fermer" data-tk-fermer aria-label="Fermer">×</button></p>
      <div class="tk-sens" role="radiogroup" aria-label="Sens">
        <label><input type="radio" name="sens" value="depense"${s === 'depense' ? ' checked' : ''}><span>Dépense</span></label>
        <label><input type="radio" name="sens" value="entree"${s === 'entree' ? ' checked' : ''}><span>Rentrée</span></label>
      </div>
      <label class="tk-montant"><span class="sr">Montant en euros</span><input name="montant" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(b.pourSaisie(m.cts))}" required><b aria-hidden="true">€</b></label>
      <fieldset class="tk-cats"><legend>${s === 'entree' ? 'D’où ça vient' : 'Pour quoi'}</legend>${puces(liste, 'categorie', c)}</fieldset>
      <label class="tk-ligne"><span>Quoi</span><input name="titre" list="eco-titres" maxlength="80" value="${esc(m.titre || '')}" placeholder="${s === 'entree' ? 'Bourse de décembre' : 'Pâtes, ticket de métro…'}"></label>
      <datalist id="eco-titres">${titres.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
      <label class="tk-ligne"><span>Le</span><input type="date" name="date" value="${esc(m.date || b.jourISO())}" required></label>
      <div data-tk-plus>${s === 'depense' ? champsSelon(c, m, d) : ''}</div>
      <p class="tk-erreur" data-tk-erreur role="alert" hidden></p>
      <div class="tk-actions">
        ${m.id ? '<button type="button" class="tk-jeter" data-tk-jeter>Jeter</button>' : ''}
        <button class="tk-ok" value="ok">${m.id ? 'Garder' : 'Noter'}</button>
      </div>
      <p class="tk-bas" aria-hidden="true">merci de ta visite · ${esc(b.jourISO().split('-').reverse().join('/'))}</p>
    </form>`;
  };
  dessiner(sens, catDef);
  const valeurs = () => Object.fromEntries(new FormData(dlg.querySelector('form')));
  dlg.onchange = (e) => {
    const v = valeurs();
    if (e.target.name === 'sens') { m = { ...m, ...lireForm(v, m), cts: b.lireMontant(v.montant) || m.cts }; dessiner(v.sens, v.sens === 'entree' ? 'bourse' : 'courses'); }
    else if (e.target.name === 'categorie' && v.sens === 'depense') dlg.querySelector('[data-tk-plus]').innerHTML = champsSelon(v.categorie, m, d);
  };
  dlg.onclick = async (e) => {
    if (e.target === dlg || e.target.closest('[data-tk-fermer]')) { dlg.close(); return; }
    const j = e.target.closest('[data-tk-jeter]');
    if (j) {
      if (!j.dataset.sur) { j.dataset.sur = '1'; j.textContent = 'Sûr ?'; setTimeout(() => { if (j.isConnected) { delete j.dataset.sur; j.textContent = 'Jeter'; } }, 3000); return; }
      await b.jeter(m.id); dlg.close(); toast?.('Ticket jeté'); surFin?.();
    }
  };
  dlg.onsubmit = async (e) => {
    e.preventDefault();
    const v = valeurs(), cts = b.lireMontant(v.montant);
    const err = dlg.querySelector('[data-tk-erreur]');
    if (!cts || Number.isNaN(cts) || cts < 0) { err.textContent = 'Écris un montant, par exemple 12,50.'; err.hidden = false; return; }
    const champs = { ...lireForm(v, m), cts };
    if (m.id) await b.modifier(m.id, champs);
    else await b.ajouter('mouvement', { ...champs, source: m.source || '', tirelire: m.tirelire || '' });
    dlg.close();
    navigator.vibrate?.(12);
    toast?.(`${champs.sens === 'entree' ? 'Rentrée' : 'Dépense'} notée : ${b.euros(cts)}`);
    surFin?.();
  };
  if (!dlg.open) dlg.showModal();
  setTimeout(() => { const i = dlg.querySelector('[name="montant"]'); if (i && !m.id) i.focus(); }, 60);
}
function lireForm(v, m) {
  const c = v.categorie || m.categorie;
  return {
    sens: v.sens, categorie: c, titre: (v.titre || '').trim() || b.cat(c).nom, date: v.date || b.jourISO(),
    sous: v.sous || '', enseigne: v.enseigne || '', nb: v.nb ? Number(v.nb) : undefined, projet: v.projet || '',
    rembourse: v.rembourse === 'on', rembourseRecu: m.rembourseRecu || false,
  };
}

/* ---------- L'étiquette du solde, partout ---------- */
let etiq = null;
const caché = () => /^#\/(economie|n\/gestion\/economie|s\/gestion\/economie|app\/)/.test(location.hash) || document.documentElement.classList.contains('bl-ecrit');
async function majEtiquette() {
  if (!etiq) return;
  const p = b.prefs();
  etiq.hidden = p.cache || caché();
  if (etiq.hidden) return;
  const d = await b.charger();
  const s = b.solde(d);
  etiq.querySelector('[data-solde]').textContent = b.euros(s, true);
  etiq.classList.toggle('negatif', s < 0);
  appliquerMasque();
}
function panneau(toast) {
  let p = document.getElementById('bourse-panneau');
  if (!p) { p = document.createElement('dialog'); p.id = 'bourse-panneau'; p.className = 'bourse-panneau'; document.body.appendChild(p); }
  return b.charger().then((d) => {
    const s = b.stats(d), sol = b.solde(d), bud = b.budgetTotal(d), pr = b.prefs();
    const fx = b.fixesAPasser(d);
    p.innerHTML = `<div class="bp-papier">
      <span class="bp-ficelle" aria-hidden="true"></span>
      <button type="button" class="tk-fermer" data-bp-fermer aria-label="Fermer">×</button>
      <p class="bp-titre">Ma bourse</p>
      <p class="bp-solde eco-m${sol < 0 ? ' negatif' : ''}">${b.euros(sol)}</p>
      <dl class="bp-mois">
        <div><dt>Rentré en ${esc(b.MOIS[new Date().getMonth()])}</dt><dd class="eco-m">${b.euros(s.entrees)}</dd></div>
        <div><dt>Dépensé</dt><dd class="eco-m">${b.euros(s.depenses)}${bud ? ` <small>dont ${b.euros(b.depenseBudgetee(d, s), true)} sur ${b.euros(bud, true)} de budget</small>` : ''}</dd></div>
        <div><dt>Dans la tirelire</dt><dd class="eco-m">${b.euros(b.tirelire(d))}</dd></div>
      </dl>
      ${fx.length ? `<p class="bp-note">${fx.length} prélèvement${fx.length > 1 ? 's' : ''} à passer ce mois.</p>` : ''}
      <div class="bp-actions">
        <button type="button" class="bp-btn principal" data-bp="depense">Noter une dépense</button>
        <button type="button" class="bp-btn" data-bp="entree">Une rentrée</button>
        <a class="bp-btn" href="${lienEco()}" data-bp-lien>Ouvrir l’Économie</a>
      </div>
      <div class="bp-reglages">
        <label><input type="checkbox" data-bp-masque${pr.masque ? ' checked' : ''}><span>Flouter les montants</span></label>
        <button type="button" class="bp-lien" data-bp-cacher>Cacher l’étiquette</button>
      </div>
    </div>`;
    p.onclick = (e) => {
      if (e.target === p || e.target.closest('[data-bp-fermer]') || e.target.closest('[data-bp-lien]')) { p.close(); return; }
      const a = e.target.closest('[data-bp]');
      if (a) { p.close(); ouvrirSaisie({ toast, m: { sens: a.dataset.bp } }); return; }
      if (e.target.closest('[data-bp-cacher]')) { b.ecrirePrefs({ cache: true }); p.close(); toast?.('Étiquette cachée. Elle revient dans Économie, Outils.'); }
    };
    p.onchange = (e) => { if (e.target.matches('[data-bp-masque]')) { b.ecrirePrefs({ masque: e.target.checked }); appliquerMasque(); } };
    if (!p.open) p.showModal();
  });
}
/** Installe l'étiquette (une fois par page). toast : la fonction d'affichage de la page. */
export function installerBourse(toast) {
  if (etiq || !('indexedDB' in window)) return;
  css(); appliquerMasque();
  etiq = document.createElement('button');
  etiq.type = 'button'; etiq.className = 'bourse-etiquette'; etiq.hidden = true;
  etiq.setAttribute('aria-label', 'Ma bourse : mon solde');
  etiq.innerHTML = `<span class="be-ficelle" aria-hidden="true"></span><span class="be-oeillet" aria-hidden="true"></span><small>ma bourse</small><b class="eco-m" data-solde>…</b>`;
  etiq.onclick = () => panneau(toast);
  document.body.appendChild(etiq);
  window.addEventListener('mm:economie', majEtiquette);
  window.addEventListener('hashchange', majEtiquette);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { b.charger(true).then(majEtiquette); } });
  new MutationObserver(majEtiquette).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  majEtiquette();
}
export const IMG = (n) => `${ICI}${n}.webp`;
