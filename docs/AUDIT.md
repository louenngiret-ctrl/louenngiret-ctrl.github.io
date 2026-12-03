# Audit global de My memories

Version examinée : **1.10.0**, le **3 décembre 2026**. Suivi des interventions et idées : [SUIVI.md](SUIVI.md).

## Comment l'audit a été fait

- 60 écrans ouverts dans un vrai navigateur, à 360 px (Samsung A14) et à 1280 px (PC) : tableau de bord, grand menu,
  les six dossiers, les 20 pages, Journal, Mon cerveau, Passions et ses salles, Économie et ses onglets,
  Administration, Dossiers épinglés, Atelier, Cabinet, Réglages, Quoi de neuf, Boîte, Ressources, apps livrées.
- Mesures : erreurs de console, défilement horizontal, hauteur des écrans, zones tactiles, textes de moins de 13 px,
  temps de chargement en 4G simulée avec un processeur ralenti quatre fois (proche d'un A14).
- Lecture du code : routeur, arborescence, recherche, service worker, styles, accès aux données.
- Recherches : consignes Material 3 pour les barres de navigation, principes du logiciel « local d'abord »
  (Ink & Switch), palettes de commandes (Obsidian, Notion, Linear), API View Transitions.

## Ce qui va bien

- **Aucune erreur** dans la console sur les 120 vues, **aucun défilement horizontal**, zones tactiles correctes partout
  sauf dans Carnet (qui ne se modifie pas).
- **Chargement rapide** : titre affiché en 1,8 à 2,2 s en 4G lente et processeur ralenti, sur tous les espaces.
- **Bonnes fondations** : arborescence unique (`arbre.js`), identifiants qui ne changent jamais, corbeille et versions,
  sauvegarde complète, fusion d'archives, apps isolées. C'est rare pour un projet personnel et ça rend l'évolution possible.
- **Une vraie identité** : chaque espace a son objet (bureau du Journal, cinéma de Passions, classeur de l'Économie).

Le logiciel n'a donc pas de problème de solidité immédiat. Ses problèmes sont des problèmes de **structure** : ils
sont petits aujourd'hui, mais chaque nouvel espace les agrandit.

## Diagnostic, classé par importance

### Priorité 1 : freine la croissance ou fait perdre des choses

| N° | Problème | Conséquence |
| --- | --- | --- |
| P1.1 | **La mise à jour hors connexion est fragile.** Le service worker télécharge 687 fichiers lourds (27,6 Mo) un par un à l'installation. Un seul fichier absent ou une coupure réseau fait échouer toute l'installation. Le cache lourd ne retire jamais les fichiers devenus inutiles. | Une mise à jour peut rester bloquée sans message ; la première installation sur le téléphone est longue ; le stockage grossit à chaque version. |
| P1.2 | **Chaque espace est câblé à la main à 6 ou 7 endroits du noyau** : le routeur d'`app.js` (une ligne `if` par espace), trois redirections écrites en dur dans `menus.js` (Journal, Économie, Passions), 13 feuilles de style dans `index.html`, les listes de `sw.js`, la recherche de `navigation.js`, le Résumé vivant de `cerveau.js`, les tuiles du tableau de bord. | Ajouter un espace oblige à toucher le noyau, et les oublis arrivent déjà (voir P1.3). Deux fils qui travaillent en même temps se marchent dessus dans les mêmes fichiers. |
| P1.3 | **La recherche ne trouve pas tout.** Elle connaît chaque type de donnée par une liste écrite à la main. La Bucket List, la Wishlist, les souvenirs et les parcours de Passions n'y sont pas ; les œuvres y sont, mais mènent au hall et pas à leur fiche. | On ne retrouve pas une envie ou un souvenir en tapant son nom, et un film trouvé oblige à le rechercher dans sa salle. Chaque nouvel espace sera invisible tant qu'on ne pense pas à l'ajouter. |
| P1.4 | **La barre a 7 onglets au téléphone**, là où Material 3 en conseille 3 à 5. Deux d'entre eux sont des « accueils » : Accueil (le grand menu) et Tableau (le tableau de bord). | Hésitation à chaque ouverture : où est le point de départ ? Les noms raccourcis (« Chercher », « Cerveau », « Tableau ») deviennent difficiles à lire. |
| P1.5 | **Ce qui compte aujourd'hui n'est pas en premier.** Le tableau de bord du téléphone fait 4 500 px ; son premier écran est décoratif (lucarne, deux horloges, éphéméride). Les tâches, rendez-vous, habitudes, routine et traitements du jour sont rangés dans une région du cerveau 3D. | L'information la plus utile est au niveau le plus caché. On fait le tour de plusieurs pages pour savoir quoi faire aujourd'hui. |

### Priorité 2 : gêne au quotidien ou crée de l'incohérence

| N° | Problème | Conséquence |
| --- | --- | --- |
| P2.1 | **Deux systèmes d'en-tête.** Les pages, le Journal, l'Économie et Passions ont un bandeau avec fil d'Ariane ; l'Administration, les Réglages, l'Atelier, le Cabinet, la Boîte et Quoi de neuf ont une barre sombre avec une flèche. | On ne sait pas toujours où l'on est ni comment revenir. |
| P2.2 | **Les réglages sont éparpillés en quatre endroits** : panneau Paramètres, page Réglages, Atelier de déco, Administration. Dans Réglages, le choix d'ambiance est bloqué par l'univers choisi dans l'Atelier. | Un réglage se cherche ; un bouton visible mais sans effet contredit la règle « ne rien simuler ». |
| P2.3 | **L'étiquette « ma bourse » flotte par-dessus les en-têtes.** Elle couvre le bouton Modifier des dossiers sur PC, l'œil de l'Économie et le haut des titres au téléphone. | Des boutons à moitié cachés sur presque tous les écrans. |
| P2.4 | **Doublons et places peu logiques.** Quatre calendriers qui ne montrent pas les mêmes choses (tableau de bord, Journal, Passions, Économie), et la tuile Calendrier d'Organisation renvoie au tableau de bord. Ressources existe en page d'Apprentissage et en vue à part. Le Cabinet est dans Personnel, sur le tableau de bord et dans le panneau. La description d'un dossier est répétée en haut et en bas. | On ne sait pas lequel ouvrir ; une date n'est jamais vue en entier (rendez-vous, page de journal, sortie, prélèvement le même jour). |
| P2.5 | **Les styles ne sont pas partagés.** 318 Ko de CSS chargés sur chaque écran, 423 couleurs écrites en dur pour 16 variables, des classes en double entre fichiers (`.tuile`, `.verre`, `.mm-hero`, `.mm-bandeau`…). | Chaque espace dérive un peu (boutons, onglets, champs différents), et un changement d'ambiance ne touche pas tout. Risque de collisions déjà vécues (`.miroir`, `.sticker`). |
| P2.6 | **Code recopié.** `esc()` est redéfini dans 22 fichiers ; l'état de Carnet est relu à la main dans 5 fichiers ; 7 endroits chargent toute la base en mémoire (`store.tout()`), dont la recherche. | Une correction doit être faite partout ; la recherche et Mon cerveau ralentiront quand il y aura des années de journal et de photos. |
| P2.7 | **Textes trop petits** (moins de 13 px) : 35 dans l'Administration, 15 dans l'Économie, 10 dans le hall de Passions. | Lecture difficile sur l'A14. |

### Priorité 3 : finitions et confort

| N° | Problème | Conséquence |
| --- | --- | --- |
| P3.1 | Changement d'écran sec, sans transition, et toujours remonté en haut (`scrollTo(0, 0)`), même en revenant en arrière. | Revenir d'une fiche fait perdre sa place dans une liste. |
| P3.2 | Quoi de neuf fait 27 000 px au téléphone : toutes les versions sont dépliées. | Les nouveautés récentes noyées. |
| P3.3 | Les onglets de l'Économie ajoutent chacun une étape à l'historique. | Le bouton retour du téléphone repasse par tous les onglets. |
| P3.4 | Les préférences vivent à trois endroits (`localStorage` `grenier.*`, `mm.*`, meta IndexedDB) sans liste commune. | Difficile de savoir ce qui est réglable, et de le sauvegarder ou de le synchroniser un jour. |
| P3.5 | Aucune vérification automatique : chaque fil refait ses tests à la main. | Les régressions se voient tard. |

## Architecture cible (pour grandir sans reconstruire)

L'idée : **le noyau ne connaît plus les espaces un par un ; chaque espace se déclare.** Sans framework, avec des
modules natifs, comme aujourd'hui.

1. **Registre des espaces** (`noyau/espaces.js`). Chaque espace donne une fiche : identifiant, route, nœud de
   l'arborescence qu'il remplace, feuille de style, et des fonctions facultatives :
   - `rendre(vue, chemin)` : l'écran ;
   - `chercher()` : ce que la recherche doit trouver, avec le lien exact vers la fiche ;
   - `aujourdhui(date)` : ce qui compte aujourd'hui (pour le tableau de bord et Mon cerveau) ;
   - `agenda(debut, fin)` : ce qui a une date (pour un calendrier commun).
   Le routeur, les redirections, la recherche, le tableau de bord et le calendrier lisent ce registre. Ajouter un
   espace = un dossier + une ligne dans le registre.
2. **Utilitaires communs** (`noyau/commun.js`) : `esc`, `$`, dates en français, lecture de Carnet, découpe de texte.
3. **Composants partagés** : en-tête (titre, fil d'Ariane, retour, étiquette du solde à sa place), onglets, bouton,
   champ, fiche, confirmation en deux appuis. Des jetons de design (couleurs, tailles, espacements, rayons) dans
   `style.css`, que chaque ambiance redéfinit.
4. **Styles chargés à la demande** : la base pour tous, la feuille d'un espace seulement quand on y entre.
5. **Préférences centralisées** (`noyau/preferences.js`) : une liste des réglages, leur valeur par défaut, où ils sont
   gardés. Le jour d'un deuxième appareil ou d'une synchro, tout est au même endroit.
6. **Connecteurs** (plus tard, `noyau/connecteurs/`) : une interface commune pour les imports d'aujourd'hui
   (Letterboxd, Goodreads, Spotify, Notion) et les vraies API de demain, qui passeront par un relais choisi avec
   Louenn. Rien ne se connecte sans accord.
7. **Service worker robuste** : précharger la coquille et les images visibles au démarrage ; mettre les autres en
   cache au premier usage ; ne jamais bloquer une mise à jour pour un fichier manquant ; nettoyer les fichiers retirés.

Rien de tout ça ne change les données : pas de migration IndexedDB, les identifiants restent les mêmes.

## Feuille de route proposée

Chaque lot est une version, testée à 360 px et 1280 px dans les quatre ambiances avant d'être publiée.

### Prioritaire

- **Lot A, fondations (invisible à l'écran)** : utilitaires communs, registre des espaces (routes et redirections),
  service worker robuste, script de vérification des 60 écrans dans le dépôt. Corrige P1.1, prépare P1.2, P3.5.
- **Lot B, navigation** : barre à 5 places au téléphone (le PC garde le rail), un seul point de départ, une seule
  page Réglages qui regroupe Paramètres, ambiance, atelier et administration ; un seul en-tête partout, l'étiquette
  du solde rangée dedans. Corrige P1.4, P2.1, P2.2, P2.3.
- **Lot C, Aujourd'hui** : une carte « Aujourd'hui » en tête du tableau de bord (tâches, rendez-vous, habitudes,
  routine, traitements, anniversaires), alimentée par le registre ; la décoration passe en dessous au téléphone.
  Corrige P1.5.

### Intermédiaire

- **Lot D, recherche et liens** : la recherche demande à chaque espace ce qu'il contient (P1.3), avec une palette
  `Ctrl K` sur PC qui ouvre aussi les actions (« noter une dépense », « nouvelle page du journal »).
- **Lot E, un calendrier commun** : une seule vue du temps qui réunit rendez-vous, pages du journal, sorties,
  échéances, prélèvements ; les autres calendriers deviennent des filtres de celle-ci (P2.4).
- **Lot F, cohérence visuelle** : jetons de design, composants partagés, styles à la demande, textes à 13 px
  minimum (P2.5, P2.7).
- **Lot G, fluidité** : transitions entre écrans (View Transitions, coupées sous `prefers-reduced-motion`), retour à
  la bonne position, Quoi de neuf replié, historique de l'Économie (P3.1 à P3.3).

### Futur (à anticiper, pas à construire maintenant)

- Préférences centralisées, puis connecteurs (P3.4).
- Indicateur de place prise et nettoyage des anciennes versions.
- Liens inverses partout (« cité dans »), modèles de pages.
- Synchro et chiffrement des pages sensibles, déjà décrits dans SYNCHRO.md, toujours avec l'accord de Louenn.

## Sources

- [Material 3, barre de navigation](https://developer.android.com/develop/ui/compose/components/navigation-bar) et
  [motifs de navigation Android](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- [Ink & Switch, Local-first software](https://inkandswitch.com/local-first/) et
  [Smashing Magazine, architecture local d'abord (2026)](https://smashingmagazine.com/2026/05/architecture-local-first-web-development/)
- [Maggie Appleton, la barre de commandes](https://maggieappleton.com/command-bar) et
  [Obsidian, Quick switcher](https://obsidian.md/help/plugins/quick-switcher)
- [Chrome, View Transitions dans une même page](https://developer.chrome.com/docs/web-platform/view-transitions) et
  [Can I use](https://caniuse.com/view-transitions)
