# État du projet (version 1.15.0, 5 décembre 2026)

Audit global et feuille de route : [AUDIT.md](AUDIT.md) ; interventions suivies dans [SUIVI.md](SUIVI.md).

## Marche aujourd'hui

- **Composants communs** (1.19.0, D29 ; `noyau/composants.css` chargé partout, `noyau/composants.js`). Boutons
  (`.btn`, `.btn-sobre`, `.btn-lien`, `.btn-petit`, `.btn-danger`), intercalaires (`.intercalaires`), puces (`.puces`),
  champs (`.mm-champ`), chacun réglé par des jetons `--btn-*`, `--inter-*`, `--puce-*`, `--champ-*`. Les intercalaires
  de l'Économie, du Journal et de l'Administration, les puces de Passions, des listes, de Ressources, de l'Économie et
  du Calendrier, les champs de l'Administration et les petits boutons de l'Économie et des pages outils
  (`pm-petit-btn` devenu `btn-lien`) les utilisent. Catalogue vivant : `#/admin/composants`. Guide : `docs/COMPOSANTS.md`.
- **Cohérence visuelle** (1.18.0, lot F de l'audit). Jetons communs en tête de `noyau/style.css` : les trois écritures
  (`--f-titre`, `--f-etiquette`, `--f-main`, utilisées par toutes les feuilles du noyau), `--texte-min` (13 px, aussi pour
  tout `<small>`), `--cible` (44 px), `--rayon`. `journal.css`, `economie.css`, `passions.css`, `cerveau.css` et
  `agenda.css` ne sont plus dans `index.html` : la fiche du registre les déclare (`styles`) et le routeur les charge avec
  le module (`feuille()` de `commun.js`), avant le premier rendu. Elles restent dans la coquille du service worker.
- **Fluidité** (1.17.0, lot G de l'audit ; routeur d'`app.js`). Chaque étape de l'historique reçoit un numéro
  (`history.state.mm`) ; sa position est notée en la quittant (`sessionStorage` `mm.positions`) et rendue au retour, une
  nouvelle page s'ouvre en haut. Fondu de 180 ms sur l'opacité de `#vue` (`.vue-entre`), coupé par
  `prefers-reduced-motion`. Quoi de neuf : trois versions dépliées, les autres en `<details>`. Onglets de l'Économie
  en `location.replace`.
- **Calendrier commun** (1.16.0, lot E de l'audit ; `#/agenda[/AAAA-MM][?seul=<espace>]`, `noyau/agenda.js`,
  `agenda.css` chargé à la première visite). Le quotidien (rendez-vous de la malle `agenda`, anniversaires de Social),
  puis chaque espace du registre qui déclare `agenda(debut, fin)` : Journal (pages, humeurs), Passions (œuvres finies,
  sorties prévues, souvenirs, bucket list ; le calendrier de Passions lit la même fonction), Économie (fixes à leur
  jour, papiers à rendre, projets, trajets, nombre de dépenses, jamais de montant). Un filtre par source (localStorage
  `grenier.agenda`), la page du jour avec ajout d'un rendez-vous, les trente prochains jours. Liens depuis la tuile
  Calendrier, la carte Aujourd'hui, Ctrl K et les calendriers du Journal, de Passions et de l'Économie.

- **Pièces en cadre** (1.15.0, D26 ; `noyau/cadres.js`, `cadres.css`, `malles/carnet/dans-mm.js`) : Armoire
  (`#/armoire/<partie>`), Achats et courses (`#/achats/<partie>`) et la Loge (`#/loge/<rayon>`) s'ouvrent dans l'appli,
  avec leur propre menu à étiquettes (1.16.1) à côté de la barre de l'appli ; Carnet y perd tout ce qui le nommait, suit l'ambiance de
  l'appli et renvoient Ctrl K à l'appli.
- **Recherche et palette Ctrl K** (1.14.0, lot D de l'audit). Chercher (`navigation.js`, `chercherPartout`) lit l'arbre,
  les notes et outils des pages, Carnet, puis ce que chaque espace du registre donne par `chercher()` : le Journal (pages,
  carnets), l'Économie (tickets, fixes, lignes des listes) et Passions (œuvres avec `?fiche=`, défis, envies, souvenirs,
  disciplines et leçons avec `?voir=<id>`, qui fait défiler jusqu'à la carte et l'allume). Sur PC, Ctrl K (ou Cmd K)
  ouvre la palette (`noyau/palette.js`, `<dialog>`, styles dans `navigation.css`) : actions, lieux, puis résultats ;
  flèches, Entrée, Échap. Le panneau Chercher y renvoie sur grand écran (événement `mm:palette`).
- **Carte Aujourd'hui** (1.13.0, lot C de l'audit ; `noyau/aujourdhui.js`, styles `.t-aujourdhui` dans `accueil.css`) : en
  tête du tableau de bord, sous la lucarne. Le quotidien (rendez-vous, créneaux de l'emploi du temps, anniversaires,
  priorités, To do list, habitudes) puis chaque espace du registre qui déclare `aujourdhui(date)` : Journal (page du
  jour, humeur, pages du même jour les années passées), Économie (dépenses notées, fixes du jour, jamais de montant),
  Passions (prévu ce jour, en cours, défi de la semaine). Remplie après le reste ; une source en panne est laissée de
  côté. Se cache dans Réglages comme les autres tuiles. Au téléphone, « Replier le décor » (localStorage
  `grenier.accueil.replie`) range la fenêtre, l'éphéméride et l'horloge.

- **Passions et découvertes** (1.10.0, `#/passions[/salle]`, tuile large dans Personnel ; `noyau/passions.js`,
  `passions-donnees.js`, `passions-fiches.js`, `passions-projets.js`, `passions-jeux.js`, `passions-ornements.js`,
  `passions.css`, images `assets/passions/`) : un vieux cinéma sur un jardin de thé (rideaux qui s'ouvrent, enseigne à
  ampoules, glycines, lanternes, ornements SVG dessinés). Hall : programme des neuf salles (Mes loisirs en grand), foyer
  (télé Surprends-moi, roue personnalisable, défi créatif de la semaine, soirée à thème), raccourcis, notes de la page.
  Six salles d'œuvres (fiches : état, note, avis, citations, listes, progression épisodes ou pages, image, favori ;
  filtres, recherche, tri ; objectif de lecture annuel ; import Letterboxd, Goodreads, Spotify ; sorties au calendrier
  et en souvenir). Mes loisirs : disciplines en modules et leçons, séances de pratique, suivi dans Formations. Creative
  Bucket List : étapes, tâches dans la To do list, date au planning, photo « réalisé ». Wishlist : listes, priorités,
  prix, vers la To do list ou vers les achats et courses de Carnet. Calendrier des découvertes, boîte à souvenirs, mur
  des préférés. Voir D21.

- **Journal** (1.9.0, `#/journal`, onglet de la barre ; `noyau/journal.js`, `journal-donnees.js`, `journal-editeur.js`,
  `bougies.js`, `journal.css`) : bureau en bois (page du jour, onglets de catégorie, étagère des carnets, dernières pages,
  affirmation, rappels, souvenir « ce jour-là », bougies peintes avec flamme CSS qui vacille et se souffle). Carnets
  personnalisables (couverture, teinte, papier, police, encre, ruban). Page : texte riche (contenteditable), en-tête
  (date, catégorie, titre, humeur partagée avec la Piste d'humeurs, mot du jour), objets posés en fractions de la feuille
  (stickers, papiers, scotch, bougies, petits mots, images et GIF importés), étiquettes, liens vers rendez-vous, tâches,
  objectifs, projets, habitudes, idées et pages. Écrits (recherche et filtres, catégories, pages jetées) et calendrier
  coloré par l'humeur. Le calendrier du tableau de bord, Mon cerveau et Rechercher lisent les pages. Les anciennes notes
  de la page Journal sont rangées dans « Journal général » à la première ouverture (marquées `migre`, jamais effacées).

- **Mon cerveau** (`#/cerveau`, onglet de la barre à côté du tableau de bord ; `noyau/cerveau.js`, `cerveau-3d.js`,
  `fond-cerveau.js`, `cerveau.css`) : cerveau 3D (three.js, modèle NIH « Full brain » allégé dans `assets/cerveau/`) qu'on
  tourne, zoome et touche, sur un fond génératif WebGL (six esthétiques qui se relaient en fondu, palette et graine au
  hasard). Six régions = six fonctions : Résumé vivant (Journal, To do list, solde, prochain rendez-vous), Fil des liens
  (même jour ou même mot peu courant entre Journal, dépenses, rendez-vous, notes), Recherche (celle de la barre),
  Ce que mon cerveau retient (trois souvenirs anciens, le même tirage toute la journée), Raccourcis (photo, dictée,
  écrire, dépense sur téléphone ; vue d'ensemble sur PC), Humeur du jour (élément `donnee` genre `humeur`, id
  `humeur-AAAA-MM-JJ`, malle `personnel/humeurs`). Depuis la 1.5.0, le Résumé vivant montre aussi les créneaux du jour (Emploi du temps) et les habitudes pointées. Sur téléphone (1.4.1) : sans anticrénelage, 30 images par seconde quand on ne le touche pas, cerveau remonté au-dessus de la fiche ; tout WebGL est rendu dès qu'on quitte la page, même pendant le chargement.

- **Organisation** (1.5.0, `noyau/organisation.js`, `outils-pages.css`) : chaque page a son outil au-dessus de ses notes (D19).
  To do list (post-it : ajouter une case, compte de ce qui reste, cases à cocher des autres pages), Rendez-vous (carnet
  à venir et passés, mêmes données que le calendrier du tableau de bord, avec le lieu), Habitudes (carte de pointage des
  sept derniers jours, jours d'affilée), Emploi du temps (semaine type : un jour à la fois au téléphone, les sept colonnes
  sur PC, créneau en cours marqué), Objectifs (fiches avec étapes à cocher et jauge, date visée).

- **Personnel et quotidien** (1.6.0, `noyau/quotidien.js`) : Piste d'humeurs (le mois en couleurs, un jour passé se
  colorie après coup, bilan du mois ; mêmes éléments `humeur-AAAA-MM-JJ` que l'Humeur du jour), Santé (traitements en
  cours avec « pris aujourd'hui », notes datées : symptôme, soin, consultation, mesure), Routine (matin et soir, cases
  du jour). Le Résumé vivant compte la routine du jour ; Rechercher trouve traitements, notes de santé et étapes.

- **Listes à états** (1.7.0, `noyau/listes.js`) : une liste commune (fiches, filtre par état, état à changer sur la
  fiche) pour Projets (étapes, jauge, date visée), Loisirs (film, livre, série… ; note sur 5 une fois fini), Formations
  (organisme, lien) et Professionnel (candidatures : à envoyer, envoyée, entretien, acceptée, refusée ; « à relancer » dix
  jours après l'envoi). Idées : un mur de post-its, « En faire un projet » ajoute un projet sans jeter l'idée.

- **Réflexions, Moodboard, Social** (1.8.0, `noyau/personnel.js`) : billets de pensées datés (avec une question pour
  démarrer, au choix) ; planche d'images (réduites à 1400 px en WebP avant d'être gardées) avec légende ; répertoire des
  gens (relation, anniversaire, dernier jour où vous vous êtes parlé, « prendre des nouvelles » après 30 jours). Le
  Résumé vivant montre les anniversaires du jour et du lendemain.

- **Économie** (`#/economie/<onglet>`, `noyau/budget.js`, `economie.js`, `bourse.js`) : le classeur de budget de Louenn, sommes à zéro. Le mois, Journal, Fixes, Postes, Tirelire, Projets, Papiers, Outils, Notes. L'étiquette « ma bourse » (solde) pend sur toutes les pages sauf l'Économie et les apps ; tuile « Ma bourse » au tableau de bord ; raccourci « Noter une dépense ». Lit le Carnet (achats à importer, liste de courses, envies) sans le modifier.

- **Tableau de bord** (`#/`) : lucarne, horloge, éphéméride, calendrier, carte du jour, cabinet de curiosités, météo.
- **Grand menu** (`#/accueil`) façon jeu, construit depuis l'arborescence ; grille sur mesure pour les six grandes
  pages de départ, grille libre dès qu'elles changent.
- **Arborescence administrable** : créer, renommer, décrire, déplacer, réordonner, mettre à la corbeille des dossiers,
  pages, liens et apps ; image (31 stickers, 178 icônes, ou une image importée), couleur héritée ou propre, taille de
  tuile, épingle ; anciennes versions ; retour à l'arborescence de départ (l'actuelle est gardée).
- **Pages en blocs** : chaque page est une feuille de blocs (texte, titre, sous-titre, liste à puces, liste
  numérotée, case à cocher, citation, image, séparateur, lien vers une page). Entrée ouvre un nouveau bloc, raccourcis
  en début de ligne (`#`, `##`, `-`, `1.`, `[]`, `>`, `---`), menu de bloc (transformer, monter, descendre, jeter),
  blocs jetés récupérables sous la feuille. Les notes d'avant sont des blocs de texte. Au téléphone, barre d'outils
  au-dessus du clavier (le clavier reste ouvert) ; coller plusieurs lignes = un bloc par ligne ; image en grand ;
  Alt + flèches et Ctrl + Entrée sur ordinateur.
- **Fichiers des pages** : importer, ouvrir, aperçu image, son, vidéo, modifier les textes, renommer,
  télécharger, jeter) avec 15 anciennes versions par fichier.
- **Apps** : livrées (Achats, Armoire, Loge, Cours) et ajoutées (dossier ou .zip), isolées, SDK avec permissions,
  mise à jour avec anciennes versions, export .zip, désinstallation récupérable, app modèle.
- **Sauvegardes** : archive complète .zip, restauration avec aperçu, points de restauration automatiques et manuels,
  archive quotidienne dans un dossier du PC, ancienne sauvegarde .json encore lisible.
- **Corbeille** pour les pages et les fichiers.
- **Dossiers épinglés** (`#/pc`, page dans Gestion et administration) : épingler des dossiers et fichiers de l'appareil
  (PC avec Chrome ou Edge, téléphone avec Chrome 132 ou plus), parcourir, ouvrir, modifier les textes (ancienne version
  gardée), renommer, créer, ajouter, jeter (copie gardée dans la corbeille), copier dans une page, envoyer un fichier
  d'une page vers un dossier épinglé.
- **Échange sans serveur** : une archive se fusionne avec l'autre appareil (le plus récent gagne, l'autre est gardé,
  les suppressions passent).
- **Explorer, Rechercher** (pages, notes, fichiers, Carnet), **Paramètres** (barre déplaçable), **Ressources**,
  **Atelier de déco**, **capture rapide** (texte, dictée, photo), **partage vers l'appli**.
- Hors connexion complet, mise à jour automatique (PC et A14), 0 violation axe sur les vues testées, 360 px et 1280 px.

## Préparé, pas encore actif

- **Journal des changements** et identifiant d'appareil : rempli à chaque écriture, pas encore envoyé nulle part.
- **Synchronisation automatique et compagnon Windows** : plan complet dans [SYNCHRO.md](SYNCHRO.md). Décision du 26/11/2026 : pas de serveur pour l’instant ; l’échange par archive le remplace.

## N'existe pas encore

- Tableaux et blocs « fichier » dans la feuille (les fichiers restent dans leur section, sous la feuille).
- Glisser-déposer des blocs au doigt (on les déplace par Monter et Descendre).
- Rappels et notifications (il faut un serveur qui envoie).
- Partage entre personnes.

## Points d'attention

- Le stockage du navigateur est protégé (`navigator.storage.persist`) mais reste celui du navigateur : garder une
  archive récente tant que la synchro n'existe pas.
- Carnet V2 n'est pas modifié (règle) : il ne suit donc pas encore le décor ni le SDK.
- Les épingles sont propres à chaque appareil et le navigateur redemande l'accord à chaque nouvelle session
  (bouton « Rouvrir l'accès »). Un fichier du disque n'est sur le téléphone que s'il a été copié dans une page puis échangé.
- Échange : Carnet, Loge et Suite ne se fusionnent pas (option « prendre aussi » = remplacement).
