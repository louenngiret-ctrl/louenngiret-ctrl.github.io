// Le foyer de Passions et découvertes et ses trois pièces à part :
//   le foyer (dans le hall) : la télé « Surprends-moi » entourée de cassettes, la roue à tirer au sort, le défi de la
//     semaine, le générateur de soirées à thème ;
//   #/passions/calendrier : les découvertes au fil des mois ;
//   #/passions/souvenirs : la boîte à souvenirs (tickets, billets, entrées, photos) ;
//   #/passions/mur : le mur des œuvres préférées, en cadres.
import { esc, jour, dateDe, COURT, pluriel, SORTES, ONGLETS, ongletDeSorte, lire, ajouter, modifier, jeter, lireUn, reduireImage,
  SOIREES, ROUE_DEPART, IDEES_SURPRISE, SORTES_SOUVENIR, defiDeLaSemaine, versAgenda } from './passions-donnees.js';
import { IMG } from './passions.js';

const $ = (s, r = document) => r.querySelector(s);
const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}
const lienFiche = (e) => `#/passions/${ongletDeSorte(e.sorte)}?fiche=${encodeURIComponent(e.id)}`;

/* ---------- Le foyer ---------- */
export async function rendreFoyer(zone, { toast }) {
  const roues = await lire('roue');
  let roue = roues[0] || null, angle = 0, soiree = null;
  const defi = defiDeLaSemaine();
  const parts = () => (roue?.parts?.length ? roue.parts : ROUE_DEPART);
  const COUL = ['#8e1c26', '#d7a948', '#5f7d36', '#e7b7b0', '#2f3b5c', '#c4623f', '#7fa48a', '#5b3a6e', '#b9a0d8', '#9a6a34'];
  const svgRoue = (l) => {
    const n = l.length, r = 100, a = (2 * Math.PI) / n;
    return `<svg viewBox="-110 -110 220 220" class="ps-roue-svg" aria-hidden="true"><g data-tourne style="transform:rotate(${angle}deg)">${l.map((t, i) => {
      const a0 = i * a - Math.PI / 2, a1 = a0 + a, x0 = r * Math.cos(a0), y0 = r * Math.sin(a0), x1 = r * Math.cos(a1), y1 = r * Math.sin(a1), m = a0 + a / 2;
      const mot = t.length > 14 ? `${t.slice(0, 13).trim()}…` : t;
      return `<path d="M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}z" fill="${COUL[i % COUL.length]}" stroke="#2a1a10" stroke-width="1.2"/>
        <text transform="rotate(${(m * 180 / Math.PI).toFixed(2)}) translate(58 0)" text-anchor="middle" dominant-baseline="middle" fill="${[3, 6, 8].includes(i % COUL.length) ? '#2a1a10' : '#fff6e6'}" font-size="${n > 10 ? 6.5 : 7.5}">${esc(mot)}</text>`;
    }).join('')}</g><circle r="12" fill="#d7a948" stroke="#6b4a12" stroke-width="2"/><circle r="104" fill="none" stroke="#d7a948" stroke-width="5"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${(104 * Math.cos(i * Math.PI / 12)).toFixed(1)}" cy="${(104 * Math.sin(i * Math.PI / 12)).toFixed(1)}" r="2.6" fill="#fff3c4"/>`).join('')}</svg>`;
  };
  const choisirSoiree = async () => {
    const s = auHasard(SOIREES.filter((x) => x !== soiree?.base));
    const aVoir = (await lire('loisir')).filter((e) => ['film', 'serie', 'anime'].includes(e.sorte) && e.etat === 'envie');
    const miens = aVoir.filter((e) => (e.genres || []).some((g) => s.genres.includes(g)));
    soiree = { base: s, miens: (miens.length ? miens : aVoir).sort(() => Math.random() - 0.5).slice(0, 2) };
  };
  await choisirSoiree();
  const dessiner = () => {
    const s = soiree.base;
    zone.innerHTML = `
    <article class="ps-tele" aria-labelledby="ps-tele-t">
      <h3 id="ps-tele-t" class="ps-sr-titre">Surprends-moi</h3>
      <button type="button" class="ps-tele-btn" data-surprise aria-describedby="ps-tele-res">
        <img src="${IMG('tele-vhs')}" alt="" aria-hidden="true">
        <span class="ps-ecran" aria-hidden="true"><span class="ps-neige"></span><span class="ps-ecran-txt" data-ecran>Appuie</span></span>
        <span class="ps-tele-etiquette">Surprends-moi</span>
      </button>
      <div class="ps-tele-res" id="ps-tele-res" aria-live="polite" data-tele-res><p class="ps-petit">La télé pioche dans tes listes « à voir », « à lire », tes sorties et ta bucket list.</p></div>
    </article>
    <article class="ps-roue" aria-labelledby="ps-roue-t">
      <h3 id="ps-roue-t" class="ps-carton">La roue</h3>
      <div class="ps-roue-cadre"><span class="ps-roue-fleche" aria-hidden="true"></span>${svgRoue(parts())}</div>
      <p class="ps-roue-res" aria-live="polite" data-roue-res></p>
      <div class="ps-actions"><button type="button" class="btn" data-tourner>Tourner</button><button type="button" class="btn-sobre" data-roue-edit aria-expanded="false">Changer les cases</button><button type="button" class="btn-sobre" data-roue-mes>Avec mes envies</button></div>
      <form class="ps-roue-form" data-roue-form hidden><label><span>Une case par ligne (2 à 16)</span><textarea name="parts" rows="8" maxlength="2000">${esc(parts().join('\n'))}</textarea></label><button class="btn">Garder cette roue</button></form>
    </article>
    <article class="ps-defi-mini" aria-labelledby="ps-defi-mini-t">
      <img src="${IMG('time')}" alt="" aria-hidden="true">
      <h3 id="ps-defi-mini-t" class="ps-carton">Défi de la semaine</h3>
      <p>${esc(defi.texte)}</p>
      <a class="pm-petit-btn" href="#/passions/bucket">Le relever</a>
    </article>
    <article class="ps-soiree" aria-labelledby="ps-soiree-t">
      <span class="ps-soiree-ticket" aria-hidden="true"><img src="${IMG('movie-night')}" alt=""></span>
      <h3 id="ps-soiree-t" class="ps-carton">Ce soir, une soirée à thème</h3>
      <div class="ps-programme-soiree" aria-live="polite">
        <h4>${esc(s.titre)}</h4>
        <p class="ps-ambiance">${esc(s.ambiance)}</p>
        <dl>
          <dt>À voir</dt><dd>${soiree.miens.length ? `${soiree.miens.map((e) => `<a href="${lienFiche(e)}">${esc(e.titre)}</a>`).join(', ')} <small>(dans ta liste)</small>, ou ` : ''}${s.films.map(esc).join(', ')}</dd>
          <dt>Musique</dt><dd>${esc(s.musique)}</dd><dt>Déco</dt><dd>${esc(s.deco)}</dd><dt>Activité</dt><dd>${esc(s.activite)}</dd><dt>À table</dt><dd>${esc(s.repas)}</dd>
        </dl>
      </div>
      <div class="ps-actions"><button type="button" class="btn-sobre" data-soiree>Une autre soirée</button>
        <label class="ps-planning"><span>La prévoir le</span><input type="date" data-soiree-date min="${jour()}"></label></div>
    </article>`;
  };
  dessiner();
  zone.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-surprise]')) {
      const [l, b] = await Promise.all([lire('loisir'), lire('bucket')]);
      const pioche = [...l.filter((x) => x.etat === 'envie').map((x) => ({ quoi: SORTES[x.sorte] || 'envie', titre: x.titre, lien: lienFiche(x) })),
        ...b.filter((x) => x.etat !== 'fait').map((x) => ({ quoi: 'bucket list', titre: x.titre, lien: '#/passions/bucket' }))];
      const p = pioche.length ? auHasard(pioche) : (([quoi, titre]) => ({ quoi, titre, lien: '' }))(auHasard(IDEES_SURPRISE));
      const ecran = $('[data-ecran]', zone), tele = $('.ps-tele', zone);
      tele.classList.remove('ps-allume'); void tele.offsetWidth; tele.classList.add('ps-allume');
      ecran.textContent = p.quoi;
      $('[data-tele-res]', zone).innerHTML = `<p class="ps-vhs"><small>${esc(p.quoi)}</small><b>${esc(p.titre)}</b></p>${p.lien ? `<a class="pm-petit-btn" href="${p.lien}">Ouvrir</a>` : ''}${pioche.length ? '' : '<p class="ps-petit">Tes listes sont encore vides : voilà une idée de la maison.</p>'}`;
      return;
    }
    if (t.closest('[data-tourner]')) {
      const l = parts(), i = Math.floor(Math.random() * l.length), part = 360 / l.length;
      // la case i doit finir sous la flèche (en haut) : on tourne de plusieurs tours, plus l'écart
      angle = angle - (angle % 360) + 360 * 5 + (360 - (i * part + part / 2));
      const g = $('[data-tourne]', zone), res = $('[data-roue-res]', zone);
      res.textContent = '';
      g.style.transition = reduit() ? 'none' : 'transform 2.6s cubic-bezier(.17,.67,.2,1)';
      g.style.transform = `rotate(${angle}deg)`;
      setTimeout(() => { res.textContent = l[i]; }, reduit() ? 0 : 2650);
      return;
    }
    const ed = t.closest('[data-roue-edit]'); if (ed) { const f = $('[data-roue-form]', zone); f.hidden = !f.hidden; ed.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) f.elements.parts.focus(); return; }
    if (t.closest('[data-roue-mes]')) {
      const [l, b] = await Promise.all([lire('loisir'), lire('bucket')]);
      const l2 = [...l.filter((x) => x.etat === 'envie').map((x) => x.titre), ...b.filter((x) => x.etat !== 'fait').map((x) => x.titre)].sort(() => Math.random() - 0.5).slice(0, 10);
      if (l2.length < 2) { toast?.('Ajoute d’abord quelques envies dans tes salles'); return; }
      roue = roue ? { ...roue, parts: l2 } : { parts: l2 }; angle = 0; dessiner(); toast?.('La roue tourne avec tes envies (pas encore gardée)'); return;
    }
    if (t.closest('[data-soiree]')) { await choisirSoiree(); dessiner(); $('[data-soiree]', zone)?.focus(); }
  });
  zone.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!e.target.matches('[data-roue-form]')) return;
    const l = e.target.elements.parts.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 16);
    if (l.length < 2) { toast?.('Il faut au moins deux cases'); return; }
    if (roue?.id) await modifier(roue.id, { parts: l }); else roue = await ajouter('roue', { titre: 'Ma roue', parts: l });
    roue.parts = l; angle = 0; dessiner(); toast?.('Roue gardée');
  });
  zone.addEventListener('change', async (e) => {
    const d = e.target.closest('[data-soiree-date]'); if (!d || !d.value) return;
    await versAgenda({ titre: `Soirée : ${soiree.base.titre}`, date: d.value, heure: '20:30' });
    toast?.(`Soirée au calendrier le ${COURT.format(dateDe(d.value))}`);
  });
}

/* ---------- Les trois pièces à part ---------- */
export async function rendrePlus(zone, quoi, ctx) {
  if (quoi === 'calendrier') return calendrier(zone, ctx);
  if (quoi === 'souvenirs') return souvenirs(zone, ctx);
  return mur(zone, ctx);
}

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const deux = (n) => String(n).padStart(2, '0');
async function calendrier(zone) {
  let curseur = new Date(); curseur.setDate(1);
  let choisi = jour();
  const [l, s, b] = await Promise.all([lire('loisir'), lire('souvenir'), lire('bucket')]);
  const evts = [];
  l.forEach((e) => { if (e.date && e.etat === 'fini') evts.push({ d: e.date, t: e.titre, quoi: SORTES[e.sorte] || '', o: ongletDeSorte(e.sorte), lien: lienFiche(e) }); if (e.prevu && e.etat !== 'fini') evts.push({ d: e.prevu, t: e.titre, quoi: `${SORTES[e.sorte] || 'sortie'} prévue`, o: 'going-out', lien: lienFiche(e) }); });
  s.forEach((e) => e.date && evts.push({ d: e.date, t: e.titre, quoi: 'souvenir', o: 'souvenirs', lien: '#/passions/souvenirs' }));
  b.forEach((e) => { if (e.fait) evts.push({ d: e.fait, t: e.titre, quoi: 'bucket list réalisée', o: 'bucket', lien: '#/passions/bucket' }); else if (e.date) evts.push({ d: e.date, t: e.titre, quoi: 'bucket list prévue', o: 'bucket', lien: '#/passions/bucket' }); });
  const teinte = (o) => (ONGLETS.find((x) => x.id === o)?.teinte) || (o === 'souvenirs' ? '#b3261e' : '#5d4a3b');
  const dessiner = () => {
    const an = curseur.getFullYear(), m = curseur.getMonth(), prefixe = `${an}-${deux(m + 1)}`;
    const premier = (new Date(an, m, 1).getDay() + 6) % 7, nb = new Date(an, m + 1, 0).getDate();
    const duMois = evts.filter((e) => e.d.startsWith(prefixe));
    const parO = {}; duMois.forEach((e) => { parO[e.quoi] = (parO[e.quoi] || 0) + 1; });
    const cases = [];
    for (let i = 0; i < premier; i++) cases.push('<li class="ps-cal-vide" aria-hidden="true"></li>');
    for (let j = 1; j <= nb; j++) {
      const d = `${prefixe}-${deux(j)}`, ici = duMois.filter((e) => e.d === d);
      cases.push(`<li><button type="button" class="ps-cal-j${d === jour() ? ' ps-auj' : ''}" data-jour="${d}" aria-pressed="${d === choisi}" aria-label="${j}${ici.length ? `, ${pluriel(ici.length, 'découverte')}` : ''}"><b>${j}</b>${ici.slice(0, 4).map((e) => `<i style="--t:${teinte(e.o)}" title="${esc(e.t)}"></i>`).join('')}${ici.length > 4 ? '<small>+</small>' : ''}</button></li>`);
    }
    const duJour = evts.filter((e) => e.d === choisi);
    zone.innerHTML = `<div class="ps-salle ps-calendrier">
      <div class="ps-decor-salle" aria-hidden="true">${['horloge-romaine', 'montre-gousset', 'engrenages-horloge', 'roue-engrenage', 'engrenage-dore', 'engrenage-vert', 'sablier', 'pleine-lune', 'horloge-molle'].map((x, i) => `<img class="ps-d ps-d${i}" src="${IMG(x)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-cal" aria-labelledby="ps-cal-t">
        <div class="ps-cal-tete"><button type="button" class="btn-sobre" data-mois="-1" aria-label="Mois précédent">‹</button><h2 id="ps-cal-t" class="ps-h">${esc(MOIS.format(curseur))}</h2><button type="button" class="btn-sobre" data-mois="1" aria-label="Mois suivant">›</button></div>
        <p class="ps-cal-resume">${duMois.length ? Object.entries(parO).map(([k, n]) => `${n} ${esc(k)}`).join(', ') : 'Rien de noté ce mois-ci.'}</p>
        <ol class="ps-cal-jours" aria-hidden="true">${JOURS.map((j) => `<li>${j}</li>`).join('')}</ol>
        <ol class="ps-cal-grille">${cases.join('')}</ol>
        <div class="ps-cal-legende">${ONGLETS.filter((o) => evts.some((e) => e.o === o.id)).map((o) => `<span><i style="--t:${o.teinte}"></i>${esc(o.nom)}</span>`).join('')}${evts.some((e) => e.o === 'souvenirs') ? '<span><i style="--t:#b3261e"></i>Souvenirs</span>' : ''}</div>
      </section>
      <section class="ps-cal-jour" aria-labelledby="ps-cal-j-t" aria-live="polite">
        <h2 id="ps-cal-j-t" class="ps-h">${esc(COURT.format(dateDe(choisi)))}</h2>
        ${duJour.length ? `<ul class="ps-cal-liste">${duJour.map((e) => `<li style="--t:${teinte(e.o)}"><small>${esc(e.quoi)}</small><a href="${e.lien}">${esc(e.t)}</a></li>`).join('')}</ul>` : '<p class="ps-vide">Rien ce jour-là.</p>'}
      </section>
    </div>`;
  };
  zone.addEventListener('click', (e) => {
    const mo = e.target.closest('[data-mois]'); if (mo) { curseur.setMonth(curseur.getMonth() + Number(mo.dataset.mois)); dessiner(); $(`[data-mois="${mo.dataset.mois}"]`, zone)?.focus(); return; }
    const j = e.target.closest('[data-jour]'); if (j) { choisi = j.dataset.jour; dessiner(); $(`[data-jour="${choisi}"]`, zone)?.focus(); }
  });
  dessiner();
}

async function souvenirs(zone, { toast }) {
  let filtre = 'tout';
  const urls = [];
  const dessiner = async () => {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const l = (await lire('souvenir')).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const vus = filtre === 'tout' ? l : l.filter((x) => x.sorte === filtre);
    zone.innerHTML = `<div class="ps-salle ps-souvenirs">
      <div class="ps-decor-salle" aria-hidden="true">${['tickets-admit', 'ticket-creme', 'ticket-jaune', 'ticket-cinema', 'timbre-helvetia', 'billet-totoro', 'memories', 'appareil-ancien', 'bouteille-message'].map((x, i) => `<img class="ps-d ps-d${i}" src="${IMG(x)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-boite" aria-labelledby="ps-sv-t">
        <h2 id="ps-sv-t" class="ps-h">La boîte à souvenirs <small>${pluriel(l.length, 'souvenir')}</small></h2>
        <form class="ps-ajout ps-ajout-souvenir" data-ajout>
          <label class="ps-large"><span>Quoi</span><input name="titre" required maxlength="160" placeholder="Le film, le spectacle, l’expo…"></label>
          <label><span>Sorte</span><select name="sorte">${SORTES_SOUVENIR.map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></label>
          <label><span>Le</span><input type="date" name="date" value="${jour()}"></label>
          <label><span>Où</span><input name="lieu" maxlength="120"></label>
          <label><span>Avec qui</span><input name="avec" maxlength="120"></label>
          <label class="ps-large"><span>Ce que je veux garder</span><textarea name="note" rows="2" maxlength="2000"></textarea></label>
          <label class="btn-sobre ps-import-btn"><input type="file" accept="image/*" name="image" hidden><span>Photo du ticket (si tu veux)</span></label>
          <button class="btn">Ranger dans la boîte</button>
        </form>
        ${l.length ? `<div class="ps-filtres"><div role="group" aria-label="Montrer"><button type="button" data-filtre="tout" aria-pressed="${filtre === 'tout'}">tout</button>${SORTES_SOUVENIR.filter(([i]) => l.some((x) => x.sorte === i)).map(([i, n]) => `<button type="button" data-filtre="${i}" aria-pressed="${filtre === i}">${esc(n)}</button>`).join('')}</div></div>` : ''}
        ${vus.length ? `<ul class="ps-tickets">${vus.map((x, i) => { let u = ''; if (x.image instanceof Blob) { u = URL.createObjectURL(x.image); urls.push(u); } return `<li class="ps-ticket ps-t-${esc(x.sorte)}" style="--r:${[-2, 1.4, -0.8, 1.8, -1.2, 0.6][i % 6]}deg">
          ${u ? `<img src="${u}" alt="Photo : ${esc(x.titre)}">` : ''}
          <div class="ps-ticket-texte"><small>${esc((SORTES_SOUVENIR.find((s) => s[0] === x.sorte) || SORTES_SOUVENIR[5])[1])}</small><b>${esc(x.titre)}</b>
            <span>${[x.date ? COURT.format(dateDe(x.date)) : '', x.lieu, x.avec ? `avec ${x.avec}` : ''].filter(Boolean).map(esc).join(' · ')}</span>
            ${x.note ? `<p>${esc(x.note)}</p>` : ''}</div>
          <span class="ps-talon" aria-hidden="true">N° ${String(1000 + (i * 37) % 9000).padStart(4, '0')}</span>
          <button type="button" class="pm-petit-btn ps-ticket-jeter" data-jeter="${esc(x.id)}">Retirer</button></li>`; }).join('')}</ul>`
          : '<p class="ps-vide">La boîte est vide. Garde ici tes tickets de cinéma, billets de spectacle et entrées de musée.</p>'}
      </section>
    </div>`;
  };
  zone.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; if (!f.matches('[data-ajout]')) return;
    const d = new FormData(f), s = (k) => String(d.get(k) || '').trim(); if (!s('titre')) return;
    const img = await reduireImage(f.elements.image.files[0], 1000);
    await ajouter('souvenir', { titre: s('titre'), sorte: s('sorte'), date: s('date'), lieu: s('lieu'), avec: s('avec'), note: s('note'), ...(img ? { image: img } : {}) });
    filtre = 'tout'; await dessiner(); toast?.('Rangé dans la boîte');
  });
  zone.addEventListener('change', (e) => { const i = e.target.closest('input[name="image"]'); if (i?.files[0]) i.nextElementSibling.textContent = `Photo : ${i.files[0].name}`; });
  zone.addEventListener('click', async (e) => {
    const fi = e.target.closest('[data-filtre]'); if (fi) { filtre = fi.dataset.filtre; await dessiner(); return; }
    const j = e.target.closest('[data-jeter]'); if (j) { if (!surDeuxAppuis(j)) return; await jeter(j.dataset.jeter); await dessiner(); toast?.('Souvenir retiré'); }
  });
  return dessiner();
}

async function mur(zone, { toast }) {
  const urls = [];
  const dessiner = async () => {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const l = await lire('loisir'), favs = l.filter((e) => e.favori).sort((a, b) => (b.note || 0) - (a.note || 0));
    const idees = l.filter((e) => !e.favori && e.etat === 'fini' && Number(e.note) >= 4).sort((a, b) => b.note - a.note).slice(0, 12);
    const cadre = (e, i) => { let u = ''; if (e.image instanceof Blob) { u = URL.createObjectURL(e.image); urls.push(u); } let h = 0; for (const c of String(e.titre)) h = (h * 31 + c.charCodeAt(0)) % 360;
      return `<li class="ps-cadre ps-cadre-${i % 4}" style="--h:${h};--r:${[-1.5, 1, -0.6, 1.6, -1, 0.4][i % 6]}deg">
        <a href="${lienFiche(e)}">${u ? `<img src="${u}" alt="">` : `<span class="ps-couv-titre">${esc(e.titre)}</span>`}</a>
        <span class="ps-cartel"><b>${esc(e.titre)}</b><small>${[SORTES[e.sorte], e.auteur, e.annee].filter(Boolean).map(esc).join(' · ')}</small></span>
        <button type="button" class="pm-petit-btn" data-decrocher="${esc(e.id)}">Décrocher</button></li>`; };
    zone.innerHTML = `<div class="ps-salle ps-mur">
      <div class="ps-decor-salle" aria-hidden="true">${['etoile-hollywood', 'affiche-festival', 'affiche-cinema-rouge', 'affiche-retro', 'spirale-pellicule', 'mur-dvd', 'billet-ponyo', 'billet-chihiro', 'billet-hurlant'].map((x, i) => `<img class="ps-d ps-d${i}" src="${IMG(x)}" alt="" loading="lazy">`).join('')}</div>
      <section class="ps-galerie" aria-labelledby="ps-mur-t">
        <h2 id="ps-mur-t" class="ps-h">Mes œuvres préférées <small>${pluriel(favs.length, 'cadre')}</small></h2>
        ${favs.length ? `<ul class="ps-cadres">${favs.map(cadre).join('')}</ul>` : '<p class="ps-vide">Le mur attend ses cadres. Dans une fiche, coche « Sur mon mur des préférés », ou accroche une de tes œuvres les mieux notées juste en dessous.</p>'}
      </section>
      ${idees.length ? `<section class="ps-a-accrocher" aria-labelledby="ps-acc-t"><h2 id="ps-acc-t" class="ps-h">À accrocher ?</h2><ul>${idees.map((e) => `<li><span><b>${esc(e.titre)}</b> <small>${esc(SORTES[e.sorte] || '')}, ${String(e.note).replace('.', ',')} sur 5</small></span><button type="button" class="pm-petit-btn" data-accrocher="${esc(e.id)}">Accrocher</button></li>`).join('')}</ul></section>` : ''}
    </div>`;
  };
  zone.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-accrocher]'); if (a) { await modifier(a.dataset.accrocher, { favori: true }); await dessiner(); toast?.('Accroché au mur'); return; }
    const d = e.target.closest('[data-decrocher]'); if (d) { await modifier(d.dataset.decrocher, { favori: false }); await dessiner(); toast?.('Décroché'); }
  });
  return dessiner();
}
