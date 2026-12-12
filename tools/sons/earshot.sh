#!/bin/sh
# Bruitages du jeu en fichiers (story 6.2), faits avec Earshot : générateur local, sans IA ni réseau ; les sons
# produits nous appartiennent (aucune licence à gérer). https://github.com/Leonxlnx/earshot
# Installation : pip install "earshot @ git+https://github.com/Leonxlnx/earshot"   (environ 350 Mo)
# Lancer depuis la racine du dépôt :   sh tools/sons/earshot.sh
# Choix de Ced du 12/12/2026 sur le banc d'écoute https://claude.ai/artifact/FnMpKkZGgBPx38p4Yt5DQ9.
# Les volumes se règlent dans sons.js (FICHIERS), pas ici. Puis : python3 tools/version.py.
set -e
D=assets/sons; mkdir -p $D
earshot make --sound countdown/beep --pitch A5  -o $D/compte.mp3        # compte à rebours : 3 et 2
earshot make --sound countdown/beep --pitch E6  -o $D/compte-1.mp3      # compte à rebours : 1, plus aigu
earshot make --sound countdown/go               -o $D/depart.mp3        # départ du duel
earshot make --sound success/fifth              -o $D/bonne-reponse.mp3 # bonne réponse (et carillon du son débloqué)
earshot make --sound boom/wide                  -o $D/tirage-fin.mp3    # fin du tirage au sort
earshot make --sound power_up/synth             -o $D/case-or.mp3       # case d'or gagnée
earshot make --sound coin/bright --pitch G6     -o $D/case-or-bonus.mp3 # case d'or utilisée (+5 s)
# Pulsation du duel : boucle sans couture (pas de MP3, dont le remplissage laisse un trou à la jointure), en mono 22 kHz.
earshot make --sound heartbeat/pulse -o /tmp/pulsation.wav
ffmpeg -loglevel error -y -i /tmp/pulsation.wav -ac 1 -ar 22050 -c:a pcm_s16le $D/pulsation.wav
