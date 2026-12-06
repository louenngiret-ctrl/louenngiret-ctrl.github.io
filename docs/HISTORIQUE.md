# Historique

| Version | Date | Étape |
| --- | --- | --- |
| Carnet V2 | avant novembre 2026 | Appli de listes et d'armoire, fichier unique. |
| 0.1 à 0.6 | novembre 2026 | Le Grenier : malles, Boîte à trier, capture rapide, partage vers l'appli, Loge et filtre coiffure, Cours et Suite BTS. |
| 0.7.0 | 26/11/2026 | Décor : univers, fenêtres, horloges, calendriers, attaches, stickers, cabinet de curiosités, carte du jour. |
| 0.8.0 | 26/11/2026 | Barre de navigation déplaçable (Accueil, Explorer, Rechercher, Paramètres, Tableau de bord). |
| 0.9.0 | 26/11/2026 | My memories : grand menu façon jeu, six grandes pages, Ressources. |
| 1.3.1 | 01/12/2026 | Économie : reste à vivre = solde moins les fixes à venir, bilan du mois, prévision corrigée, détail du solde, liasse qui ne cache plus les montants. |
| 1.3.0 | 01/12/2026 | Économie : budget du mois, journal en tickets, fixes, postes (courses, CROUS, transports, laverie, santé, logement), tirelire, projets, papiers, outils ; étiquette du solde sur toutes les pages, tuile « Ma bourse ». |
| 1.2.1 | 26/11/2026 | Confort d'écriture : barre d'outils au-dessus du clavier, coller plusieurs lignes, image en grand, raccourcis sur ordinateur. |
| 1.2.0 | 26/11/2026 | Pages en blocs : texte, titres, listes, cases à cocher, citations, images, séparateurs, liens vers une page ; les notes deviennent des blocs. |
| 1.1.0 | 26/11/2026 | Dossiers épinglés (fichiers de l’appareil dans My memories), échange entre appareils par fusion d’archive, sans serveur. |
| 1.0.0 | 26/11/2026 | Arborescence administrable, fichiers dans les pages, apps intégrables isolées, sauvegarde complète, points de restauration, corbeille, documentation d'architecture. |
| 1.19.0 | 06/12/2026 | Composants communs (D29) : `noyau/composants.css` (boutons, intercalaires, puces, champs, réglés par jetons) et `noyau/composants.js` (gabarits) ; Économie, Journal, Administration, Ressources, listes, Passions et Calendrier passés dessus ; catalogue vivant `#/admin/composants` ; guide `docs/COMPOSANTS.md`. |
| 1.18.0 | 06/12/2026 | Lot F de l'audit, cohérence visuelle : textes à 13 px minimum, jetons communs (`--f-titre`, `--f-etiquette`, `--f-main`, `--texte-min`, `--cible`, `--rayon`), styles des grands espaces chargés en entrant (`styles` du registre, `feuille()` de commun.js). |
| 1.17.0 | 05/12/2026 | Lot G de l'audit, fluidité : retour à la bonne position (numéro d'étape dans `history.state`, positions en `sessionStorage`), fondu bref entre les écrans, Quoi de neuf replié après trois versions, onglets de l'Économie sans étape d'historique. |
| 1.16.1 | 05/12/2026 | Armoire, Achats et courses, Loge : retour à leur allure d'avant (menus à étiquettes), sans rien de Carnet, dans l'appli. |
| 1.16.0 | 05/12/2026 | Lot E de l'audit, calendrier commun : `#/agenda` réunit rendez-vous, anniversaires, Journal, Passions et Économie (sans montant), un filtre par source, ajout d'un rendez-vous au jour choisi, les trente prochains jours ; les calendriers des espaces y renvoient. |
| 1.15.0 | 05/12/2026 | Armoire, Achats et courses, Loge ouvertes dans l'appli (D26) : en-tête et intercalaires communs, navigation propre cachée, ambiance et Ctrl K de l'appli. |
| 1.14.0 | 05/12/2026 | Lot D de l'audit, recherche : chaque espace donne lui-même ce qu'il a à chercher (Bucket List, Wishlist, souvenirs, disciplines et leçons, fixes et listes de l'Économie), lien direct vers la fiche ; palette Ctrl K sur PC (actions, lieux, résultats). |
| 1.13.0 | 03/12/2026 | Lot C de l'audit, Aujourd'hui : carte en tête du tableau de bord (rendez-vous, emploi du temps, anniversaires, priorités, To do list, habitudes ; Journal, Économie et Passions par le registre des espaces), décor repliable au téléphone. |
| 1.12.0 | 03/12/2026 | Lot B de l'audit, navigation : barre à cinq places (Tableau, Menu, Chercher, Journal, Cerveau ; Réglages en plus sur grand écran), Accueil renommé Menu, Chercher = recherche + arbre, une seule page Réglages, en-tête commun aux écrans d'outils, étiquette du solde qui ne couvre plus Modifier. |
| 1.11.0 | 03/12/2026 | Lot A de l'audit, fondations : `noyau/commun.js` (outils communs), `noyau/espaces.js` (registre des espaces : routes et redirections), service worker qui ne bloque plus une mise à jour sur un fichier manquant et range le cache lourd, script `verification/verifier.js`. Rien ne change à l'écran. |
| 1.10.0 | 03/12/2026 | Passions et découvertes (ex Loisirs) : vieux cinéma et jardin de thé, neuf salles (Watching, Reading, Listening, Gaming, Going Out, Discoveries, Mes loisirs, Creative Bucket List, Wishlist), fiches d’œuvres, import Letterboxd, Goodreads et Spotify, télé Surprends-moi, roue, défi de la semaine, soirée à thème, calendrier, souvenirs, mur des préférés ; liens vers la To do list, l’agenda, Formations et Carnet. |
| 1.9.0 | 02/12/2026 | Journal : bureau avec bougies animées, plusieurs carnets personnalisables, page d’écriture riche et décorée (stickers, papiers, scotch, images, GIF, petits mots), catégories tirées du Notion de Louenn, écrits filtrables, calendrier par humeur, liens vers l’agenda, les tâches, les objectifs et les projets ; anciennes notes rangées dans un carnet. |
| 1.8.1 | 02/12/2026 | Finitions : tuile « Ma bourse » étroite, calendrier de la tirelire neutre avant le premier ticket, « avant le » des Papiers. |
| 1.8.0 | 02/12/2026 | Réflexions (billets pliés, question pour démarrer), Moodboard (planche d’images réduites, légendes), Social (gens, anniversaires, nouvelles à prendre ; anniversaire du jour ou du lendemain dans Mon cerveau). |
| 1.7.0 | 02/12/2026 | Listes à états : Projets (étapes, jauge), Idées (mur de post-its, « en faire un projet »), Loisirs (envies, notes sur 5), Formations, candidatures dans Professionnel (à relancer après 10 jours). |
| 1.6.0 | 02/12/2026 | Personnel et quotidien : Piste d’humeurs (mois en couleurs, jours coloriés après coup), Santé (traitements en cours, notes datées), Routine (matin et soir, cases remises à zéro chaque jour). |
| 1.5.0 | 02/12/2026 | Organisation : vrais outils pour To do list, Rendez-vous, Habitudes, Emploi du temps et Objectifs, au-dessus des notes de leur page ; reliés à Mon cerveau et à Rechercher. |
| 1.4.1 | 02/12/2026 | Finitions : cerveau visible au-dessus de la fiche au téléphone, page sans bande vide, 30 images par seconde au repos sur téléphone, arrêt propre de WebGL, plus de « −0,00 € », lien « Régler mes budgets », titres longs sur deux lignes. |
| 1.4.0 | 02/12/2026 | Mon cerveau : cerveau 3D manipulable, fond génératif, résumé vivant, fil des liens, recherche, souvenirs, raccourcis selon l'appareil, humeur du jour. |
| 1.3.2 | 01/12/2026 | Check-up : prévision du budget sans double compte des fixes, tickets de tirelire qui gardent leur catégorie, graines de l’Économie qui n’écrasent plus les vrais montants lors d’un échange d’archives, affichage 360 px, « Quoi de neuf » hors connexion. |

Le détail de chaque version est dans `version.json` (écran « Quoi de neuf ») et dans la Bible.
