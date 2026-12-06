// Service worker du Grenier : hors connexion + mises à jour.
// À CHAQUE NOUVELLE VERSION : changer VERSION ici ET dans version.json.
const VERSION = '1.19.0';
const CACHE = `grenier-${VERSION}`;
// Gros fichiers (Carnet, Suite BTS, moteur et modèles d'essayage) : dans un cache à part,
// gardé d'une version à l'autre. Changer LOURDS seulement quand Carnet ou la Suite changent.
const LOURDS = 'grenier-lourds-4';
// Dossiers pris à la demande (au premier usage) et gardés dans LOURDS : jamais nettoyés.
const ALA_DEMANDE = ['/vendor/', '/assets/deco/', '/assets/memoires/'];
const FICHIERS_LOURDS = [
  // Passions et découvertes : images fournies par Louenn, détourées (voir assets/passions/CREDITS.md)
  './assets/passions/affiche-cinema-rouge.webp',
  './assets/passions/affiche-festival.webp',
  './assets/passions/affiche-retro.webp',
  './assets/passions/appareil-ancien.webp',
  './assets/passions/appareil-photo.webp',
  './assets/passions/badge-1990.webp',
  './assets/passions/billet-chihiro.webp',
  './assets/passions/billet-hurlant.webp',
  './assets/passions/billet-ponyo.webp',
  './assets/passions/billet-totoro.webp',
  './assets/passions/boite-popcorn.webp',
  './assets/passions/bougeoir.webp',
  './assets/passions/boussole-carte.webp',
  './assets/passions/bouteille-message.webp',
  './assets/passions/bouton.webp',
  './assets/passions/cadre-lys.webp',
  './assets/passions/cadres-hiboux.webp',
  './assets/passions/camee-moon-dust.webp',
  './assets/passions/canette-cola.webp',
  './assets/passions/canette-ecrasee.webp',
  './assets/passions/capsules.webp',
  './assets/passions/cartes.webp',
  './assets/passions/cassette-basf.webp',
  './assets/passions/cassette-noire.webp',
  './assets/passions/cd.webp',
  './assets/passions/champignon.webp',
  './assets/passions/champignons.webp',
  './assets/passions/chat-noir.webp',
  './assets/passions/chaton-guitare.webp',
  './assets/passions/chaussettes-montre.webp',
  './assets/passions/chauve-souris.webp',
  './assets/passions/clap-noir.webp',
  './assets/passions/clap-rose.webp',
  './assets/passions/clap.webp',
  './assets/passions/classic-garage.webp',
  './assets/passions/coeur-bois.webp',
  './assets/passions/couple-danse.webp',
  './assets/passions/crane.webp',
  './assets/passions/crapaud-pierre.webp',
  './assets/passions/creature-bleue.webp',
  './assets/passions/de.webp',
  './assets/passions/encre.webp',
  './assets/passions/engrenage-dore.webp',
  './assets/passions/engrenage-vert.webp',
  './assets/passions/engrenages-horloge.webp',
  './assets/passions/engrenages.webp',
  './assets/passions/enseigne-cinema.webp',
  './assets/passions/enseigne-lumieres.webp',
  './assets/passions/etoile-hollywood.webp',
  './assets/passions/etoile-rayee.webp',
  './assets/passions/etoile-spirale.webp',
  './assets/passions/exit-pomme.webp',
  './assets/passions/fee.webp',
  './assets/passions/feuille-aile.webp',
  './assets/passions/gif-casque.webp',
  './assets/passions/gif-mare.webp',
  './assets/passions/gif-platine.webp',
  './assets/passions/highway.webp',
  './assets/passions/horloge-molle.webp',
  './assets/passions/horloge-romaine.webp',
  './assets/passions/jupiter.webp',
  './assets/passions/levres.webp',
  './assets/passions/livre-alice.webp',
  './assets/passions/livre-ouvert.webp',
  './assets/passions/livre-sorcier.webp',
  './assets/passions/livres-pellicule.webp',
  './assets/passions/lune.webp',
  './assets/passions/machine-popcorn.webp',
  './assets/passions/mains.webp',
  './assets/passions/masques-theatre.webp',
  './assets/passions/medaillon-dame.webp',
  './assets/passions/memories.webp',
  './assets/passions/montre-gousset.webp',
  './assets/passions/movie-night.webp',
  './assets/passions/mur-dvd.webp',
  './assets/passions/pack-cola.webp',
  './assets/passions/parental-advisory.webp',
  './assets/passions/pellicule-courte.webp',
  './assets/passions/pellicule-droite.webp',
  './assets/passions/pellicule-vague.webp',
  './assets/passions/piano.webp',
  './assets/passions/pile-livres.webp',
  './assets/passions/pleine-lune.webp',
  './assets/passions/pomme-chat.webp',
  './assets/passions/popcorn-aquarelle.webp',
  './assets/passions/popcorn-pot.webp',
  './assets/passions/popcorn-seau.webp',
  './assets/passions/popcorn-sticker.webp',
  './assets/passions/porsche.webp',
  './assets/passions/projecteur-popcorn.webp',
  './assets/passions/roue-engrenage.webp',
  './assets/passions/sablier.webp',
  './assets/passions/saturne.webp',
  './assets/passions/sceau-prune.webp',
  './assets/passions/sceau-rose.webp',
  './assets/passions/skate.webp',
  './assets/passions/spirale-pellicule.webp',
  './assets/passions/squelette.webp',
  './assets/passions/stop.webp',
  './assets/passions/tele-netflix.webp',
  './assets/passions/tele-vhs.webp',
  './assets/passions/ticket-cinema.webp',
  './assets/passions/ticket-creme.webp',
  './assets/passions/ticket-jaune.webp',
  './assets/passions/ticket-rose.webp',
  './assets/passions/tickets-admit.webp',
  './assets/passions/tickets-rouges.webp',
  './assets/passions/timbre-costa-rica.webp',
  './assets/passions/timbre-fleur.webp',
  './assets/passions/timbre-fleurs.webp',
  './assets/passions/timbre-florida.webp',
  './assets/passions/timbre-helvetia.webp',
  './assets/passions/timbre-romania.webp',
  './assets/passions/time.webp',
  './assets/passions/vinyle.webp',
  './assets/passions/violon.webp',
  './assets/passions/voiture-floue.webp',
  './assets/passions/yeux-2.webp',
  './assets/passions/yeux.webp',
  // le Journal : bougies, couvertures, stickers, papiers et GIF (images fournies par Louenn, voir assets/journal/CREDITS.md)
  './assets/journal/bougies/boite-laiton.webp',
  './assets/journal/bougies/bougie-peinte.webp',
  './assets/journal/bougies/chandelier.webp',
  './assets/journal/bougies/coupe.webp',
  './assets/journal/bougies/pot-ambre.webp',
  './assets/journal/couvertures/cuir.webp',
  './assets/journal/couvertures/orne.webp',
  './assets/journal/couvertures/relie.webp',
  './assets/journal/couvertures/rouge.webp',
  './assets/journal/couvertures/vert.webp',
  './assets/journal/decor/livre-ouvert.webp',
  './assets/journal/decor/pile-2.webp',
  './assets/journal/decor/pile.webp',
  './assets/journal/decor/rangee.webp',
  './assets/journal/gif/g0.webp',
  './assets/journal/gif/g1.webp',
  './assets/journal/gif/g2.webp',
  './assets/journal/gif/g3.webp',
  './assets/journal/papiers/p0.webp',
  './assets/journal/papiers/p1.webp',
  './assets/journal/papiers/p10.webp',
  './assets/journal/papiers/p11.webp',
  './assets/journal/papiers/p12.webp',
  './assets/journal/papiers/p13.webp',
  './assets/journal/papiers/p14.webp',
  './assets/journal/papiers/p15.webp',
  './assets/journal/papiers/p16.webp',
  './assets/journal/papiers/p17.webp',
  './assets/journal/papiers/p18.webp',
  './assets/journal/papiers/p19.webp',
  './assets/journal/papiers/p2.webp',
  './assets/journal/papiers/p20.webp',
  './assets/journal/papiers/p21.webp',
  './assets/journal/papiers/p22.webp',
  './assets/journal/papiers/p3.webp',
  './assets/journal/papiers/p4.webp',
  './assets/journal/papiers/p5.webp',
  './assets/journal/papiers/p6.webp',
  './assets/journal/papiers/p7.webp',
  './assets/journal/papiers/p8.webp',
  './assets/journal/papiers/p9.webp',
  './assets/journal/stickers/s0.webp',
  './assets/journal/stickers/s1.webp',
  './assets/journal/stickers/s10.webp',
  './assets/journal/stickers/s11.webp',
  './assets/journal/stickers/s12.webp',
  './assets/journal/stickers/s13.webp',
  './assets/journal/stickers/s14.webp',
  './assets/journal/stickers/s15.webp',
  './assets/journal/stickers/s16.webp',
  './assets/journal/stickers/s17.webp',
  './assets/journal/stickers/s18.webp',
  './assets/journal/stickers/s19.webp',
  './assets/journal/stickers/s2.webp',
  './assets/journal/stickers/s20.webp',
  './assets/journal/stickers/s21.webp',
  './assets/journal/stickers/s22.webp',
  './assets/journal/stickers/s23.webp',
  './assets/journal/stickers/s24.webp',
  './assets/journal/stickers/s25.webp',
  './assets/journal/stickers/s26.webp',
  './assets/journal/stickers/s27.webp',
  './assets/journal/stickers/s28.webp',
  './assets/journal/stickers/s29.webp',
  './assets/journal/stickers/s3.webp',
  './assets/journal/stickers/s30.webp',
  './assets/journal/stickers/s31.webp',
  './assets/journal/stickers/s32.webp',
  './assets/journal/stickers/s33.webp',
  './assets/journal/stickers/s34.webp',
  './assets/journal/stickers/s35.webp',
  './assets/journal/stickers/s36.webp',
  './assets/journal/stickers/s37.webp',
  './assets/journal/stickers/s38.webp',
  './assets/journal/stickers/s4.webp',
  './assets/journal/stickers/s5.webp',
  './assets/journal/stickers/s6.webp',
  './assets/journal/stickers/s7.webp',
  './assets/journal/stickers/s8.webp',
  './assets/journal/stickers/s9.webp',
  // images de la page Économie (planches de Louenn, gravure de Grandville)
  './assets/economie/baies.webp',
  './assets/economie/chat-bouclier.webp',
  './assets/economie/cigale-fourmi.webp',
  './assets/economie/cochon.webp',
  './assets/economie/frise-a1.webp',
  './assets/economie/frise-b1.webp',
  './assets/economie/lapin.webp',
  './assets/economie/liasse.webp',
  './assets/economie/lievre-harpe.webp',
  './assets/economie/lion.webp',
  './assets/economie/lune.webp',
  './assets/economie/oeil.webp',
  './assets/economie/phalene.webp',
  './assets/economie/pilastre.webp',
  './malles/carnet/index.html', './malles/cours/suite/index.html',
  // décor de la Loge (images de Louenn découpées) : rarement modifié
  './assets/loge/assiette.webp',
  './assets/loge/atomiseur.webp',
  './assets/loge/bobine.webp',
  './assets/loge/boite-coeur.webp',
  './assets/loge/boite-papillon.webp',
  './assets/loge/boite-papillons.webp',
  './assets/loge/bougeoir-serpent.webp',
  './assets/loge/bougie.webp',
  './assets/loge/buffet.webp',
  './assets/loge/buste.webp',
  './assets/loge/cadre-fleuri.webp',
  './assets/loge/champignon.webp',
  './assets/loge/charniere.webp',
  './assets/loge/cle.webp',
  './assets/loge/coin-laiton.webp',
  './assets/loge/collier-soleil.webp',
  './assets/loge/commode.webp',
  './assets/loge/coussin.webp',
  './assets/loge/crane.webp',
  './assets/loge/epingle.webp',
  './assets/loge/etoile-or.webp',
  './assets/loge/etoile-spirale.webp',
  './assets/loge/faons.webp',
  './assets/loge/feuille-chene.webp',
  './assets/loge/flacon-bleu.webp',
  './assets/loge/flacon-rose.webp',
  './assets/loge/lampe-champignon.webp',
  './assets/loge/lampe-lotus.webp',
  './assets/loge/lampe-lune.webp',
  './assets/loge/lampe-pied.webp',
  './assets/loge/lampe-tiffany.webp',
  './assets/loge/lanterne-bleue.webp',
  './assets/loge/lanterne-orange.webp',
  './assets/loge/lanterne-rose.webp',
  './assets/loge/lit.webp',
  './assets/loge/livre.webp',
  './assets/loge/lune-chat.webp',
  './assets/loge/lustre-dore.webp',
  './assets/loge/lustre-roses.webp',
  './assets/loge/marteau.webp',
  './assets/loge/massicot.webp',
  './assets/loge/metier-a-tisser.webp',
  './assets/loge/murs/mur-coiffure.webp',
  './assets/loge/murs/mur-makeup.webp',
  './assets/loge/murs/mur-ongles.webp',
  './assets/loge/murs/mur-piercing.webp',
  './assets/loge/murs/mur-soins.webp',
  './assets/loge/murs/mur-tatouage.webp',
  './assets/loge/papillon-nuit.webp',
  './assets/loge/patchwork.webp',
  './assets/loge/peigne.webp',
  './assets/loge/pichet.webp',
  './assets/loge/pinceau.webp',
  './assets/loge/plaid.webp',
  './assets/loge/plante.webp',
  './assets/loge/plioir.webp',
  './assets/loge/poincon.webp',
  './assets/loge/pot-cire.webp',
  './assets/loge/presse.webp',
  './assets/loge/regle.webp',
  './assets/loge/rideaux.webp',
  './assets/loge/roulette.webp',
  './assets/loge/serpent.webp',
  './assets/loge/suspension-verte.webp',
  './assets/loge/tableau.webp',
  './assets/loge/tapis-rond.webp',
  './assets/loge/tasse.webp',
  './assets/loge/tete-mannequin.webp',
  './assets/loge/trousse.webp',
  './assets/loge/vase-haut.webp',
  './assets/loge/vase-rond.webp',
  './assets/loge/verres.webp',
  './assets/loge/vis/vis-00.webp',
  './assets/loge/vis/vis-01.webp',
  './assets/loge/vis/vis-02.webp',
  './assets/loge/vis/vis-03.webp',
  './assets/loge/vis/vis-04.webp',
  './assets/loge/vis/vis-05.webp',
  './assets/loge/vis/vis-06.webp',
  './assets/loge/vis/vis-07.webp',
  './assets/loge/vis/vis-08.webp',
  './assets/loge/vis/vis-09.webp',
  './assets/loge/vis/vis-10.webp',
  './assets/loge/vis/vis-11.webp',
  './assets/loge/vis/vis-12.webp',
  './assets/loge/vis/vis-13.webp',
  './assets/loge/vis/vis-14.webp',
  './assets/loge/vis/vis-15.webp',
  './assets/loge/vis/vis-16.webp',
  './assets/loge/vis/vis-17.webp',
  './assets/loge/vis/vis-18.webp',
  './assets/loge/vis/vis-19.webp',
  './assets/loge/vis/vis-20.webp',
  './assets/loge/vis/vis-21.webp',
  './assets/loge/vis/vis-22.webp',
  './assets/loge/vis/vis-23.webp',
  // décor de l'accueil (planches de Louenn découpées) : attaches, fenêtre, cadrans, objets à trouver
  './assets/deco/washi/w0.webp',
  './assets/deco/washi/w1.webp',
  './assets/deco/washi/w10.webp',
  './assets/deco/washi/w11.webp',
  './assets/deco/washi/w12.webp',
  './assets/deco/washi/w13.webp',
  './assets/deco/washi/w2.webp',
  './assets/deco/washi/w3.webp',
  './assets/deco/washi/w4.webp',
  './assets/deco/washi/w5.webp',
  './assets/deco/washi/w6.webp',
  './assets/deco/washi/w7.webp',
  './assets/deco/washi/w8.webp',
  './assets/deco/washi/w9.webp',
  './assets/deco/pinces/p0.webp',
  './assets/deco/pinces/p1.webp',
  './assets/deco/pinces/p10.webp',
  './assets/deco/pinces/p11.webp',
  './assets/deco/pinces/p12.webp',
  './assets/deco/pinces/p13.webp',
  './assets/deco/pinces/p2.webp',
  './assets/deco/pinces/p3.webp',
  './assets/deco/pinces/p4.webp',
  './assets/deco/pinces/p5.webp',
  './assets/deco/pinces/p6.webp',
  './assets/deco/pinces/p7.webp',
  './assets/deco/pinces/p8.webp',
  './assets/deco/pinces/p9.webp',
  './assets/deco/papiers/epicerie-2.webp',
  './assets/deco/papiers/epicerie.webp',
  './assets/deco/papiers/etiquette-large.webp',
  './assets/deco/papiers/etiquette-longue.webp',
  './assets/deco/papiers/etiquette-porte.webp',
  './assets/deco/papiers/fanion-1.webp',
  './assets/deco/papiers/fanion-2.webp',
  './assets/deco/papiers/fanion-3.webp',
  './assets/deco/papiers/fanion-4.webp',
  './assets/deco/papiers/sceau-1.webp',
  './assets/deco/papiers/sceau-2.webp',
  './assets/deco/papiers/sceau-3.webp',
  './assets/deco/papiers/ticket-horloge.webp',
  './assets/deco/papiers/ticket.webp',
  './assets/deco/fenetre/carillon.webp',
  './assets/deco/fenetre/lierre.webp',
  './assets/deco/horloges/atelier.webp',
  './assets/deco/horloges/bistrot.webp',
  './assets/deco/horloges/chateau.webp',
  './assets/deco/horloges/engrenages.webp',
  './assets/deco/horloges/gare.webp',
  './assets/deco/horloges/squelette.webp',
  './assets/deco/calendrier/plaque.webp',
  './assets/deco/bordures/b0.webp',
  './assets/deco/bordures/b1.webp',
  './assets/deco/bordures/b2.webp',
  './assets/deco/bordures/b3.webp',
  './assets/deco/bordures/b4.webp',
  './assets/deco/bordures/b5.webp',
  './assets/deco/bordures/b6.webp',
  './assets/deco/bordures/b7.webp',
  './assets/deco/curios/aigle.webp',
  './assets/deco/curios/bocal-des.webp',
  './assets/deco/curios/boite-laiton.webp',
  './assets/deco/curios/boite-papillon.webp',
  './assets/deco/curios/bouteille-poire.webp',
  './assets/deco/curios/calice.webp',
  './assets/deco/curios/chat-violet.webp',
  './assets/deco/curios/chaton.webp',
  './assets/deco/curios/coffret-argent.webp',
  './assets/deco/curios/crapaud.webp',
  './assets/deco/curios/fiole-fleurs.webp',
  './assets/deco/curios/flacon-chat.webp',
  './assets/deco/curios/flacon-etoile.webp',
  './assets/deco/curios/grimoire.webp',
  './assets/deco/curios/lapin.webp',
  './assets/deco/curios/loupe.webp',
  './assets/deco/curios/medaillon-pensee.webp',
  './assets/deco/curios/poudrier-lune.webp',
  './assets/deco/curios/theiere.webp',
  './assets/deco/stickers/aile-fee.webp',
  './assets/deco/stickers/bouton-brun.webp',
  './assets/deco/stickers/bouton-creme.webp',
  './assets/deco/stickers/champignon.webp',
  './assets/deco/stickers/crapaud-fee.webp',
  './assets/deco/stickers/etoile-brodee.webp',
  './assets/deco/stickers/etoile-filante.webp',
  './assets/deco/stickers/etoile-or.webp',
  './assets/deco/stickers/etoile-perlee.webp',
  './assets/deco/stickers/faon.webp',
  './assets/deco/stickers/marguerite.webp',
  './assets/deco/stickers/monarque.webp',
  './assets/deco/stickers/nuage.webp',
  './assets/deco/stickers/papillon-vert.webp',
  './assets/deco/stickers/soleil.webp',
  // vues fixes, cartes, planches et papiers peints (les vues animées se gardent à la première visite)
  './assets/deco/vues/cactus-fixe.webp',
  './assets/deco/vues/etoiles-fixe.webp',
  './assets/deco/vues/lune-fixe.webp',
  './assets/deco/vues/phalene-fixe.webp',
  './assets/deco/vues/tourbillon-fixe.webp',
  './assets/deco/tarot/t00.webp',
  './assets/deco/tarot/t01.webp',
  './assets/deco/tarot/t02.webp',
  './assets/deco/tarot/t03.webp',
  './assets/deco/tarot/t04.webp',
  './assets/deco/tarot/t05.webp',
  './assets/deco/tarot/t06.webp',
  './assets/deco/tarot/t07.webp',
  './assets/deco/tarot/t08.webp',
  './assets/deco/tarot/t09.webp',
  './assets/deco/tarot/t10.webp',
  './assets/deco/tarot/t11.webp',
  './assets/deco/tarot/t12.webp',
  './assets/deco/tarot/t13.webp',
  './assets/deco/tarot/t14.webp',
  './assets/deco/tarot/t15.webp',
  './assets/deco/tarot/t16.webp',
  './assets/deco/tarot/t17.webp',
  './assets/deco/tarot/t18.webp',
  './assets/deco/tarot/t19.webp',
  './assets/deco/tarot/t20.webp',
  './assets/deco/tarot/t21.webp',
  './assets/deco/haeckel/h008.webp',
  './assets/deco/haeckel/h028.webp',
  './assets/deco/haeckel/h049.webp',
  './assets/deco/haeckel/h058.webp',
  './assets/deco/haeckel/h062.webp',
  './assets/deco/haeckel/h072.webp',
  './assets/deco/haeckel/h074.webp',
  './assets/deco/haeckel/h099.webp',
  './assets/deco/fonds/foret.webp',
  './assets/deco/fonds/grunge.webp',
  './assets/deco/fonds/patchwork.webp',
  './assets/deco/fonds/reverie.webp',
  // My memories : stickers, collages et dentelles des menus
  './assets/memoires/collage/ange-paon.webp',
  './assets/memoires/collage/azulejo.webp',
  './assets/memoires/collage/carreau-rouge.webp',
  './assets/memoires/collage/frise-pommes.webp',
  './assets/memoires/collage/frise-souris.webp',
  './assets/memoires/collage/mosaique.webp',
  './assets/memoires/collage/nenuphars.webp',
  './assets/memoires/collage/ornements.webp',
  './assets/memoires/collage/retro.webp',
  './assets/memoires/collage/tapis.webp',
  './assets/memoires/collage/timbre-bresil.webp',
  './assets/memoires/collage/timbre-chats.webp',
  './assets/memoires/collage/timbre-klimt.webp',
  './assets/memoires/collage/vitraux.webp',
  './assets/memoires/dentelles/d0.webp',
  './assets/memoires/dentelles/d1.webp',
  './assets/memoires/dentelles/d2.webp',
  './assets/memoires/dentelles/d3.webp',
  './assets/memoires/dentelles/d4.webp',
  './assets/memoires/dentelles/d5.webp',
  './assets/memoires/dentelles/d6.webp',
  './assets/memoires/dentelles/d7.webp',
  './assets/memoires/dentelles/d8.webp',
  './assets/memoires/stickers/bourdon-the.webp',
  './assets/memoires/stickers/bourdon.webp',
  './assets/memoires/stickers/champi-fantome.webp',
  './assets/memoires/stickers/champi-fraise.webp',
  './assets/memoires/stickers/chat-aile.webp',
  './assets/memoires/stickers/chat-bocal.webp',
  './assets/memoires/stickers/chat-nouilles.webp',
  './assets/memoires/stickers/chat-sorcier.webp',
  './assets/memoires/stickers/chat-tasse.webp',
  './assets/memoires/stickers/colibri.webp',
  './assets/memoires/stickers/crapaud-chambre.webp',
  './assets/memoires/stickers/crapaud-sorcier.webp',
  './assets/memoires/stickers/crapaud.webp',
  './assets/memoires/stickers/croissant.webp',
  './assets/memoires/stickers/faon-tachete.webp',
  './assets/memoires/stickers/fees.webp',
  './assets/memoires/stickers/grenouille-amanite.webp',
  './assets/memoires/stickers/grenouille-chapeau.webp',
  './assets/memoires/stickers/herisson-fleur.webp',
  './assets/memoires/stickers/herisson-livre.webp',
  './assets/memoires/stickers/jonquille.webp',
  './assets/memoires/stickers/nuage-pleure.webp',
  './assets/memoires/stickers/oie.webp',
  './assets/memoires/stickers/papillon-bleu.webp',
  './assets/memoires/stickers/pie-robe.webp',
  './assets/memoires/stickers/pleine-lune.webp',
  './assets/memoires/stickers/ronde-fees.webp',
  './assets/memoires/stickers/soleil-rouge.webp',
  './assets/memoires/stickers/souris-archer.webp',
  './assets/memoires/stickers/souris-champi.webp',
  './assets/memoires/stickers/souris-escargot.webp',
  // 1.0.0 : bibliothèque d'icônes, épingle, zip et analyse des modules (apps), app modèle
  './vendor/fflate/fflate.js',
  './vendor/es-module-lexer/lexer.js',
  './assets/memoires/epingle.webp',
  './assets/memoires/icones/i000.webp',
  './assets/memoires/icones/i001.webp',
  './assets/memoires/icones/i002.webp',
  './assets/memoires/icones/i003.webp',
  './assets/memoires/icones/i004.webp',
  './assets/memoires/icones/i005.webp',
  './assets/memoires/icones/i006.webp',
  './assets/memoires/icones/i007.webp',
  './assets/memoires/icones/i008.webp',
  './assets/memoires/icones/i009.webp',
  './assets/memoires/icones/i010.webp',
  './assets/memoires/icones/i011.webp',
  './assets/memoires/icones/i012.webp',
  './assets/memoires/icones/i013.webp',
  './assets/memoires/icones/i014.webp',
  './assets/memoires/icones/i015.webp',
  './assets/memoires/icones/i016.webp',
  './assets/memoires/icones/i017.webp',
  './assets/memoires/icones/i018.webp',
  './assets/memoires/icones/i019.webp',
  './assets/memoires/icones/i020.webp',
  './assets/memoires/icones/i021.webp',
  './assets/memoires/icones/i022.webp',
  './assets/memoires/icones/i023.webp',
  './assets/memoires/icones/i024.webp',
  './assets/memoires/icones/i025.webp',
  './assets/memoires/icones/i026.webp',
  './assets/memoires/icones/i027.webp',
  './assets/memoires/icones/i028.webp',
  './assets/memoires/icones/i029.webp',
  './assets/memoires/icones/i030.webp',
  './assets/memoires/icones/i031.webp',
  './assets/memoires/icones/i032.webp',
  './assets/memoires/icones/i033.webp',
  './assets/memoires/icones/i034.webp',
  './assets/memoires/icones/i035.webp',
  './assets/memoires/icones/i036.webp',
  './assets/memoires/icones/i037.webp',
  './assets/memoires/icones/i038.webp',
  './assets/memoires/icones/i039.webp',
  './assets/memoires/icones/i040.webp',
  './assets/memoires/icones/i041.webp',
  './assets/memoires/icones/i042.webp',
  './assets/memoires/icones/i043.webp',
  './assets/memoires/icones/i044.webp',
  './assets/memoires/icones/i045.webp',
  './assets/memoires/icones/i046.webp',
  './assets/memoires/icones/i047.webp',
  './assets/memoires/icones/i048.webp',
  './assets/memoires/icones/i049.webp',
  './assets/memoires/icones/i050.webp',
  './assets/memoires/icones/i051.webp',
  './assets/memoires/icones/i052.webp',
  './assets/memoires/icones/i053.webp',
  './assets/memoires/icones/i054.webp',
  './assets/memoires/icones/i055.webp',
  './assets/memoires/icones/i056.webp',
  './assets/memoires/icones/i057.webp',
  './assets/memoires/icones/i058.webp',
  './assets/memoires/icones/i059.webp',
  './assets/memoires/icones/i060.webp',
  './assets/memoires/icones/i061.webp',
  './assets/memoires/icones/i062.webp',
  './assets/memoires/icones/i063.webp',
  './assets/memoires/icones/i064.webp',
  './assets/memoires/icones/i065.webp',
  './assets/memoires/icones/i066.webp',
  './assets/memoires/icones/i067.webp',
  './assets/memoires/icones/i068.webp',
  './assets/memoires/icones/i069.webp',
  './assets/memoires/icones/i070.webp',
  './assets/memoires/icones/i071.webp',
  './assets/memoires/icones/i072.webp',
  './assets/memoires/icones/i073.webp',
  './assets/memoires/icones/i074.webp',
  './assets/memoires/icones/i075.webp',
  './assets/memoires/icones/i076.webp',
  './assets/memoires/icones/i077.webp',
  './assets/memoires/icones/i078.webp',
  './assets/memoires/icones/i079.webp',
  './assets/memoires/icones/i080.webp',
  './assets/memoires/icones/i081.webp',
  './assets/memoires/icones/i082.webp',
  './assets/memoires/icones/i083.webp',
  './assets/memoires/icones/i084.webp',
  './assets/memoires/icones/i085.webp',
  './assets/memoires/icones/i086.webp',
  './assets/memoires/icones/i087.webp',
  './assets/memoires/icones/i088.webp',
  './assets/memoires/icones/i089.webp',
  './assets/memoires/icones/i090.webp',
  './assets/memoires/icones/i091.webp',
  './assets/memoires/icones/i092.webp',
  './assets/memoires/icones/i093.webp',
  './assets/memoires/icones/i094.webp',
  './assets/memoires/icones/i095.webp',
  './assets/memoires/icones/i096.webp',
  './assets/memoires/icones/i097.webp',
  './assets/memoires/icones/i098.webp',
  './assets/memoires/icones/i099.webp',
  './assets/memoires/icones/i100.webp',
  './assets/memoires/icones/i101.webp',
  './assets/memoires/icones/i102.webp',
  './assets/memoires/icones/i103.webp',
  './assets/memoires/icones/i104.webp',
  './assets/memoires/icones/i105.webp',
  './assets/memoires/icones/i106.webp',
  './assets/memoires/icones/i107.webp',
  './assets/memoires/icones/i108.webp',
  './assets/memoires/icones/i109.webp',
  './assets/memoires/icones/i110.webp',
  './assets/memoires/icones/i111.webp',
  './assets/memoires/icones/i112.webp',
  './assets/memoires/icones/i113.webp',
  './assets/memoires/icones/i114.webp',
  './assets/memoires/icones/i115.webp',
  './assets/memoires/icones/i116.webp',
  './assets/memoires/icones/i117.webp',
  './assets/memoires/icones/i118.webp',
  './assets/memoires/icones/i119.webp',
  './assets/memoires/icones/i120.webp',
  './assets/memoires/icones/i121.webp',
  './assets/memoires/icones/i122.webp',
  './assets/memoires/icones/i123.webp',
  './assets/memoires/icones/i124.webp',
  './assets/memoires/icones/i125.webp',
  './assets/memoires/icones/i126.webp',
  './assets/memoires/icones/i127.webp',
  './assets/memoires/icones/i128.webp',
  './assets/memoires/icones/i129.webp',
  './assets/memoires/icones/i130.webp',
  './assets/memoires/icones/i131.webp',
  './assets/memoires/icones/i132.webp',
  './assets/memoires/icones/i133.webp',
  './assets/memoires/icones/i134.webp',
  './assets/memoires/icones/i135.webp',
  './assets/memoires/icones/i136.webp',
  './assets/memoires/icones/i137.webp',
  './assets/memoires/icones/i138.webp',
  './assets/memoires/icones/i139.webp',
  './assets/memoires/icones/i140.webp',
  './assets/memoires/icones/i141.webp',
  './assets/memoires/icones/i142.webp',
  './assets/memoires/icones/i143.webp',
  './assets/memoires/icones/i144.webp',
  './assets/memoires/icones/i145.webp',
  './assets/memoires/icones/i146.webp',
  './assets/memoires/icones/i147.webp',
  './assets/memoires/icones/i148.webp',
  './assets/memoires/icones/i149.webp',
  './assets/memoires/icones/i150.webp',
  './assets/memoires/icones/i151.webp',
  './assets/memoires/icones/i152.webp',
  './assets/memoires/icones/i153.webp',
  './assets/memoires/icones/i154.webp',
  './assets/memoires/icones/i155.webp',
  './assets/memoires/icones/i156.webp',
  './assets/memoires/icones/i157.webp',
  './assets/memoires/icones/i158.webp',
  './assets/memoires/icones/i159.webp',
  './assets/memoires/icones/i160.webp',
  './assets/memoires/icones/i162.webp',
  './assets/memoires/icones/i163.webp',
  './assets/memoires/icones/i164.webp',
  './assets/memoires/icones/i165.webp',
  './assets/memoires/icones/i166.webp',
  './assets/memoires/icones/i167.webp',
  './assets/memoires/icones/i168.webp',
  './assets/memoires/icones/i169.webp',
  './assets/memoires/icones/i170.webp',
  './assets/memoires/icones/i171.webp',
  './assets/memoires/icones/i172.webp',
  './assets/memoires/icones/i173.webp',
  './assets/memoires/icones/i174.webp',
  './assets/memoires/icones/i175.webp',
  './assets/memoires/icones/i176.webp',
  './assets/memoires/icones/i177.webp',
  './assets/memoires/icones/i178.webp',
  './exemples/app-modele/app.json',
  './exemples/app-modele/index.html',
  './exemples/app-modele/app.js',
  './exemples/app-modele/outils/format.js',
  './exemples/app-modele/style.css',
  './exemples/app-modele/icone.svg',
  './exemples/app-modele/LISEZMOI.md',
  // 1.4.0 : Mon cerveau (moteur 3D et modèle du cerveau), pour qu'il s'ouvre hors connexion dès la première fois
  './vendor/three/three.min.js',
  './assets/cerveau/cerveau.bin',
];

const COQUILLE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './noyau/style.css',
  './noyau/composants.css',
  './noyau/composants.js',
  './noyau/app.js',
  './noyau/store.js',
  './noyau/malles.js',
  './noyau/outils.js',
  './noyau/commun.js',
  './noyau/espaces.js',
  './noyau/aujourdhui.js',
  './noyau/palette.js',
  './noyau/agenda.js',
  './noyau/agenda.css',
  './noyau/accueil.js',
  './noyau/accueil.css',
  './noyau/journal.js',
  './noyau/passions.js',
  './noyau/passions-donnees.js',
  './noyau/passions-ornements.js',
  './noyau/passions-fiches.js',
  './noyau/passions-projets.js',
  './noyau/passions-jeux.js',
  './noyau/journal-donnees.js',
  './noyau/journal-editeur.js',
  './noyau/bougies.js',
  './noyau/journal.css',
  './noyau/passions.css',
  './noyau/cadres.css',
  './noyau/cadres.js',
  './malles/carnet/dans-mm.js',
  './assets/fonts/caveat.woff2',
  './assets/fonts/cormorant.woff2',
  './assets/fonts/cormorant-italique.woff2',
  './assets/fonts/homemade-apple.woff2',
  './assets/fonts/im-fell.woff2',
  './assets/fonts/im-fell-italique.woff2',
  './noyau/budget.js',
  './noyau/economie.js',
  './noyau/economie.css',
  './noyau/bourse.js',
  './noyau/bourse.css',
  './noyau/meteo.js',
  './noyau/decor.js',
  './noyau/decor.css',
  './noyau/curiosites.js',
  './noyau/atelier.js',
  './noyau/navigation.js',
  './noyau/plan.js',
  './noyau/menus.js',
  './noyau/menus.css',
  './noyau/blocs.js',
  './noyau/blocs.css',
  './noyau/organisation.js',
  './noyau/quotidien.js',
  './noyau/listes.js',
  './noyau/personnel.js',
  './noyau/outils-pages.css',
  './noyau/navigation.css',
  './noyau/arbre.js',
  './noyau/apps.js',
  './noyau/hote.js',
  './noyau/fichiers.js',
  './noyau/sauvegarde.js',
  './noyau/admin.js',
  './noyau/admin.css',
  './noyau/pc.js',
  './noyau/dossiers.js',
  './noyau/cerveau.js',
  './noyau/cerveau.css',
  './noyau/cerveau-3d.js',
  './noyau/fond-cerveau.js',
  './assets/fonts/unifraktur-maguntia.woff2',
  './malles/loge/index.html',
  './malles/loge/loge.css',
  './malles/loge/loge.js',
  './malles/loge/donnees.js',
  './malles/loge/essayage.js',
  './malles/loge/filtre.js',
  './malles/loge/cheveux.js',
  './malles/loge/visage.js',
  './malles/cours/index.html',
  './assets/textures/plaster.png',
  './assets/textures/woodfloor.png',
  './assets/textures/rug.png',
  './assets/fonts/bodoni-moda-italic.woff2',
  './assets/fonts/bodoni-moda-600.woff2',
  './assets/fonts/special-elite.woff2',
  './assets/fonts/permanent-marker.woff2',
  './assets/fonts/patrick-hand.woff2',
  './assets/icons/grenier-192.png',
  './assets/icons/grenier-512.png',
  './assets/icons/favicon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' pour ne pas reprendre une vieille copie gardée par le navigateur.
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(COQUILLE.map((u) => new Request(u, { cache: 'reload' })));
    // Les gros fichiers : six à la fois, et un fichier qui échoue ne bloque plus la mise à jour
    // (il sera pris au premier usage, voir « fetch »). Avant la 1.11.0, un seul échec bloquait tout.
    const l = await caches.open(LOURDS);
    const manquants = [];
    for (const u of FICHIERS_LOURDS) if (!(await l.match(u))) manquants.push(u);
    let i = 0;
    const ouvrier = async () => {
      while (i < manquants.length) {
        const u = manquants[i++];
        try { await l.add(new Request(u, { cache: 'reload' })); } catch (err) { /* repris au premier usage */ }
      }
    };
    await Promise.all(Array.from({ length: 6 }, ouvrier));
  })());
  // Pas de skipWaiting automatique : l'appli propose « Recharger » à Louenn.
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const cles = await caches.keys();
    await Promise.all(cles.filter((k) => k.startsWith('grenier-') && k !== CACHE && k !== LOURDS).map((k) => caches.delete(k)));
    // Ménage du cache lourd : une image retirée de la liste (et qui n'est pas prise à la demande) s'en va.
    const l = await caches.open(LOURDS);
    const gardes = new Set(FICHIERS_LOURDS.map((u) => new URL(u, self.registration.scope).href));
    for (const r of await l.keys()) {
      const p = new URL(r.url).pathname;
      if (new URL(r.url).origin === location.origin && !gardes.has(r.url) && !ALA_DEMANDE.some((d) => p.includes(d))) await l.delete(r);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // Partage reçu depuis une autre appli (manifeste : share_target, action ./partage).
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/partage')) {
    e.respondWith(recevoirPartage(req));
    return;
  }

  if (req.method !== 'GET') return;

  // Moteur d'essayage (vendor/) et modèles MediaPipe : cache d'abord, gardé entre les versions.
  const modele = url.hostname === 'storage.googleapis.com' && url.pathname.startsWith('/mediapipe-models/');
  // Les images du décor (assets/deco/) aussi : vues animées, tarot, planches, papiers peints chargés à la demande.
  // Depuis la 1.11.0, toute image de assets/ manquante (non chargée à l'installation) est prise ici et gardée.
  const ici = url.origin === location.origin;
  if (modele || (ici && (ALA_DEMANDE.some((d) => url.pathname.includes(d)) || url.pathname.includes('/assets/')))) {
    e.respondWith((async () => {
      const l = await caches.open(LOURDS);
      const deja = await caches.match(req); // la coquille garde aussi des polices et des icônes
      if (deja) return deja;
      const rep = await fetch(req);
      if (rep.ok) l.put(req, rep.clone());
      return rep;
    })());
    return;
  }

  if (url.origin !== location.origin) return;

  // version.json : toujours le réseau d'abord, pour voir les nouveautés.
  if (url.pathname.endsWith('/version.json')) {
    // une copie est gardée pour que « Quoi de neuf » et le numéro de version marchent aussi hors connexion
    e.respondWith(fetch(req, { cache: 'no-store' }).then((rep) => {
      if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }

  // Pages : chaque page (le grenier, Carnet…) depuis le cache, même hors connexion.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const page = await caches.match(req, { ignoreSearch: true });
      if (page) return page;
      try { return await fetch(req); } catch (err) {
        const racine = url.pathname === '/' || url.pathname.endsWith('/index.html') && !url.pathname.includes('/malles/');
        return (racine && await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // Le reste : cache d'abord, puis réseau (et on garde une copie).
  e.respondWith((async () => {
    const enCache = await caches.match(req);
    if (enCache) return enCache;
    const rep = await fetch(req);
    if (rep.ok) {
      const c = await caches.open(CACHE);
      c.put(req, rep.clone());
    }
    return rep;
  })());
});

/* ---------- Partage reçu : rangé dans la Boîte à trier ---------- */

// Ouvre la base « grenier » SANS numéro de version : si elle existe déjà, on la prend telle
// quelle (son schéma et ses migrations sont gérés par noyau/store.js). Si elle n'existe pas
// encore, on crée exactement l'étape 1 de store.js, pour que l'appli la retrouve ensuite.
function ouvrirBase() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('grenier');
    r.onupgradeneeded = (ev) => {
      if (ev.oldVersion < 1) {
        const db = r.result;
        const el = db.createObjectStore('elements', { keyPath: 'id' });
        el.createIndex('malle', 'malle');
        el.createIndex('modifie', 'modifie');
        db.createObjectStore('meta', { keyPath: 'cle' });
      }
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const nouvelId = () => (self.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// Photos réduites à 1600 px de côté en JPEG, pour épargner le téléphone. Si le navigateur
// ne sait pas faire dans le service worker, on garde la photo d'origine.
async function compresser(fichier) {
  try {
    if (!self.OffscreenCanvas || !self.createImageBitmap) return fichier;
    const img = await createImageBitmap(fichier);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = new OffscreenCanvas(w, h);
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    img.close && img.close();
    const b = await c.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
    return b.size < fichier.size ? b : fichier;
  } catch (err) { return fichier; }
}

async function recevoirPartage(req) {
  let n = 0;
  try {
    const f = await req.formData();
    const titre = (f.get('titre') || '').toString().trim();
    const texte = (f.get('texte') || '').toString().trim();
    const lien = (f.get('lien') || '').toString().trim();
    const photos = f.getAll('fichiers').filter((x) => x && typeof x === 'object' && x.size && /^image\//.test(x.type || 'image/'));
    // Beaucoup d'applis mettent le lien dans le texte : on le repère.
    const lienTrouve = lien || (texte.match(/https?:\/\/\S+/) || [])[0] || '';
    const mots = [titre, texte.replace(lienTrouve, '').trim()].filter(Boolean).join('\n');
    const maintenant = Date.now();
    const base = { malle: 'boite', etiquettes: ['partage'], liens: [], cree: maintenant, modifie: maintenant };
    const elements = [];
    for (const p of photos) {
      const fichier = await compresser(p);
      elements.push({ ...base, id: nouvelId(), type: 'photo', titre: titre || 'Photo partagée', texte: mots, fichier, cree: maintenant + elements.length, modifie: maintenant + elements.length });
    }
    if (!photos.length && (lienTrouve || mots)) {
      const estLien = Boolean(lienTrouve) && !mots;
      elements.push({ ...base, id: nouvelId(), type: lienTrouve ? 'lien' : 'note', titre: (titre || mots || lienTrouve).split('\n')[0].slice(0, 80), texte: estLien ? lienTrouve : [mots, lienTrouve].filter(Boolean).join('\n'), url: lienTrouve || undefined });
    }
    if (elements.length) {
      const db = await ouvrirBase();
      await new Promise((resolve, reject) => {
        const t = db.transaction('elements', 'readwrite');
        elements.forEach((el) => t.objectStore('elements').put(el));
        t.oncomplete = resolve; t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
      });
      db.close();
      n = elements.length;
    }
  } catch (err) { n = -1; }
  return Response.redirect(new URL(`./?recu=${n}#/boite`, self.registration.scope).href, 303);
}
