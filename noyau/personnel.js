// Les outils de Réflexions, Moodboard et Social (décision D19 : au-dessus des notes de la page) :
//   Réflexions → genre « pensee »   { texte, question } : des billets pliés, datés
//   Moodboard  → genre « image »    { fichier: Blob (réduite à 1400 px), legende }
//   Social     → genre « personne » { titre (nom), relation, anniversaire (AAAA-MM-JJ ou --MM-JJ), contact (dernier jour où vous vous êtes parlé), note }
import * as store from './store.js';
import { jour } from './organisation.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateDe = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return new Date(a, (m || 1) - 1, j || 1); };
const LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const JM = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
const joursDepuis = (iso) => Math.round((dateDe(jour()) - dateDe(iso)) / 864e5);
const donnees = async (page, genre) => (await store.parIndex('elements', 'malle', page).catch(() => [])).filter((e) => e.type === 'donnee' && e.genre === genre);
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}

export const IDS = { reflexions: 'personnel/reflexions', moodboard: 'personnel/moodboard', social: 'personnel/social' };

/* ---------- Réflexions : des billets pliés, et une question pour démarrer si tu veux ---------- */
const QUESTIONS = [
  'Qu’est-ce qui t’a occupé l’esprit aujourd’hui ?', 'Qu’est-ce que tu as réussi, même un peu ?', 'Qu’est-ce que tu aimerais dire à quelqu’un sans oser ?',
  'Qu’est-ce qui t’a fait du bien cette semaine ?', 'Qu’est-ce qui te pèse, et pourquoi ?', 'Qu’as-tu appris sur toi récemment ?',
  'Qu’est-ce que tu veux garder de cette période ?', 'Si tout allait bien dans un an, à quoi ça ressemblerait ?',
];
let question = -1;
export async function reflexions(zone, page, { toast }) {
  const dessiner = async (brouillon = '') => {
    const l = (await donnees(IDS.reflexions, 'pensee')).sort((a, b) => (b.cree || 0) - (a.cree || 0));
    const q = question >= 0 ? QUESTIONS[question] : '';
    zone.innerHTML = `<section class="pm-objet pm-pensees" aria-labelledby="pm-t-pens">
      <h2 id="pm-t-pens">Ce qui tourne dans ma tête</h2>
      <form data-ajout class="pm-pensee-form">
        ${q ? `<p class="pm-question">${esc(q)}</p>` : ''}
        <label class="sr" for="pm-pens">Ta pensée</label>
        <textarea id="pm-pens" name="t" rows="4" maxlength="4000" placeholder="Pose-la ici, sans te relire" required>${esc(brouillon)}</textarea>
        <div class="pm-actions"><button class="btn">Plier et garder</button>
          <button type="button" class="pm-petit-btn" data-question>${q ? 'Une autre question' : 'Une question pour démarrer ?'}</button>
          ${q ? '<button type="button" class="pm-petit-btn" data-sans>Sans question</button>' : ''}</div>
      </form>
      ${l.length ? `<ul class="pm-billets-plies">${l.slice(0, 50).map((x, i) => `<li style="--r:${[-1.2, 0.8, -0.4, 1.4][i % 4]}deg">
        ${x.question ? `<p class="pm-question">${esc(x.question)}</p>` : ''}<p class="pm-pensee">${esc(x.texte)}</p>
        <div class="pm-pensee-pied"><small>${esc(LONG.format(new Date(x.cree || Date.now())))}</small><button type="button" class="pm-petit-btn" data-jeter="${esc(x.id)}">Déchirer</button></div></li>`).join('')}</ul>`
        : '<p class="pm-vide">Aucun billet pour l’instant.</p>'}
    </section>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = e.target.elements.t.value.trim(); if (!t) return;
    await store.ajouter({ malle: IDS.reflexions, type: 'donnee', genre: 'pensee', texte: t, titre: t.slice(0, 80), question: question >= 0 ? QUESTIONS[question] : '' });
    question = -1; await dessiner(); toast?.('Pensée gardée');
  });
  zone.addEventListener('click', async (e) => {
    const brouillon = () => $('#pm-pens', zone)?.value || '';
    if (e.target.closest('[data-question]')) { question = (question + 1 + Math.floor(Math.random() * (QUESTIONS.length - 1))) % QUESTIONS.length; await dessiner(brouillon()); $('[data-question]', zone)?.focus(); return; }
    if (e.target.closest('[data-sans]')) { question = -1; await dessiner(brouillon()); $('#pm-pens', zone)?.focus(); return; }
    const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
    await store.supprimer(b.dataset.jeter); await dessiner(brouillon()); toast?.('Billet déchiré');
  });
  return dessiner();
}

/* ---------- Moodboard : des images épinglées, réduites pour ne pas remplir l'appareil ---------- */
async function reduire(f, max = 1400) {
  try {
    const img = await createImageBitmap(f);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    if (k === 1 && f.size < 600e3) { img.close?.(); return f; }
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img.close?.();
    const b = await new Promise((r) => c.toBlob(r, 'image/webp', 0.84));
    return b && b.size < f.size ? b : f;
  } catch (e) { return f; }
}
let urls = [];
export async function moodboard(zone, page, { toast }) {
  const dessiner = async () => {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    const l = (await donnees(IDS.moodboard, 'image')).filter((x) => x.fichier instanceof Blob).sort((a, b) => (b.cree || 0) - (a.cree || 0));
    zone.innerHTML = `<section class="pm-planche" aria-labelledby="pm-t-mood">
      <h2 id="pm-t-mood" class="pm-titre-seul">Ma planche</h2>
      <label class="btn pm-epingler"><input type="file" accept="image/*" multiple data-images class="fichier-cache"><span>Épingler des images</span></label>
      ${l.length ? `<ul class="pm-images">${l.map((x, i) => { const u = URL.createObjectURL(x.fichier); urls.push(u); return `<li style="--r:${[-2, 1.5, -0.8, 2.4, -1.6][i % 5]}deg">
        <span class="scotch" aria-hidden="true"></span><img src="${u}" alt="${esc(x.legende || 'Image du moodboard')}" loading="lazy">
        <input class="pm-legende" data-legende="${esc(x.id)}" value="${esc(x.legende || '')}" maxlength="80" placeholder="un mot ?" aria-label="Légende">
        <button type="button" class="pm-petit-btn" data-jeter="${esc(x.id)}">Décrocher</button></li>`; }).join('')}</ul>`
        : '<p class="pm-vide pm-vide-mur">La planche est vide. Épingle des images, des couleurs, des envies : elles restent sur ton appareil.</p>'}
    </section>`;
  };
  zone.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-images]');
    if (inp && inp.files.length) {
      const fs = [...inp.files].filter((f) => /^image\//.test(f.type));
      for (const f of fs) await store.ajouter({ malle: IDS.moodboard, type: 'donnee', genre: 'image', fichier: await reduire(f), legende: '', titre: '' });
      await dessiner(); toast?.(fs.length > 1 ? `${fs.length} images épinglées` : 'Image épinglée'); return;
    }
    const lg = e.target.closest('[data-legende]');
    if (lg) { const v = lg.value.trim(); await store.modifier(lg.dataset.legende, { legende: v, titre: v }); toast?.('Légende gardée'); }
  });
  zone.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
    await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Image décrochée');
  });
  return dessiner();
}

/* ---------- Social : le carnet d'adresses du cœur (anniversaires, nouvelles à prendre) ---------- */
export const prochainAnniv = (iso, depuis = jour()) => {
  const m = String(iso || '').match(/(\d{2})-(\d{2})$/); if (!m) return null;
  const a = Number(depuis.slice(0, 4)); let d = `${a}-${m[1]}-${m[2]}`;
  if (d < depuis) d = `${a + 1}-${m[1]}-${m[2]}`;
  return { date: d, dans: -joursDepuis(d) };
};
export const lirePersonnes = () => donnees(IDS.social, 'personne');
export async function social(zone, page, { toast }) {
  const dessiner = async () => {
    const l = await lirePersonnes(), auj = jour();
    const annivs = l.map((p) => ({ p, a: prochainAnniv(p.anniversaire) })).filter((x) => x.a && x.a.dans <= 30).sort((x, y) => x.a.dans - y.a.dans);
    const tri = [...l].sort((a, b) => (a.contact || '0').localeCompare(b.contact || '0') || String(a.titre).localeCompare(String(b.titre), 'fr'));
    const nouvelles = (p) => { if (!p.contact) return 'pas encore de nouvelles notées'; const j = joursDepuis(p.contact); return j <= 0 ? 'vous vous êtes parlé aujourd’hui' : j === 1 ? 'parlé hier' : `pas de nouvelles depuis ${j} jours`; };
    zone.innerHTML = `<section class="pm-objet pm-repertoire" aria-labelledby="pm-t-soc">
      <h2 id="pm-t-soc">Mes gens</h2>
      ${annivs.length ? `<div class="pm-annivs"><h3>Anniversaires bientôt</h3><ul>${annivs.map(({ p, a }) => `<li><b>${esc(p.titre)}</b> <span>${a.dans === 0 ? 'aujourd’hui !' : a.dans === 1 ? 'demain' : `le ${esc(JM.format(dateDe(a.date)))}, dans ${a.dans} jours`}</span></li>`).join('')}</ul></div>` : ''}
      ${tri.length ? `<ul class="pm-cartes pm-gens">${tri.map((p) => { const j = p.contact ? joursDepuis(p.contact) : 999; return `<li class="pm-carte">
        <div class="pm-carte-tete"><b>${esc(p.titre)}</b>${p.contact && j >= 30 ? '<span class="pm-alerte">prendre des nouvelles</span>' : ''}</div>
        <p class="pm-meta">${[p.relation ? esc(p.relation) : '', p.anniversaire ? `anniversaire le ${esc(JM.format(dateDe(prochainAnniv(p.anniversaire).date)))}` : '', esc(nouvelles(p))].filter(Boolean).join(' · ')}</p>
        ${p.note ? `<p class="pm-note-perso">${esc(p.note)}</p>` : ''}
        <div class="pm-carte-pied"><button type="button" class="btn-sobre" data-parle="${esc(p.id)}"${p.contact === auj ? ' disabled' : ''}>On s’est parlé</button>
          <button type="button" class="pm-petit-btn" data-jeter="${esc(p.id)}">Retirer</button></div></li>`; }).join('')}</ul>`
        : '<p class="pm-vide">Personne pour l’instant. Ajoute les gens à qui tu tiens, et leurs anniversaires.</p>'}
      <h3 class="pm-sous">Ajouter quelqu’un</h3>
      <form class="pm-form" data-ajout>
        <label><span>Prénom, nom</span><input name="titre" required maxlength="80" autocomplete="off"></label>
        <label><span>Qui c’est pour toi</span><input name="relation" maxlength="60" autocomplete="off" placeholder="amie, cousin…"></label>
        <label><span>Anniversaire (si tu veux)</span><input name="anniversaire" type="date"></label>
        <label><span>Un mot à retenir</span><input name="note" maxlength="200" autocomplete="off" placeholder="aime le thé au jasmin"></label>
        <button class="btn">Ajouter</button>
      </form>
    </section>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim(); if (!v('titre')) return;
    await store.ajouter({ malle: IDS.social, type: 'donnee', genre: 'personne', titre: v('titre'), relation: v('relation'), anniversaire: v('anniversaire'), note: v('note'), contact: '' });
    await dessiner(); toast?.('Ajouté à tes gens');
  });
  zone.addEventListener('click', async (e) => {
    const pa = e.target.closest('[data-parle]');
    if (pa) { await store.modifier(pa.dataset.parle, { contact: jour() }); await dessiner(); toast?.('Noté pour aujourd’hui'); return; }
    const b = e.target.closest('[data-jeter]'); if (!b || !surDeuxAppuis(b)) return;
    await store.supprimer(b.dataset.jeter); await dessiner(); toast?.('Retiré');
  });
  return dessiner();
}

export const OUTILS = { [IDS.reflexions]: reflexions, [IDS.moodboard]: moodboard, [IDS.social]: social };
