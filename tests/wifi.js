/* Test de la régie hors du wifi (story 2.10). Régie en 390×844, écran en 1920×1080.
   Lancer depuis la racine du dépôt :   node tests/wifi.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie :
   - accueil : la ligne « Téléphone et écran sur le même wifi » (28 px au moins en 1920×1080) ;
   - guide de l'arbitre : le même rappel sur la page « Vous êtes l'arbitre » seulement ;
   - régie reliée : pas d'encadré d'aide ; l'écran se tait plus de 10 s (coupure pendant la partie) : encadré
     « Le téléphone n'arrive pas à joindre l'écran… même wifi… » avec « Réessayer » (44 px au moins) ; l'écran
     répond de nouveau : l'encadré disparaît ;
   - régie sur un code sans écran : rien pendant 10 s, puis l'encadré ; écran introuvable (code inconnu) : le message
     le dit, avec le même rappel ; « Réessayer » recharge la régie sur le même code.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};
const aide=page=>page.evaluate(()=>{const b=document.getElementById('rwifi');return{vu:!b.hidden,txt:document.getElementById('rwifit').textContent,
  h:b.hidden?0:document.getElementById('rwifib').getBoundingClientRect().height}});

lancer('wifi',async env=>{
  const {jeu,regie,code}=await ouvrirEcranEtRegie(env,{});
  await jeu.setViewportSize({width:1920,height:1080});await regie.setViewportSize({width:390,height:844});

  etape('accueil : rappel du même wifi (écran pas encore relié)');
  const accueil=await env.page('accueil');await accueil.setViewportSize({width:1920,height:1080});
  await accueil.goto(env.url+'index.html?mode=serieux');
  await accueil.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.getElementById('hcode').textContent));
  const h=await accueil.evaluate(()=>{const e=document.querySelector('#hconnect .hwifi');return e&&{txt:e.textContent,px:parseFloat(getComputedStyle(e).fontSize),vu:e.getBoundingClientRect().height>0}});
  attendu(h&&h.vu&&/Téléphone et écran sur le même wifi/.test(h.txt)&&h.px>=28,'Rappel sur l’accueil : '+JSON.stringify(h));

  etape('guide : rappel sur la 1re page');
  await regie.click('#rhelp');await regie.waitForSelector('#rguide:not([hidden])');
  const g1=await regie.evaluate(()=>({vu:!document.getElementById('rgnote').hidden,txt:document.getElementById('rgnote').textContent}));
  attendu(g1.vu&&/même wifi/.test(g1.txt),'Rappel absent de la page 1 du guide : '+JSON.stringify(g1));
  await regie.click('#rgnext');
  attendu(await regie.isHidden('#rgnote'),'Rappel affiché sur la page 2 du guide');
  await regie.click('#rgskip');

  etape('régie reliée, puis écran muet plus de 10 s');
  attendu(!(await aide(regie)).vu,'Encadré d’aide affiché alors que l’écran répond');
  await jeu.evaluate(()=>{window.__send=LINK.send;LINK.send=()=>{}}); // l'écran ne parle plus (téléphone passé en 4G)
  await regie.clock.runFor(8000);await pause(50);
  attendu(!(await aide(regie)).vu,'Encadré d’aide affiché avant 10 s');
  await regie.clock.runFor(3500);await pause(50);
  let a=await aide(regie);
  attendu(a.vu&&/n’arrive pas à joindre l’écran/.test(a.txt)&&/même wifi/.test(a.txt)&&/4G\/5G/.test(a.txt)&&a.h>=44,'Coupure de plus de 10 s : '+JSON.stringify(a));
  await jeu.evaluate(()=>{LINK.send=window.__send});
  await regie.waitForFunction(()=>document.getElementById('rwifi').hidden,null,{timeout:10000});

  etape('régie sur un code sans écran');
  const seule=await env.page('régie seule');
  await seule.addInitScript(()=>{try{localStorage.setItem('slc-guide-vu','1')}catch(e){}});
  await seule.setViewportSize({width:390,height:844});
  const libre=code==='ZZZZ'?'YYYY':'ZZZZ';
  await seule.goto(env.url+'index.html#arbitre='+libre);
  await seule.waitForFunction(()=>RCODE.length===4);
  await seule.clock.runFor(5000);await pause(50);
  attendu(!(await aide(seule)).vu,'Encadré d’aide affiché trop tôt');
  await seule.clock.runFor(6000);await pause(50);
  a=await aide(seule);
  attendu(a.vu&&/n’arrive pas à joindre l’écran/.test(a.txt)&&/même wifi/.test(a.txt),'Écran absent après 10 s : '+JSON.stringify(a));
  // Code inconnu (PeerJS « peer-unavailable ») : le message le dit, avec le même rappel.
  a=await seule.evaluate(()=>{RLST='search';wifiAide();return{txt:document.getElementById('rwifit').textContent,lk:linkMsg('peer','search')}});
  attendu(/introuvable/.test(a.txt)&&new RegExp(libre).test(a.txt)&&/même wifi/.test(a.txt)&&/même wifi/.test(a.lk),'Écran introuvable : '+JSON.stringify(a));
  // « Réessayer » : rechargement sur le même code.
  await Promise.all([seule.waitForEvent('load'),seule.click('#rwifib')]);
  attendu(await seule.evaluate(c=>RCODE===c&&document.getElementById('rwifi').hidden,libre),'« Réessayer » ne recharge pas la régie sur le même code');
  console.log('Régie hors du wifi : encadré à 10 s, disparu au retour de l’écran ; rappels sur l’accueil et dans le guide');
},{largeur:1920,hauteur:1080});
