# CSO Raphaelle

Jeu d'équitation 2D (saut d'obstacles et cross country), jouable dans le navigateur, installable comme une appli.
Aucun serveur, aucun compte, aucune donnée envoyée : tout reste dans l'appareil.

## Pour les développeurs
```
npm install
npm run dev       # aperçu en direct (http://localhost:5173)
npm run build     # fabrique le jeu final dans le dossier dist/
npm run preview   # teste le jeu final
```
- `src/art/`    : tous les dessins (SVG générés en code) : poney, cavalière, décors, palettes.
- `src/game/`   : le poney animé (`HorseRig`), le décor qui défile (`World`), les boutons.
- `src/scenes/` : les écrans du jeu.
- `src/save.ts` : la sauvegarde locale.

## État d'avancement
- [x] Étape 1 : socle, écran d'accueil, poney animé au galop, décor, 5 robes, 3 moments de la journée
- [x] Étape 2 : saut d'obstacles (3 parcours, modes facile / réaliste, fautes, refus, chrono, rosettes, pièces, sons)

## Réglages du saut (pour ajuster la sensation de jeu)
Tout est en haut de `src/scenes/GameScene.ts` : vitesse (`BASE_V`), force du saut (`JUMP_V`), gravité, durée du maintien (`HOLD_MAX`), zone de contact avec la barre (`WIN_IN`, `WIN_OUT`).
Les parcours sont dans `src/game/courses.ts` (hauteurs en cm, types d'obstacles, écart entre obstacles).

## Outils de test
Ajouter à l'adresse `?auto=1` : un pilote automatique joue le parcours (`&off=40` le fait sauter trop tard de 40 px, `&debug=1` affiche les fautes dans la console).

## Étapes 3 et 4
- Étape 3 : personnalisation complète du poney et du cavalier / de la cavalière (fille ou garçon), nom du poney, accessoires à acheter.
- Étape 4 : écurie de 5 poneys (vitesse / saut / souffle, voir `src/game/horses.ts`), achat avec les pièces, parcours débloqués par une rosette sur le précédent.
- Étape 5 : soins (brosser, nourrir, sabots) ; la forme du poney modifie la hauteur de saut (−6 % à +4 %) et baisse après chaque parcours.
- Étape 6 : cross country (troncs, haies, fossés, eau, talus), 3 parcours et 2 nouveaux décors (sous-bois, rivière). Le souffle du poney compte 2,5 fois plus en cross.
- Étape 7 : éditeur de parcours (Menu > Parcours) : jusqu'à 6 parcours, 3 à 14 obstacles, hauteurs, distances, décor, record par parcours (effacé quand on modifie le parcours).

## Étape 8 — Défis entre amis

- Bouton **⚔️ Défis** dans le menu. Après une course, **📨 Défier** crée un **code court** (ex. `HCASU-KFKGC-…`) et un **lien** à envoyer par message.
- L'ami ouvre le lien (ou tape « J'ai un code ») : il voit le pseudo, le parcours, le score à battre, puis joue avec son propre poney. Le moins de fautes gagne, puis le plus rapide.
- Les parcours créés dans l'éditeur sont inclus dans le code : l'ami peut les jouer sans rien installer.
- Historique des 12 derniers défis, avec rejouer. +25 🪙 la première fois qu'on bat un défi.
- Sécurité : aucun serveur, aucune donnée en ligne, aucun classement. Le code ne contient que le pseudo libre, le score et le parcours.

## Étape 9 — Musique, confort et tests

- **Musique originale** composée pour le jeu et jouée en direct par le navigateur (aucun fichier audio) : une ambiance calme dans les menus, plus rythmée en course. Elle se coupe quand l'appli passe en arrière-plan.
- **⚙️ Réglages** (menu) : Sons, Musique, Mouvements réduits (plus de secousses d'écran ; activé d'office si l'appareil le demande), Effacer ma progression (double confirmation).
- **Tests automatiques** : `npm test` (codes de défi, comparaison des scores, validité des parcours, lecture des anciennes sauvegardes).
- **Publication** : voir [PUBLISHING.md](PUBLISHING.md).

## Étape 11 — Graphismes

- **Poney redessiné** (`src/art/horse.ts`) : encolure arquée, tête plus fine avec naseau et bouche, grand œil brillant (reflets, cils), oreilles mobiles, crinière et queue en mèches souples, genoux, boulets et sabots détaillés, ombres douces (ventre, gorge, coude) et reflets (croupe, épaule, encolure). Les cinq robes, les marques en tête, les balzanes, les tresses, le bonnet, les guêtres et les motifs de tapis sont conservés.
- **Harnachement** : tapis avec liseré surpiqué, selle d'obstacle (quartier, taquet, troussequin), sangle et boucles, filet complet (têtière, frontal, muserolle, sous-gorge, anneau de mors), rênes avec un fin contour.
- **Cavalier / cavalière** (`src/art/rider.ts`) : bombe à visière avec jugulaire, visage rond aux grands yeux (cils pour la fille), mèches sous la bombe, veste de concours à col et boutons, gants, culotte, bottes hautes, étrivière et étrier ; talon bas, jambe sous le corps, mains basses.
- Tout reste dessiné par le code et cuit une seule fois en textures (aucun filtre SVG). Le squelette animé (`HorseRig`), les pivots, la taille à l'écran et la position des sabots n'ont pas changé : le saut et les obstacles se jouent exactement comme avant.
- Nouveau test `tests/art.test.ts` : chaque robe, coiffure et option donne un dessin complet.

## Étape 12 — Plus de défi (niveau collège)

- **Onglet ⭐ Expert** : *Le derby* (Galop 4), *Le grand prix* (Galop 5) et *Le cross élite*. Plus haut, combinaisons serrées, poney 10 % plus rapide, temps accordé plus court. À débloquer avec une rosette sur le dernier parcours de chaque série. Récompenses ×1,3.
- **Sauts parfaits** : un appel bien placé donne « PARFAIT ! », et les séries de sauts parfaits rapportent des pièces en plus.
- **Le poney prend peur** : sur les parcours expert (et en mode réaliste si le poney est mal soigné), il hésite une fois par parcours, ce qui oblige à retrouver le bon rythme.
- Les codes de défi ont changé de format (les anciens codes ne sont plus valides).

## Étape 13 — Allure et portique d'arrivée

- **Commandes** : côté **gauche** de l'écran = sauter (garder le doigt appuyé = saut plus haut). Côté **droit** = **glisser le doigt** pour changer d'allure (vers la droite ou le haut : plus vite ; vers la gauche ou le bas : plus lent). Au clavier : espace pour sauter, flèches pour l'allure.
- **Les fautes font perdre l’allure** : une barre tombée = une allure en moins ; un obstacle plein heurté, un fossé raté ou un refus = petit galop.
- **3 allures** : petit galop (×0,8, le poney se fatigue moins), galop, grand galop (×1,2, gagne du temps mais fatigue plus vite). Un petit indicateur en bas à droite montre l'allure.
- **Arrivée en fausse 3D** : portique avec un montant derrière et un devant le poney, poutre en perspective, panneau « ARRIVÉE », fanions et ligne à damier au sol.

## Étape 14 — Vue du dessus et voies

- **Vue du dessus** (à droite de l'écran) : la piste en 3 voies, le poney vu d'en haut et les obstacles qui arrivent, avec un cadre jaune sur le prochain obstacle à viser.
- **Direction ◀ ▶** : le parcours vu d’en haut (en bas à droite) est une piste qui tourne. On garde le doigt sur ◀ ou ▶ (ou les flèches du clavier) pour suivre la courbe ; sinon le poney dérive et sort de la piste (« Hors piste ! » : allure au minimum). On touche l’écran pour sauter (doigt maintenu = plus haut). L’allure est automatique : elle monte tous les 2 sauts sans faute et retombe à chaque faute ou sortie de piste. Sur les parcours experts, il faut aussi se placer dans la bonne voie, sinon le poney contourne (refus).
- **Parcours expert** : chaque obstacle est dans une voie précise. En mode réaliste, être dans la mauvaise voie = le poney contourne (refus, 4 fautes). En mode facile, le poney est guidé vers la bonne voie. Les autres parcours restent sur toute la largeur.
- Tête du poney redessinée (front bombé, museau arrondi).

## Étape 15 — Vue cavalier (POV)
- Le jeu se joue maintenant **depuis le dos du poney** : on voit la piste qui tourne, les obstacles arriver de face, les oreilles, la crinière et les mains qui tiennent les rênes. Les règles (saut, ◀ ▶, allure automatique, hors piste) sont inchangées.
- La mini-carte « Vue du dessus » reste en haut à droite. L'ancienne vue de côté existe encore pour les tests : ajouter `?side=1` à l'adresse.
- Code : `src/game/Pov.ts` (dessin 3D simulé, aucune image externe).

## Étape 16 — La carrière
- Pour les parcours de **saut d'obstacles**, tout se passe dans une carrière : la piste fait des virages bien plus serrés qu'en cross. Plus on tourne fort (virage serré ou coup de ◀ ▶), plus le poney ralentit (jusqu'à moitié moins vite). Le temps accordé est rallongé de 20 %.
- Le cross garde de grandes courbes douces.
- **Volant à l'inclinaison** : en paysage, on tourne la tablette comme un volant pour diriger le poney (capteur de mouvement, rien n'est envoyé nulle part). Réglable dans ⚙️ (activer / inverser). Sur iPhone/iPad, le navigateur demande l'autorisation au premier toucher. Les boutons ◀ ▶ marchent toujours.
- Virages de la carrière encore plus serrés ; le poney ralentit jusqu'à 55 % dans les virages.
