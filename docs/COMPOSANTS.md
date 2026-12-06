# Composants communs

Les boutons, intercalaires, puces et champs de My memories sont les mêmes sur tous les écrans (décision D29).
Ils vivent dans `noyau/composants.css` (l'allure) et `noyau/composants.js` (les gabarits HTML). Le catalogue
vivant est dans l'appli : **Administration > Composants** (`#/admin/composants`), dans l'ambiance du moment.

## Les quatre familles

| Composant | Classe | Gabarit | Quand |
| --- | --- | --- | --- |
| Bouton plein | `.btn` | `bouton({ texte })` | L'action principale d'un écran ou d'un formulaire |
| Bouton sobre | `.btn-sobre` | `bouton({ texte, sorte: 'sobre' })` | Les actions secondaires (annuler, exporter, ajouter) |
| Bouton texte | `.btn-lien` | `bouton({ texte, sorte: 'lien' })` | Une petite action dans une liste (modifier, retirer) |
| Variantes | `.btn-petit`, `.btn-danger` | `petit: true`, `danger: true` | Dans une ligne serrée ; pour jeter ou effacer |
| Intercalaires | `.intercalaires` | `intercalaires(liste, actif, { lien })` | Les parties d'un espace (onglets en papier) |
| Puces | `.puces` (`.puces-defile`) | `puces(liste, actifs, { data })` | Des filtres qu'on allume et éteint |
| Champ | `.mm-champ` | `champ({ etiquette, nom, type })` | Une saisie avec son étiquette au-dessus |

Un intercalaire ouvert porte `aria-current="page"` (lien), `aria-selected="true"` (bouton) ou `.actif`. Une puce
allumée porte `aria-pressed="true"`. Les tailles respectent les règles de l'appli : 44 px de zone tactile
(`--cible`), aucun texte sous 13 px (`--texte-min`).

## Donner son allure à un espace

On ne réécrit jamais un composant : on change ses jetons sur le conteneur de l'espace.

```css
/* Économie : intercalaires sauge, rose, ocre, coins plus serrés */
.eco-onglets { --inter-1: #c8cdb8; --inter-2: #ebd8d2; --inter-3: #e4d5b0; --inter-rayon: 8px 8px 0 0; }
/* Passions : puces crème, allumées à la teinte de la salle */
.ps-filtres { --puce-fond: #fffaf0; --puce-actif: var(--teinte); }
```

Jetons disponibles :

- **Boutons** : `--btn-fond`, `--btn-encre`, `--btn-rayon`, `--btn-marge`, `--btn-taille`, `--btn-hauteur`,
  `--btn-police`, `--btn-sobre-encre`, `--btn-sobre-bord`, `--btn-sobre-trait` (dashed, solid), `--btn-lien-encre`,
  `--btn-lien-taille`.
- **Intercalaires** : `--inter-1`, `--inter-2`, `--inter-3` (couleurs en alternance), `--inter-actif`, `--inter-encre`,
  `--inter-grain`, `--inter-taille`, `--inter-police`, `--inter-rayon`, `--inter-marge`, `--inter-decal`,
  `--inter-ecart`, `--inter-ombre-actif`. Un onglet seul peut changer sa couleur avec `--inter-c`.
- **Puces** : `--puce-bord`, `--puce-fond`, `--puce-encre`, `--puce-actif`, `--puce-actif-encre`,
  `--puce-actif-bord`, `--puce-rayon`, `--puce-taille`, `--puce-ecart`. Une puce peut porter sa couleur :
  `style="--puce-actif:#2f5a44"`.
- **Champs** : `--champ-etiquette`, `--champ-bord`, `--champ-trait`, `--champ-fond`, `--champ-encre`,
  `--champ-rayon`, `--champ-police`.

Les écritures (`--f-titre`, `--f-etiquette`, `--f-main`) et les mesures (`--texte-min`, `--cible`, `--rayon`) sont
en tête de `noyau/style.css`.

## Une nouvelle page ou un nouvel espace

1. Déclarer l'espace dans `noyau/espaces.js` (route, module, `styles` ; voir D22 et D28).
2. Dans le module, assembler l'écran avec les gabarits :
   ```js
   import { bouton, intercalaires, puces, champ } from './composants.js';
   vue.innerHTML = `${intercalaires(PARTIES, partie, { etiquette: 'Parties', lien: (id) => `#/mon-espace/${id}` })}
     ${puces(FILTRES, filtre, { etiquette: 'Montrer' })}
     <form>${champ({ etiquette: 'Titre', nom: 'titre', requis: true })}${bouton({ texte: 'Ajouter', type: 'submit' })}</form>`;
   ```
3. Dans sa feuille (préfixe propre à l'espace), ne poser que des jetons et la mise en page. Si un réglage manque,
   ajouter un jeton à `composants.css` plutôt que de recopier le composant.
4. Si l'espace a quelque chose pour le jour, à chercher ou daté : `aujourdhui(date)`, `chercher()`, `agenda()` (D24,
   D25, D27).
5. Ajouter ses routes à `verification/verifier.js`, lancer la vérification, regarder le catalogue.

## Ce qui reste à faire

Des écrans plus anciens ont encore leurs propres boutons (gros bouton « Noter » de l'Économie, boutons de la barre
d'outils des pages, de Mon cerveau, du ticket de saisie). Ils seront passés aux composants au fil des retouches, sans
changer leur allure : un jeton à la fois.
