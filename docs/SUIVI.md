# Tableau de suivi et idées

Ce fichier suit chaque intervention issue de l'[audit global](AUDIT.md). Une ligne par intervention, la plus récente
en haut. Toujours indiquer la date et la version sur laquelle on travaille.

## Tableau de suivi

| Date | Version | Problème identifié | Modification effectuée | Raison | Fichiers ou composants | Problèmes rencontrés | Reste à faire |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 05/12/2026 | 1.17.0 | P3.1 à P3.3 : changement d'écran sec et toujours remonté en haut, même en revenant en arrière ; Quoi de neuf à 27 000 px au téléphone ; chaque onglet de l'Économie ajoute une étape à l'historique | Positions retenues par étape d'historique et rendues au retour ; fondu bref de l'écran (opacité seule) ; Quoi de neuf : trois versions dépliées, les autres repliées ; onglets de l'Économie en `location.replace` | Revenir d'une fiche sans perdre sa place ; nouveautés récentes visibles ; le bouton retour du téléphone ramène d'où l'on vient | `noyau/app.js`, `style.css`, `economie.js` | Choix : pas de View Transitions, qui figeraient l'écran tant que le module de l'espace se charge (lent en 4G au premier passage) ; un fondu CSS posé après le rendu. Une animation en `transform` déplacerait les éléments fixes de la page : opacité seule | Mêmes intercalaires sans étape pour les salles de Passions si Louenn le souhaite ; avis sur un vrai A14 |
| 05/12/2026 | 1.16.1 | Retour de Louenn sur la 1.15.0 : les menus à étiquettes des pages avaient disparu, remplacés par des intercalaires génériques | Intercalaires et bandeau retirés ; menu latéral et barre du bas de Carnet, barre et rayons de la Loge rétablis ; logo Carnet remplacé par le nom de la pièce ; bureau, onglets Carnet, bouton de retour, alerte de sauvegarde retirés ; lien de retour de la Loge ouvert dans l'appli | Garder la DA d'avant, sans dépendre de Carnet (D26 révisée) | `noyau/cadres.js`, `cadres.css`, `outils.js`, `malles/carnet/dans-mm.js`, `malles/loge/loge.css` | Au téléphone, la barre d'étiquettes en haut passait sous l'étiquette du solde : laissée en bas, au-dessus de la barre de l'appli | Avis de Louenn sur un vrai A14 |
| 05/12/2026 | 1.16.0 | P2.4 : quatre calendriers séparés (tableau de bord, Journal, Passions, Économie), aucun ne montre tout | Calendrier commun `#/agenda` : `agenda(debut, fin)` dans le registre, filtres par source, page du jour, trente prochains jours ; les calendriers des espaces y renvoient, Passions lit la même fonction | Une seule vue du temps, sans perdre le décor ni le sens de chaque calendrier | `noyau/agenda.js`, `agenda.css`, `espaces.js`, `journal-donnees.js`, `budget.js`, `passions-donnees.js`, `passions-jeux.js`, `journal.js`, `economie.js`, `accueil.js`, `aujourdhui.js`, `palette.js`, `navigation.js`, `verifier.js` | Le routeur prend tout le segment : `#/agenda?seul=` ne trouvait pas l'espace, d'où la forme `#/agenda/?seul=`. Le champ du rendez-vous était trop étroit sur PC : bouton sous les champs | Le calendrier du Journal pourra lire `agenda()` aussi ; tâches à échéance quand la To do list aura des dates |
| 05/12/2026 | 1.15.0 | Armoire, Achats et courses, Loge : on quitte l'appli en les ouvrant (autre en-tête, autre menu, deuxième barre au téléphone, recherche Ctrl K et ambiance à part, fenêtre « Bienvenue Carnet », deuxième étiquette du solde) | Trois espaces du registre en cadre : en-tête commun, intercalaires, page encadrée qui cache sa navigation ; liens du tableau de bord, de l'Économie et des malles redirigés ; titres de la Loge en Permanent Marker | Une seule appli, une seule façon de naviguer (D26) | `noyau/cadres.js`, `cadres.css`, `espaces.js`, `arbre.js`, `hote.js`, `outils.js`, `malles/carnet/dans-mm.js`, `malles/loge/loge.css`, `accueil.js`, `economie.js`, `malles.js`, `verifier.js` | Le menu latéral de Carnet portait les catégories : remplacé par un menu Catégorie ou Rayon dans les listes. Deux pas d'historique par intercalaire : corrigé (`location.replace` dans le cadre) | La recherche pourrait trouver les pièces de l'armoire et les articles (fournisseur `chercher()` à ajouter) ; réécrire un jour ces pages sans cadre (lot F) |
| 05/12/2026 | 1.14.0 | P1.3 : la recherche ignore la Bucket List, la Wishlist, les souvenirs, les parcours ; un résultat de Passions mène au hall ; pas de raccourci clavier global | Fournisseurs `chercher()` dans le registre (Journal, Économie, Passions), liens `?fiche=` et `?voir=` ; palette Ctrl K sur PC (actions, lieux, résultats) | Tout ce qu'on range doit se retrouver, et mener à sa fiche ; sur PC, aller partout sans la souris | `espaces.js`, `navigation.js`, `palette.js`, `app.js`, `navigation.css`, `journal-donnees.js`, `budget.js`, `passions-donnees.js`, `passions.js`, `passions.css` | Échap dans un champ de recherche vidait le champ au lieu de fermer la palette : champ texte et Échap géré. Le retour en haut du routeur annulait le défilement vers la carte visée : défilement décalé | Liens inverses « cité dans » ; Mon cerveau pourra lire les sources d'Aujourd'hui pour son Résumé vivant |
| 03/12/2026 | 1.13.0 | P1.5 : pas de vue « Aujourd'hui » ; au téléphone, le décor du tableau de bord prend tout le premier écran | Carte Aujourd'hui sous la lucarne : le quotidien, puis Journal, Économie et Passions par `aujourdhui(date)` du registre ; bouton « Replier le décor » au téléphone | Savoir ce qui m'attend en ouvrant l'appli, sans passer par chaque espace | `noyau/aujourdhui.js`, `espaces.js`, `accueil.js`, `accueil.css`, `journal-donnees.js`, `budget.js`, `passions-donnees.js` | Les lignes réglées du papier ne tombaient pas sous le texte : remplacées par une marge rouge. Le bouton Replier passait sous l'étiquette du solde : rangé à gauche | Mon cerveau pourra lire les mêmes sources pour son Résumé vivant (lot D) |
| 03/12/2026 | 1.12.0 | P1.4 : 7 onglets au téléphone, deux « accueils » | Barre à 5 places : Tableau (départ), Menu, Chercher, Journal, Cerveau ; Réglages en plus sur PC ; Accueil renommé Menu partout (barre, fils d'Ariane) | Material 3 conseille 3 à 5 destinations ; un seul point de départ | `navigation.js`, `navigation.css`, `menus.js`, fils d'Ariane de `journal.js`, `economie.js`, `passions.js`, `dossiers.js` | L'icône du Menu ressemblait à celle du Tableau : remplacée par une malle | Lot C : la carte Aujourd'hui en tête du Tableau |
| 03/12/2026 | 1.12.0 | P2.2 : réglages à 4 endroits, ambiance bloquée par l'univers | Une seule page Réglages ; panneau Paramètres supprimé ; plus de boutons d'ambiance sans effet (lien vers l'atelier) ; Explorer fondu dans Chercher | Un réglage se trouve à un seul endroit ; « ne rien simuler » | `app.js` (`vueReglages`), `navigation.js` (`brancherReglagesBarre`), `style.css` | Les titres flottants des blocs écrasaient la grille de la barre (débordement à 360 px) : corrigé | Préférences centralisées (plus tard, P3.4) |
| 03/12/2026 | 1.12.0 | P2.1 et P2.3 : deux systèmes d'en-tête, l'étiquette du solde sur Modifier | `barre()` rend le bandeau des pages avec un fil d'Ariane ; Modifier se range à gauche de l'étiquette (PC) ou sous elle (téléphone) | On sait toujours où l'on est et comment revenir ; aucun bouton caché | `app.js`, `menus.css`, `bourse.css` | Aucun | Composants d'en-tête partagés par tous les espaces (lot F) |
| 03/12/2026 | 1.11.0 | P1.1 : une mise à jour se bloque si un seul fichier lourd manque ; le cache lourd n'est jamais rangé | Service worker : gros fichiers six à la fois, échecs tolérés (repris au premier usage), images de `assets/` mises en cache lourd à la demande, ménage à l'activation | Les mises à jour du téléphone ne doivent jamais rester bloquées sans message | `sw.js` | Aucun : testé avec un fichier volontairement manquant (686 sur 687 en cache, mise à jour faite, image reprise ensuite) | Plus tard : précharger moins à l'installation, avec l'indicateur de stockage |
| 03/12/2026 | 1.11.0 | P1.2 : chaque espace câblé à la main dans le routeur et les menus | Registre `noyau/espaces.js` ; le routeur et les redirections le lisent (Journal, Économie, Passions, Mon cerveau) | Ajouter un espace sans toucher au routeur ; préparer la recherche, Aujourd'hui et le calendrier commun | `noyau/espaces.js`, `app.js`, `menus.js` | Aucun : redirections et retour arrière vérifiés, bouton + toujours caché dans l'écriture du Journal et dans Mon cerveau | Lots C à E : `aujourdhui`, `chercher`, `agenda` ; styles chargés par espace (lot F) |
| 03/12/2026 | 1.11.0 | P2.6 : `esc`, `$`, `$$` recopiés dans 22 fichiers, Carnet relu à la main | `noyau/commun.js` ; 26 fichiers l'importent, `outils.js` le ré-exporte pour les malles | Une correction à un seul endroit | `noyau/commun.js` et 26 modules du noyau | Lecture de Carnet : la copie localStorage est prise ; Carnet écrit aussi dans IndexedDB (la plus récente gagne quand on écrit, voir passions-donnees.js) | Remplacer les 7 `store.tout()` par des lectures ciblées (lot D) |
| 03/12/2026 | 1.11.0 | P3.5 : aucune vérification automatique | `verification/verifier.js` : 63 écrans à 360 et 1280 px, console, débordement, titre, redirections, hors connexion | Voir une régression avant de publier | `verification/verifier.js` | Aucun : tout passe dans les ambiances auto, liège, kraft et nuit | L'enrichir à chaque nouvel espace |
| 03/12/2026 | 1.10.0 | Pas de vue d'ensemble du logiciel ni de plan d'évolution | Audit des 60 écrans à 360 px et 1280 px, diagnostic classé (P1 à P3), architecture cible, feuille de route en lots A à G | Faire évoluer le logiciel par petits ensembles cohérents sans tout reconstruire | `docs/AUDIT.md`, `docs/SUIVI.md` | Aucun : 0 erreur de console, 0 défilement horizontal | Fait : lot A choisi par Louenn le 03/12/2026 |

## Idées et améliorations prévues

Classées par lot de la feuille de route. Une idée faite est barrée et reportée dans le tableau de suivi.

### Lot A, fondations
- ~~`noyau/commun.js` : `esc`, `$`, dates, lecture de Carnet, découpe de texte (aujourd'hui recopiés dans 22 fichiers).~~ (1.11.0)
- ~~`noyau/espaces.js` : registre des espaces (route, nœud remplacé, styles, `rendre`, `chercher`, `aujourdhui`, `agenda`).~~ (1.11.0)
- ~~Service worker : préchargement léger, cache au premier usage pour les images, pas de blocage sur un fichier manquant, nettoyage du cache lourd.~~ (1.11.0)
- ~~Script de vérification (Playwright) des 60 écrans : console, débordement, textes, zones tactiles.~~ (1.11.0)

### Lot B, navigation
- ~~Barre à 5 places au téléphone, un seul point de départ.~~ (1.12.0)
- ~~Une seule page Réglages (barre, ambiance, atelier, administration, sauvegardes).~~ (1.12.0)
- ~~Un en-tête commun partout, étiquette du solde rangée dedans.~~ (1.12.0)

### Lot C, Aujourd'hui
- ~~Carte « Aujourd'hui » en tête du tableau de bord, fournie par les espaces.~~ (1.13.0)
- ~~Décoration du tableau de bord plus bas ou repliable au téléphone.~~ (1.13.0)

### Lot D, recherche et liens
- ~~Recherche par fournisseurs, lien direct vers la fiche (œuvres de Passions) ; Bucket List, Wishlist, souvenirs et parcours trouvables.~~ (1.14.0)
- ~~Palette `Ctrl K` sur PC : pages, fiches et actions.~~ (1.14.0)
- Liens inverses « cité dans ».

### Lot E, calendrier commun
- ~~Une vue du temps unique ; les calendriers du Journal, de Passions et de l’Économie en deviennent des filtres.~~ (1.16.0)

### Lot F, cohérence visuelle
- Jetons de design, composants partagés (bouton, onglets, champ, fiche), styles chargés à la demande, textes à 13 px minimum.

### Lot G, fluidité
- ~~Transitions entre écrans, retour à la bonne position, Quoi de neuf replié, historique des onglets de l'Économie.~~ (1.17.0)

### Plus tard
- Préférences centralisées (`noyau/preferences.js`).
- Couche de connecteurs pour les imports et les futures API.
- Indicateur de stockage et nettoyage des anciennes versions.
- Modèles de pages, mémoire du jour (déjà dans EVOLUTIONS.md).
