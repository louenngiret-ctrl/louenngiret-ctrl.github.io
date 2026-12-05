// Passions et découvertes (#/passions[/onglet]) : un vieux cinéma qui donne sur un jardin de thé.
// Le hall (#/passions) : l'enseigne à ampoules entre deux rideaux, le programme des neuf onglets en grandes affiches
// (Mes loisirs, plus grande), et le foyer : la télé « Surprends-moi », la roue, le défi de la semaine, la soirée à thème.
// Les onglets : passions-fiches.js (Watching, Reading, Listening, Gaming, Going Out, Discoveries),
// passions-projets.js (Mes loisirs, Creative Bucket List, Wishlist), passions-jeux.js (le foyer, le calendrier,
// les souvenirs, le mur des œuvres préférées). Données : passions-donnees.js. Décision D21 (docs/DECISIONS.md).
import * as arbre from './arbre.js';
import { ONGLETS, onglet, esc, lire, PAGE, pluriel } from './passions-donnees.js';
import { LAMBREQUIN, RIDEAU, GLYCINE, FEUILLAGE, LANTERNE } from './passions-ornements.js';
import { $ } from './commun.js';

export const IMG = (n) => new URL(`../assets/passions/${n}.webp`, import.meta.url).href;
const PLUS = [['calendrier', 'Calendrier', 'horloge-romaine'], ['souvenirs', 'Souvenirs', 'tickets-admit'], ['mur', 'Mur des préférés', 'etoile-hollywood']];

function scene(titre, sousTitre, fil) {
  return `<header class="ps-scene">
    ${LAMBREQUIN}
    <div class="ps-rideaux" aria-hidden="true"><span class="ps-r ps-r-g">${RIDEAU}</span><span class="ps-r ps-r-d">${RIDEAU}</span></div>
    <span class="ps-glycines" aria-hidden="true">${GLYCINE}${GLYCINE}${GLYCINE}</span>
    <span class="ps-lanternes" aria-hidden="true">${LANTERNE}${LANTERNE}</span>
    <nav class="ps-fil" aria-label="Où tu es"><ol>${fil.map(([n, l], i) => `<li>${l && i < fil.length - 1 ? `<a href="${l}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>
    <div class="ps-enseigne"><h1 id="ps-titre">${esc(titre)}</h1></div>
    ${sousTitre ? `<p class="ps-sous-titre">${esc(sousTitre)}</p>` : ''}
    <span class="ps-feuilles" aria-hidden="true">${FEUILLAGE}</span>
  </header>`;
}
function billets(actif) {
  const l = [['', 'Le hall', 'enseigne-cinema'], ...ONGLETS.map((o) => [o.id, o.nom, o.img]), ...PLUS];
  return `<nav class="ps-billets" aria-label="Les salles">${l.map(([id, nom, img]) => `<a href="#/passions${id ? `/${id}` : ''}"${id === actif ? ' aria-current="page"' : ''} class="ps-billet${ONGLETS.some((o) => o.id === id) ? '' : ' ps-billet-plus'}">
    <img src="${IMG(img)}" alt="" aria-hidden="true" loading="lazy"><span>${esc(nom)}</span></a>`).join('')}</nav>`;
}

export async function rendrePassions(vue, { pied, toast }, chemin = '') {
  const [id] = String(chemin || '').split('?')[0].split('/');
  const o = onglet(id), plus = PLUS.find((p) => p[0] === id);
  const n = arbre.noeud(PAGE), nomPage = n && !n.corbeille ? n.nom : 'Passions et découvertes';
  const fil = [['Menu', '#/accueil'], ...(arbre.noeud('personnel') ? [[arbre.noeud('personnel').nom, '#/n/personnel']] : []), [nomPage, '#/passions'], ...(o || plus ? [[o ? o.nom : plus[1], null]] : [])];
  const titre = o ? o.nom : plus ? plus[1] : nomPage;
  const sous = o ? `${o.sous}. Bienvenue dans ${o.objet}.` : plus ? '' : 'Tout ce que tu regardes, lis, écoutes, joues, visites, découvres, apprends et rêves de faire.';
  vue.innerHTML = `<section class="ps${o ? ` ps-o-${o.id}` : plus ? ` ps-o-${plus[0]}` : ' ps-hall'}" aria-labelledby="ps-titre" style="${o ? `--teinte:${o.teinte}` : ''}">
    ${scene(titre, sous, fil)}
    ${billets(o ? o.id : plus ? plus[0] : '')}
    <div class="ps-corps" data-corps></div>
  </section>${pied}`;
  const corps = $('[data-corps]', vue);
  try {
    if (o && o.sortes) await (await import('./passions-fiches.js')).rendreSalle(corps, o, { toast });
    else if (o) await (await import('./passions-projets.js')).rendre(corps, o.id, { toast });
    else if (plus) await (await import('./passions-jeux.js')).rendrePlus(corps, plus[0], { toast });
    else await rendreHall(corps, { toast });
  } catch (e) { console.error('Passions', e); corps.innerHTML = '<p class="ps-vide">Cette salle n’a pas pu s’ouvrir. Recharge la page, et dis-le si ça recommence.</p>'; }
  requestAnimationFrame(() => vue.querySelector('.ps')?.classList.add('ps-ouvert'));
  // venu de Chercher ou de Ctrl K (?voir=<id>) : on montre la carte du défi, de l'envie, du souvenir ou de la discipline
  const vise = new URLSearchParams(String(chemin || '').split('?')[1] || '').get('voir');
  const cible = vise && corps.querySelector(`[data-jeter="${CSS.escape(vise)}"], [data-jeter-p="${CSS.escape(vise)}"]`)?.closest('li, article');
  if (cible) setTimeout(() => { cible.classList.add('ps-vise'); cible.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); setTimeout(() => cible.classList.remove('ps-vise'), 2600); }, 150); // après le retour en haut du routeur
}

/* ---------- Le hall : le programme des neuf salles, puis le foyer ---------- */
async function rendreHall(corps, { toast }) {
  const loisirs = await lire('loisir'), [parcours, bucket, envies] = await Promise.all([lire('parcours'), lire('bucket'), lire('envie')]);
  const compte = (o) => {
    if (o.id === 'loisirs') { const l = parcours.reduce((a, p) => a + (p.modules || []).reduce((b, m) => b + m.lecons.filter((x) => x.fait).length, 0), 0); return parcours.length ? `${pluriel(parcours.length, 'discipline')}, ${pluriel(l, 'leçon faite', 'leçons faites')}` : 'théâtre, échecs, danse'; }
    if (o.id === 'bucket') return bucket.length ? `${bucket.filter((b) => b.etat === 'fait').length} réalisé${bucket.filter((b) => b.etat === 'fait').length > 1 ? 's' : ''} sur ${bucket.length}` : 'tes défis à concrétiser';
    if (o.id === 'wishlist') return envies.length ? `${pluriel(envies.filter((e) => !e.obtenu).length, 'envie')}` : 'tes envies, par listes';
    const l = loisirs.filter((e) => o.sortes.includes(e.sorte)), enc = l.filter((e) => e.etat === 'en-cours').length, fin = l.filter((e) => e.etat === 'fini').length;
    return l.length ? [fin ? `${fin} ${o.etats[2][1]}` : '', enc ? `${enc} ${o.etats[1][1]}` : '', l.length - fin - enc > 0 ? `${l.length - fin - enc} ${o.etats[0][1]}` : ''].filter(Boolean).join(', ') : 'vide pour l’instant';
  };
  const defaut = 'Choisis une salle. Au clavier, les flèches passent d’une affiche à l’autre.';
  corps.innerHTML = `<section class="ps-programme mm-menu" aria-labelledby="ps-prog-t">
      <h2 id="ps-prog-t" class="ps-h">Au programme</h2>
      <div class="ps-affiches">${ONGLETS.map((o, i) => `<a class="ps-affiche ps-a-${o.id}${o.grand ? ' ps-grande' : ''}" href="#/passions/${o.id}" data-desc="${esc(`${o.nom} : ${o.sous}.`)}" style="--teinte:${o.teinte};--r:${[-1.2, 0.8, -0.6, 1.1, -0.9, 0.5, 0, 1, -1][i]}deg">
        <span class="ps-affiche-cadre" aria-hidden="true"></span>
        <img class="ps-affiche-deco" src="${IMG(o.deco)}" alt="" aria-hidden="true" loading="lazy">
        <img class="ps-affiche-hero" src="${IMG(o.img)}" alt="" aria-hidden="true">
        <span class="ps-affiche-texte"><b>${esc(o.nom)}</b><small>${esc(o.sous)}</small><em>${esc(compte(o))}</em></span>
      </a>`).join('')}</div>
      <p class="mm-desc ps-desc" aria-hidden="true">${defaut}</p>
    </section>
    <section class="ps-foyer" aria-labelledby="ps-foyer-t">
      <h2 id="ps-foyer-t" class="ps-h">Le foyer</h2>
      <div class="ps-foyer-grille" data-foyer></div>
    </section>
    <section class="ps-raccourcis" aria-label="Le calendrier, les souvenirs et le mur">
      ${PLUS.map(([id, nom, img]) => `<a href="#/passions/${id}" class="ps-raccourci ps-rac-${id}"><img src="${IMG(img)}" alt="" aria-hidden="true" loading="lazy"><b>${esc(nom)}</b><small>${{ calendrier: 'Tes découvertes, mois par mois', souvenirs: 'Tickets, billets, entrées, photos', mur: 'Tes œuvres préférées en galerie' }[id]}</small></a>`).join('')}
    </section>
    <section class="ps-notes" aria-labelledby="ps-notes-t">
      <h2 id="ps-notes-t" class="ps-h">Mes notes</h2>
      <div class="bl-support" data-doc></div>
    </section>`;
  const { brancherMenu } = await import('./menus.js');
  brancherMenu($('.ps-programme', corps), defaut);
  await (await import('./passions-jeux.js')).rendreFoyer($('[data-foyer]', corps), { toast });
  const n = arbre.noeud(PAGE);
  if (n) { const blocs = await import('./blocs.js'); await blocs.monter($('[data-doc]', corps), n, { toast }); }
  else $('.ps-notes', corps).remove();
}
