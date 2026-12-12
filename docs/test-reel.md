# Test réel : TV Samsung et vrai téléphone

> Story 2.5 (EF10). À faire par Ced, sur de vrais appareils. Les tests automatiques (`tests/`) tournent dans un seul navigateur récent : ils ne vérifient ni la liaison PeerJS entre deux appareils, ni le navigateur de la TV, ni la lisibilité à 3 m.
> Remplir les cases au fur et à mesure (✅ ok, ❌ problème, ➖ pas testé) et noter ce qui coince dans « Remarques ». Une photo de l'écran vaut mieux qu'une longue description.

## Avant de commencer
- Adresse du jeu : **https://thomeced.github.io/sur-le-carreau/**
- Appareils : la TV Samsung (TQ55S95C, navigateur « Internet ») pour l'écran du jeu ; ton téléphone pour la régie.
- **Version** : en bas à droite de l'accueil de la TV, « Version 2026-… ». Elle doit être celle de la dernière PR fusionnée (visible dans `index.html` sur GitHub, balise `slc-version`). Si la TV affiche une version plus ancienne : fermer l'onglet et rouvrir l'adresse ; en dernier recours, vider le cache du navigateur de la TV.
- Distance : regarder la TV depuis le canapé (environ 3 m) pour tout ce qui concerne la lisibilité.
- Dès la story 2.1 : ajouter `?debug=1` à l'adresse sur la TV (`…/sur-le-carreau/?debug=1`) et photographier le coin qui indique le navigateur et le mode allégé.

## Test express (5 minutes)
Si tu n'as pas le temps de tout faire : ces 6 points disent déjà l'essentiel.

| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| E1 | La TV affiche l'accueil, le QR code et la bonne version | | |
| E2 | Le téléphone scanne le QR code et affiche « Écran XXXX · relié ✓ » en moins de 15 s | | |
| E3 | La TV passe à « Partie en préparation » avec les cartes « Comment jouer » | | |
| E4 | Duel simple lancé depuis le téléphone : il démarre sur la TV | | |
| E5 | « Bonne réponse » et « Passé » sur le téléphone agissent sur la TV en moins d'une seconde | | |
| E6 | Aucun blocage jusqu'à la fin du duel | | |

## A. Même wifi (TV et téléphone sur la box)

### A1. Accueil et connexion
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| A1.1 | Accueil lisible à 3 m : logo, QR code, code en grand, étapes, boutons (refonte, story 5.1) | | |
| A1.2 | Le QR code se scanne du premier coup depuis le canapé | | |
| A1.3 | Le téléphone ouvre la régie et le **guide de l'arbitre** s'affiche (1re fois sur ce téléphone) | | |
| A1.4 | Guide : glisser d'une page à l'autre, « Suivant », « C'est parti » ; textes compréhensibles | | |
| A1.5 | « Écran XXXX · relié ✓ » sur le téléphone ; « Régie connectée » sur la TV. Temps de connexion : … s | | |
| A1.6 | Bascule « Lancement : Funky / Sérieux » visible sur l'accueil, réglable à la télécommande et sur le téléphone (story 5.1 : plus d'écran de lancement séparé) | ❌ 28/11 (`2026-11-28b`) | Télécommande pénible ; le choix n'apparaissait qu'une fois par onglet. Story 5.1 : bascule toujours visible ; à retester. |
| A1.7 | Mode funky : l'intro se joue, avec le son, sans saccade | ❌ 28/11 (`2026-11-28b`, TV) | Intro saccadée sur la TV Samsung. Depuis la story 2.8, le lancement se choisit aussi sur le téléphone : préférer le mode sérieux sur la TV. **À retester** avec l'intro « Allumage » (story 5.6, 20 s, plus légère). |
| A1.8 | Son sur la TV (story 2.9) : en funky, « Appuyez sur OK pour le son » en haut à gauche de la TV et alerte sur le téléphone ; un OK sur la télécommande → carillon, le bandeau et l'alerte disparaissent ; les sons du duel s'entendent ensuite. Si l'intro démarre muette : un OK lance la musique sans passer l'intro | | |
| A1.9 | Nouveaux sons (story 6.1) : on entend bien compte à rebours, départ, bonne réponse, passé, tic-tac et buzzer sur la TV ; la pulsation pendant le duel reste discrète (on s'entend parler) ; adversaire choisi, capture et fanfare de fin de partie | | |
| A1.10 | Bruitages en fichiers (story 6.2) : compte à rebours, départ, bonne réponse, fin du tirage, case d'or gagnée et utilisée s'entendent dès le premier duel ; volumes équilibrés avec les sons restés synthétisés (passé, buzzer, tirage) ; battement de cœur discret pendant le duel (on s'entend parler) | | |

### A2. Préparation
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| A2.1 | Cartes « Comment jouer » : texte lisible à 3 m | | |
| A2.2 | Les cartes changent toutes les 6 s environ, le fondu est fluide | | |
| A2.3 | Passer le mode en « Duel simple » sur le téléphone : la TV n'affiche plus que 3 cartes | | |
| A2.4 | Configuration d'une grille 3×3 avec des noms et au moins une catégorie photo : le bouton de lancement répond en moins de 8 s | | |

### A3. Partie en grille
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| A3.1 | Plateau lisible : noms et catégories dans les cases | | |
| A3.2 | Bandeau d'aide sous le titre, lisible à 3 m, sur une ligne | | |
| A3.3 | Choix de l'adversaire à la télécommande (flèches et OK) | ❌ 28/11 (`2026-11-28b`) | Navigation difficile (lancement, cases, boutons sous le plateau). Story 2.8 : tous les choix se font sur le téléphone ; à retester avec la régie. |
| A3.4 | Téléphone : consigne « Annoncez : … » en grand avant le duel | | |
| A3.5 | « Démarrer le duel » depuis le téléphone ; compte à rebours 3-2-1 sur la TV | | |
| A3.6 | Les photos s'affichent sur la TV sans attente visible | | |
| A3.7 | Les chronos de la TV et du téléphone restent d'accord (à 1 s près) | | |
| A3.8 | Verdicts : délai entre le toucher et la TV : … (instantané / moins d'1 s / plus) | | |
| A3.9 | Vague de capture à la fin du duel (sur la TV, case par case depuis la story 2.2) : **plus de débordement hors des cases ?** fluide ou saccadée ? durée suffisante ? | ❌ 27/11 (`2026-11-27r`), ❌ 28/11 (`2026-11-28a`), ✅ 28/11 (`2026-11-28b`) | Débordement corrigé par le mode allégé, détecté sur la TV depuis la story 2.7 (la TV s'annonçait tantôt `SMART-TV; Linux; Tizen 8.0`, tantôt `X11; Linux i686 … SamsungBrowser/7.0`). OK au test de Ced le 28/11. |
| A3.10 | « Retourner sur le sol » : tirage au sort animé, fluide | | |
| A3.12 | Pays en silhouette (story 8.4) : la forme dorée se voit bien à 3 m sur la TV (taille, liseré, halo hors mode allégé), aucun nom visible ; même silhouette sur le téléphone ; pays faits d'îles (Indonésie, Philippines, Grèce) reconnaissables | | |
| A3.13 | Associations (stories 8.1 et 8.2) : consigne en haut du cadre lisible à 3 m, mot en grand ; sur le téléphone, réponse longue (sigle) lisible sans cacher « Passé » | | |
| A3.11 | Partie jusqu'au bout : « … a conquis tout le sol ! », puis retour à la configuration sur le téléphone | | |

### A4. Incidents
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| A4.1 | Bouton « ? » du téléphone pendant un duel : le guide s'ouvre, « Passer » le ferme, le duel continue | | |
| A4.2 | Mettre le téléphone en veille 30 s pendant une partie, le rallumer : la régie se reconnecte seule | | |
| A4.3 | Recharger la page du téléphone pendant une partie : la régie revient et la partie continue sur la TV | | |
| A4.4 | Le guide ne s'affiche plus tout seul après le rechargement | | |
| A4.5 | Même wifi : le téléphone rejoint l'écran par le QR code sans « Réessayer » (attendre jusqu'à 20 s), puis encore après un rechargement de l'écran du jeu (même code) | | Story 2.11 : avant, il fallait souvent réessayer plusieurs fois (11/12/2026). |

## B. Téléphone en réseau mobile (wifi coupé sur le téléphone, TV sur la box)
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| B1 | Scan du QR code : « relié ✓ ». Temps de connexion : … s | ❌ | 07/12/2026 : régie en 4G, écran en wifi, la liaison ne s'établit pas. Non bloquant pour Ced : on joue toujours chez des gens dont on peut avoir le code wifi. Cas écarté : même wifi requis. |
| B2 | Un duel complet avec des verdicts : délai : … | — | sans objet (B1) |
| B3 | Passage du téléphone du wifi au réseau mobile pendant une partie : reconnexion ? | — | sans objet (B1) |

## C. Ordinateur branché sur la TV (si possible)
| # | Vérification | Résultat | Remarques |
|---|---|---|---|
| C1 | Chrome sur l'ordinateur, plein écran (F11) : accueil, cartes et plateau lisibles | | |
| C2 | Un duel complet avec le téléphone en régie | | |

## Résultats
| Date | Version | Appareils (TV, téléphone, réseau) | Bilan |
|---|---|---|---|
| 27/11/2026 | 2026-11-27e | Ordinateur (écran du jeu) + téléphone (régie), même wifi | OK selon Ced (détail par ligne non rempli). TV Samsung et réseau mobile pas encore testés. |
| 07/12/2026 | — | Écran en wifi + téléphone en 4G | ❌ pas de liaison (relais TURN publics). Écarté par Ced : même wifi requis ; message d'aide sur la régie en story 2.10. |
| 11/12/2026 | — | Même wifi, connexion du téléphone | ⚠️ il faut souvent « Réessayer » plusieurs fois (signalé par Ced). Story 2.11 : nouvelles tentatives seules, aide à 20 s, « Réessayer » sans rechargement ; **à retester** (A4.5). |
| | | | |

Pour me remonter les résultats : coller ce fichier rempli (ou seulement les lignes ❌) dans une conversation, avec les photos. Les problèmes deviendront des stories ; ce tableau garde la trace de chaque session de test.
