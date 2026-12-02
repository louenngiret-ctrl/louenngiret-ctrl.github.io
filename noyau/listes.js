// Les outils « listes à états » (décision D19) : Projets, Loisirs, Formations, Professionnel, et le mur des Idées.
// Une liste à états = des fiches (éléments « donnee » de la page, un genre par page) qui passent d'un état à l'autre :
//   Projets       → genre « projet »      { titre, etat, echeance, etapes: [{ id, texte, fait }] }
//   Loisirs       → genre « loisir »      { titre, sorte, etat, note (1 à 5) }
//   Formations    → genre « formation »   { titre, organisme, etat, lien }
//   Professionnel → genre « candidature » { titre (poste), entreprise, etat, date, contact }
//   Idées         → genre « idee »        { texte, teinte } ; « En faire un projet » crée un projet et garde l'idée
import * as store from './store.js';
import { jour, lienOutil } from './organisation.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
const COURT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const joursDepuis = (iso) => Math.round((dateDe(jour()) - dateDe(iso)) / 864e5);
const donnees = async (page, genre) => (await store.parIndex('elements', 'malle', page).catch(() => [])).filter((e) => e.type === 'donnee' && e.genre === genre);
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}
const sur = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; } };

export const IDS = { projets: 'creation/projets', idees: 'creation/idees', loisirs: 'personnel/loisirs', formations: 'apprentissage/formations', pro: 'gestion/professionnel' };

/* ---------- La liste à états, commune ---------- */
// cfg : { page, genre, titre, objet, etats: [[id, nom]], champs: [{ nom, label, type, requis, large, options, place }],
//         sous(e) → html sous le titre, alerte(e) → texte du tampon ou '', etapes: bool, vide, ajout }
const filtres = new Map(); // le filtre choisi, par page, le temps de la session
function listeAEtats(cfg) {
  return async (zone, page, { toast }) => {
    const dessiner = async () => {
      const l = (await donnees(cfg.page, cfg.genre)).sort((a, b) => (b.modifie || 0) - (a.modifie || 0));
      const f = filtres.get(cfg.page) || 'tout';
      const vus = f === 'tout' ? l : l.filter((e) => e.etat === f);
      const nomEtat = (id) => (cfg.etats.find((x) => x[0] === id) || cfg.etats[0])[1];
      zone.innerHTML = `<section class="pm-objet pm-etats ${cfg.objet}" aria-labelledby="pm-t-${cfg.genre}">
        <h2 id="pm-t-${cfg.genre}">${esc(cfg.titre)}</h2>
        ${l.length ? `<div class="pm-filtres" role="group" aria-label="Montrer">${[['tout', 'Tout', l.length], ...cfg.etats.map(([id, nom]) => [id, nom, l.filter((e) => e.etat === id).length])].filter((x, i) => i === 0 || x[2])
          .map(([id, nom, n]) => `<button type="button" data-filtre="${id}" aria-pressed="${f === id}">${esc(nom)} <small>${n}</small></button>`).join('')}</div>` : ''}
        ${vus.length ? `<ul class="pm-cartes">${vus.map((e) => { const al = cfg.alerte?.(e) || ''; const et = e.etapes || [], fa = et.filter((x) => x.fait).length; return `<li class="pm-carte pm-etat-${esc(e.etat)}">
          <div class="pm-carte-tete"><b>${esc(e.titre)}</b>${al ? `<span class="pm-alerte">${esc(al)}</span>` : ''}</div>
          ${cfg.sous ? `<p class="pm-meta">${cfg.sous(e)}</p>` : ''}
          ${cfg.etapes ? `${et.length ? `<div class="pm-jauge" role="progressbar" aria-valuemin="0" aria-valuemax="${et.length}" aria-valuenow="${fa}" aria-label="Étapes faites"><span style="width:${Math.round(fa / et.length * 100)}%"></span></div>` : ''}
            <ul class="pm-etapes">${et.map((x) => `<li><label><input type="checkbox" data-etape="${esc(e.id)}" value="${esc(x.id)}"${x.fait ? ' checked' : ''}><span>${esc(x.texte)}</span></label></li>`).join('')}</ul>
            <form class="pm-ajout pm-ajout-etape" data-etape-ajout="${esc(e.id)}"><label class="sr" for="pm-et-${esc(e.id)}">Nouvelle étape pour « ${esc(e.titre)} »</label><input id="pm-et-${esc(e.id)}" name="t" placeholder="Une étape" autocomplete="off" maxlength="160" required><button class="btn-sobre">Ajouter</button></form>` : ''}
          <div class="pm-carte-pied"><label><span class="sr">État de « ${esc(e.titre)} »</span><select data-etat="${esc(e.id)}">${cfg.etats.map(([id, nom]) => `<option value="${id}"${e.etat === id ? ' selected' : ''}>${esc(nom)}</option>`).join('')}</select></label>
            ${cfg.actions ? cfg.actions(e) : ''}
            <button type="button" class="pm-petit-btn" data-jeter="${esc(e.id)}">Retirer</button></div>
        </li>`; }).join('')}</ul>` : `<p class="pm-vide">${l.length ? `Rien dans « ${esc(nomEtat(f))} ».` : esc(cfg.vide)}</p>`}
        <h3 class="pm-sous">${esc(cfg.ajout)}</h3>
        <form class="pm-form" data-ajout>${cfg.champs.map((c) => `<label${c.large ? ' class="pm-large"' : ''}><span>${esc(c.label)}</span>${c.type === 'select'
          ? `<select name="${c.nom}">${c.options.map(([id, nom]) => `<option value="${id}">${esc(nom)}</option>`).join('')}</select>`
          : `<input name="${c.nom}" type="${c.type || 'text'}"${c.requis ? ' required' : ''} maxlength="${c.max || 140}" autocomplete="off"${c.place ? ` placeholder="${esc(c.place)}"` : ''}${c.type === 'date' && c.auj ? ` value="${jour()}"` : ''}>`}</label>`).join('')}
          <button class="btn">Ajouter</button></form>
      </section>`;
    };
    zone.addEventListener('click', async (e) => {
      const fi = e.target.closest('[data-filtre]');
      if (fi) { filtres.set(cfg.page, fi.dataset.filtre); await dessiner(); $(`[data-filtre="${fi.dataset.filtre}"]`, zone)?.focus(); return; }
      if (cfg.clic && await cfg.clic(e, { dessiner, toast })) return;
      const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
      await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Retiré');
    });
    zone.addEventListener('change', async (e) => {
      const s = e.target.closest('[data-etat]');
      if (s) { await store.modifier(s.dataset.etat, { etat: s.value, ...(cfg.quandEtat?.(s.value) || {}) }); await dessiner(); $(`[data-etat="${CSS.escape(s.dataset.etat)}"]`, zone)?.focus(); toast?.(`Rangé dans « ${(cfg.etats.find((x) => x[0] === s.value) || [])[1]} »`); return; }
      const no = e.target.closest('[data-note]');
      if (no) { await store.modifier(no.dataset.note, { note: Number(no.value) || 0 }); await dessiner(); $(`[data-note="${CSS.escape(no.dataset.note)}"]`, zone)?.focus(); return; }
      const c = e.target.closest('[data-etape]');
      if (c) {
        const o = await store.lire('elements', c.dataset.etape); if (!o) return;
        await store.modifier(o.id, { etapes: (o.etapes || []).map((x) => (x.id === c.value ? { ...x, fait: c.checked } : x)) });
        await dessiner(); $(`[data-etape="${CSS.escape(o.id)}"][value="${CSS.escape(c.value)}"]`, zone)?.focus();
      }
    });
    zone.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ea = e.target.closest('[data-etape-ajout]');
      if (ea) {
        const t = ea.elements.t.value.trim(), o = await store.lire('elements', ea.dataset.etapeAjout); if (!t || !o) return;
        await store.modifier(o.id, { etapes: [...(o.etapes || []), { id: store.nouvelId(), texte: t, fait: false }] });
        await dessiner(); $(`#pm-et-${CSS.escape(o.id)}`, zone)?.focus(); return;
      }
      const f = new FormData(e.target), champs = {};
      cfg.champs.forEach((c) => { champs[c.nom] = String(f.get(c.nom) || '').trim(); });
      if (cfg.champs.some((c) => c.requis && !champs[c.nom])) return;
      await store.ajouter({ malle: cfg.page, type: 'donnee', genre: cfg.genre, etat: cfg.etats[0][0], ...(cfg.etapes ? { etapes: [] } : {}), ...champs, ...(cfg.preparer?.(champs) || {}) });
      filtres.set(cfg.page, 'tout');
      await dessiner(); toast?.('Ajouté');
    });
    return dessiner();
  };
}

/* ---------- Projets ---------- */
export const projets = listeAEtats({
  page: IDS.projets, genre: 'projet', titre: 'Mes projets', objet: 'pm-classeur', etapes: true,
  etats: [['idee', 'en idée'], ['en-cours', 'en cours'], ['pause', 'en pause'], ['fini', 'fini']],
  champs: [{ nom: 'titre', label: 'Nom du projet', requis: true, large: true, place: 'Court-métrage, fanzine…' }, { nom: 'echeance', label: 'Pour quand (si tu veux)', type: 'date' }],
  sous: (e) => [e.echeance ? `pour le ${esc(COURT.format(dateDe(e.echeance)))}` : '', (e.etapes || []).length ? (() => { const k = e.etapes.filter((x) => x.fait).length; return `${k} étape${k > 1 ? 's' : ''} faite${k > 1 ? 's' : ''} sur ${e.etapes.length}`; })() : ''].filter(Boolean).join(', ') || 'pas encore d’étape',
  alerte: (e) => (e.echeance && e.echeance < jour() && e.etat !== 'fini' ? 'date passée' : ''),
  vide: 'Aucun projet pour l’instant. Note le premier, même s’il n’est qu’une idée.', ajout: 'Nouveau projet',
});

/* ---------- Loisirs ---------- */
const SORTES = [['film', 'film'], ['serie', 'série'], ['livre', 'livre'], ['musique', 'musique'], ['jeu', 'jeu'], ['sortie', 'sortie'], ['autre', 'autre']];
export const loisirs = listeAEtats({
  page: IDS.loisirs, genre: 'loisir', titre: 'À voir, lire, écouter', objet: 'pm-billets',
  etats: [['envie', 'envie'], ['en-cours', 'en cours'], ['fini', 'fini']],
  champs: [{ nom: 'titre', label: 'Quoi', requis: true, large: true, place: 'Un film, un livre, un album…' }, { nom: 'sorte', label: 'Sorte', type: 'select', options: SORTES }],
  sous: (e) => `${esc((SORTES.find((x) => x[0] === e.sorte) || SORTES[6])[1])}${e.note ? ` · <span class="pm-etoiles" aria-label="${e.note} sur 5">${'★'.repeat(e.note)}${'☆'.repeat(5 - e.note)}</span>` : ''}`,
  actions: (e) => (e.etat === 'fini' ? `<label><span class="sr">Ta note pour « ${esc(e.titre)} »</span><select data-note="${esc(e.id)}"><option value="">ta note</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${e.note === n ? ' selected' : ''}>${n} sur 5</option>`).join('')}</select></label>` : ''),
  vide: 'Rien pour l’instant. Note ce qu’on t’a conseillé, avant de l’oublier.', ajout: 'Ajouter une envie',
});

/* ---------- Formations ---------- */
export const formations = listeAEtats({
  page: IDS.formations, genre: 'formation', titre: 'Mes formations', objet: 'pm-classeur',
  etats: [['a-suivre', 'à suivre'], ['en-cours', 'en cours'], ['finie', 'finie']],
  champs: [{ nom: 'titre', label: 'Formation', requis: true, large: true, place: 'Étalonnage, permis, anglais…' }, { nom: 'organisme', label: 'Où, avec qui' }, { nom: 'lien', label: 'Lien (si tu veux)', type: 'url', max: 400 }],
  sous: (e) => [e.organisme ? esc(e.organisme) : '', sur(e.lien) ? `<a href="${esc(sur(e.lien))}" target="_blank" rel="noopener">ouvrir le lien</a>` : ''].filter(Boolean).join(' · '),
  vide: 'Aucune formation notée.', ajout: 'Nouvelle formation',
});

/* ---------- Professionnel : les candidatures ---------- */
export const professionnel = listeAEtats({
  page: IDS.pro, genre: 'candidature', titre: 'Mes candidatures', objet: 'pm-classeur',
  etats: [['a-envoyer', 'à envoyer'], ['envoyee', 'envoyée'], ['entretien', 'entretien'], ['oui', 'acceptée'], ['non', 'refusée']],
  champs: [{ nom: 'titre', label: 'Poste', requis: true, large: true, place: 'Stage, alternance en montage…' }, { nom: 'entreprise', label: 'Entreprise', requis: true }, { nom: 'contact', label: 'Contact (si tu veux)' }],
  quandEtat: (etat) => (etat === 'envoyee' ? { date: jour() } : {}),
  sous: (e) => [esc(e.entreprise), e.date ? `envoyée le ${esc(COURT.format(dateDe(e.date)))}` : '', e.contact ? esc(e.contact) : ''].filter(Boolean).join(' · '),
  alerte: (e) => (e.etat === 'envoyee' && e.date && joursDepuis(e.date) >= 10 ? 'à relancer' : ''),
  vide: 'Aucune candidature pour l’instant.', ajout: 'Nouvelle candidature',
});

/* ---------- Idées : un mur de post-its ---------- */
const TEINTES = ['#f7e27c', '#f4b8c1', '#b9dcb0', '#bcd3ee', '#f3c89a'];
export async function idees(zone, page, { toast }) {
  const dessiner = async () => {
    const l = (await donnees(IDS.idees, 'idee')).sort((a, b) => (b.cree || 0) - (a.cree || 0));
    zone.innerHTML = `<section class="pm-mur" aria-labelledby="pm-t-idees">
      <h2 id="pm-t-idees" class="pm-titre-seul">Le mur des idées</h2>
      <form class="pm-objet pm-ajout pm-ajout-idee" data-ajout><label class="sr" for="pm-idee">Une idée</label>
        <textarea id="pm-idee" name="t" rows="2" maxlength="600" placeholder="Une idée, même à moitié" required></textarea>
        <button class="btn">Punaiser</button></form>
      ${l.length ? `<ul class="pm-postits">${l.map((x, i) => `<li class="pm-idee" style="--fond-idee:${TEINTES[(x.teinte ?? i) % TEINTES.length]};--r:${[-2, 1.5, -1, 2.2, -0.6][i % 5]}deg">
        <p>${esc(x.texte)}</p>
        <small>${esc(COURT.format(new Date(x.cree || Date.now())))}${x.projet ? ' · devenue un projet' : ''}</small>
        <div class="pm-idee-pied">${x.projet ? `<a href="${esc(lienOutil(IDS.projets))}">Voir le projet</a>` : `<button type="button" class="pm-petit-btn" data-projet="${esc(x.id)}">En faire un projet</button>`}
          <button type="button" class="pm-petit-btn" data-jeter="${esc(x.id)}">Décrocher</button></div></li>`).join('')}</ul>`
        : '<p class="pm-vide pm-vide-mur">Le mur est vide. Punaise ta première idée.</p>'}
    </section>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = e.target.elements.t.value.trim(); if (!t) return;
    await store.ajouter({ malle: IDS.idees, type: 'donnee', genre: 'idee', texte: t, titre: t.slice(0, 80), teinte: Math.floor(Math.random() * TEINTES.length) });
    await dessiner(); $('#pm-idee', zone)?.focus(); toast?.('Idée punaisée');
  });
  zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.id === 'pm-idee') e.target.form.requestSubmit(); });
  zone.addEventListener('click', async (e) => {
    const p = e.target.closest('[data-projet]');
    if (p) {
      const x = await store.lire('elements', p.dataset.projet); if (!x) return;
      const pr = await store.ajouter({ malle: IDS.projets, type: 'donnee', genre: 'projet', titre: x.texte.split('\n')[0].slice(0, 120), etat: 'idee', etapes: [], echeance: '' });
      await store.modifier(x.id, { projet: pr.id });
      await dessiner(); toast?.('Ajoutée à tes projets'); return;
    }
    const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
    await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Idée décrochée');
  });
  return dessiner();
}

export const OUTILS = { [IDS.projets]: projets, [IDS.idees]: idees, [IDS.loisirs]: loisirs, [IDS.formations]: formations, [IDS.pro]: professionnel };
