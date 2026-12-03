# Feuille de route

Depuis le 03/12/2026 (version 1.10.0), l'ordre des prochains chantiers suit l'[audit global](AUDIT.md), lots A à G ;
chaque intervention est notée dans [SUIVI.md](SUIVI.md).

## Maintenant (prochaines versions, sans dépendance extérieure)

1. ~~**Pages en blocs**~~ : fait en 1.2.0. Reste à venir : tableaux, bloc « fichier » dans la feuille, glisser-déposer au
   doigt, page « qui cite celle-ci ».
2. ~~**Pages spécialisées**~~ : bases faites de 1.5.0 à 1.8.0 (outil au-dessus des notes, D19) pour toutes les
   sous-pages de départ (sauf Vie personnelle, en notes libres). À venir : les personnaliser avec Louenn, une tuile « Aujourd'hui » au tableau de bord.
3. **SDK v2** : `mm.fichiers.choisir()` (sélecteur de My memories), événements `notes`, mise à disposition des
   composants visuels (boutons, étiquettes) pour que les apps ressemblent à My memories.
4. **Dossiers épinglés, suite** : lier une page à un dossier du disque (copie dans les deux sens à chaque ouverture), recherche dans les dossiers épinglés.

## À anticiper (à décider avant de construire)

- **Relais de synchronisation** : écarté pour l’instant (D13). Si un jour : Supabase ou Google Drive, avec l’accord de Louenn.
- **Chiffrement** des pages sensibles (Santé, Vie personnelle) avant tout envoi vers un relais.
- **Taille du stockage** : photos et fichiers lourds ; prévoir un nettoyage des anciennes versions et un indicateur.

## Plus tard

- Synchronisation, puis compagnon Windows (SYNCHRO.md, étapes 1 à 5).
- Rappels et notifications (Push), une fois le relais en place.
- Ouvrir une sauvegarde au double-clic sur PC (`file_handlers`).
- Carnet : décor commun et SDK (demande l'accord de Louenn, Carnet ne se modifie pas sinon).

## Dépendant d'autre chose

| Élément | Dépend de |
| --- | --- |
| Compagnon Windows | Relais de synchronisation |
| Sauvegarde cloud automatique sur téléphone | Relais |
| Notifications | Relais (envoi Push) |
| Apps partagées entre appareils | Synchro des apps (étape 3 de SYNCHRO.md) |
