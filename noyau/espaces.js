// Registre des grands espaces de My memories (lot A de l'audit, voir docs/AUDIT.md).
// Un espace = une route à lui (#/<route>[/…]) et, s'il remplace une page de l'arborescence, l'id de ce nœud :
// ouvrir le nœud mène à l'espace. Le routeur (app.js) et les menus (menus.js) lisent ce registre ; pour ajouter un
// espace, on ajoute une fiche ici au lieu de toucher au routeur.
//
// Fiche : {
//   id, route,                      // route = premier segment du hash
//   noeud,                          // id du nœud de l'arborescence remplacé par l'espace (facultatif)
//   module: () => import(…),        // chargé seulement quand on entre
//   styles: ['x.css'],              // feuilles de noyau/ chargées en entrant, avant le premier rendu (lot F)
//   rendre(m, vue, ctx, chemin),    // ctx = { pied, toast } ; chemin = ce qui suit #/<route>/
//   quitter(m),                     // facultatif : appelé quand on quitte l'espace
//   sansCapture(chemin),            // facultatif : true pour cacher le bouton + (il couvrirait l'écran)
//   nom,                            // le nom montré dans la carte Aujourd'hui
//   malles: [],                     // les malles dont l'espace parle lui-même dans Chercher (on ne les relit pas ailleurs)
//   chercher(),                     // facultatif (lot D) : tout ce que l'espace donne à chercher → [{ t, ou, lien, sorte }]
//   aujourdhui(date),               // facultatif (lot C) : ce que l'espace a pour ce jour, lu dans un module de données
//                                   //   léger (jamais le module de l'écran) → { lignes: [{ quand, texte, lien }], vide, action }
// }
//   agenda(debut, fin),             // facultatif (lot E) : ce qui a une date entre deux jours → [{ date, heure, titre, quoi, lien }]
//                                   //   pour le calendrier commun #/agenda (noyau/agenda.js)
const premier = (chemin) => (chemin || '').split('/')[0].split('?')[0].split('#')[0];

export const ESPACES = [
  {
    id: 'journal', route: 'journal', noeud: 'personnel/journal', nom: 'Journal',
    aujourdhui: (date) => import('./journal-donnees.js').then((m) => m.aujourdhui(date)),
    malles: ['personnel/journal'], chercher: () => import('./journal-donnees.js').then((m) => m.aChercher()),
    agenda: (debut, fin) => import('./journal-donnees.js').then((m) => m.agenda(debut, fin)),
    module: () => import('./journal.js'),
    styles: ['journal.css'],
    rendre: (m, vue, ctx, chemin) => m.rendreJournal(vue, ctx, chemin),
    quitter: (m) => m.quitterJournal(),
    sansCapture: (chemin) => ['page', 'ecrire'].includes(premier(chemin)),
  },
  {
    id: 'economie', route: 'economie', noeud: 'gestion/economie', nom: 'Économie',
    aujourdhui: (date) => import('./budget.js').then((m) => m.aujourdhui(date)),
    malles: ['economie'], chercher: () => import('./budget.js').then((m) => m.aChercher()),
    agenda: (debut, fin) => import('./budget.js').then((m) => m.agenda(debut, fin)),
    module: () => import('./economie.js'),
    styles: ['economie.css'],
    rendre: (m, vue, ctx, chemin) => m.rendreEconomie(vue, { ...ctx, onglet: premier(chemin) || 'mois' }),
  },
  {
    id: 'passions', route: 'passions', noeud: 'personnel/loisirs', nom: 'Passions',
    aujourdhui: (date) => import('./passions-donnees.js').then((m) => m.aujourdhui(date)),
    malles: ['personnel/loisirs'], chercher: () => import('./passions-donnees.js').then((m) => m.aChercher()),
    agenda: (debut, fin) => import('./passions-donnees.js').then((m) => m.agenda(debut, fin)),
    module: () => import('./passions.js'),
    styles: ['passions.css'],
    rendre: (m, vue, ctx, chemin) => m.rendrePassions(vue, ctx, chemin),
  },
  {
    id: 'cerveau', route: 'cerveau', nom: 'Mon cerveau',
    module: () => import('./cerveau.js'),
    styles: ['cerveau.css'],
    rendre: (m, vue, ctx) => m.rendreCerveau(vue, { toast: ctx.toast }),
    sansCapture: () => true, // la capture est dans ses Raccourcis
  },
  // Les pièces en cadre (D26) : Carnet V2 et la Loge, ouverts dans l'appli avec l'en-tête et les intercalaires communs.
  // Elles remplacent un nœud de type app (l'app livrée du même id), où qu'il soit rangé dans l'arborescence.
  ...['armoire', 'achats', 'loge'].map((id) => ({
    id, route: id, app: id, nom: { armoire: 'Armoire', achats: 'Achats et courses', loge: 'La Loge' }[id],
    module: () => import('./cadres.js'),
    rendre: (m, vue, ctx, chemin) => m.rendrePiece(id, vue, chemin),
    quitter: (m) => m.quitterPiece(),
    sansCapture: () => true, // le bouton + couvrirait la page encadrée
  })),
  {
    id: 'agenda', route: 'agenda', nom: 'Calendrier',
    module: () => import('./agenda.js'),
    styles: ['agenda.css'],
    rendre: (m, vue, ctx, chemin) => m.rendreAgenda(vue, ctx, chemin),
  },
];

export const espaceDeRoute = (route) => ESPACES.find((e) => e.route === route) || null;
export const espaceDuNoeud = (id) => ESPACES.find((e) => e.noeud && e.noeud === id) || null;
/** L'espace qui remplace une app livrée (Armoire, Achats et courses, la Loge), ou null. */
export const espaceDeApp = (app) => ESPACES.find((e) => e.app && e.app === app) || null;
