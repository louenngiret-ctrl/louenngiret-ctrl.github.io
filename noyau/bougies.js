// Les bougies du Journal : les bougies peintes fournies par Louenn (assets/journal/bougies), dont la flamme peinte a été
// effacée, et une vraie flamme dessinée par-dessus en CSS (noyau/journal.css, « .jr-flamme ») : elle vacille, sa lumière
// respire et une lueur chaude se répand autour. Toucher la mèche éteint ou rallume la bougie (un filet de fumée s'en va).
// Les animations ne touchent que transform et opacity (fluides sur le Samsung A14) et s'arrêtent sous « réduire les animations ».
const ICI = new URL('../assets/journal/bougies/', import.meta.url).href;

// mèches : position de la base de chaque flamme, en % de l'image ; taille : hauteur de la flamme en % de l'image
export const BOUGIES = {
  chandelier: { nom: 'Chandelier', w: 256, h: 719, meches: [[50.8, 13.5]], taille: 12.5 },
  'bougie-peinte': { nom: 'Bougie peinte', w: 313, h: 720, meches: [[47.9, 16.9]], taille: 11 },
  'boite-laiton': { nom: 'Boîte en laiton', w: 317, h: 288, meches: [[49.5, 17.4]], taille: 17 },
  'pot-ambre': { nom: 'Pot ambré', w: 257, h: 356, meches: [[49.4, 22]], taille: 17 },
  coupe: { nom: 'Coupe à trois mèches', w: 495, h: 273, meches: [[24.4, 49.4], [35.8, 44.3], [45.3, 49.8]], taille: 15 },
};
export const srcBougie = (nom) => `${ICI}${nom}.webp`;

// un petit décalage différent pour chaque flamme : deux bougies côte à côte ne dansent jamais ensemble
let graine = 7;
const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };

/** Le HTML d'une bougie. allumee : true par défaut. */
export function bougie(nom, { allumee = true, classe = '', etiquette = true } = {}) {
  const b = BOUGIES[nom] || BOUGIES.chandelier;
  const flammes = b.meches.map(([x, y]) => {
    const d1 = (hasard() * -3).toFixed(2), d2 = (hasard() * -2).toFixed(2), v = (0.85 + hasard() * 0.3).toFixed(2);
    return `<span class="jr-flamme" style="left:${x}%;top:${y}%;--fh:${b.taille}%;--d1:${d1}s;--d2:${d2}s;--v:${v}" aria-hidden="true">
      <i class="jr-lueur"></i><i class="jr-feu"><i class="jr-coeur"></i></i><i class="jr-fumee"></i></span>`;
  }).join('');
  return `<span class="jr-bougie ${classe}" data-bougie="${nom}" data-allumee="${allumee ? '1' : '0'}" style="--ratio:${b.w} / ${b.h}">
    <img src="${srcBougie(nom)}" alt="" draggable="false">${flammes}
    ${etiquette ? `<button type="button" class="jr-meche" style="left:${b.meches[0][0]}%;top:${b.meches[0][1]}%" data-souffler aria-pressed="${allumee}" aria-label="${allumee ? 'Éteindre' : 'Allumer'} : ${b.nom}"></button>` : ''}
  </span>`;
}

/** Souffle ou rallume une bougie (le bouton « mèche » posé dessus). Renvoie le nouvel état. */
export function basculer(el) {
  const b = el.closest('.jr-bougie'); if (!b) return null;
  const allumee = b.dataset.allumee !== '1';
  b.dataset.allumee = allumee ? '1' : '0';
  if (!allumee) { b.classList.remove('souffle'); void b.offsetWidth; b.classList.add('souffle'); }
  const m = b.querySelector('[data-souffler]');
  if (m) { m.setAttribute('aria-pressed', String(allumee)); m.setAttribute('aria-label', `${allumee ? 'Éteindre' : 'Allumer'} : ${BOUGIES[b.dataset.bougie]?.nom || 'la bougie'}`); }
  navigator.vibrate?.(8);
  return allumee;
}
