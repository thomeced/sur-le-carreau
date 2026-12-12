> **Historique figé (novembre 2026).** L'état actuel du projet est dans [`CLAUDE.md`](../CLAUDE.md). Ce journal n'est plus mis à jour section par section ; il sert de mémoire des décisions passées.

# Projet : jeu web inspiré de The Floor ("Sur le carreau")

## Objectif
Réaliser un jeu web inspiré du jeu télévisé The Floor : des duels de catégories sur une grille de territoires. Nom de travail : « Sur le carreau » (nom et identité visuelle propres, pour ne pas reprendre ceux de l'émission, qui sont protégés).

## Versionnage (novembre 2026)
- Dépôt GitHub : https://github.com/thomeced/sur-le-carreau (branche `main`).
- Dans le dépôt : `index.html` (le jeu, pour GitHub Pages), `categories.js` (les catégories), `intro.js`, `intro.css` et `assets/intro/` (l'intro), `tools/generique-intro.py` (génération du générique), `docs/journal.md` (ce document, anciennement `docs/contexte-projet.md`), `README.md` et `.gitignore`.
- Commits signés avec l'adresse anonyme `thomeced@users.noreply.github.com` (l'adresse personnelle est protégée par GitHub). Modifications proposées par Claude via des demandes de fusion (PR) que Ced relit et fusionne.
- Hébergement via GitHub Pages (Settings → Pages → branche `main`, dossier racine) : à activer par le propriétaire du dépôt. La liaison arbitre entre deux appareils y passe par PeerJS (voir « Hébergement et liaison »).

## Règles du duel retenues
- Deux joueurs, une catégorie (animaux, fruits et légumes, transports…), des images qui défilent.
- Chaque joueur a un chrono (40 ou 45 s) qui ne tourne que pendant son tour.
- Il faut nommer ce qu'on voit. Une bonne réponse passe la main à l'adversaire.
- On peut passer : la réponse est révélée et le joueur perd 3 s.
- Celui dont le temps tombe à zéro perd.
- Dans le jeu complet, le gagnant récupère le territoire et la catégorie de l'adversaire sur une grille.

## Plan de développement
1. Duel jouable à deux sur le même écran, une catégorie. **(fait)**
2. Plusieurs catégories et validation de réponses robuste. **(fait en partie : 3 catégories, tolérance aux accents, articles et petites fautes via distance de Levenshtein)**
3. Grille de cases et conquête de territoires. **(fait, novembre 2026)**
4. Mode solo contre l'ordinateur ou mode défi.
5. Multijoueur en ligne : Node.js + WebSocket (Socket.IO), le serveur arbitre les chronos et les réponses.
6. Finitions : sons, animations, mobile, éventuellement réponse vocale (Web Speech API). **(intro animée faite, novembre 2026)**

## Mode arbitre (ajouté en novembre 2026)
- Besoin : réponses données à l'oral, un arbitre valide avec des boutons (« Bonne réponse » ou « Passé », −3 s), sur une page à part qui communique avec le jeu.
- Réalisation : même fichier, la vue arbitre s'ouvre en ajoutant `#arbitre` à l'adresse de la page. Le jeu affiche un code à 4 caractères (choix « À l'oral, validées par un arbitre » au départ), l'arbitre le saisit, voit l'image, la réponse attendue et les chronos, puis valide. Le duel démarre quand l'arbitre est connecté.
- Transport : capacité `room` d'Artifact (appareils différents, comptes claude.ai uniquement) et `BroadcastChannel` (deux onglets du même navigateur). Messages : `st` (état du jeu), `act` (décision de l'arbitre), `hi` (présence de l'arbitre).
- Hors claude.ai, la liaison passe par PeerJS (voir « Hébergement et liaison » plus bas). Pour un vrai multijoueur en ligne avec serveur de référence pour les chronos, il faudra un serveur (étape 5 du plan).

## Décisions prises
- Premier prototype : duel à deux joueurs sur le même écran.
- Images du prototype : emojis (les images externes ne se chargent pas dans une page publiée). À remplacer plus tard par des visuels libres de droits (Wikimedia Commons) ou originaux. Les logos et marques posent des questions de droits.
- Contenu : une entrée par catégorie dans `categories.js`, avec une ligne `[emoji, réponses acceptées séparées par |, niveau]` par image.

## État du prototype
Style mis à jour (novembre 2026) pour correspondre à l'ambiance du plateau.
Fichiers : `index.html` (le jeu : HTML, CSS, JS) et `categories.js` (les catégories), sans autre dépendance qu'une police Google Fonts. Intro animée dans `intro.js`, `intro.css` et `assets/intro/` (voir « Intro animée »).
- Écran de départ : noms des joueurs, catégorie, durée.
- Duel : chronos, carte d'image, champ de réponse (ou arbitre), bouton « Passer (−3 s) », écran de fin.
- Validation : minuscules, accents retirés, articles retirés, tolérance de 1 faute (mots de 5 lettres ou plus) ou 2 fautes (9 lettres ou plus).

## Direction visuelle (référence : photo du plateau de l'émission)
- Ambiance : plateau de télévision, sol bleu électrique quadrillé de lignes blanches, ciel noir étoilé, projecteurs, grand écran lumineux bleu, animateur en veste blanche.
- Traduit dans le prototype : fond noir étoilé avec halo de lumière, sol bleu en perspective et grille blanche, panneaux sombres translucides aux angles peu arrondis, carte d'image encadrée comme un écran lumineux, joueur actif entouré d'un halo (ambre pour le joueur 1, cyan pour le joueur 2). Thème sombre uniquement, pour garder l'ambiance plateau.
- On reprend l'ambiance, pas l'identité : pas de logo, pas de police ni de nom de l'émission. Le visuel de référence sert uniquement de moodboard et n'est pas intégré au jeu.

## Vue arbitre (novembre 2026)
- Mode « Réponses : à l'oral, validées par un arbitre » : les joueurs répondent de vive voix, l'arbitre juge depuis sa propre page.
- La vue arbitre est dans le même fichier que le jeu (`index.html`), accessible par le bouton « Je suis l'arbitre » de l'écran de départ (ou par `#arbitre` dans l'adresse).
- Appairage : l'écran du duel affiche un code à 4 caractères ; l'arbitre le saisit sur sa page. Le duel ne démarre que sur clic du bouton « Démarrer le duel », activé une fois l'arbitre connecté.
- L'arbitre voit les deux chronos, l'image en cours et la réponse attendue avec ses variantes. Deux boutons : « Bonne réponse » (passe la main) et « Passé (−3 s) » (révèle la réponse).
- Communication : capacité `room` des artefacts claude.ai (messages `st`, `act`, `hi` dans une salle nommée d'après le code), avec `BroadcastChannel` en secours entre deux onglets du même navigateur. Chaque verdict porte l'image concernée pour ignorer les doubles clics ou les retards.
- Limites connues : pas de bouton « mauvaise réponse » ni de pause ; la communication via PeerJS n'a pas encore été testée en conditions réelles (voir « Hébergement et liaison »).

## Niveaux de difficulté et thèmes (novembre 2026)
- Chaque image porte un niveau de 1 à 3 : `['🐘','éléphant',1]`. Le niveau monte avec le nombre total de bonnes réponses du duel (+1 tous les 4), et le niveau en cours est affiché aux joueurs et à l'arbitre. Un niveau épuisé est recyclé plutôt que de redescendre.
- Thèmes d'origine : animaux, fruits et légumes, transports, drapeaux, films en rébus d'emojis, jeux vidéo (12 autres ajoutés avec la grille). Les rébus n'utilisent que des titres et des emojis génériques (pas de personnages ni de logos protégés).
- Limite : les drapeaux en emoji ne s'affichent pas sous Windows (les lettres du pays apparaissent à la place).
- Idées non faites : image floue qui se précise avec bonus de vitesse, pénalité de « passer » croissante, vraies images (Wikimedia Commons ou originales), thèmes monuments et plats du monde.

## Hébergement et liaison (novembre 2026)
- Dépôt : https://github.com/thomeced/sur-le-carreau (branche `main`, `index.html` à la racine), publié avec GitHub Pages. La même page est aussi publiée comme artefact sur claude.ai pour tester les évolutions.
- `link()` essaie trois chemins dans l'ordre : capacité `room` de claude.ai, puis PeerJS (script `peerjs@1.5.4` chargé à la demande depuis jsDelivr, service de mise en relation public gratuit), puis `BroadcastChannel`. Les messages (`st`, `act`, `hi`) sont les mêmes sur les trois.
- PeerJS : le jeu crée un pair d'identifiant `slc-<code>` ; si le code est déjà pris, un autre est tiré (jusqu'à 8 essais). L'arbitre s'y connecte et réessaie toutes les 2 s tant que ce n'est pas fait. Connexion directe entre appareils, sans serveur à maintenir.
- Limites : le service public est sans garantie de disponibilité ; la connexion directe peut échouer sur certains réseaux mobiles (pas de relais TURN). Les codes à 4 caractères sont devinables : acceptable pour un jeu de salon, à renforcer pour un usage public.
- Test : la logique de liaison a été vérifiée avec un faux PeerJS dans un navigateur automatisé (2 pages, code déjà pris, démarrage, verdict « bonne réponse », verdict « passé », repli sans liaison). Elle n'a pas encore été essayée avec le vrai service PeerJS sur deux appareils.

## Compte à rebours, code d'arbitre conservé, catégories externes (novembre 2026)
- Compte à rebours 3-2-1 avant chaque duel (mode arbitre). Le chrono et les réponses ne démarrent qu'après ; l'arbitre voit aussi le décompte (`count` dans l'état `st`). Pas de son pour l'instant.
- Le code d'arbitre est conservé d'une partie à l'autre (`getLink()` ouvre la liaison une seule fois, `resetLink()` la ferme). L'arbitre n'a pas à recharger sa page : il voit « Duel terminé · en attente du prochain duel », puis le duel suivant. Bouton « Nouveau code » sur l'écran d'attente. Le bouton Démarrer est activé tout de suite si l'arbitre a été vu dans les 7 dernières secondes.
- Les catégories sont dans `categories.js` (`const CATEGORIES = {…}`, une ligne `["emoji", "réponse|autre", niveau]` par image), chargé par `<script src="categories.js">` avant le script du jeu (fonctionne en ouvrant le fichier directement, contrairement à un `fetch` de JSON). Le jeu valide les données au chargement : lignes, doublons et catégories invalides sont ignorés avec un avertissement en console ; si le fichier manque, un message s'affiche et le lancement est désactivé.
- Artefact claude.ai : page unique, `categories.js` est inséré dans le HTML au moment de la publication (la balise `<script src="categories.js"></script>` est remplacée par son contenu). Le fichier du projet `sur-le-carreau.html` est cette version autonome ; la référence reste le dépôt.
- Prochaine étape pour les catégories : un éditeur (ajout d'images dans la page, export du `categories.js`).

## Grille de territoires (novembre 2026)
- Choix « Mode de jeu : grille » au départ ; taille 2×2, 3×3 ou 4×4 (désactivée si moins de catégories que de cases) ; un joueur par case, noms saisis (par défaut « Joueur n »), conservés quand on change la taille.
- 18 catégories (441 images) pour que chaque case ait une catégorie distincte (tirage aléatoire).
- Règles : on attaque un joueur voisin (n'importe quelle case de son territoire) et le duel se joue dans sa **catégorie d'origine** (celle de sa case de départ ; les catégories des cases conquises disparaissent) ; le perdant est éliminé, le gagnant prend toutes ses cases et choisit ensuite un voisin orthogonal à défier, ou **retourne sur le sol** (voir « Plateau de jeu en SVG ») ; dernier joueur en lice = vainqueur. Le premier attaquant est tiré au sort.
- Écran de grille : plateau SVG (voir « Plateau de jeu en SVG »), violet = joueur en cours, bleu clair = adversaires possibles, panneau « X défie Y en <catégorie> », boutons « Lancer le duel » / « Changer d'adversaire ». Après un duel : « Retour à la grille ». Possible de revenir à la grille avant le départ du duel (`#wback`).
- Mode arbitre dans la grille : le même code est réutilisé d'un duel à l'autre ; l'arbitre voit « Catégorie : X » et « Duel terminé · en attente du prochain duel ». Il ne choisit pas la case : cela se fait sur l'écran du jeu.
- Tests (navigateur automatisé) : tailles 2/3/4, voisinage, partie 2×2 jusqu'au vainqueur, grille avec arbitre simulé. Pas encore essayé avec deux vrais appareils ni le vrai PeerJS.
- Limites : pas de sauvegarde ni de reprise d'une grille ; pas de mode équipes ; 4-voisinage uniquement.

## Prochaines étapes suggérées
- Extras arbitre : bouton « mauvaise réponse », pause, annulation (mis de côté pour l'instant) ; vraies images ; image floue qui se précise ; mode solo.
- Éditeur de catégories : premier jet fait (mots à trous, photos) ; suites possibles listées dans sa section.
- Intro : remplacer les candidats par des silhouettes ou des personnages inventés avant une publication publique (voir « Intro animée »).

## Réglages de départ simplifiés (novembre 2026)
- Le mode « au clavier » est supprimé de l'écran de départ : les réponses se donnent toujours à l'oral, validées par un arbitre (le code interne du mode clavier reste dans `index.html`, inutilisé, et sert seulement aux tests automatisés).
- Temps par joueur : 40 ou 45 secondes (45 par défaut).
- Mode par défaut : grille de territoires ; taille par défaut 4×4 (3×3 puis 2×2 si pas assez de catégories).
- Le texte sous le titre (`#lead`) change selon le mode de jeu.

## Intro animée (faite, novembre 2026)
Réalisée dans une conversation séparée du même projet, sans toucher à la logique du jeu.
- **Scène** : plateau vu par la caméra, composition reprise de la photo de référence. Décor au fond, animateur devant l'écran, et une file de candidats de chaque côté, en grand et resserrés vers le centre pour créer un effet « tunnel » vers l'animateur. Sol bleu quadrillé (CSS, comme dans le jeu), ciel étoilé.
- **Déroulé (10 s, demandé par Ced)** : fondu d'ouverture, puis la caméra avance vers l'animateur de 1 s à 7,5 s environ. Chaque calque grossit à sa propre vitesse (décor ×1,45, sol ×1,7, animateur ×2,3, candidats ×3 avec sortie par les côtés vers 6,8 s), ce qui crée la profondeur. Le titre « Sur le carreau » apparaît en bas vers 7-8 s et reste affiché jusqu'au fondu vers l'écran de départ.
- **Placement des candidats** (`intro.css`) : `.slci-cl` à gauche (left −1 %, largeur 43 %), `.slci-cr` à droite (left 58 %, largeur 49 %), haut à 23 % de la scène ; l'animateur reste visible entre les deux groupes.
- **Calques** : image fournie par Ced (PNG avec un damier dessiné, pas de vraie transparence). Le damier a été retiré d'après sa couleur, puis l'image a été découpée en 4 calques : `decor.webp`, `host.webp`, `cand-left.webp`, `cand-right.webp` (les candidats en deux groupes). 184 Ko au total.
- **Logo** : le logo de l'émission sur l'écran du décor a été remplacé par un mur de dalles bleues neutre ; le texte « Sur le carreau » y est affiché en HTML.
- **Fichiers** : `intro.js`, `intro.css` (classes préfixées `.slci`), `assets/intro/*.webp` et `assets/intro/generique.mp3`, à la racine du dépôt. Installation : une seule ligne dans le `<head>` de `index.html`, après la feuille de style, sans `defer` : `<script src="intro.js"></script>`. Le script charge lui-même `intro.css` et les images, et masque le jeu (`main`) pendant l'intro. Durée réglée à deux endroits : `--slci-dur` dans `intro.css` et `DUR` dans `intro.js`.
- **Comportement** : bouton « Passer l'intro » et touche Échap ; pas d'intro sur la vue arbitre (`#arbitre`) ; intro sautée si une image ne charge pas (délai max. 6 s) ; mode « animations réduites » : fondu court sans zoom (2,4 s). Événement `slc:intro-end` sur `document` à la fin.
- **Version autonome** (artefact claude.ai, aperçu) : définir `window.SLC_INTRO_ASSETS = {decor, host, candLeft, candRight, music}` (adresses data: en base64) et `window.SLC_INTRO_CSS_INLINE = true` avant le script, CSS inséré dans une balise style. Le texte d'`intro.js` ne doit pas contenir de balise de fermeture de script (sinon il casse une fois inséré dans la page).
- **Tests** : captures dans un navigateur automatisé, sur ordinateur (1440×900) et sur mobile (390×844), sans erreur JavaScript. Sur mobile (portrait), l'image est recadrée au centre : on voit surtout l'animateur, les candidats sortent vite du cadre.
- **Son (générique)** : `assets/intro/generique.mp3` (10 s, 157 Ko), musique originale générée en code par `tools/generique-intro.py` (Python, numpy/scipy ; relancer puis convertir en MP3 avec ffmpeg pour la modifier). Style jeu télé électro à 120 bpm : nappe d'ouverture (0-1 s), basse et arpège pulsés avec filtre qui s'ouvre pendant le zoom (accords La mineur, Fa, Sol, 1-7 s), roulement de caisse claire qui accélère et montée de bruit (5-7 s), impact au moment où le titre apparaît (7 s : grosse caisse, chute de sub, cymbale, accord de La majeur), petit motif final puis fondu jusqu'à 10 s. Pas de reprise de la musique de l'émission (protégée).
- **Bouton son** : « 🔇 Son / 🔊 Son » à côté de « Passer l'intro ». Coupé par défaut, car les navigateurs bloquent le son sans geste de l'utilisateur. Activé en cours d'intro, la musique reprend au bon moment (calée sur le temps écoulé). Le choix est retenu (`localStorage`, clé `slc-intro-son`) et réessayé à la visite suivante ; si le navigateur refuse, le bouton repasse sur « coupé ». Fondu de sortie du son à la fin ou quand on passe l'intro.
- **Choix par défaut, à revoir si besoin** : intro à chaque ouverture de la page (pas de mémoire du navigateur).
- **Point d'attention** : le calque des candidats reproduit des candidats reconnaissables de l'émission. À remplacer par des silhouettes ou des personnages inventés avant une publication publique sur GitHub Pages.

## Écran de lancement : mode funky / mode sérieux (novembre 2026)
- Au chargement de la page (hors vue arbitre), un écran propose deux boutons : **Mode funky** (générique animé + son activé : le clic est le geste qui autorise le son) et **Mode sérieux** (pas d'intro, fond noir uni sans étoiles ni sol bleu, sans lueur sur le titre). Le dernier choix est retenu (`localStorage`, clé `slc-mode`) et pré-sélectionné, mais l'écran revient à chaque ouverture.
- Liens directs, pour sauter l'écran : `?mode=serieux` (idéal en favori au bureau) et `?mode=funky` (le son suit alors le dernier choix, car il faut un geste pour l'activer).
- Mise en œuvre : tout dans `intro.js` et `intro.css` (écran `.slcl`, classe `slc-serieux` sur `<html>`) ; `index.html` n'a pas changé. Pas d'écran de lancement ni d'intro sur `#arbitre`.
- Limite : le mode sérieux ne s'applique pas à la page arbitre (autre appareil, autre navigateur). Les tests automatisés ouvrent le jeu avec `?mode=serieux`.
- Version autonome (aperçu claude.ai) : pas encore reconstruite avec l'intro ni l'écran de lancement.

## Sons du jeu et chrono rouge (novembre 2026)
- `sons.js` (chargé après `intro.js`) : sons synthétisés avec la Web Audio API, sans fichier audio ni droits à gérer. Cinq sons : `beep` (bip de chaque chiffre du 3-2-1), `go` (départ), `good` (bonne réponse), `pass` (passé), `end` (fin de temps). Appelés depuis `index.html` par la fonction `snd(nom)` (dans `launch`, `begin`, `good`, `skip`, `finish`). Les sons sont joués sur l'écran du jeu, pas sur la page arbitre.
- Réglage : bouton 🔊/🔇 en haut à droite (absent de la vue arbitre), retenu dans `localStorage` (clé `slc-sons`). Le choix du mode au lancement le fixe : funky = sons actifs, sérieux = sons coupés ; avec `?mode=serieux` sans choix enregistré, les sons sont coupés aussi.
- Chrono : le nombre du joueur passe en rouge quand il lui reste 5 secondes ou moins (avant : moins de 10 s), sur l'écran du jeu et sur la page arbitre.
- **Tic-tac des 5 dernières secondes** (son `urgent` dans `sons.js`, déclenché par `tick()` dans `index.html`) : un son à chaque seconde franchie à 5, 4, 3, 2 et 1 s du joueur qui a la main, en même temps que le chiffre affiché. Tic et tac alternés, de plus en plus aigus et forts, avec un petit bip en plus à 1 s ; à 0, c'est le son `end`. Une passe (−3 s) qui fait sauter des secondes ne joue pas de rafale : le tic-tac reprend à la seconde suivante. Il s'arrête pendant le tour de l'adversaire et reprend quand la main revient. Joué sur l'écran du jeu seulement, et coupé avec les autres sons (bouton 🔊/🔇, mode sérieux).
- Idées non faites : son de victoire de partie (le son de capture est fait, voir « Plateau de jeu en SVG »).

## Chantiers à venir (briefs, novembre 2026)
Chaque chantier est prévu dans sa propre conversation du projet, sur sa propre branche, avec une PR.
### Éditeur de catégories (premier jet fait : voir « Éditeur de catégories : mots à trous et photos »)
- Besoin (Ced) : ajouter facilement des catégories et des images sans toucher au code, y compris par sa fille. Les catégories sont aujourd'hui dans `categories.js` (`const CATEGORIES={clé:{label,items:[[emoji,"réponse|variante",niveau 1-3],…]}}`, validé au chargement par `index.html`).
- Piste : page d'édition (par exemple `editeur.html` ou une vue de l'application) pour créer et modifier catégories et images, avec export du `categories.js` à copier dans le dépôt, ou enregistrement local (`localStorage`) fusionné avec `categories.js`. À trancher avec Ced selon qui doit pouvoir éditer et où.
- **Vision à terme** : d'autres types de jeux, par exemple **basés sur des propositions textuelles** (et non des images emoji). Le format des données devra donc distinguer le type d'élément (image, texte, etc.) sans casser l'existant : prévoir un champ de type, ou une structure extensible, et ne pas lier l'éditeur au seul format `[emoji, réponse, niveau]`.

## Plateau de jeu en SVG (fait, novembre 2026)
- La grille de boutons est remplacée par un plateau SVG (`#gboard`), dessiné à la largeur réelle de l'écran (texte en pixels, donc lisible sur mobile) et redessiné si la largeur change ou quand la police est chargée.
- **Formes** (précisé par Ced) : le quadrillage de base reste droit, une case carrée par joueur. Les formes irrégulières, façon pièces de Tetris, naissent des captures : les cases d'un même joueur sont fusionnées visuellement. Voisinage inchangé (`gadj`, `gtargets`, règles).
- **Territoires** : les cases d'un même joueur sont séparées par un trait blanc très léger ; frontières entre joueurs et bord du plateau en trait blanc franc (toutes les bordures sont blanches). Seule la **case d'origine** d'un joueur en lice porte une étiquette : son nom (un peu plus grand quand le territoire grandit) et sa catégorie d'origine. Les cases conquises n'ont plus de libellé (retour de Ced : un joueur ne peut être attaqué que sur sa catégorie d'origine). Noms longs : police réduite jusqu'à 11 px, puis « … » ; catégorie sur 2 lignes au plus.
- **Couleurs** (`GC`, `gfill`, retour de Ced) : un bleu unique `#1B3DB0` pour toutes les cases ; violet `#7A3FD8` pour le territoire du joueur en cours ; bleu clair `#3D78EA` pour les territoires des adversaires possibles ; bleu plus clair `#6A9CFF` pour l'adversaire choisi. Contour blanc lumineux autour du joueur en cours et de l'adversaire choisi.
- **Sélection** : on choisit un joueur (`G.sel` = numéro du joueur) en touchant n'importe quelle case de son territoire ; `gfoes()` donne les adversaires possibles, `gtargets()` leurs cases.
- **Retourner sur le sol** (`gdraw`) : bouton sur l'écran de grille. Le joueur en cours rend la main et un autre candidat est tiré au sort, en priorité parmi ceux qui n'ont pas encore joué (`G.played` : attaquants et défenseurs des duels passés) ; à défaut, parmi tous les joueurs en lice. Pendant 6 s, les territoires des candidats tirables s'allument au hasard en bleus clairs (un ou deux à la fois, de plus en plus lentement), avec un tic-tac rythmé (`tick`/`tock`). Puis le candidat tiré clignote en bleu très clair, contour blanc, pendant 2 s, avec un coup de batterie (grosse caisse, caisse claire, cymbale et accord tenu qui s'éteint : son `impact`). Il devient le joueur en cours. Avec « animations réduites » : pas de clignotement, seulement la mise en avant.
- **Capture** (`gcapture`, `gblob`) : une vague violette (couleur du joueur en cours, c'est-à-dire le gagnant) part du bord où s'est joué le duel (entre la case défendue et la case voisine de l'attaquant) et recouvre les cases prises (0,95 à 1,9 s selon leur nombre, départ et arrivée en douceur). C'est là qu'est l'irrégularité : le front de la vague est organique (rayon modulé par plusieurs ondulations qui bougent pendant l'avancée), avec un halo bleu clair et un liseré blanc, découpé aux cases capturées. Puis les frontières intérieures s'effacent en fondu. Son `capture` ajouté dans `sons.js`.
- **Accessibilité** : cases attaquables atteignables au clavier (Tab, puis Entrée ou Espace), avec contour de focus ; chaque case a une étiquette (« joueur, catégorie d'origine, adversaire possible ») ; avec « animations réduites », pas de vague ni de clignotement, simple fondu.
- **Tests** (navigateur automatisé, ordinateur 1440×900 et mobile 390×844, noms longs) : 4×4, 3×3 jusqu'au vainqueur, 2×2 ; cibles du dessin = `gtargets()`, frontières dessinées = paires de voisins de propriétaires différents, sélection au clavier, étiquettes = joueurs en lice, tirage « Retourner sur le sol » (candidat tiré parmi ceux qui n'ont pas joué), aucune erreur JavaScript.

## Éditeur de catégories : mots à trous et photos (novembre 2026)
- Besoin (Ced) : que sa fille puisse créer des catégories elle-même, sans toucher au code, avec d'autres jeux que les emojis. Retenus : **mot à trous** et **photos**. Demande associée : la page arbitre doit afficher le type de jeu de la catégorie pour le présenter aux candidats.
- **Éditeur** (`editeur.html`, bouton « ✏️ Créer mes catégories » sur l'écran de départ) : écran volontairement minimal. Accueil « Mes catégories » (cartes avec nombre d'éléments et « Prête à jouer » / « Encore N »), « Nouvelle catégorie » (nom + choix du jeu en deux grosses cartes), puis ajout un par un. Mots : un champ, Entrée, plusieurs mots possibles séparés par des virgules, aperçu des tuiles, doublons et mots d'une lettre refusés avec un message. Photos : bouton « Prendre ou choisir des photos » (appareil photo sur mobile, plusieurs à la fois), puis « Qu'est-ce que c'est ? » photo par photo (ou « Passer cette photo »), réponse modifiable ensuite sous la vignette. Suppression d'un élément (✕) ou de la catégorie (confirmation dans la page, sans boîte de dialogue). Pas de niveaux ni de variantes à saisir : niveau automatique, et l'arbitre valide à l'oral.
- **Seuils** : une catégorie apparaît dans le jeu dès 5 éléments (`MIN` dans `perso.js`) ; barre de progression jusqu'à 20 (conseillé).
- **Enregistrement** : dans le navigateur de l'appareil, catégories dans `localStorage` (clé `slc-perso`), photos dans IndexedDB (base `slc-perso`, réduites à 900 px en JPEG, plus une vignette de 200 px). « Espace parents » : sauvegarde en fichier JSON (photos incluses) et restauration sur un autre appareil. Demande de stockage persistant au navigateur. Les catégories perso ne vont pas dans le dépôt.
- **Jeu** (`index.html`) : `perso.js` est chargé après `categories.js` ; les catégories perso sont ajoutées à `DATA` au chargement (mention « (perso) » et type dans la liste). Elles entrent aussi dans le tirage des cases de la grille. Chaque catégorie a un `type` : `emoji` (défaut), `trous`, `photo` ; les éléments sont ramenés à `[clé unique, "réponse|variante", niveau, {img, thumb}]` (`normItem`). Les mêmes types sont acceptés dans `categories.js` (voir l'en-tête du fichier).
- **Mot à trous** : lettres cachées au hasard à chaque tirage, environ 1/3 au niveau 1 (jamais la première lettre), 1/2 au niveau 2, 2/3 au niveau 3 ; au moins une lettre cachée et une visible ; affichage en tuiles (trou = tuile en pointillés jaunes), taille adaptée à la largeur. Niveau automatique d'après la longueur (5 lettres ou moins : 1, 6 à 8 : 2, au-delà : 3).
- **Arbitre** : l'état `st` contient `type`, `tnom`, `consigne` et `disp` (le mot masqué, identique à celui des joueurs). La page arbitre affiche un encadré « Type de jeu : … » et « À annoncer : « consigne » », dès l'attente du duel. Photos : la vignette (200 px) n'est envoyée qu'au changement d'image, à la connexion de l'arbitre, et de temps en temps par sécurité.
- **Retour au jeu** depuis l'éditeur : pas d'écran de lancement ni d'intro (`sessionStorage` `slc-retour`, géré dans `intro.js`), dernier mode conservé.
- **Tests** (navigateur automatisé, ordinateur 1440×900 et mobile 390×844) : création des deux types, doublons, suppression, file de 6 photos avec une passée, retour au jeu, duel arbitré dans chaque type (carte identique jeu / arbitre, vignette mise à jour, bonne réponse, passe), grille à 20 catégories, sauvegarde puis restauration dans un navigateur vierge ; aucune erreur JavaScript. Pas encore essayé sur un vrai téléphone ni avec PeerJS entre deux appareils (photos).
- **Limites** : catégories perso propres à un appareil et un navigateur (effacer les données du site les supprime : d'où la sauvegarde) ; pas de modification des catégories d'origine ; photos d'enfants ou de la maison : à garder pour un usage privé ; la version autonome `sur-le-carreau.html` du projet ne contient pas encore l'éditeur.
- Idées non faites : niveaux réglables à la main, devinettes et lettres mélangées, faire passer des photos dans le dépôt (`assets/photos/` + `categories.js`).

## Catégories « mot à trous » pour adultes (novembre 2026)
- Demande de Ced : une dizaine de catégories en mot à trous, public adulte, directement dans `categories.js` (type `"trous"`, une chaîne `"réponse|variante"` par mot, niveau automatique).
- 10 catégories, 319 mots : capitales du monde (37), villes de France (30), départements français (33), fleuves, mers, monts (31), personnages historiques (30), mythologie (33), peintres et sculpteurs (30), fromages (30), desserts et pâtisseries (31), anatomie (34). Le jeu compte maintenant 28 catégories.
- Partis pris : pas de marques ni de personnes vivantes ; thèmes impossibles à dessiner en emoji ; variantes pour les noms composés ou à orthographe double (« Jeanne d'Arc|jeanne darc », « Pékin|beijing »).
- Ajustement du masquage (`perso.js`) découvert avec les noms composés : les lettres sont cachées **mot par mot**, chaque mot garde au moins une lettre visible, les mots de 2 lettres ou moins (« de », « d' ») restent entiers, et au niveau 1 la première lettre de chaque mot reste visible. Le niveau automatique se base sur le mot le plus long (« Léonard de Vinci » : niveau 2 et non 3).
- Tests (navigateur automatisé, ordinateur et mobile) : 28 catégories chargées sans avertissement, répartition des niveaux par catégorie, affichage d'un nom long en tuiles sur mobile, grille 4×4.

## Choix des catégories de la grille (novembre 2026)
- Demande de Ced : voir et modifier les catégories de la partie sur l'écran de départ, avant de lancer la grille.
- **Zone « Catégories de la partie »** (mode grille, sous la taille) : à l'ouverture, autant de catégories que de cases sont tirées au hasard (tirage pur, toutes catégories confondues, perso comprises). Elles s'affichent en étiquettes rangées par type de jeu (Images, Mot à trous, Photos), avec leur nombre d'éléments et un ✕ pour les retirer. Compteur « n / N catégories » : vert si le compte est bon, ambre s'il en manque, rouge s'il y en a trop.
- **Ajouter** : liste « Ajouter une catégorie » des catégories non choisies, en sections repliables par type, un bouton « + » par catégorie ; grisés quand la grille est complète (message « La grille est complète : retirez une catégorie pour en ajouter une autre »).
- **Boutons** : « 🎲 Nouveau tirage » (tout refaire au hasard), « Compléter au hasard » (s'il en manque), « Retirer au hasard » (s'il y en a trop).
- **Erreurs bloquantes** : tant que le compte n'est pas exact, « Commencer la partie » est désactivé, avec le message sous la zone (« Il manque 2 catégories pour une grille 4×4… », « 7 catégories de trop pour une grille 3×3… ») et un rappel au-dessus du bouton.
- **Avertissements non bloquants** (étiquette encadrée en ambre, ⚠, et liste sous les étiquettes) : catégorie de moins de 15 éléments (`PFEW`), des éléments risquant de revenir pendant le duel ; catégorie à drapeaux sous Windows (affichés en lettres).
- **Taille de grille** : agrandie, la sélection est complétée au hasard (« 7 catégories ajoutées au hasard pour la grille 4×4 ») ; réduite, rien n'est retiré sans l'accord du joueur (erreur + « Retirer au hasard »). Le choix de taille est conservé quand les catégories perso finissent de charger.
- **Catégories perso** : chargées un peu après la page ; si le joueur n'a pas encore touché à la sélection, le tirage est refait pour les inclure, sinon elles rejoignent seulement la liste d'ajout.
- La sélection est gardée en changeant de mode ou de taille et après une partie ; nouveau tirage à chaque ouverture de la page (pas de mémoire entre visites). Le placement sur le plateau reste aléatoire parmi les catégories choisies.
- Duel à deux : la liste des catégories est rangée par type (`optgroup`).
- Code : `PICK` (clés choisies), `pdraw`, `pfill`, `ptrim`, `pickSync`, `pickRender` dans `index.html` ; `startGrid` utilise `PICK`.
- Accessibilité : compteur et messages annoncés (`aria-live`), boutons ✕ et « + » étiquetés, focus replacé après un ajout ou un retrait.
- Tests (navigateur automatisé, 1440×900 et 390×844, avec une catégorie perso de 7 mots) : tirage initial de 16 catégories distinctes, fréquence de la catégorie perso conforme à un tirage pur, retrait / ajout / blocage / déblocage, ajouts grisés, réduction 3×3 puis « Retirer au hasard », agrandissement 4×4, plateaux 2×2 et 4×4 = catégories choisies, sélection conservée, duel par type, avertissement ; aucune erreur JavaScript.
- Pas fait : réglage des niveaux à la main.

## Case d'or (novembre 2026)
- Demande de Ced : la règle française de la « case d'or » (série de victoires), toujours active, libellé « Case d'or », récompense +5 s.
- **Règle** : 3 duels gagnés d'affilée (en attaque comme en défense) donnent la case d'or. Retourner sur le sol remet la série à 0. Avant un duel, chaque détenteur concerné (attaquant ou défenseur) peut cocher « ☆ Nom utilise sa case d'or (+5 s) » : son chrono démarre à 50 s au lieu de 45. Un seul bonus à la fois ; une 3e victoire en le détenant est sans effet, sauf s'il vient d'être utilisé dans ce duel. Le bonus est consommé à la fin du duel (« Retour à la grille » avant le départ ne le consomme pas) ; il disparaît si son détenteur est éliminé ; il n'est pas attribué au dernier duel de la partie. Pas de case d'or en mode « Duel à deux ».
- **Affichage** : annonce sur l'écran de fin de duel et sur la grille (`#gnote`, annoncée), carillon `gold`, « ★ Case d'or » sous le nom du détenteur sur le plateau (et dans l'étiquette accessible), série en cours dans le panneau, rappel sur l'écran de duel (`#dgold`) et chez l'arbitre (`#agold`).
- Code : `GOLD_STREAK`, `GOLD_SEC`, `goldEarns` ; `G.players[i].streak` et `.gold`, `G.use` (bonus cochés), `G.note` ; `startDuel` accepte `bonus`, `goldUse`, `gold`.
- Tests (navigateur automatisé, 1440×900 et 390×844, grille 3×3) : trois victoires → case d'or, bouton coché / décoché au clavier, chrono à 50 s, bonus consommé, série relancée à 1, retour sur le sol → série à 0 ; aucune erreur JavaScript.
- Ajustements demandés par Ced : le territoire du détenteur est peint en jaune (`GC.gold`, plus clair s'il est l'adversaire choisi) au lieu d'une mention « ★ Case d'or » sous son nom ; le sélecteur de temps de l'écran de départ est supprimé, chrono fixe de 40 s (`DUEL_SEC`), donc 45 s avec la case d'or.
- Écarts possibles avec l'émission, à confirmer par Ced : les victoires en défense comptent ; pas d'échange de catégorie à la place du bonus.

## Type « Indices » (novembre 2026)
- Demande de Ced : un type de catégorie où plusieurs indices sont visibles **dès le début** (pas révélés un à un), pensé pour la culture populaire (un film d'après son intrigue ou ses personnages) et pour les villes ou les pays.
- **Format** (`categories.js`) : `[["indice", …], "réponse|variante", niveau]`, de 2 à 5 indices (`IND_MIN`, `IND_MAX` dans `perso.js`). Sans niveau : 4 indices ou plus = 1, 3 = 2, 2 = 3 (`autoLevelInd`). Les indices gardent l'ordre de l'auteur.
- **Jeu et arbitre** : `normItem` range les indices dans `{clues}` ; `S.disp` = indices séparés par des retours à la ligne, envoyé tel quel à l'arbitre ; `paintCard` affiche la liste avec `SLC_PERSO.renderInd` (classe `#card.ind`, liste `.slcind` : le préfixe `.slci` est pris par l'intro). Consigne : « Trouvez ce qui se cache derrière tous ces indices. »
- **Éditeur** : choix « 🧩 Indices », une réponse et 3 champs d'indice (+ jusqu'à 5), Entrée passe au champ suivant ; refus si moins de 2 indices ou réponse déjà présente. Stockage `{a, c:[…]}`.
- **Contenu** : 3 catégories, Films (27), Villes du monde (25), Pays (27), 3 indices chacune, niveaux 1 à 3 donnés à la main. Pas d'acteurs ni de personnes vivantes dans les indices.
- Tests (navigateur automatisé, 1440×900 et 390×844) : duel Films, indice le plus long, vue arbitre, création d'une catégorie de 5 énigmes dans l'éditeur (messages d'erreur, doublon), catégorie perso présente dans le jeu ; aucune erreur JavaScript.

## Catégories en photos Wikimedia Commons (novembre 2026)
- Demande de Ced : remplacer les catégories emoji par des photos de Wikimedia Commons, 5 niveaux de difficulté, nouvelles catégories Insectes, Personnages historiques (« Portraits historiques »), Drapeaux en images et objets technologiques du quotidien. Option retenue : photos copiées dans le dépôt (pas de liens directs vers Commons).
- Le réseau de Claude (conteneur et VM du Mac) bloque Wikimedia : `tools/photos-commons/photos-commons.py` (Python standard, `curl`, `sips`) est lancé par Ced dans le Terminal de son Mac, dans `~/Documents/The Floor Hess/photos-commons/`. Claude relit les planches de contrôle via le dossier partagé.
- Déroulé : 1re passe 358/375 (17 refus de licence, surtout GFDL seule) ; relecture : ~60 photos à changer (homonymes : communes « Scie », « Pince », « Étau », « Bonnet », « Bourdon », la chanteuse « Clou », la pâtisserie « éclair », le scorpion « Hottentotta » pour la hotte, la lettre Δ pour le delta ; personnes reconnaissables ; marques ; texte qui donne la réponse). 2e passe avec images de secours et 8 propositions Commons par élément ; choix à l'œil, inscrits en `> File:`. Changements de liste : astéroïde → météorite, panais → navet. Résultat : 375/375.
- Jeu : niveaux 1 à 5, +1 toutes les 3 bonnes réponses ; 13 catégories emoji retirées (5 gardées) ; `photos.js` généré par `tools/photos-js.py` (640 px, JPEG 70, PNG pour les drapeaux : 18 Mo) ; `credits.html`.
- Tests (navigateur automatisé, 1440×900 et 390×844) : 33 catégories, les 375 photos chargées, duels Animaux et Drapeaux, montée des niveaux 1 → 5 et repli sur le niveau le plus proche, page de crédits ; aucune erreur JavaScript.

## Connexion de l'arbitre en amont (novembre 2026)
- Demande de Ced : sortir la connexion par code des parties, la faire en amont, sans changer les duels.
- Avant : le panneau d'attente de chaque duel affichait le code, l'état de la liaison et « Nouveau code » ; « Je suis l'arbitre » était sur l'écran de départ.
- Après : « Je suis l'arbitre » sur l'écran de lancement ; écran « Connecter l'arbitre » (`#pair`) après l'intro, au premier lancement dans l'onglet, avec QR code (`qrcode.js`, lien `#arbitre=CODE` qui remplit et envoie le code) ; code gardé dans l'onglet (`slc-code`) pour se reconnecter seul après un rechargement ; pendant les parties, un badge d'état et un panneau d'attente sans code. Pas de mode sans arbitre ajouté, pas de code plus long (piste).
- QR code vérifié en le décodant (OpenCV) depuis une capture d'écran. Tests (navigateur automatisé, deux onglets reliés par `BroadcastChannel`, 1440×900 et 390×844) : lancement, connexion par le lien du QR code, duel sans code affiché, départ de l'arbitre (badge, bouton bloqué, « Connecter l'arbitre »), rechargement (même code, écran non rouvert), bouton arbitre du lancement ; aucune erreur JavaScript.

## Régie sur le téléphone (novembre 2026)
- Demande de Ced : déplacer la configuration et la connexion sur la page arbitre. Décisions : choix en grille sur l'écran du jeu (chantier plus petit) ; catégories perso créées sur l'ordinateur du jeu (liste envoyée au téléphone) ; accès discret à l'ancien écran de départ ; Funky ou Sérieux choisi sur l'écran du jeu (le clic débloque le son).
- Écran du jeu : accueil au QR code dès l'ouverture (remplace l'écran de lancement en premier et l'ouverture automatique de « Connecter l'arbitre »), puis Funky ou Sérieux à la connexion du téléphone, puis « Partie en préparation ». `intro.js` ne se lance plus seul : `SLC_INTRO.start()`.
- Téléphone (« Régie ») : connexion, configuration (même formulaire que l'écran de départ), arbitrage, « Démarrer le duel », « Nouvelle partie », « Arrêter la partie ». Nouveaux messages `gs`, `cfg`, `cfgr`, `cmd`.
- Corrigés au passage : bouton son affiché sur la régie ouverte par le QR code (`#arbitre=CODE`) ; identifiant `ptitle` en double (catégories et connexion) ; image de la régie alignée à gauche.
- Tests (navigateur automatisé, deux onglets reliés par `BroadcastChannel`, 1440×900 et 390×844) : accueil, connexion par le lien du QR code, Sérieux et Funky (intro puis préparation), grille 2×2 lancée du téléphone, duel démarré et arbitré du téléphone, « Arrêter la partie », duel à deux jusqu'à la fin et « Nouvelle partie », rechargement du téléphone en fin de partie (reconnexion), rechargement de l'écran et retour de l'éditeur (même code, pas de nouveau choix de lancement), « Configurer sur cet écran » puis « Configurer depuis le téléphone » ; aucune erreur JavaScript.

## Nouveaux types de jeu : lettres mélangées et titres à l'envers (novembre 2026)
- Demande de Ced : ajouter des types de jeu. Choix : lettres mélangées et « titres de livres, films, chansons en version antonyme » ; jeu seulement (pas dans l'éditeur) ; 2 ou 3 catégories toutes faites par type.
- `perso.js` : types `melange` (🔀, `melange`, `autoLevelMel`, affichage en tuiles avec `renderMot`) et `envers` (🙃, `renderEnv`). `index.html` : `normItem`, tirage (`card`) et `paintCard` (écran et régie) ; le choix des catégories les range seuls par type.
- Contenu : Animaux, Pays et Cuisine « en vrac » (25 mots chacune, 5 par niveau) ; Films, Livres et contes, Chansons « à l'envers » (79 titres, niveaux 1 à 5).
- Tests (navigateur automatisé, deux onglets reliés par `BroadcastChannel`, 1440×900 et 390×844) : duels dans les deux types, affichage sur l'écran et la régie, montée jusqu'au niveau 5, groupes dans le choix des catégories ; aucune erreur JavaScript.

## Catégories texte à 40 éléments (novembre 2026)
- Demande de Ced : on faisait vite le tour des catégories. Toutes les catégories qui ne sont ni en photos ni en emojis passent à 40 éléments : 10 en mot à trous (+81 mots), 3 en indices (+41, avec des niveaux 4 et 5), 3 en lettres mélangées (+45) et 3 en titres à l'envers (+41), soit 208 ajouts, sans doublon ni personne vivante.
- Vérifié : 40 éléments chargés par catégorie, aucune ligne rejetée, duels joués jusqu'au bout sans erreur.

## Story 0.1 : tests de fumée et de régie (novembre 2026)
- BMAD, epic E0. Dossier `tests/` : `serveur.js` (serveur local, Chromium, collecte des erreurs), `fumee.js` (grille 2×2 jouée jusqu'au vainqueur), `regie.js` (duel configuré et arbitré depuis la régie), `README.md`. Aucun changement du code du jeu.
- Écarts à la story : chronos accélérés par l'horloge simulée de Playwright (`DUEL_SEC` est une constante) ; régie ouverte aussi dans le test de fumée (sans elle, « Démarrer le duel » est bloqué) ; requêtes externes neutralisées (réseau filtré de Claude, PeerJS).

## Story 0.2 : découpage d'`index.html` (novembre 2026)
- `<style>` → `style.css` ; script principal → 9 fichiers dans `js/`, chacun un morceau contigu de l'ancien script, chargés dans l'ordre d'origine. Aucun renommage ni correction : concaténation identique au code d'origine (vérifiée par script), dépendances au chargement vérifiées par analyse statique (acorn).
- Écart à l'architecture : ordre et contenu des fichiers dictés par l'ordre du code (liaison côté écran dans `accueil.js`, rendu de la grille dans `plateau.js`, `startGrid` dans `choix-categories.js`) ; architecture §3 mise à jour.
- Tests de 0.1 OK ; captures avant/après identiques (hors QR code et animation CSS).

## Story 0.3 : version des fichiers (novembre 2026)
- Version définie dans `<meta name="slc-version">` d'`index.html`, recopiée par `tools/version.py` en `?v=` sur chaque CSS et JS local d'`index.html`, `editeur.html` et `credits.html`, et dans le pied de l'accueil (coin bas droit ; sous les liens sur écran étroit). `intro.css` reprend la version d'`intro.js`. Choix d'une version en dur plutôt que `document.write`.
- `tests/fumee.js` vérifie la version de chaque fichier demandé. Première version : `2026-11-27a`.

## Story 1.1 : cartes « Comment jouer » (novembre 2026)
- BMAD, epic E1. `js/aide.js` (`AIDE_TXT`, pictogrammes SVG, carrousel) dans le panneau de préparation, élargi à 60 % ; 5 cartes en grille, 3 en duel simple ; 6 s avec fondu, 9 s sans en mouvement réduit ; arrêt au lancement. Mode de la régie transmis dans `hi`.
- `tests/aide.js` (1920×1080). Version `2026-11-27b`.

## Story 1.2 : bandeau d'aide du plateau (novembre 2026)
- `#gaide` sous le titre de la grille, bande pleine largeur, une phrase par étape (`AIDE_TXT.bandeau`, `aideTexteGrille`, `aideBandeau`, `aideVictoire`), appelé en fin de `gridRender` et dans `gridAfterDuel`. Victoire en formulation neutre. `html{overflow-x:hidden}`.
- `tests/aide.js` complété (5 phrases). Version `2026-11-27c`.

## Story 1.3 : guide de l'arbitre et bouton « ? » (novembre 2026)
- `#rguide` (surcouche plein écran de la régie, 3 pages de `AIDE_TXT.guide`, « Passer », « Suivant » / « C'est parti », glissement), `guideArbitre(force)` appelé dans `arbJoin` ; `slc-guide-vu` posé à la fermeture ; bouton rond `#rhelp`. « Mauvaise réponse » attendra le QCM (3.2).
- Les tests posent `slc-guide-vu` d'avance (option `guide: true` sinon) ; `tests/regie.js` complété. Version `2026-11-27d`.

## Story 1.4 : consigne à annoncer (novembre 2026)
- Régie : encadré `#atype` en tête (« Annoncez : » + nom du type + consigne, 24 px gras avant le départ ; une ligne pendant le duel), `arbConsigne`. Champ `icone` dans `st`. Consignes de `TYPES` raccourcies pour être dites à voix haute. Fin de l'epic E1.
- `tests/regie.js` complété. Version `2026-11-27e`.

## Premier test réel et story 2.1 (novembre 2026)
- 27/11 : Ced a testé ordinateur + téléphone sur le même wifi : OK (version 2026-11-27e). TV Samsung et réseau mobile restent à faire (`docs/test-reel.md`).
- Story 2.1 : `LITE` (sans `color-mix()` ou `?lite=1`) et classe `lite` ; le seul `color-mix()` (halo `.side.on`, avec `var()`) remplacé par des couleurs précalculées ; `.panel` opaque sans flou ; cadre `?debug=1`. Nouveau `tests/lite.js`. Version `2026-11-27f`.

## Story 2.2 : vague de capture case par case (novembre 2026)
- `js/plateau-lite.js` (`gcaptureLite`), appelée par `gcapture` quand `LITE` : transition CSS de `fill` par case, 90 ms de délai par case de distance au bord du duel, attente par `requestAnimationFrame` ; pas de `clip-path`, de calque ni de flou. `html.lite #gboard *{filter:none}`.
- `tests/lite.js` complété (espion sur `gcaptureLite`). Version `2026-11-27g`. À confirmer sur la TV.

## Story 2.3 : préchargement des photos (novembre 2026)
- `precharger()` (`js/duel.js`), à la fin de `card()` : photo tirée, 3 suivantes de `S.pool[L]`, 2 de `S.pool[L+1]` ; `PRE.vu` vidé par `fill()`, 12 images gardées en mémoire. Nouveau `tests/photos.js`. Version `2026-11-27h`.

## Story 2.4 : nouveaux visuels de l'intro (novembre 2026)
- 6 pistes dessinées proposées (silhouettes, pions, cases-prénoms, mascottes carreaux, néons, personnages dessinés) ; Ced a préféré des visuels photographiques générés par IA, qu'il a fournis (animateur, 12 candidats, plateau, logo). Remarques faites : clichés (2 candidats régénérés), résolution (relevée), ressemblance de l'animateur avec l'ancien (gardé, choix de Ced).
- Calques WebP recomposés (deux groupes de 6), logo en titre de fin en haut, animateur descendu, texte de l'écran retiré. Nouveau `tests/intro.js`. Version `2026-11-27i`.
- Reprise après revue de la démo : scène en perspective (`couloir()`), seule la caméra bouge (3 m) dans un couloir de 12 candidats par deux jusqu'à l'animateur en pied ; logo de fin posé sur celui du plateau ; intro de 15 s ; générique « The Grand Reveal » (fourni par Ced, fondu de 13 à 15 s). Version `2026-11-27l`.

## Story 3.1 : progressivité des niveaux (novembre 2026)
- Le niveau suit le nombre d'éléments joués dans le duel (`S.joues`, bonnes réponses et « Passé ») au lieu des seules bonnes réponses : `niveauPour(n)` et seuils `LVL_CURVE = [3, 6, 10, 14]` (éléments 1 à 3 → 1 … 15 et plus → 5) ; `LVL_STEP` supprimé. Avec l'ancienne règle, 16 éléments alternés ne dépassaient pas le niveau 3.
- `S.n` était déjà le compteur de ticks du chrono : nouveau compteur `S.joues`. Architecture §4.3 corrigée (nom du compteur, décalage d'un cran de la courbe). Nouveau `tests/niveaux.js`. Version `2026-11-27m`.

## Nouveaux types reportés (novembre 2026)
- Décision de Ced (27/11) : QCM, Devinette et Gros plan (stories 3.2 à 3.5) deviennent une évolution future ; E3 se limite à la progressivité. Spec gardée (PRD, UX, architecture, notes du backlog). Objectif de contenu : 42 catégories.

## Story 4.1 : domaines et tirage équilibré (novembre 2026)
- `DOMAINES` et `DOM_CAT` en bas de `categories.js` (39 catégories, `photos.js` compris) ; `domaineDe` (`js/base.js`) ; `ptirer(n, deja)` (`js/choix-categories.js`) : domaine le moins représenté d'abord, utilisé par `pdraw` et `pfill`. Avant, une grille 4×4 tirée au hasard recevait souvent 4 ou 5 catégories de géographie.
- Nouveau `tests/contenu.js` : domaines, éléments ignorés, tirage équilibré, quantités face aux objectifs d'E4 (`--strict`). Constat : mots à trous et emojis sans élément aux niveaux 4 et 5. Version `2026-11-27n`.

## Story 4.2 : mots à trous à 60 éléments (novembre 2026)
- Les 10 catégories mot à trous passent de 40 à 60 éléments (200 nouveaux), 12 par niveau, avec un niveau explicite (avant : calculé d'après la longueur, 1 à 3 seulement, donc la progressivité plafonnait au niveau 3).
- `masque` : taux de lettres cachées pour les niveaux 4 et 5 (70 et 78 % ; avant, ils retombaient au taux du niveau 2). `renderMot` coupe après les traits d'union les mots de plus de 12 caractères (« Alpes-de-Haute-Provence » débordait sur un téléphone). `tests/contenu.js` vérifie le masquage par niveau. Version `2026-11-27o`.

## Story 4.3 : indices, lettres mélangées, titres à l'envers à 60 éléments (novembre 2026)
- 9 catégories passent de 40 à 60 éléments (180 nouveaux), 12 par niveau ; les indices n'avaient que 2 ou 3 éléments aux niveaux 4 et 5 (5 éléments existants changent de niveau pour équilibrer). Aucun changement de code. 19 catégories sur 39 à l'objectif d'E4. Version `2026-11-27p`.

## Story 4.5 : trois nouvelles catégories (novembre 2026)
- Séries et dessins animés (indices, `ind_series`), Sports en vrac (`vrac_sports`), Musique, genres et termes (mot à trous, `musique`) : 60 éléments chacune, 12 par niveau, domaines cinéma, sport et musique. 42 catégories, 22 à l'objectif d'E4. Aucun changement de code. Version `2026-11-27q`.

## Story 4.6 : emojis à 40 éléments (novembre 2026)
- Les 5 catégories emoji passent à 40 rébus, 8 par niveau (84 nouveaux ; avant : 19 à 30, niveaux 1 à 3 seulement). Emojis récents évités pour la TV. 27 catégories sur 42 à l'objectif : il ne reste que les photos. Aucun changement de code. Version `2026-11-27r`.

## Story 4.7 : liste des photos à 40 par catégorie (novembre 2026)
- `tools/photos-commons/liste.txt` : 225 éléments de plus, 3 par niveau et par catégorie, pour 40 par catégorie (8 par niveau). Les 375 lignes existantes ne changent pas. Articles Wikipédia non vérifiables en ligne (Wikimedia bloqué) : la recherche de secours du script et la relecture de Ced en 4.8 y pallient. Aucun changement de code ni de `photos.js`.

## Story 2.6 : mode allégé sur les TV récentes (novembre 2026)
- Test réel du 27-28/11 sur la TV de Ced : la vague débordait encore. `?debug=1` : Tizen 8.0, Samsung Internet 7.0, Chromium 120, `color-mix()` pris en charge, donc mode allégé non déclenché ; le `clip-path` de la vague reste ignoré. Le mode allégé se déclenche maintenant aussi sur le user agent d'une TV (`SLC_TV`) ; `?lite=0` l'empêche. `tests/lite.js` simule le user agent de la TV. Version `2026-11-28a`.

## Story 2.7 : mode allégé, Samsung en mode ordinateur et choix mémorisé (novembre 2026)
- Test du 28/11 avec la version `2026-11-28a` : toujours « mode allégé : non ». La TV s'annonçait cette fois `X11; Linux i686 … SamsungBrowser/7.0 Chrome/120 … Safari` (sans `SMART-TV` ni `Tizen`). `SLC_TV` reconnaît aussi `SamsungBrowser` sans `Mobile` (les téléphones Samsung restent exclus) ; `?lite=1` est mémorisé sur l'appareil (`slc-lite`), `?lite=0` l'efface. Version `2026-11-28b`.

## Choix en grille sur la régie (story 2.8, 28 novembre 2026)
- Test de Ced sur la TV avec `2026-11-28b` : la vague ne déborde plus (mode allégé détecté). Mais l'intro est saccadée et la télécommande pénible (lancement, cases, boutons sous le plateau). Ced : « ça serait bien que la régie puisse sélectionner les duels ».
- La régie propose « Mode funky » ou « Mode sérieux » quand l'écran de lancement est affiché, puis, en grille, les adversaires possibles en grands boutons (nom, icône et catégorie, case d'or), « Retourner sur le sol », la case d'or, « Lancer le duel », « Changer d'adversaire » (aussi avant « Démarrer le duel ») et « Retour à la grille » après chaque duel. Les boutons de l'écran restent utilisables.
- Pas de nouveau sujet de message : `gs` porte l'état de la grille (`gridState`), `cmd` accepte un paramètre (`gridCmd`, `lanceDistant`).
- Nouveau test `tests/regie-grille.js` : une partie 2×2 entière jouée depuis la régie. Version `2026-11-28c`.
- Reste ouvert : l'intro saccadée sur la TV (le mode sérieux l'évite).

## Photos à 40 par catégorie (story 4.8, 28 novembre 2026)
- Ced lance `photos-commons.py` sur son Mac : 595 photos sur 600 du premier coup. Claude relit les 220 nouvelles sur des planches par catégorie et en signale 30 ; avec les 5 échecs, 35 éléments passent par `--candidats` (8 propositions chacun), choisis sur planches, inscrits en `> File:`. Piège principal : l'article Wikipédia homonyme (Fez, Sari, Tablier, Halo, Burin, Kora, Sainte-Sophie au Québec).
- « Corde à sauter » remplacée par « boule de bowling » (aucune photo libre sans personne reconnaissable).
- `tools/photos-js.py` réduit désormais lui-même à 640 px (Pillow) et ne réécrit pas une photo inchangée : 30 Mo pour 600 photos. Version `2026-11-28d`. `contenu.js --strict` : 42/42.

## Refonte visuelle : accueil, préparation, lancement (story 5.1, 28 novembre 2026)
- Maquettes validées par Ced sur une planche Design (https://claude.ai/artifact/SooGA1em5qFjNB8TgRqq22) : accueil (piste B), préparation, plateau en perspective (photo de l'émission en référence), duel en bandeau (autre photo de l'émission), régie. Spec : `docs/ux.md` §5 ; epic E5 dans le backlog.
- Accueil : logo doré agrandi, cadre « grand écran » (QR code, code, état), étapes en pastilles, boutons ; textes de 28 px et plus en 1920×1080, rien à faire défiler. L'état de la liaison n'est plus montré qu'avec `?debug=1`.
- Ced ne voyait pas toujours le choix Funky ou Sérieux : l'écran de lancement n'apparaissait qu'une fois par onglet (`slc-lance`). Remplacé par une bascule « Lancement » toujours visible sur l'accueil et dans la configuration (écran et régie) ; le mode retenu s'applique à la connexion du téléphone. Intro en vraie vidéo (MP4) écartée pour l'instant.
- Nouveau test `tests/accueil.js`. Version `2026-11-28e`.

## Duel en bandeau (story 5.2, 28 novembre 2026)
- D'après une photo de l'émission fournie par Ced : plus de barre en haut, grand écran au centre, bandeau en bas (chronos des deux joueurs, onglet de la catégorie, zone de réponse). Étapes : attente (logo, « A contre B », consigne), compte à rebours (« X commence », grand chiffre blanc), en cours, bonne réponse (zone verte avec la réponse), « Passé » (zone rouge, lettres manquantes révélées sur un mot à trous), fin dans le grand écran (coupe, zone violette).
- Nouveau test `tests/duel.js`. Version `2026-11-28f`.

## Plateau en perspective (story 5.3, 28 novembre 2026)
- D'après une photo de l'émission fournie par Ced : plateau vu depuis les gradins (projection des points de la grille en SVG, pas de 3D en CSS pour la TV Samsung), liseré violet néon, étiquettes plus petites au fond. Colonne d'informations remplacée par un bouton « Détails » (panneau en bas). Barre du haut : logo et phrase de l'étape, dont « X défie Y en « catégorie » ».
- Vague de capture ralentie à 2 à 3 s (Ced la trouvait trop rapide) ; en mode allégé, 260 ms par case.
- Nouveau test `tests/plateau.js`. Version `2026-11-28g`.

## Régie refaite (story 5.4, 28 novembre 2026)
- En-tête avec menu « ⋯ » (« Arrêter la partie » n'est plus à côté des boutons de jeu), configuration compacte (boutons côte à côte, 6 catégories puis « Voir les autres », listes repliées), mini-plateau pour choisir l'adversaire, réponse attendue en 40 px et grands boutons de verdict.
- Nouveau test `tests/regie-ui.js`. Version `2026-11-28h`.

## Son débloqué sur la TV (story 2.9, 28 novembre 2026)
- Constat : depuis l'écran passif (story 2.8), personne ne touche la TV, et un navigateur reste muet tant que la page n'a reçu aucun geste. Une pression suffit pour toute la visite.
- Bandeau « 🔇 Appuyez sur OK pour le son » sur l'écran du jeu (focus, carillon au déblocage), alerte sur la régie, musique de l'intro essayée par défaut et lancée au premier OK (le focus passe sur « Son » pour ne pas passer l'intro).
- Nouveau test `tests/son.js` (Playwright active la page à chaque commande : le test imite la règle du navigateur). Version `2026-11-28n`.

## Nouveaux sons (story 6.1, 28 novembre 2026)
- Banc d'écoute publié (https://claude.ai/artifact/3ayfd3kxBHusSkLGkTQm5c) : chaque moment du jeu en trois pistes (Actuel, Plateau, Néon). Ced a retenu Plateau partout, sauf compte à rebours et bonne réponse en Néon ; pas de son « duel gagné » ; pulsation pendant le duel, plus basse.
- `sons.js` réécrit (gain général, compresseur, réverbération), nouveaux sons `select`, `bonus`, `win`, pulsation `ambiance`. `tests/regie-grille.js` vérifie les sons appelés. Version `2026-11-28o`.

## Aide à l'animation dans la régie (story 1.5, 29 novembre 2026)
- Source : le doc « Sur le carreau : script de l'animateur » (https://claude.ai/artifact/C5Zjx62XHhrBfyXF386mB7), écrit avec Ced le 27/11.
- Encadré « 🎤 À dire » en bas de la régie : 2 répliques selon l'étape (préparation, choix de l'adversaire, case d'or, dernier duel, adversaire choisi, avant le départ avec une phrase par type, fin du duel, tirage, fin de partie), avec les vrais prénoms ; masqué pendant le duel ; « Autre idée », « Masquer » (retenu). Script complet par « Tout le script » et le menu « ⋯ ».
- Nouveau test `tests/animation.js`. `tests/intro.js` échoue parfois, aussi sur `main` (battement du logo mesuré en temps réel). Version `2026-11-29a`.

## Intro « Traversée » (story 5.7, 29 novembre 2026)
- Constat de Ced : l'intro n'était pas synchro avec la musique, alors que le banc d'essai l'était. Cause : dans le jeu, l'image suivait l'horloge du navigateur et la musique démarrait de son côté, en retard. Correctif : l'image suit la musique (attente de 0,6 s au plus au départ ; gros écart : la musique est recalée sur l'image, avec 2 essais au plus si le serveur ne permet pas d'y avancer).
- Coups du générique repérés par analyse du fichier ; nouveau banc d'essai (https://claude.ai/artifact/LgmWW6rNztagcA4no6eygg) : versions Jeu actuel, Recalé, Un par un, Grand coup, puis trois variantes de Recalé ; choix de Ced : « Traversée », ajustée trois fois (animateur allumé à 9 s, caméra qui passe à côté de son visage d'un seul mouvement, décor jamais transparent).
- Animateur en 4 poses (images fournies par Ced, alignées sur les pieds). Décor source semi-transparent presque partout : aplati sur la nuit du plateau ; pénombre par un voile noir.
- `tests/intro.js` refait (il n'est plus instable). Version `2026-11-29b`.

## Type « association » (story 8.1, 8 décembre 2026)
- Epic E8 ouvert (brainstorm du 07/12, choix de Ced) : stories 8.1 à 8.4 recopiées dans `docs/stories/` depuis le plan du projet claude.ai.
- Nouveau type `assoc` (🔗) : un mot affiché, on donne le mot associé. Champ `consigne` facultatif par catégorie, annoncé par l'arbitre à la place de la consigne du type, gardé pendant le duel et repris par l'aide à l'animation. Écran : consigne en haut, mot en grand.
- Nouveau test `tests/association.js` (catégories de test injectées). Version `2026-12-08a`.

## Contenu « association » (story 8.2, 8 décembre 2026)
- 6 catégories `aso_*` (340 éléments) : Le petit de l'animal (40), Les habitants de…, Les contraires, Au féminin, La capitale du pays, Les sigles (60 chacune). Le domaine « Langue et mots » a enfin 3 catégories.
- Clé `capitales` déjà prise (mot à trous « Capitales du monde ») : la nouvelle s'appelle `aso_capitales`, « La capitale du pays ». TGV écarté des sigles (marque).
- Régie : réponse attendue plus petite quand elle est longue. Réplique d'animation sans « Vache ? Veau ! », qui ne collait qu'aux petits des animaux. Feuille de relecture pour Ced : https://claude.ai/artifact/9QCB12X9SDHmZuUoMGqfGy. Version `2026-12-08b`.

## Silhouettes de pays (story 8.3, 8 décembre 2026)
- Natural Earth (Admin 0 Countries 1:50m, domaine public) : le téléchargement direct est bloqué pour Claude, mais un `git sparse-checkout` du dépôt `nvkelso/natural-earth-vector` passe ; rien à lancer sur le Mac de Ced.
- `tools/silhouettes/silhouettes.py` : cadre par pays (États-Unis : 48 États, choix de Ced ; France sans la Guyane ; Chili sans l'île de Pâques…), îlots sous 0,4 % du plus grand morceau retirés, enclaves gardées (Lesotho), projection locale, Douglas-Peucker. 60 pays, 12 par niveau, 80 Ko. Planche de contrôle relue.

## Type « silhouette » (story 8.4, 8 décembre 2026)
- Nouveau type `silhouette` (🗺️) et catégorie « Pays en silhouette » (60 pays) : les éléments sont générés avec les formes dans `silhouettes.js` (`SILHOUETTES_PAYS`), `liste.txt` reste la seule source.
- Écran : SVG doré à liseré clair, jusqu'à 62 % de la hauteur, halo hors mode allégé ; régie : même SVG dans la vignette. Nouveau test `tests/silhouette.js` ; lignes A3.12 et A3.13 ajoutées au test réel. Version `2026-12-08d`. Epic E8 terminé.

## Expressions à compléter (story 10.3, 9 décembre 2026)
- Catégorie `aso_expressions` (association, consigne « Complétez l’expression », domaine `langue`) : 60 expressions, mot manquant toujours à la fin, une seule fin courante (« Avoir un cœur d’… » écartée : « or » marche aussi). 52 catégories.
- Liste des joueurs de la régie : un long libellé de catégorie dans une liste « Catégorie » faisait déborder la grille `.fields` de 0,3 px en 390 px (cause des échecs au hasard de `tests/specialistes.js`) ; corrigé par `minmax(0,1fr)`. L'autre échec au hasard venait du test (une spécialité d'un joueur caché peut rester dans la partie par hasard). Version `2026-12-09e`.

## Panneaux du code de la route (story 10.4, 9 décembre 2026)
- Catégorie photo `pho_panneaux` (domaine `quotidien`) : 40 panneaux français, `File:` imposé dans `liste.txt` (série « France road sign », CC BY-SA). 53 catégories, epic E10 terminé.
- `tools/photos-js.py` : une image à fond transparent (panneau rendu depuis un SVG) est posée sur un fond blanc avec une marge, au lieu d'un fond noir. Téléchargement lancé par Ced, archive reprise par Claude depuis le dossier partagé. Version `2026-12-09f`.

## Intro au lancement de la partie (ajustement, 11 décembre 2026)
- Demande de Ced : l'intro (Funky) ne part plus à la connexion du téléphone mais au lancement de la partie (« Commencer la partie » sur la régie, ou sur l'écran). La connexion mène directement à « Partie en préparation » et aux cartes « Comment jouer ».
- `avecIntro` (`js/accueil.js`) : configuration vérifiée par `applyCfg`, intro jouée, partie démarrée à sa fin (tout de suite en Sérieux ou si l'intro a déjà été vue). Pendant l'intro, étape `launch` (`LANCE`) : la régie affiche « Lancement sur l'écran du jeu… », garde la bascule Funky/Sérieux (Sérieux arrête l'intro et démarre la partie) et « Arrêter la partie » dans son menu (`lanceStop`, `SLC_INTRO.stop()`).
- Intro jouée une fois par onglet (`sessionStorage` `slc-intro-vue`, remplace `slc-retour` de l'éditeur et des crédits). Nouveau test `tests/lancement.js` ; `regie-grille`, `son` et `accueil` adaptés. Version `2026-12-11a`.

## Connexion de la régie plus fiable (story 2.11, 11 décembre 2026)
- Signalé par Ced : il faut « Réessayer » plusieurs fois avant que le téléphone rejoigne l'écran. Causes : aide affichée dès 10 s alors que PeerJS met parfois plus longtemps ; « Réessayer » rechargeait la page (connexion en cours coupée) ; serveur PeerJS lent = bascule définitive en « local » ; code de l'écran changé après un rechargement si le serveur le gardait réservé.
- `link()` réessaie seule, aide à 20 s à la connexion, « Réessayer » relance la liaison sans recharger, ancien code redemandé 3 fois. Nouveau test `tests/liaison.js`. Version `2026-12-11b`.

## Bruitages en fichiers (story 6.2, 12 décembre 2026)
- Ced veut des sons plus jolis ; outil retenu : Earshot (générateur local de bruitages, sans IA ni réseau, sons qui nous appartiennent). Banc d'écoute https://claude.ai/artifact/FnMpKkZGgBPx38p4Yt5DQ9 : son actuel et trois candidats par moment.
- Choix de Ced : compte à rebours, départ, bonne réponse, fin du tirage, case d'or gagnée et utilisée, pulsation (battement de cœur) en fichiers ; le reste garde le son synthétisé.
- `assets/sons/` (8 fichiers, 232 Ko, recette `tools/sons/earshot.sh`) ; `sons.js` télécharge dès l'ouverture, décode au premier geste et garde le son synthétisé en secours. Nouveau test `tests/sons-fichiers.js`. Version `2026-12-12a`.

## Comment reprendre dans un nouveau projet Claude
Reliez le dépôt GitHub (référence du code) et gardez ce document dans le projet, puis demandez par exemple : « Lis le document de contexte et reprends le jeu : ajoute l'éditeur de catégories. » Le fichier `sur-le-carreau.html` du projet est la version autonome du jeu (catégories incluses) ; la référence reste le dépôt.
