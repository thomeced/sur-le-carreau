/* Test de l'intro au lancement de la partie (Ced, 11/12/2026 : plus à la connexion du téléphone).
   Lancer depuis la racine du dépôt :   node tests/lancement.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie, en mode funky :
   - la connexion du téléphone passe directement à la préparation, sans intro ;
   - « Commencer la partie » sur la régie lance l'intro ; la partie (duel simple) n'est pas encore là, la régie
     annonce le lancement et l'écran refuse une autre configuration ;
   - à la fin de l'intro (20 s), la partie démarre seule (attente du duel) ;
   - partie suivante : pas d'intro, la partie démarre tout de suite ;
   - nouvel onglet : « Arrêter la partie » (menu « ⋯ » de la régie, visible aussi pendant l'intro) l'arrête et revient à la préparation, sans démarrer la partie.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

async function configurerDuel(regie){
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','duel');
  await regie.click('#gosubmit');
}
const prep=jeu=>jeu.evaluate(()=>!document.getElementById('home').hidden&&!document.getElementById('hprep').hidden&&/Partie en préparation/.test(document.getElementById('hph2').textContent));

lancer('lancement',async env=>{
  const {jeu,regie}=await ouvrirEcranEtRegie(env,{lancement:true});
  regie.on('dialog',d=>d.accept()); // « Arrêter la partie en cours ? »

  etape('connexion : préparation, pas d’intro');
  await jeu.waitForFunction(()=>!document.getElementById('hprep').hidden);
  attendu(await prep(jeu),'Pas de préparation après la connexion');
  attendu(await jeu.evaluate(()=>!SLC_INTRO.started&&!document.querySelector('.slci')),'Intro lancée à la connexion du téléphone');

  etape('« Commencer la partie » : l’intro démarre, la partie attend');
  await configurerDuel(regie);
  await jeu.waitForSelector('.slci');
  attendu(await jeu.evaluate(()=>!S&&document.getElementById('game').hidden&&gphase()==='launch'),'La partie a démarré avant la fin de l’intro');
  await regie.waitForFunction(()=>/Lancement/.test(document.getElementById('rwmsg').textContent));

  etape('fin de l’intro : la partie démarre seule');
  for(let k=0;k<100&&!(await jeu.evaluate(()=>window.SLC_INTRO_DONE));k++){await jeu.clock.runFor(500);await pause(30)}
  await jeu.waitForFunction(()=>!!S&&!document.getElementById('game').hidden&&!document.querySelector('.slci'));
  attendu(await jeu.evaluate(()=>gphase()==='play'&&sessionStorage.getItem('slc-intro-vue')==='1'),'Étape ou mémoire de l’intro inattendues');
  await regie.waitForSelector('#rgo:not([hidden])');

  etape('partie suivante : pas d’intro');
  await regie.click('#rmenu');
  await regie.click('#rquit');
  await jeu.waitForFunction(()=>!document.getElementById('hprep').hidden&&!S);
  await configurerDuel(regie);
  await jeu.waitForFunction(()=>!!S&&!document.getElementById('game').hidden);
  attendu(await jeu.evaluate(()=>!document.querySelector('.slci')),'Intro rejouée à la deuxième partie');

  etape('nouvel onglet : partie arrêtée pendant l’intro');
  await jeu.close();await regie.close();
  const o=await ouvrirEcranEtRegie(env,{lancement:true});
  o.regie.on('dialog',d=>d.accept());
  await configurerDuel(o.regie);
  await o.jeu.waitForSelector('.slci');
  await o.regie.waitForFunction(()=>!document.getElementById('rmenu').hidden);
  await o.regie.click('#rmenu');
  await o.regie.waitForSelector('#rquit:visible'); // « Arrêter la partie » aussi pendant l'intro
  await o.regie.click('#rquit');
  await o.jeu.waitForFunction(()=>!document.querySelector('.slci'));
  await o.jeu.clock.runFor(25000);await pause(200);
  attendu(await o.jeu.evaluate(()=>!S&&!G&&gphase()==='prep'),'La partie a démarré après un arrêt pendant l’intro');
  attendu(await prep(o.jeu),'Pas de retour à la préparation après l’arrêt');
  console.log('Intro au lancement : jouée une fois, partie démarrée à sa fin ; arrêt pendant l’intro OK');
});
