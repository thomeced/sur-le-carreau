# Tests automatiques

Tests de bout en bout du jeu dans un vrai navigateur (Chromium piloté par Playwright). Ils servent de **non-régression** : on les lance avant et après chaque story. Le jeu ne les charge jamais.

## Lancer

Depuis la racine du dépôt :

```
node tests/fumee.js
node tests/regie.js
node tests/regie-grille.js
node tests/aide.js
node tests/lite.js
node tests/photos.js
node tests/niveaux.js
node tests/contenu.js
node tests/intro.js
node tests/accueil.js
node tests/son.js
node tests/duel.js
node tests/plateau.js
node tests/regie-ui.js
node tests/animation.js
node tests/wifi.js
node tests/association.js
```

Chaque test sert lui-même le dépôt (`python3 -m http.server` sur un port libre), affiche `OK …` ou `ÉCHEC …` avec la raison, et rend un code de sortie 0 ou 1. `VERBEUX=1 node tests/regie.js` affiche les étapes, pour voir où un test bloque.

**Prérequis** : Node, Python 3 et Playwright avec Chromium. Rien n'est installé dans le dépôt (pas de `package.json`) : Playwright est pris dans l'environnement de Claude. Sur un autre ordinateur : `npm install -g playwright` puis `npx playwright install chromium`, et `NODE_PATH` qui pointe vers les modules globaux (`export NODE_PATH=$(npm root -g)`).

## Ce que couvre chaque test

| Fichier | Vérifie | Durée |
|---|---|---|
| `fumee.js` | Partie complète en grille 2×2 : accueil (`?mode=serieux`, 1440×900), « Configurer sur cet écran », tirage de 4 catégories, 3 duels (adversaire, « Lancer le duel », « Démarrer le duel », une « Bonne réponse » et un « Passé » envoyés par la régie, chronos vidés), jusqu'à « … remporte la partie ! » avec 1 joueur en lice ; puis vérifie que chaque fichier CSS et JS a été demandé avec `?v=<version>` (cache de la TV) et que le pied de l'accueil affiche cette version. | ~13 s |
| `regie.js` | Écran et régie (390×844) dans deux onglets. Guide de l'arbitre : affiché à la 1re connexion (3 pages, « Suivant », glissement, miniatures, « C'est parti », boutons ≥ 44 px), plus après un rechargement, rouvert par « ? » pendant un duel et fermé par « Passer » (annoncé). Puis la régie configure un duel simple et le lance ; la consigne à annoncer s'affiche en 24 px gras avant « Démarrer le duel », puis sur une ligne pendant le duel ; « Bonne réponse » donne 1 point et passe la main sans toucher aux chronos ; « Passé » affiche la réponse et retire exactement 3 s au joueur qui a la main ; la régie affiche les mêmes chronos que l'écran. | ~5 s |
| `regie-grille.js` | Écran passif (story 2.8), régie en 390×844. Écran ouvert sans `?mode=serieux` : l'intro démarre en funky à la connexion, la régie choisit « Sérieux » dans sa bascule « Lancement sur l'écran » (intro arrêtée, préparation, choix retenu et repris par la bascule de l'accueil et par la configuration de la régie). Puis grille 2×2 configurée sur la régie et jouée entièrement depuis elle : adversaires de la régie = voisins sur l'écran, boutons ≥ 44 px, « Retourner sur le sol » (tirage sur l'écran), choix puis « Changer d'adversaire », « Lancer le duel », « Changer d'adversaire » présent avant le départ, « Démarrer le duel », « Bonne réponse », « Retour à la grille », jusqu'au vainqueur (« Nouvelle partie » sur la régie). Sons remis en marche et notés : compte à rebours 3-2-1, départ, bonne réponse, buzzer, capture, adversaire choisi, tirage, partie gagnée (une fois), pulsation à chacun des 3 duels. | ~15 s |
| `aide.js` | Aide à la prise en main en 1920×1080. Cartes « Comment jouer » : apparition pendant la préparation (5 en grille), titre ≥ 56 px et phrase ≥ 40 px, panneau à 60 % de la largeur, 2e carte après 6 s, 3 cartes quand la régie passe en duel simple, disparition au lancement sans minuterie restante, redémarrage après « Arrêter la partie » avec une seule minuterie, mouvement réduit (9 s, sans fondu). Bandeau du plateau (grille 2×2) : tirage d'ouverture en mouvement réduit (phrase 0,6 s puis « X commence ! »), un seul nœud `aria-live`, masqué visuellement (plateau épuré), les 5 phrases, absent du duel simple. | ~10 s |
| `lite.js` | Mode allégé (TV) : aucun `color-mix()` sans couleur de secours (ni avec `var()`) dans `style.css` et `intro.css` ; page normale sans mode allégé ; `?lite=1&debug=1` : classe `lite`, panneaux sans flou à fond opaque, cadre de débogage ; navigateur sans `color-mix()` simulé : mode allégé détecté seul. Vague case par case (`?lite=1`, grille 2×2) : aucun flou sur le plateau, rien de dessiné hors des cases, cases non capturées inchangées, cases capturées à la couleur du gagnant, délais croissants avec la distance, fin propre. | ~5 s |
| `photos.js` | Préchargement : duel simple dans une catégorie photo ; rien avant le lancement ; photo tirée et 3 suivantes demandées avant le départ ; chaque photo affichée après un verdict avait été demandée avant ; rien hors de la catégorie. | ~2 s |
| `niveaux.js` | Progressivité : `niveauPour(n)` suit `LVL_CURVE` ; duel simple dans une catégorie texte (8 éléments par niveau), 16 verdicts alternés « Bonne réponse » / « Passé » : niveaux tirés 1,1,1,2,2,2,3,3,3,3,4,4,4,4,5,5 ; un verdict reçu deux fois ne compte qu'une fois ; nouveau duel au niveau 1. | ~9 s |
| `contenu.js` | Contenu et tirage : aucun élément ignoré à la validation (avertissements de la console) ; chaque catégorie de `categories.js` et `photos.js` a un domaine valide dans `DOM_CAT`, qui ne cite aucune catégorie inexistante ; tirage équilibré par domaine (`ptirer`, `pdraw`, `pfill`) sur 1 800 tirages en 2×2, 3×3 et 4×4. Masquage du mot à trous : part de lettres cachées croissante du niveau 1 au niveau 5, aucun mot entièrement caché. Affiche les quantités par catégorie et par niveau face aux objectifs d'E4 (40 pour « Le petit de l'animal », story 8.2) ; `node tests/contenu.js --strict` les exige. | ~1 s |
| `intro.js` | Intro « Allumage », version « Traversée » (story 5.7), en mode funky (20 s), en suivant `SLC_INTRO.t` : 50 calques chargés (plateau, logo ; 12 candidats et 4 poses de l'animateur, allumés, en silhouette et en reflet) ; plateau jamais transparent ; à 6 s candidats du champ allumés et animateur en silhouette, main au menton ; poses de l'animateur à 9,5 s (menton), 11 s (il pointe, cadré à la taille) et 12 s (il présente), une seule visible ; à 14 s animateur hors de l'image et logo éteint ; à 15,4 s logo en fondu ; à 17,1 s logo allumé, centré, entier, qui rebondit sur l'écho ; si la musique joue, l'image la suit à moins de 0,1 s ; « Passer l'intro ». | ~20 s |
| `accueil.js` | Accueil (story 5.1) en 1920×1080 : logo et QR code, rien à faire défiler, aucun texte sous 28 px, état de la liaison seulement avec `?debug=1` ; bascule « Lancement » (clavier, `aria-pressed`, fond noir en sérieux, gardée après un rechargement) ; téléphone 390×844 ; en sérieux, connexion du téléphone → préparation sans intro (textes de 28 px et plus, sans défiler) ; funky choisi sur la régie pendant la préparation : retenu sans rejouer l'intro. | ~3 s |
| `wifi.js` | Régie hors du wifi (story 2.10) : rappel « Téléphone et écran sur le même wifi » sur l'accueil (≥ 28 px en 1920×1080) et sur la page 1 du guide seulement ; écran muet plus de 10 s pendant une partie : encadré d'aide et « Réessayer » (≥ 44 px), qui disparaît quand l'écran répond ; régie sur un code sans écran : encadré après 10 s, message « introuvable » si le code est inconnu ; « Réessayer » recharge sur le même code. | ~6 s |
| `animation.js` | Aide à l'animation (story 1.5), régie en 390×844 : encadré « 🎤 À dire » avec 1 ou 2 répliques sans crochet à chaque étape d'une grille 2×2 jouée avec des prénoms (préparation, choix de l'adversaire, adversaire choisi, avant le départ, fin du duel, fin de partie avec le vainqueur), masqué pendant le duel ; « Autre idée » ; « Masquer » retenu après un rechargement ; case d'or, dernier duel et chaque type calculés par `animLignes` ; script complet (13 parties) ouvert depuis l'encadré et le menu « ⋯ », fermé par Échap et « Fermer », focus rendu ; boutons ≥ 44 px. | ~20 s |
| `duel.js` | Duel en bandeau (story 5.2) en 1920×1080, régie en 390×844 : attente (logo seul et centré, ni noms, ni consigne, ni état de la régie, ni boutons, badge de la régie masqué, « Prêts ? », chronos éteints), compte à rebours (« X commence », chiffre, chrono du joueur qui commence allumé), photo qui remplit le grand écran, « Bonne réponse » (zone verte avec la réponse, la main passe, retour au niveau après 1,4 s), fin (coupe, « NOM » puis « remporte le duel ! » à la ligne, ni bilan ni bouton, pas de « trouvés », zone violette, chrono du vainqueur allumé), « Passé » sur un mot à trous (zone rouge sans étiquette, lettres manquantes révélées) ; à chaque étape, rien à faire défiler et aucun texte sous 28 px. | ~4 s |
| `plateau.js` | Plateau en perspective (story 5.3), sacre et nouvelle partie (story 7.3 : sacre après la dernière vague, pénombre, carton en fondu puis plein au coup final avec éclair, qui reste ; fondu au noir, logo, retour à la préparation), retour au plateau (story 7.2 : zoom ×2,2 sur le bord du duel, vague retenue jusqu'à la fin du dézoom), grille 4×4 en 1920×1080 : rang du fond plus étroit et moins haut, noms d'au moins 40 px devant et 28 px au fond, plateau épuré (ni barre du haut, ni logo, ni badge de la régie reliée, plateau en haut de l'écran), phrase de l'étape pour les lecteurs d'écran (« choisit qui attaquer », « défie … en « … » »), rien à faire défiler (aussi en 1440×900), « Détails » fermé par défaut, ouvert et refermé (`aria-expanded`, boutons, légende, joueurs en lice), ouverture (story 7.1, horloge arrêtée : fondu au noir, plateau éteint, liseré tracé, rangs allumés de l'avant vers le fond avec éclairs, attente sans message ni adversaire, rien ne part seul, « Lancer le tirage » inactif puis grand bouton sur la régie, refusé pendant l'allumage et en double), tirage du premier attaquant (story 5.5 : phrases, régie sans adversaire pendant le tirage puis « X commence ! », fin à 8 s), vague encore en cours à 1,5 s et finie à 3,5 s, 260 ms par case en mode allégé. Les autres tests ouvrent « Détails » avec `ouvrirDetails` et passent l'ouverture du plateau avec `allumerEtTirer` (`tests/serveur.js`). | ~3 s |
| `regie-ui.js` | Régie refaite (story 5.4) en 390×844 : pastille « Écran CODE ✓ », menu « ⋯ » (Échap), titre « Préparez la partie », mode et taille en boutons (la liste masquée suit, 3×3 donne 9 noms), 6 catégories puis « Voir les N autres », « Ajouter… », « Saisir les noms », mini-plateau et « X choisit son adversaire », « A contre B » sans verdicts avant le départ, réponse attendue en 40 px (celle de l'écran), boutons de verdict de 96 et 76 px, « Arrêter la partie » dans le menu. | ~3 s |
| `son.js` | Son bloqué sur la TV (story 2.9) en 1920×1080 : bandeau « Appuyez sur OK pour le son » (28 px, focus), Échap ne débloque pas, alerte `#rsnd` sur la régie, focus sur « Son » pendant l'intro, OK lance la musique sans passer l'intro, alerte retirée ; rien en sérieux. Imite la règle du navigateur, car Playwright active la page à chaque commande. | ~3 s |
| `association.js` | Type « association » (story 8.1), écran en 1920×1080 et régie en 390×844, avec 4 catégories de test ajoutées à `categories.js` servi par le test : éléments invalides ignorés, niveau 3 par défaut, consigne vide ignorée ; duel simple avec consigne de la catégorie (encadré « Annoncez : Association, … » avant le départ, réduit à la consigne pendant le duel, réplique « À dire »), stimulus d'au moins 60 px sans guillemets avec la consigne au-dessus, même stimulus sur la régie, variantes dans `#arepv`, réponse en vert puis en rouge ; duel sans consigne (consigne du type) ; grille 2×2 : duel dans la catégorie du défenseur, avec sa consigne. `CAPTURES=dossier` enregistre l'écran et la régie. | ~9 s |
| `serveur.js` | Pas un test : utilitaire commun (serveur local, navigateur, collecte des erreurs, ouverture de l'écran et de la régie reliée). | |

Les deux tests **échouent à la moindre erreur JavaScript ou `console.error`**, dans l'écran comme dans la régie.

## Comment ça marche

- **Guide de l'arbitre** : `ouvrirEcranEtRegie` le marque comme déjà vu dans l'onglet de la régie (`slc-guide-vu`), sauf avec l'option `guide: true` (utilisée par `regie.js`).
- **Deux onglets, un seul navigateur** : l'écran du jeu sur `index.html?mode=serieux`, la régie sur `index.html#arbitre=CODE` (code lu dans `#hcode`). Ils se parlent par `BroadcastChannel`. La régie est nécessaire même au test de fumée : sans elle, « Démarrer le duel » reste bloqué.
- **Hors ligne** : toute requête qui ne vise pas le serveur local (PeerJS sur jsDelivr, Google Fonts) reçoit une réponse vide. PeerJS n'est donc pas chargé et la liaison passe toujours par `BroadcastChannel`, que le réseau soit ouvert ou non. La liaison PeerJS entre deux vrais appareils n'est pas testée ici (test réel de Ced).
- **Horloge simulée** (`clock` de Playwright, commune aux deux onglets) : le temps s'écoule normalement, mais le test l'avance d'un coup pour vider un chrono de 40 s, ou l'arrête pour comparer les chronos à la seconde près. `DUEL_SEC` est une constante (`const`) : on ne peut pas la changer depuis le test, et ce n'est pas nécessaire.
- **Code du jeu intact** : les tests ne passent que par ce que voit un joueur (boutons, textes) ; les seuls accès internes sont des lectures d'éléments de la page.

## Tests prévus (architecture, §8)

`tests/types.js` (E3), `tests/niveaux.js` (E3), `tests/contenu.js` (E4).
