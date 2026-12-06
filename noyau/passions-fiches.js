// Les six salles « collection » de Passions et découvertes : Watching, Reading, Listening, Gaming, Going Out, Discoveries.
// Une même mécanique (des fiches « loisir » qui passent de l'envie au fini), habillée différemment par salle :
// des tickets de cinéma, des livres sur une étagère, des pochettes de vinyle, des cartouches, des billets, des étiquettes
// de cabinet de curiosités. Chaque salle a en plus son outil : l'épisode suivant, la page où tu en es et l'objectif de
// l'année, le temps de jeu, la date de sortie reliée au calendrier. Imports réels : Letterboxd, Goodreads, Spotify.
import { esc, sur, jour, dateDe, COURT, pluriel, SORTES, GENRES, LIENS, lire, ajouter, modifier, jeter, lireUn, meta, ecrireMeta, reduireImage,
  importerLetterboxd, importerGoodreads, importerSpotify, versAgenda, ongletDeSorte } from './passions-donnees.js';
import { IMG } from './passions.js';
import { $ } from './commun.js';

const etoiles = (n) => { if (!n) return ''; const p = Math.floor(n), d = n - p >= 0.5; return `<span class="ps-etoiles" aria-label="${String(n).replace('.', ',')} sur 5">${'★'.repeat(p)}${d ? '½' : ''}<i>${'☆'.repeat(5 - p - (d ? 1 : 0))}</i></span>`; };
function surDeuxAppuis(b, texte = 'Sûr ?') {
  if (b.classList.contains('sur')) return true;
  const avant = b.textContent; b.classList.add('sur'); b.textContent = texte;
  setTimeout(() => { if (b.isConnected) { b.classList.remove('sur'); b.textContent = avant; } }, 3000);
  return false;
}
// Une couverture faite main quand il n'y a pas d'image : une teinte tirée du titre
const teinteDe = (t) => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

// Ce qui change d'une salle à l'autre
const SALLES = {
  watching: { auteur: 'Réalisation', import: 'letterboxd', lien: 'letterboxd', place: 'Un film, une série, un animé…', habit: 'ticket',
    deco: ['projecteur-popcorn', 'clap-rose', 'popcorn-aquarelle', 'ticket-rose', 'tele-netflix', 'movie-night', 'pellicule-vague', 'canette-cola', 'enseigne-lumieres'] },
  reading: { auteur: 'Auteur ou autrice', import: 'goodreads', lien: 'babelio', place: 'Un livre, un manga, une BD…', habit: 'livre',
    deco: ['livre-ouvert', 'pile-livres', 'livre-sorcier', 'bougeoir', 'cadres-hiboux', 'livres-pellicule', 'encre', 'sablier', 'medaillon-dame'] },
  listening: { auteur: 'Artiste', import: 'spotify', lien: 'spotify', place: 'Un album, un artiste, un podcast…', habit: 'vinyle',
    deco: ['gif-platine', 'gif-casque', 'cassette-noire', 'parental-advisory', 'cd', 'piano', 'chaton-guitare', 'violon', 'cassette-basf'] },
  gaming: { auteur: 'Studio', lien: 'steam', place: 'Un jeu…', habit: 'cartouche',
    deco: ['creature-bleue', 'pomme-chat', 'de', 'cartes', 'skate', 'etoile-spirale', 'classic-garage', 'engrenages', 'chauve-souris'] },
  'going-out': { auteur: 'Lieu', place: 'Une expo, un concert, un spectacle…', habit: 'billet',
    deco: ['boussole-carte', 'tickets-rouges', 'highway', 'exit-pomme', 'porsche', 'timbre-romania', 'couple-danse', 'stop', 'memories'] },
  discoveries: { auteur: 'De qui', place: 'Un artiste, un docu, une curiosité…', habit: 'etiquette',
    deco: ['gif-mare', 'saturne', 'jupiter', 'lune', 'champignons', 'fee', 'crane', 'chat-noir', 'camee-moon-dust'] },
};
const etatNom = (o, id) => (o.etats.find((x) => x[0] === id) || o.etats[0])[1];
const vue = new Map(); // filtres choisis par salle, le temps de la session

export async function rendreSalle(zone, o, { toast }) {
  const S = SALLES[o.id];
  const v = vue.get(o.id) || { etat: 'tout', sorte: 'tout', q: '', tri: 'recent', liste: '' };
  vue.set(o.id, v);
  const urls = [];
  const image = (e) => { if (!(e.image instanceof Blob)) return ''; const u = URL.createObjectURL(e.image); urls.push(u); return u; };

  const carte = (e, i) => {
    const u = image(e), prog = progression(e);
    return `<li class="ps-carte ps-${S.habit} ps-e-${esc(e.etat)}" style="--h:${teinteDe(e.titre)};--r:${[-1.4, 0.9, -0.5, 1.2, -0.8, 0.4][i % 6]}deg">
      <button type="button" class="ps-carte-ouvrir" data-fiche="${esc(e.id)}" aria-label="Ouvrir la fiche de « ${esc(e.titre)} »">
        <span class="ps-couv">${u ? `<img src="${u}" alt="" loading="lazy">` : `<span class="ps-couv-titre" aria-hidden="true">${esc(e.titre)}</span>`}</span>
        <span class="ps-carte-texte"><b>${esc(e.titre)}</b>
          <small>${[SORTES[e.sorte] || e.sorte, e.auteur, e.annee].filter(Boolean).map(esc).join(' · ')}</small>
          ${etoiles(e.note)}
          ${prog != null ? `<span class="ps-jauge" aria-hidden="true"><span style="width:${prog}%"></span></span>` : ''}
          ${sousCarte(o, e)}</span>
      </button>
      <span class="ps-tampon">${esc(etatNom(o, e.etat))}</span>
      ${e.favori ? '<span class="ps-coeur" title="Sur le mur des préférés" aria-label="préféré">♥</span>' : ''}
      ${actionRapide(o, e)}
    </li>`;
  };
  const dessiner = async () => {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const tout = (await lire('loisir')).filter((e) => o.sortes.includes(e.sorte));
    const listes = [...new Set(tout.flatMap((e) => e.listes || []))].sort((a, b) => a.localeCompare(b, 'fr'));
    let l = tout.filter((e) => (v.etat === 'tout' || e.etat === v.etat) && (v.sorte === 'tout' || e.sorte === v.sorte) && (!v.liste || (e.listes || []).includes(v.liste)));
    if (v.q) { const q = v.q.toLowerCase(); l = l.filter((e) => [e.titre, e.auteur, e.critique, ...(e.genres || [])].join(' ').toLowerCase().includes(q)); }
    const tri = { recent: (a, b) => (b.modifie || 0) - (a.modifie || 0), note: (a, b) => (b.note || 0) - (a.note || 0), titre: (a, b) => String(a.titre).localeCompare(String(b.titre), 'fr'), date: (a, b) => String(b.date || '').localeCompare(String(a.date || '')) }[v.tri];
    l.sort(tri);
    const enCours = tout.filter((e) => e.etat === 'en-cours');
    zone.innerHTML = `<div class="ps-salle ps-salle-${o.id}">
      <div class="ps-decor-salle" aria-hidden="true">${S.deco.map((d, i) => `<img class="ps-d ps-d${i}" src="${IMG(d)}" alt="" loading="lazy">`).join('')}</div>
      ${await outilSalle(o, tout, enCours)}
      <section class="ps-collection" aria-labelledby="ps-col-t">
        <h2 id="ps-col-t" class="ps-h">${{ watching: 'Ma collection', reading: 'Mon étagère', listening: 'Ma discothèque', gaming: 'Ma ludothèque', 'going-out': 'Mes sorties', discoveries: 'Mon cabinet' }[o.id]} <small>${pluriel(tout.length, 'fiche')}</small></h2>
        <form class="ps-ajout" data-ajout>
          <label class="ps-large"><span class="sr">Titre</span><input name="titre" required maxlength="160" autocomplete="off" placeholder="${esc(S.place)}"></label>
          <label><span class="sr">Sorte</span><select name="sorte">${o.sortes.filter((s) => s !== 'musique' && s !== 'autre').map((s) => `<option value="${s}"${v.sorte === s ? ' selected' : ''}>${esc(SORTES[s])}</option>`).join('')}</select></label>
          <label><span class="sr">État</span><select name="etat">${o.etats.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select></label>
          <button class="btn">Ajouter</button>
        </form>
        <div class="ps-filtres">
          <div class="puces" role="group" aria-label="Montrer">${[['tout', 'Tout', tout.length], ...o.etats.map(([id, n]) => [id, n, tout.filter((e) => e.etat === id).length])].filter((x, i) => i === 0 || x[2])
            .map(([id, n, k]) => `<button type="button" data-f-etat="${id}" aria-pressed="${v.etat === id}">${esc(n)} <small>${k}</small></button>`).join('')}</div>
          ${o.sortes.length > 1 ? `<div class="puces" role="group" aria-label="Sorte">${['tout', ...o.sortes.filter((s) => tout.some((e) => e.sorte === s))].map((s) => `<button type="button" data-f-sorte="${s}" aria-pressed="${v.sorte === s}">${s === 'tout' ? 'toutes' : esc(SORTES[s])}</button>`).join('')}</div>` : ''}
          ${listes.length ? `<div class="puces" role="group" aria-label="Mes listes">${listes.map((x) => `<button type="button" data-f-liste="${esc(x)}" aria-pressed="${v.liste === x}" class="ps-puce-liste">${esc(x)}</button>`).join('')}</div>` : ''}
          <div class="ps-filtres-bas"><label><span class="sr">Chercher</span><input type="search" data-q value="${esc(v.q)}" placeholder="Chercher un titre, un genre…"></label>
            <label><span class="sr">Trier</span><select data-tri>${[['recent', 'récents'], ['note', 'mieux notés'], ['date', 'par date'], ['titre', 'de A à Z']].map(([id, n]) => `<option value="${id}"${v.tri === id ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        </div>
        ${l.length ? `<ul class="ps-cartes">${l.slice(0, 240).map(carte).join('')}</ul>${l.length > 240 ? `<p class="ps-vide">Et ${l.length - 240} autres : cherche-les par leur titre.</p>` : ''}`
          : `<p class="ps-vide">${tout.length ? 'Rien avec ces filtres.' : { watching: 'Ta salle est vide. Ajoute un film, ou importe ton Letterboxd juste en dessous.', reading: 'L’étagère attend son premier livre.', listening: 'Pose un premier disque sur la platine.', gaming: 'Aucun jeu pour l’instant.', 'going-out': 'Note une sortie qui te tente.', discoveries: 'Garde ici ce qui t’a intriguée.' }[o.id]}`}
      </section>
      ${S.import ? blocImport(S.import) : ''}
      <dialog class="ps-fiche" data-dialog></dialog>
    </div>`;
  };

  // Les gestes
  zone.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.matches('[data-ajout]')) {
      const d = new FormData(f), titre = String(d.get('titre') || '').trim(); if (!titre) return;
      const etat = String(d.get('etat')), el = await ajouter('loisir', { titre, sorte: String(d.get('sorte')), etat, ...(etat === 'fini' ? { date: jour() } : {}), ...(etat === 'en-cours' ? { debut: jour() } : {}) });
      v.etat = 'tout'; await dessiner(); toast?.(`« ${titre} » ajouté`); ouvrirFiche(el.id); return;
    }
    if (f.matches('[data-fiche-form]')) { await enregistrerFiche(f); return; }
    if (f.matches('[data-citation]')) {
      const t = f.elements.t.value.trim(), x = await lireUn(f.dataset.citation); if (!t || !x) return;
      await modifier(x.id, { citations: [...(x.citations || []), { texte: t, page: f.elements.p.value.trim() }] });
      ouvrirFiche(x.id); toast?.('Citation gardée');
    }
  });
  zone.addEventListener('click', async (e) => {
    const t = e.target;
    const fe = t.closest('[data-f-etat]'); if (fe) { v.etat = fe.dataset.fEtat; await dessiner(); $(`[data-f-etat="${v.etat}"]`, zone)?.focus(); return; }
    const fs = t.closest('[data-f-sorte]'); if (fs) { v.sorte = fs.dataset.fSorte; await dessiner(); $(`[data-f-sorte="${v.sorte}"]`, zone)?.focus(); return; }
    const fl = t.closest('[data-f-liste]'); if (fl) { v.liste = v.liste === fl.dataset.fListe ? '' : fl.dataset.fListe; await dessiner(); return; }
    const fi = t.closest('[data-fiche]'); if (fi) { ouvrirFiche(fi.dataset.fiche); return; }
    const ep = t.closest('[data-episode]'); if (ep) { const x = await lireUn(ep.dataset.episode); await modifier(x.id, { episode: (Number(x.episode) || 0) + 1 }); await dessiner(); toast?.(`Épisode ${(Number(x.episode) || 0) + 1}`); return; }
    const fini = t.closest('[data-fini]'); if (fini) { const x = await lireUn(fini.dataset.fini); await modifier(x.id, { etat: 'fini', date: x.date || jour(), ...(x.pages ? { page: x.pages } : {}), ...(o.id === 'gaming' ? { progression: 100 } : {}) }); await dessiner(); toast?.(`« ${x.titre} » : ${etatNom(o, 'fini')}`); ouvrirFiche(x.id); return; }
    const ag = t.closest('[data-agenda]'); if (ag) {
      const x = await lireUn(ag.dataset.agenda); if (!x.prevu) { ouvrirFiche(x.id); toast?.('Choisis d’abord une date dans la fiche'); return; }
      const rdv = await versAgenda({ titre: x.titre, date: x.prevu, heure: x.heure || '', lieu: x.auteur || '' }); await modifier(x.id, { rdv, etat: x.etat === 'envie' ? 'en-cours' : x.etat }); await dessiner(); toast?.('Ajouté au calendrier'); return;
    }
    const souv = t.closest('[data-souvenir]'); if (souv) {
      const x = await lireUn(souv.dataset.souvenir), { ajouter: aj } = await import('./passions-donnees.js');
      await aj('souvenir', { titre: x.titre, sorte: { concert: 'concert', musee: 'musee', expo: 'musee', spectacle: 'spectacle', film: 'cinema' }[x.sorte] || 'autre', date: x.prevu || x.date || jour(), lieu: x.auteur || '', avec: x.avec || '', note: x.critique || '', ...(x.image ? { image: x.image } : {}) });
      toast?.('Rangé dans la boîte à souvenirs'); return;
    }
    const jt = t.closest('[data-jeter]'); if (jt) { if (!surDeuxAppuis(jt, 'Sûr ? Elle disparaîtra')) return; await jeter(jt.dataset.jeter); $('[data-dialog]', zone)?.close(); await dessiner(); toast?.('Fiche retirée'); return; }
    const fc = t.closest('[data-fermer]'); if (fc) { $('[data-dialog]', zone)?.close(); return; }
    const sc = t.closest('[data-sans-citation]'); if (sc) { const x = await lireUn(sc.dataset.sansCitation); await modifier(x.id, { citations: (x.citations || []).filter((_, i) => i !== Number(sc.dataset.i)) }); ouvrirFiche(x.id); return; }
    const so = t.closest('[data-objectif]'); if (so) { const n = Math.max(0, Number($('[data-objectif-n]', zone)?.value) || 0); await ecrireMeta(`objectif.${new Date().getFullYear()}`, n); await dessiner(); toast?.(n ? `Objectif : ${n} livres cette année` : 'Objectif retiré'); }
  });
  zone.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.matches('[data-tri]')) { v.tri = t.value; await dessiner(); $('[data-tri]', zone)?.focus(); return; }
    if (t.matches('[data-page-lue]')) { const x = await lireUn(t.dataset.pageLue), p = Math.max(0, Number(t.value) || 0); await modifier(x.id, { page: p, ...(x.pages && p >= x.pages ? { etat: 'fini', date: x.date || jour() } : {}) }); await dessiner(); toast?.(x.pages && p >= x.pages ? `« ${x.titre} » : lu` : `Page ${p}`); return; }
    if (t.matches('[data-import]')) {
      const f = [...t.files]; if (!f.length) return;
      const fn = { letterboxd: importerLetterboxd, goodreads: importerGoodreads, spotify: importerSpotify }[t.dataset.import];
      const etatImport = $('[data-import-etat]', zone);
      etatImport.textContent = 'Lecture des fichiers…';
      try { const r = await fn(f); etatImport.textContent = `${pluriel(r.crees, 'fiche ajoutée', 'fiches ajoutées')}, ${pluriel(r.maj, 'fiche complétée', 'fiches complétées')}.`; v.etat = 'tout'; v.sorte = 'tout'; await dessiner(); $('[data-import-etat]', zone).textContent = `Import fini : ${pluriel(r.crees, 'fiche ajoutée', 'fiches ajoutées')}, ${pluriel(r.maj, 'complétée', 'complétées')}.`; toast?.('Import fini'); }
      catch (err) { etatImport.textContent = err.message || 'Import impossible.'; }
      t.value = '';
    }
  });
  let tempo = null;
  zone.addEventListener('input', (e) => {
    if (!e.target.matches('[data-q]')) return;
    clearTimeout(tempo); tempo = setTimeout(async () => { v.q = e.target.value.trim(); const pos = e.target.selectionStart; await dessiner(); const q = $('[data-q]', zone); q.focus(); q.setSelectionRange(pos, pos); }, 250);
  });

  // La fiche : tout ce qu'on peut dire d'une œuvre
  async function ouvrirFiche(id) {
    const x = await lireUn(id), d = $('[data-dialog]', zone); if (!x || !d) return;
    const u = image(x), ch = (nom, label, val, type = 'text', plus = '') => `<label><span>${label}</span><input name="${nom}" type="${type}" value="${esc(val ?? '')}"${plus}></label>`;
    const serie = ['serie', 'anime'].includes(x.sorte), lien = SALLES[o.id].lien;
    d.innerHTML = `<form class="ps-fiche-corps" data-fiche-form="${esc(x.id)}" method="dialog">
      <div class="ps-fiche-tete">
        <label class="ps-fiche-image">${u ? `<img src="${u}" alt="">` : `<span class="ps-couv-titre" style="--h:${teinteDe(x.titre)}">${esc(x.titre)}</span>`}<span class="ps-fiche-image-txt">${u ? 'Changer l’image' : 'Ajouter une image'}</span><input type="file" accept="image/*" name="image" hidden></label>
        <div><label class="ps-large"><span>Titre</span><input name="titre" required maxlength="160" value="${esc(x.titre)}"></label>
          <div class="ps-fiche-ligne"><label><span>Sorte</span><select name="sorte">${Object.entries(SORTES).filter(([s]) => o.sortes.includes(s) || s === x.sorte).map(([s, n]) => `<option value="${s}"${x.sorte === s ? ' selected' : ''}>${esc(n)}</option>`).join('')}<optgroup label="Changer de salle">${Object.entries(SORTES).filter(([s]) => !o.sortes.includes(s)).map(([s, n]) => `<option value="${s}">${esc(n)}</option>`).join('')}</optgroup></select></label>
          <label><span>État</span><select name="etat">${o.etats.map(([i, n]) => `<option value="${i}"${x.etat === i ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
          <div class="ps-fiche-ligne"><label><span>Ta note</span><select name="note"><option value="0">pas de note</option>${[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => `<option value="${n}"${Number(x.note) === n ? ' selected' : ''}>${'★'.repeat(Math.floor(n))}${n % 1 ? '½' : ''} (${String(n).replace('.', ',')})</option>`).join('')}</select></label>
          <label class="ps-case"><input type="checkbox" name="favori"${x.favori ? ' checked' : ''}><span>Sur mon mur des préférés</span></label></div>
        </div>
      </div>
      <div class="ps-fiche-champs">
        ${ch('auteur', SALLES[o.id].auteur, x.auteur)}${ch('annee', 'Année', x.annee, 'text', ' inputmode="numeric" maxlength="4"')}
        <label class="ps-large"><span>Genres (séparés par des virgules)</span><input name="genres" list="ps-genres" value="${esc((x.genres || []).join(', '))}"><datalist id="ps-genres">${GENRES.map((g) => `<option value="${esc(g)}">`).join('')}</datalist></label>
        ${o.id === 'going-out' ? `${ch('prevu', 'Le jour prévu', x.prevu, 'date')}${ch('heure', 'Heure', x.heure, 'time')}${ch('prix', 'Prix', x.prix, 'text', ' inputmode="decimal"')}${ch('avec', 'Avec qui', x.avec)}` : ''}
        ${ch('debut', 'Commencé le', x.debut, 'date')}${ch('date', o.id === 'going-out' ? 'Fait le' : 'Fini le', x.date, 'date')}
        ${serie ? `${ch('saison', 'Saison', x.saison, 'number', ' min="0"')}${ch('episode', 'Épisode', x.episode, 'number', ' min="0"')}` : ''}
        ${o.id === 'reading' ? `${ch('page', 'Page où j’en suis', x.page, 'number', ' min="0"')}${ch('pages', 'Pages en tout', x.pages, 'number', ' min="0"')}${ch('format', 'Format (papier, e-book…)', x.format)}` : ''}
        ${o.id === 'gaming' ? `${ch('plateforme', 'Plateforme', x.plateforme)}${ch('heures', 'Heures de jeu', x.heures, 'number', ' min="0"')}${ch('progression', 'Progression (%)', x.progression, 'number', ' min="0" max="100"')}` : ''}
        ${o.id === 'listening' ? ch('heures', 'Heures d’écoute', x.heures, 'number', ' min="0"') : ''}
        ${o.id === 'watching' ? `${ch('plateforme', 'Où le voir', x.plateforme)}<label class="ps-case"><input type="checkbox" name="revoir"${x.revoir ? ' checked' : ''}><span>À revoir, ou déjà revu</span></label>` : ''}
        <label class="ps-large"><span>Mes listes (séparées par des virgules)</span><input name="listes" value="${esc((x.listes || []).join(', '))}" placeholder="Soirée pluie, Films d’automne…"></label>
        ${ch('lien', 'Lien', x.lien, 'url', ' maxlength="400"')}
        <label class="ps-large"><span>${o.id === 'discoveries' ? 'Pourquoi ça m’a plu' : 'Ma critique, mon avis'}</span><textarea name="critique" rows="5" maxlength="8000">${esc(x.critique || '')}</textarea></label>
      </div>
      ${o.id === 'reading' ? `<section class="ps-citations"><h3>Citations</h3>${(x.citations || []).length ? `<ul>${x.citations.map((c, i) => `<li><q>${esc(c.texte)}</q>${c.page ? `<small>p. ${esc(c.page)}</small>` : ''}<button type="button" class="btn-lien" data-sans-citation="${esc(x.id)}" data-i="${i}">Effacer</button></li>`).join('')}</ul>` : '<p class="ps-vide">Aucune citation gardée.</p>'}</section>` : ''}
      <div class="ps-fiche-actions">
        <button class="btn" type="submit">Enregistrer</button>
        ${lien ? `<a class="btn-sobre" href="${sur(x.lien) || LIENS[lien](x.titre)}" target="_blank" rel="noopener">${sur(x.lien) ? 'Ouvrir le lien' : `Chercher sur ${{ letterboxd: 'Letterboxd', babelio: 'Babelio', spotify: 'Spotify', steam: 'Steam' }[lien]}`}</a>` : sur(x.lien) ? `<a class="btn-sobre" href="${sur(x.lien)}" target="_blank" rel="noopener">Ouvrir le lien</a>` : ''}
        ${o.id === 'going-out' ? `<button type="button" class="btn-sobre" data-agenda="${esc(x.id)}">${x.rdv ? 'Déjà au calendrier' : 'Au calendrier'}</button><button type="button" class="btn-sobre" data-souvenir="${esc(x.id)}">En faire un souvenir</button>` : ''}
        <button type="button" class="btn-sobre" data-jeter="${esc(x.id)}">Retirer</button>
        <button type="button" class="btn-sobre" data-fermer>Fermer</button>
      </div>
      ${x.source ? `<p class="ps-petit">Importé de ${esc({ letterboxd: 'Letterboxd', goodreads: 'Goodreads', spotify: 'Spotify' }[x.source] || x.source)}.</p>` : ''}
    </form>
    ${o.id === 'reading' ? `<form class="ps-citation-ajout" data-citation="${esc(x.id)}"><label class="ps-large"><span>Une citation à garder</span><textarea name="t" rows="2" maxlength="1200" required></textarea></label><label><span>Page</span><input name="p" inputmode="numeric" maxlength="6"></label><button class="btn-sobre">Garder</button></form>` : ''}`;
    if (!d.open) d.showModal();
    $('[name="image"]', d)?.addEventListener('change', async (ev) => { const b = await reduireImage(ev.target.files[0]); if (!b) return; await modifier(x.id, { image: b }); toast?.('Image ajoutée'); ouvrirFiche(x.id); });
  }
  async function enregistrerFiche(f) {
    const id = f.dataset.ficheForm, x = await lireUn(id); if (!x) return;
    const d = new FormData(f), s = (k) => String(d.get(k) ?? '').trim(), n = (k) => (s(k) === '' ? '' : Number(s(k)));
    const champs = ['auteur', 'annee', 'debut', 'date', 'lien', 'critique', 'prevu', 'heure', 'prix', 'avec', 'format', 'plateforme'];
    const patch = { titre: s('titre') || x.titre, sorte: s('sorte'), etat: s('etat'), note: Number(s('note')) || 0, favori: d.has('favori'),
      genres: s('genres').split(',').map((g) => g.trim()).filter(Boolean), listes: s('listes').split(',').map((g) => g.trim()).filter(Boolean) };
    champs.forEach((k) => { if (f.elements[k]) patch[k] = s(k); });
    ['saison', 'episode', 'page', 'pages', 'heures', 'progression'].forEach((k) => { if (f.elements[k]) patch[k] = n(k); });
    if (f.elements.revoir) patch.revoir = d.has('revoir');
    if (patch.etat === 'fini' && !patch.date) patch.date = jour();
    if (patch.etat === 'en-cours' && !patch.debut) patch.debut = jour();
    await modifier(id, patch);
    $('[data-dialog]', zone)?.close();
    await dessiner();
    const ailleurs = ongletDeSorte(patch.sorte);
    toast?.(ailleurs !== o.id ? `Enregistré, et rangé dans une autre salle` : 'Enregistré');
  }
  await dessiner();
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('fiche');
  if (id) ouvrirFiche(id);
}

/* ---------- Ce que chaque salle montre en plus ---------- */
function progression(e) {
  if (e.pages && e.etat !== 'envie') return Math.min(100, Math.round((Number(e.page) || 0) / e.pages * 100));
  if (e.progression !== '' && e.progression != null && e.sorte === 'jeu') return Math.min(100, Number(e.progression) || 0);
  return null;
}
function sousCarte(o, e) {
  if (['serie', 'anime'].includes(e.sorte) && (e.saison || e.episode)) return `<small class="ps-ep">${e.saison ? `saison ${esc(e.saison)}` : ''}${e.saison && e.episode ? ', ' : ''}${e.episode ? `épisode ${esc(e.episode)}` : ''}</small>`;
  if (o.id === 'reading' && e.pages && e.etat === 'en-cours') return `<small class="ps-ep">page ${esc(e.page || 0)} sur ${esc(e.pages)}</small>`;
  if (o.id === 'gaming' && (e.heures || e.plateforme)) return `<small class="ps-ep">${[e.plateforme, e.heures ? `${e.heures} h` : ''].filter(Boolean).map(esc).join(', ')}</small>`;
  if (o.id === 'going-out' && e.prevu) return `<small class="ps-ep">le ${esc(COURT.format(dateDe(e.prevu)))}${e.heure ? ` à ${esc(e.heure)}` : ''}</small>`;
  if (e.etat === 'fini' && e.date) return `<small class="ps-ep">${esc(COURT.format(dateDe(e.date)))}</small>`;
  return '';
}
function actionRapide(o, e) {
  if (e.etat !== 'en-cours') return '';
  if (['serie', 'anime'].includes(e.sorte)) return `<button type="button" class="ps-rapide" data-episode="${esc(e.id)}">Épisode suivant</button>`;
  if (o.id === 'reading' && e.pages) return `<label class="ps-rapide"><span>page</span><input type="number" min="0" max="${esc(e.pages)}" value="${esc(e.page || 0)}" data-page-lue="${esc(e.id)}" aria-label="Page où tu en es dans « ${esc(e.titre)} »"></label>`;
  return `<button type="button" class="ps-rapide" data-fini="${esc(e.id)}">${esc(o.etats[2][1].replace(/^./, (c) => c.toUpperCase()))} !</button>`;
}
async function outilSalle(o, tout, enCours) {
  const an = new Date().getFullYear(), cetteAnnee = tout.filter((e) => e.etat === 'fini' && String(e.date || '').startsWith(String(an)));
  const notes = tout.filter((e) => e.note), moy = notes.length ? (notes.reduce((a, e) => a + Number(e.note), 0) / notes.length) : 0;
  const stats = `<ul class="ps-stats">
    <li><b>${cetteAnnee.length}</b><span>${o.etats[2][1]} en ${an}</span></li>
    <li><b>${enCours.length}</b><span>${o.etats[1][1]}</span></li>
    <li><b>${tout.filter((e) => e.etat === 'envie').length}</b><span>${o.etats[0][1]}</span></li>
    ${moy ? `<li><b>${moy.toFixed(1).replace('.', ',')}</b><span>note moyenne</span></li>` : ''}</ul>`;
  if (o.id === 'reading') {
    const obj = Number(await meta(`objectif.${an}`)) || 0;
    return `<section class="ps-outil ps-outil-lecture" aria-labelledby="ps-outil-t"><h2 id="ps-outil-t" class="ps-h">Mon année de lecture</h2>${stats}
      <div class="ps-objectif">${obj ? `<p><b>${cetteAnnee.length}</b> sur <b>${obj}</b> livres lus en ${an}</p><span class="ps-jauge ps-jauge-grande" role="progressbar" aria-valuemin="0" aria-valuemax="${obj}" aria-valuenow="${cetteAnnee.length}" aria-label="Objectif de lecture"><span style="width:${Math.min(100, Math.round(cetteAnnee.length / obj * 100))}%"></span></span>` : '<p>Pas encore d’objectif pour cette année.</p>'}
        <div class="ps-objectif-form"><label><span>Objectif ${an}</span><input type="number" min="0" max="500" data-objectif-n value="${obj || ''}" placeholder="12"></label><button type="button" class="btn-sobre" data-objectif>${obj ? 'Changer' : 'Fixer'}</button></div></div>
      ${enCours.length ? `<p class="ps-encours">Sur ta table de chevet : ${enCours.map((e) => `<button type="button" class="ps-lien" data-fiche="${esc(e.id)}">${esc(e.titre)}</button>`).join(', ')}</p>` : ''}</section>`;
  }
  const titre = { watching: 'À l’affiche', listening: 'Sur la platine', gaming: 'Partie en cours', 'going-out': 'Bientôt', discoveries: 'En exploration' }[o.id];
  let liste = enCours;
  if (o.id === 'going-out') liste = tout.filter((e) => e.prevu && e.prevu >= jour() && e.etat !== 'fini').sort((a, b) => a.prevu.localeCompare(b.prevu));
  return `<section class="ps-outil ps-outil-${o.id}" aria-labelledby="ps-outil-t"><h2 id="ps-outil-t" class="ps-h">${titre}</h2>${stats}
    ${liste.length ? `<ul class="ps-affiche-courante">${liste.slice(0, 8).map((e) => `<li><button type="button" class="ps-lien" data-fiche="${esc(e.id)}">${esc(e.titre)}</button>${sousCarte(o, e)}${o.id === 'going-out' && !e.rdv ? `<button type="button" class="btn-lien" data-agenda="${esc(e.id)}">au calendrier</button>` : ''}</li>`).join('')}</ul>`
      : `<p class="ps-vide">${o.id === 'going-out' ? 'Aucune sortie datée. Donne un jour à une envie pour la voir ici et l’ajouter au calendrier.' : 'Rien en cours. Passe une fiche « en cours » pour la retrouver ici.'}</p>`}</section>`;
}
function blocImport(service) {
  const T = {
    letterboxd: ['Importer mon Letterboxd', 'Letterboxd n’a pas d’API ouverte aux applis perso, mais te donne tes données : sur letterboxd.com, Settings, onglet Data, « Export your data ». Tu reçois un fichier ZIP : choisis-le ici. Ton journal, tes notes, tes critiques et ta watchlist arrivent dans la salle. Tu peux le refaire plus tard : ce qui est déjà là est complété, pas doublé.', '.zip,.csv'],
    goodreads: ['Importer ma bibliothèque Goodreads', 'Sur goodreads.com : My Books, puis « Import and export », puis « Export Library ». Choisis le fichier CSV ici : livres lus, en cours et à lire, avec tes notes et tes avis. Refaire l’import complète sans doubler.', '.csv'],
    spotify: ['Importer mes données Spotify', 'Spotify ne laisse une appli lire ton compte que si tu crées une « app développeur » à ton nom : je ne l’ai pas fait sans ton accord. En attendant, demande tes données (Compte, Confidentialité, « Télécharger vos données ») : quelques jours après, tu reçois un ZIP. Choisis-le ici : albums et artistes sauvegardés, playlists, podcasts, et tes dix artistes les plus écoutés.', '.zip,.json'],
  }[service];
  return `<details class="ps-import"><summary>${esc(T[0])}</summary><p>${esc(T[1])}</p>
    <label class="btn-sobre ps-import-btn"><input type="file" accept="${T[2]}" multiple data-import="${service}" hidden><span>Choisir le fichier</span></label>
    <p class="ps-petit" data-import-etat aria-live="polite">Tout reste sur ton appareil : rien n’est envoyé nulle part.</p></details>`;
}
