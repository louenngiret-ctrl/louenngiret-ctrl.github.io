# Tableau de suivi et idées

Ce fichier suit chaque intervention issue de l'[audit global](AUDIT.md). Une ligne par intervention, la plus récente
en haut. Toujours indiquer la date et la version sur laquelle on travaille.

## Tableau de suivi

| Date | Version | Problème identifié | Modification effectuée | Raison | Fichiers ou composants | Problèmes rencontrés | Reste à faire |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 03/12/2026 | 1.10.0 | Pas de vue d'ensemble du logiciel ni de plan d'évolution | Audit des 60 écrans à 360 px et 1280 px, diagnostic classé (P1 à P3), architecture cible, feuille de route en lots A à G | Faire évoluer le logiciel par petits ensembles cohérents sans tout reconstruire | `docs/AUDIT.md`, `docs/SUIVI.md` | Aucun : 0 erreur de console, 0 défilement horizontal | Lancer le lot A après accord de Louenn sur l'ordre des lots |

## Idées et améliorations prévues

Classées par lot de la feuille de route. Une idée faite est barrée et reportée dans le tableau de suivi.

### Lot A, fondations
- `noyau/commun.js` : `esc`, `$`, dates, lecture de Carnet, découpe de texte (aujourd'hui recopiés dans 22 fichiers).
- `noyau/espaces.js` : registre des espaces (route, nœud remplacé, styles, `rendre`, `chercher`, `aujourdhui`, `agenda`).
- Service worker : préchargement léger, cache au premier usage pour les images, pas de blocage sur un fichier manquant, nettoyage du cache lourd.
- Script de vérification (Playwright) des 60 écrans : console, débordement, textes, zones tactiles.

### Lot B, navigation
- Barre à 5 places au téléphone, un seul point de départ.
- Une seule page Réglages (barre, ambiance, atelier, administration, sauvegardes).
- Un en-tête commun partout, étiquette du solde rangée dedans.

### Lot C, Aujourd'hui
- Carte « Aujourd'hui » en tête du tableau de bord, fournie par les espaces.
- Décoration du tableau de bord plus bas ou repliable au téléphone.

### Lot D, recherche et liens
- Recherche par fournisseurs, lien direct vers la fiche (œuvres, envies, souvenirs de Passions compris).
- Palette `Ctrl K` sur PC : pages, fiches et actions.
- Liens inverses « cité dans ».

### Lot E, calendrier commun
- Une vue du temps unique ; les calendriers du Journal, de Passions et de l'Économie en deviennent des filtres.

### Lot F, cohérence visuelle
- Jetons de design, composants partagés (bouton, onglets, champ, fiche), styles chargés à la demande, textes à 13 px minimum.

### Lot G, fluidité
- Transitions entre écrans, retour à la bonne position, Quoi de neuf replié, historique des onglets de l'Économie.

### Plus tard
- Préférences centralisées (`noyau/preferences.js`).
- Couche de connecteurs pour les imports et les futures API.
- Indicateur de stockage et nettoyage des anciennes versions.
- Modèles de pages, mémoire du jour (déjà dans EVOLUTIONS.md).
