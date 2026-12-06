# Décisions techniques

Chaque décision : le choix, la raison, ce qu'il empêche ou coûte. On n'en change qu'en écrivant ici pourquoi.

**D1. Local d'abord.** IndexedDB de chaque appareil est la source de vérité ; un futur serveur ne sera qu'un relais.
Raison : l'appli doit marcher hors connexion, vite, sans compte. Coût : la synchro devra gérer les conflits (SYNCHRO.md).

**D2. Pas de framework, pas de compilation.** Modules natifs, servis tels quels par GitHub Pages. Raison : tout reste
lisible et modifiable sans outil. Coût : les bibliothèques sont copiées dans `vendor/` en version ES module.

**D3. Le nom de base « grenier » est gardé.** Le renommer ferait perdre les données. Les nouveaux noms vivent dans le code.

**D4. Identifiants stables.** Un nœud garde son `id` à vie (renommé, déplacé) ; les sous-onglets de départ gardent
`section/sous-onglet`, la clé des notes 0.9. Raison : aucune donnée orpheline. Coût : un id peut ne plus ressembler au nom.

**D5. Versions et corbeille dans la même base.** Tout changement d'un nœud, d'un fichier ou d'une app garde l'ancienne
version ; supprimer = corbeille. Raison : « rien ne se perd » sans fichier à gérer. Coût : de la place ; les fichiers
gardent 15 versions, les points automatiques 5.

**D6. Apps isolées par cadre `sandbox` sans `allow-same-origin`, fichiers en `blob:` créés dans le cadre.**
Essayé et écarté : servir `/apps/<id>/…` par le service worker — un cadre isolé n'est pas contrôlé par le service worker
(vérifié dans Chromium le 26/11/2026), et sans isolement l'app lirait toute la base. Raison : vraie sécurité, pas
d'origine séparée disponible sur GitHub Pages. Coût : réécriture des imports (es-module-lexer), pas d'IndexedDB direct
pour les apps (elles passent par `mm.stockage`).

**D7. Permission « reseau » appliquée par CSP.** Sans elle, la page de l'app reçoit une règle `connect-src blob: data:`.
Raison : une app ne peut pas envoyer de données dehors à l'insu de Louenn.

**D8. Apps livrées = pages du dépôt.** Carnet, Loge, Cours restent des pages pleines (`#/app/<id>` y redirige).
Raison : ne rien casser (Carnet ne se modifie pas sans demande). Coût : elles ne passent pas par le SDK.

**D9. Archive = copie générique de toutes les bases + localStorage.** Raison : une sauvegarde qui oublie Carnet n'est pas
complète. Coût : le format suit les schémas des bases ; il est versionné (`versionFormat`).

**D10. Synchronisation : pas de simulation.** Rien n'apparaît tant que le relais n'existe pas. Relais proposé :
Supabase ; à valider par Louenn avant toute création de compte ou de projet.

**D11. Journal des changements dès maintenant.** Chaque écriture suivie note `{ store, cle, op, date, appareil }`.
Raison : la synchro pourra reprendre l'historique local au lieu de tout comparer. Coût : quelques octets par écriture.

**D12. Bibliothèque d'icônes en WebP 96 px dans `assets/memoires/icones/`.** Découpées dans les planches fournies par
Louenn le 26/11/2026. Cachées dans `LOURDS` : pour changer une icône, lui donner un nouveau numéro.

**D13. Pas de serveur pour l'instant (décision de Louenn, 26/11/2026).** La connexion avec le PC passe par le PC
lui-même : File System Access (`noyau/pc.js`), poignées gardées sur l'appareil (meta `pc.epingles`, jamais dans les
archives). Entre appareils : échange par archive fusionnée. Coût : pas de mise à jour automatique d'un appareil à
l'autre, les fichiers du disque ne voyagent que copiés dans une page.

**D14. Fusion d'archive : le plus récent gagne, rien ne se perd.** Comparaison par `modifie` pour `elements`, `noeuds`,
`fichiers`, `apps` ; contenu identique à la date près = rien à faire ; le perdant va dans `versions` ; les suppressions
voyagent (champ `suppressions` de l'archive, tiré du journal) et ne s'appliquent que si l'objet n'a pas été modifié
depuis. Coût : deux modifications du même objet de chaque côté = une seule gagne (l'autre reste récupérable).

**D15. Tout ce que My memories garde d'un fichier du disque est recopié en mémoire.** Un `File` lu par File System
Access reste lié au disque et devient illisible si le fichier change ou disparaît (constaté le 26/11/2026).

**D16. Un bloc = un élément de la base.** Les blocs d'une page sont des lignes du store `elements`, comme les notes,
et non un document unique par page. Raison : les notes existantes deviennent des blocs sans migration, Rechercher,
Ressources, les apps (`mm.notes`) et la sauvegarde continuent de marcher, et la fusion entre appareils garde les deux
modifications quand elles touchent des blocs différents. Coût : l'ordre tient dans un champ `ordre` par bloc, et
réordonner beaucoup peut renuméroter toute la page.

**D17. L'argent en éléments « donnee », montants en centimes.** Les données de l'Économie sont des éléments de la malle
`economie` (`type: 'donnee'`, champ `genre` : reglages, mouvement, fixe, ligne, tirelire), sans nouveau store ni migration.
Montants en centimes entiers (pas d'erreurs d'arrondi). Les graines ont des identifiants fixes (`eco-…`) pour que la fusion
d'archives ne les double pas. Un fixe ne compte qu'une fois par mois, quand Louenn appuie sur « C'est passé »
(source `fixe:<id>:<AAAA-MM>`) : c'est ce qui évite le double comptage du classeur Excel. La tirelire est un mouvement
de catégorie `epargne` : il baisse le solde du compte, mais n'entre pas dans les dépenses du mois.

**D18. Mon cerveau : une page qui lit tout et n'écrit presque rien.** La page « Mon cerveau » ne crée pas de store :
elle lit les éléments existants (Journal, To do list, agenda, Économie, notes, Boîte à trier). Seule l'humeur du jour
est écrite, comme élément `donnee` (genre `humeur`) de la page « Piste d'humeurs », avec un id par jour
(`humeur-AAAA-MM-JJ`) pour que la fusion d'archives ne la double pas. Le fond est un shader WebGL nu (rendu en basse
définition, 30 images par seconde sur téléphone) et le cerveau un modèle allégé à 47 000 triangles, pour tenir sur le
Samsung A14. Exception assumée à la règle « rien qui bouge en boucle » de la DA : Louenn a demandé un fond qui ne
s'arrête jamais ; il se fige sous « réduire les animations ». Modèle sous licence CC BY-NC-SA 4.0 (usage non commercial,
attribution) : voir `assets/cerveau/LISEZMOI.md`.

**D19. Les pages spécialisées gardent leur feuille de notes.** Une page qui reçoit son outil (To do list, Rendez-vous,
Habitudes, Emploi du temps, Objectifs…) reste une page en blocs : l'outil se pose au-dessus de « Mes notes », rien de
ce que Louenn avait écrit ne bouge. Le lien se fait par l'id du nœud (registre `OUTILS_PAGES` de `menus.js`) : une page
renommée ou déplacée garde son outil, une page créée par Louenn n'en a pas. Les données sont des éléments `donnee` de la
page (genres `habitude`, `creneau`, `objectif`, puis en 1.6.0 `traitement`, `sante`, `etape-routine`, en 1.7.0 `projet`, `idee`, `loisir`, `formation`, `candidature`, en 1.8.0 `pensee`, `image`, `personne`), sauf la To do list (les blocs « case » de sa feuille, pour que les cases
écrites à la main et celles de l'outil soient les mêmes) et les rendez-vous (malle `agenda`, celle du calendrier du
tableau de bord). Ces bases restent simples exprès : Louenn les personnalisera ensuite.
Ce qui se coche chaque jour (habitudes, routine, traitements) garde la liste des jours faits (`faits`, 400 au plus) :
rien à remettre à zéro, et l'échange entre appareils garde la version la plus récente de chaque élément.

**D20. Le Journal est un espace à part, ses pages sont des données.** Le Journal (1.9.0) n'est plus une page en blocs : la
route `#/journal` a son propre écran, et le nœud `personnel/journal` y renvoie (son id ne change pas, ses fichiers restent
visibles dans « Mes écrits »). Carnets, pages et images sont des éléments `donnee` de la malle `personnel/journal`
(genres `carnet`, `entree`, `image`) : la sauvegarde, l'échange d'archives et Rechercher les emportent sans rien changer au
schéma. Une page garde son texte en HTML nettoyé (liste blanche de balises et de styles), plus `texte` et `extrait` en clair
pour chercher et résumer ; ses objets sont placés en fractions de la largeur de la feuille pour rester au même endroit
du téléphone au PC. L'humeur d'une page est celle de la Piste d'humeurs (`humeur-AAAA-MM-JJ`), une seule par jour. Les
anciennes notes sont copiées dans des pages groupées par jour et gardées, marquées `migre` (meta `journal.migre`).
L'éditeur utilise `execCommand` : déprécié mais le seul moyen sans bibliothèque de garder annuler et rétablir sur Android.
Les bougies sont les images de Louenn dont la flamme peinte a été effacée ; la flamme est en CSS (transform et opacity
seulement) et s'arrête sous « réduire les animations ». Deuxième exception à « rien qui bouge en boucle » (après D18),
demandée par Louenn : des bougies vivantes.

**D21. Passions et découvertes est une grande salle à part.** La page Loisirs (`personnel/loisirs`, id gardé) ouvre la
route `#/passions` (1.10.0), comme le Journal : un hall (programme des neuf salles, foyer) et neuf salles, plus le
calendrier, les souvenirs et le mur. Les œuvres restent des éléments `donnee` genre `loisir` dans la malle
`personnel/loisirs` (les fiches de la 1.7.0 y sont reprises telles quelles, sans migration), avec de nouveaux genres
`parcours`, `bucket`, `envie`, `souvenir`, `roue`, `defi`. Connexions externes : seulement ce qui existe vraiment sans
compte ni serveur, c'est-à-dire l'import des fichiers d'export (Letterboxd ZIP ou CSV, Goodreads CSV, Spotify ZIP de
données) et des liens de recherche. L'API Spotify et Steam demanderaient une application développeur ou un serveur :
pas sans l'accord de Louenn. Les envies de la Wishlist peuvent être écrites dans l'état de Carnet (catégories d'achats
ou de courses), sur la copie la plus récente (`savedAt`), sans toucher au fichier de Carnet.

**D22. Les espaces se déclarent dans un registre (lot A de l'audit, 1.11.0).** `noyau/espaces.js` liste les grands
espaces qui ont leur propre route (Journal, Économie, Passions, Mon cerveau) : route, nœud de l'arborescence qu'ils
remplacent, module chargé à l'entrée, `rendre`, `quitter`, `sansCapture`. Le routeur d'`app.js` et les redirections de
`menus.js` lisent ce registre au lieu d'avoir une ligne par espace. Les lots suivants y ajouteront `chercher`,
`aujourdhui` et `agenda`. Les petits outils communs (`esc`, `$`, `$$`, `plat`, `lireCarnet`) vivent dans
`noyau/commun.js`, sans dépendance ; `outils.js` les ré-exporte pour les malles. Le service worker charge les gros
fichiers six à la fois, ne bloque plus une mise à jour sur un échec (le fichier est pris au premier usage, toute image
de `assets/` allant dans le cache lourd) et retire du cache lourd ce qui n'est plus dans la liste, sauf les dossiers pris
à la demande (`ALA_DEMANDE`). Vérification : `node verification/verifier.js` (outil de développement).

**D23. Une barre à cinq places et une seule page Réglages (lot B de l'audit, 1.12.0).** Au téléphone, la barre garde
cinq onglets (consigne Material 3 : trois à cinq) : Tableau de bord (point de départ, en premier), Menu (le grand menu,
ex Accueil), Chercher (un seul panneau : le champ de recherche et, tant qu'il est vide, l'arbre de toutes les pages qui
était l'Explorer), Journal, Mon cerveau. Sur grand écran, Réglages s'ajoute en bas du rail (`.rail-large-seul`). Le
panneau Paramètres disparaît : ses réglages (place de la barre, noms sous les icônes) vivent dans la page `#/reglages`,
avec l'ambiance (sans boutons quand l'univers l'impose : un lien vers l'atelier à la place), l'atelier, les tuiles du
tableau de bord, les liens d'administration, la version et les données. `ouvrirPanneau('explorer' | 'recherche')`
ouvre Chercher, `ouvrirPanneau('parametres')` mène à Réglages. Les écrans d'outils (`barre()` d'`app.js`) prennent le
bandeau des pages (`.mm-bandeau.entete-outil`) avec un fil d'Ariane qui commence par « Menu ».

**D24. La carte Aujourd'hui est fournie par les espaces (lot C de l'audit, 1.13.0).** Le tableau de bord ne lit pas
lui-même les données des espaces : chaque fiche du registre peut déclarer `aujourdhui(date)`, qui importe un module de
données léger (`journal-donnees.js`, `budget.js`, `passions-donnees.js`, jamais le module de l'écran) et renvoie
`{ lignes: [{ quand, texte, lien }], vide, action }`. Le quotidien (agenda, emploi du temps, anniversaires, priorités,
To do list, habitudes) est lu dans `noyau/aujourdhui.js`, par malle, sans `store.tout()`. La carte se remplit après le
reste du tableau de bord ; une source qui échoue est ignorée. L'Économie n'y montre aucun montant (la carte se lit
par-dessus l'épaule). Au téléphone, le décor du haut reste affiché par défaut et se replie d'un geste, choix gardé.

**D25. La recherche est fournie par les espaces ; une palette Ctrl K sur PC (lot D de l'audit, 1.14.0).** Une fiche du
registre peut déclarer `malles` et `chercher()`, qui renvoie `[{ t, ou, lien, sorte }]` depuis son module de données
léger. Chercher ne relit plus lui-même les éléments `donnee` de ces malles (les notes en blocs de la page, si). Chaque
résultat porte un lien vers la fiche elle-même : `?fiche=<id>` ouvre une œuvre, `?voir=<id>` montre une carte de
Passions. La palette Ctrl K (Cmd K) est un `<dialog>` modal, chargé à la première frappe : des actions (écrire la page
du jour, noter une dépense, capturer, ajouter un rendez-vous…), les lieux de la barre et des espaces, puis les résultats
de `chercherPartout`. Au téléphone, pas de palette : l'onglet Chercher suffit.

**D26. Armoire, Achats et courses et la Loge s'ouvrent dans l'appli, en cadre (1.15.0).** Ces pièces (Carnet V2 et
`malles/loge/`) faisaient quitter My memories : autre en-tête, autre barre, autre recherche, autre ambiance. Les
réécrire aurait pris des semaines (Carnet fait 2 Mo) ; elles sont donc des espaces du registre (`#/armoire`,
`#/achats`, `#/loge`, module `noyau/cadres.js`) qui montrent l'en-tête commun, une rangée d'intercalaires (leurs
parties) et la page dans un cadre de même origine, sans bac à sable (pages livrées avec l'appli, pas des apps
ajoutées). Le cadre porte `data-dans-mm` : la page cache alors sa propre navigation (`malles/carnet/dans-mm.js`,
`.dans-mm` de `loge.css`), suit l'ambiance de l'appli, ne pend pas une deuxième étiquette du solde (`dansMM()`
d'`outils.js`) et renvoie Ctrl K à l'appli. Le hash de l'appli suit la partie ouverte (`#/armoire/tenues`) ; un
intercalaire change la page sans nouveau pas d'historique. Les nœuds de type app `armoire`, `achats`, `loge` mènent à
ces espaces (`espaceDeApp`), où qu'ils soient rangés. Ouvertes seules, les pages restent comme avant.
Révisé en 1.16.1 à la demande de Louenn : plus d'en-tête ni d'intercalaires ajoutés ; la page garde son menu à étiquettes
(menu latéral et barre du bas de Carnet, rayons et barre de la Loge), à côté de la barre de l'appli. Seul ce qui la
reliait à Carnet disparaît (logo remplacé par le nom de la pièce, onglets des trois logiciels, bureau, bouton de
retour, bienvenue, alerte de sauvegarde, bouton d'ambiance). Un lien de la page vers l'appli s'ouvre dans l'appli.

**D27. Une seule vue du temps, fournie par les espaces (lot E de l'audit, 1.16.0).** `#/agenda` est un espace du
registre comme les autres. Chaque fiche peut déclarer `agenda(debut, fin)`, qui renvoie `[{ date, heure, titre, quoi,
lien }]` depuis son module de données léger ; le quotidien (rendez-vous, anniversaires) est lu dans `noyau/agenda.js`.
Les calendriers du Journal (humeurs, catégories), de Passions (salles) et de l'Économie (jours sans dépense) gardent
leur décor et leur sens propre, et renvoient au calendrier commun ; celui de Passions lit déjà `agenda()` (une seule
lecture des dates). Pour ouvrir le calendrier sur une seule source : `#/agenda/?seul=<id>` (le `/` avant `?` est
nécessaire au routeur). Le calendrier ne montre aucun montant. Ses styles se chargent à la première visite, premier
pas vers le lot F.

**D28. Les styles d'un grand espace arrivent avec lui ; les écritures sont des jetons (lot F de l'audit, 1.18.0).** Une
fiche du registre déclare ses feuilles (`styles: ['journal.css']`) ; le routeur les charge avec le module, et `feuille()`
de `commun.js` ne les ajoute qu'une fois. Une feuille ainsi chargée ne doit contenir que des sélecteurs propres à son
espace (préfixe `jr-`, `ps-`, `eco-`, `cv-`, `ag-`) : ce qui sert ailleurs va dans une feuille commune. Les polices
s'écrivent `var(--f-titre)`, `var(--f-etiquette)`, `var(--f-main)`, et aucun texte lisible ne descend sous
`--texte-min` (13 px). Pourquoi : 318 Ko de styles étaient lus à chaque ouverture, et chaque espace réécrivait ses
polices et ses tailles à sa façon.

**D29. Des composants communs, réglés par jetons (1.19.0).** Boutons, intercalaires, puces et champs sont définis une
seule fois (`noyau/composants.css`, gabarits dans `noyau/composants.js`). Un espace ne réécrit pas un composant : il
change ses jetons (`--inter-1`, `--puce-actif`, `--btn-rayon`…) sur son conteneur. Il manque un réglage : on ajoute un
jeton au composant. Une nouvelle page assemble les gabarits (`docs/COMPOSANTS.md`). Le catalogue `#/admin/composants`
les montre dans l'ambiance du moment. Pourquoi : chaque espace avait ses propres onglets, filtres et petits boutons
(sept façons de faire des onglets), avec des tailles et des comportements qui dérivaient ; Louenn veut que l'appli
puisse grandir (nouvelles pages, nouvelles fonctions) sans recopier ni dériver.
