/* Test du plateau en perspective (story 5.3, docs/ux.md §5.4). Écran en 1920×1080, régie en 390×844.
   Lancer depuis la racine du dépôt :   node tests/plateau.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie, sur une grille 4×4 lancée depuis la régie :
   - ouverture (story 7.1, horloge arrêtée puis avancée pas à pas) : fondu au noir, plateau éteint (16 cases sombres,
     noms cachés, liseré pas tracé), phrase « Le plateau s'allume… » pour les lecteurs d'écran seulement, liseré tracé,
     rangs allumés de l'avant vers le fond avec éclairs, puis attente : liseré qui respire, aucune case violette ni
     adversaire, « Lancer le tirage » dans « Détails » ; rien ne part seul ; « Lancer le tirage » de la régie inactif
     et refusé pendant l'allumage, grand bouton ensuite, qui lance le tirage ; un second « tirage » est ignoré ;
   - perspective : le rang du fond est nettement plus étroit que le premier (rapport des boîtes des rangs entre 1,35 et 1,7) ; les cases du fond sont moins hautes ;
   - étiquettes droites et plus petites au fond : noms d'au moins 40 px au premier rang et 28 px au dernier (en pixels
     d'écran) ;
   - barre du haut : logo et phrase de l'étape (« X choisit qui attaquer », puis « X défie Y en « catégorie » ») ;
   - tout tient sans défiler en 1920×1080 et en 1440×900 ;
   - « Détails » : fermé par défaut, s'ouvre et se ferme (aria-expanded, libellé), contient le prochain duel, la
     légende, les joueurs en lice et les boutons ; reste ouvert après un nouveau rendu ;
   - sacre (story 7.3, horloge arrêtée, dernier duel simulé) : rien avant la fin de la dernière vague, puis pénombre,
     carton en fondu, plein au coup final avec un éclair, et qui reste ; phrase de fin et « Nouvelle partie » sur la
     régie ; « Nouvelle partie » : fondu au noir, logo central, retour à la préparation (double appui ignoré) ;
   - vague de capture : dure au moins 2 s (on vérifie qu'elle est encore en cours à 1,5 s et finie à 3,5 s) ;
   - mode allégé : délai de 260 ms par case de distance.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

lancer('plateau',async env=>{
  const {jeu,regie}=await ouvrirEcranEtRegie(env,{});
  await regie.setViewportSize({width:390,height:844});
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','grid');await regie.selectOption('#gsize','4');
  await regie.click('#pdraw');
  // Horloge arrêtée avant le lancement : tout l'allumage se déroule pas à pas, au rythme du test.
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+500));
  await regie.click('#gosubmit');

  etape('ouverture du plateau (story 7.1)');
  // Fondu au noir de 0,8 s : la régie passe déjà en partie, le bouton du tirage y est inactif.
  for(let k=0;k<100&&!(await jeu.evaluate(()=>document.getElementById('gnoir').classList.contains('on')));k++)await pause(50);
  attendu(await jeu.evaluate(()=>document.getElementById('gnoir').classList.contains('on')),'Pas de fondu au noir au lancement');
  const avance=async ms=>{for(let t=0;t<ms;t+=100){await jeu.clock.runFor(100);await pause(10)}};
  await avance(850);
  const eteint=await jeu.evaluate(()=>({grid:!document.getElementById('grid').hidden,svg:document.querySelector('#gboard svg').getAttribute('class'),
    sombres:[...document.querySelectorAll('#gboard path.gz')].filter(z=>z.getAttribute('fill')==='#0B1548').length,
    noms:[...document.querySelectorAll('#gboard text.gl')].filter(t=>t.style.opacity==='0').length,lit:G.lit,
    aide:document.getElementById('gaide').textContent,sr:document.getElementById('gaide').classList.contains('sr')}));
  attendu(eteint.grid&&eteint.svg==='goff'&&eteint.sombres===16&&eteint.noms===16&&eteint.lit===false,'Plateau éteint : '+JSON.stringify(eteint));
  attendu(eteint.aide==='Le plateau s’allume…'&&eteint.sr,'Allumage sans message visible : '+JSON.stringify(eteint));
  await regie.waitForSelector('#rtirage');
  attendu(await regie.isDisabled('#rtirage'),'« Lancer le tirage » doit être inactif pendant l’allumage');
  await regie.evaluate(()=>cmd('tirage'));await pause(150);
  attendu(await jeu.evaluate(()=>G.lit===false&&!G.draw),'Tirage accepté pendant l’allumage');
  await avance(600);
  attendu(await jeu.evaluate(()=>document.querySelector('#gboard svg').getAttribute('class'))==='gtrace','Le liseré ne se trace pas');
  // Rangs allumés de l'avant vers le fond, avec un éclair blanc.
  await avance(1000);
  const r1=await jeu.evaluate(()=>{const z=[...document.querySelectorAll('#gboard path.gz')].map(e=>e.getAttribute('fill')==='#0B1548');
    return{rangs:[0,1,2,3].map(r=>z.slice(r*4,r*4+4).filter(x=>x).length),eclairs:document.querySelectorAll('#gboard .gfl.on').length,n:G.litRows}});
  attendu(r1.n>=1&&r1.n<4&&r1.rangs[3]===0&&r1.rangs[0]===4&&r1.eclairs>=4,'Allumage de l’avant vers le fond : '+JSON.stringify(r1));
  await avance(2000);
  const pret=await jeu.evaluate(()=>({lit:G.lit,draw:G.draw,svg:document.querySelector('#gboard svg').getAttribute('class'),
    t:document.querySelectorAll('#gboard path.gz.t').length,violet:[...document.querySelectorAll('#gboard path.gz')].filter(z=>z.getAttribute('fill')!=='#2457D6').length,
    aide:document.getElementById('gaide').textContent,btn:!!document.getElementById('gtirage')}));
  attendu(pret.lit==='attente'&&!pret.draw&&pret.svg==='gresp'&&pret.t===0&&pret.violet===0&&pret.btn,'Plateau allumé, en attente : '+JSON.stringify(pret));
  attendu(pret.aide==='Le plateau est prêt : l’arbitre lance le tirage au sort.','Phrase d’attente : « '+pret.aide+' »');
  // Rien ne bouge tant que l'arbitre n'a pas lancé le tirage.
  await avance(3000);
  attendu(await jeu.evaluate(()=>G.lit==='attente'&&!G.draw),'Le tirage est parti tout seul');
  await regie.waitForSelector('#rtirage:not([disabled])');
  const rt=await regie.evaluate(()=>{const b=document.getElementById('rtirage');return{h:b.getBoundingClientRect().height,txt:b.textContent,h3:document.querySelector('#rgrid h3').textContent}});
  attendu(rt.h>=72&&/Lancer le tirage/.test(rt.txt)&&rt.h3==='Le plateau est prêt','Bouton de la régie : '+JSON.stringify(rt));
  await jeu.clock.resume();
  await regie.click('#rtirage');
  await jeu.waitForFunction(()=>G.draw&&G.drawOpen);
  // Un second « Lancer le tirage » (double clic, ou une fois le tirage fait) est ignoré.
  await regie.evaluate(()=>cmd('tirage'));await pause(150);
  attendu(await jeu.evaluate(()=>G.lit===true&&G.draw),'Second tirage accepté');

  // Tirage du premier attaquant (story 5.5) : clignotement de 6 s, puis « X commence ! » pendant 2 s.
  await pause(100);
  const ouv=await jeu.evaluate(()=>({draw:G.draw,ouv:G.drawOpen,aide:document.getElementById('gaide').textContent,titre:document.getElementById('gtitle').textContent}));
  attendu(ouv.draw&&ouv.ouv&&ouv.aide==='Tirage au sort : qui attaque en premier ?'&&ouv.titre==='Tirage au sort : qui commence ?','Ouverture : '+JSON.stringify(ouv));
  attendu(await jeu.isDisabled('#gdet')===false,'« Détails » reste utilisable pendant le tirage');
  const regieTirage=await regie.evaluate(()=>document.getElementById('rgrid').hidden);
  attendu(regieTirage,'La régie ne propose pas d’adversaire pendant le tirage');
  for(let k=0;k<6;k++){await jeu.clock.runFor(1000);await pause(30)}
  await pause(100);
  const tire=await jeu.evaluate(()=>({draw:G.draw,aide:document.getElementById('gaide').textContent,pick:document.querySelectorAll('#gboard .pick').length}));
  attendu(tire.draw&&/ commence !$/.test(tire.aide)&&tire.pick>=1,'Candidat tiré : '+JSON.stringify(tire));
  const info=await regie.evaluate(()=>document.getElementById('rinfo').textContent);
  attendu(/ commence !$/.test(info),'La régie annonce le premier attaquant : « '+info+' »');
  for(let k=0;k<3;k++){await jeu.clock.runFor(1000);await pause(30)}
  attendu(!(await jeu.evaluate(()=>G.draw)),'Tirage terminé après 8 s');
  await pause(200);

  etape('perspective');
  const g=await jeu.evaluate(()=>{
    const z=[...document.querySelectorAll('#gboard path.gz')].map(e=>e.getBoundingClientRect());
    const row=r=>z.slice(r*4,r*4+4),w=r=>row(r)[3].right-row(r)[0].left,h=r=>row(r)[0].height;
    const noms=[...document.querySelectorAll('#gboard tspan.gn')].map(t=>({y:t.getBoundingClientRect().top,px:t.getBoundingClientRect().height}));
    return{w0:w(0),w3:w(3),h0:h(0),h3:h(3),noms};
  });
  const ratio=g.w3/g.w0;
  attendu(ratio>1.35&&ratio<1.7,'Rapport premier rang / fond : '+ratio.toFixed(2));
  attendu(g.h3>g.h0*1.3,'Les cases du fond ne sont pas moins hautes : '+g.h0+' / '+g.h3);
  // Taille des noms à l'écran (hauteur de la boîte du texte ≈ taille de police) : plus grands devant.
  const parRang=[...g.noms].sort((a,b)=>a.y-b.y),fond=parRang[0].px,devant=parRang[parRang.length-1].px;
  attendu(devant>fond,'Noms pas plus petits au fond');
  const tailles=await jeu.evaluate(()=>{
    const svg=document.querySelector('#gboard svg'),k=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
    const t=[...document.querySelectorAll('#gboard tspan.gn')].map(e=>({y:e.getBoundingClientRect().top,px:parseFloat(e.getAttribute('font-size'))*k})).sort((a,b)=>a.y-b.y);
    return{fond:t[0].px,devant:t[t.length-1].px};
  });
  attendu(tailles.devant>=40&&tailles.fond>=28,'Taille des noms (px à l’écran) : '+JSON.stringify(tailles));

  etape('plateau épuré et place');
  const epure=await jeu.evaluate(()=>({barre:!!document.querySelector('#grid .gtop,#grid .glogo'),badge:document.getElementById('arbadge').getBoundingClientRect().height,haut:document.querySelector('#gboard svg').getBoundingClientRect().top}));
  attendu(!epure.barre&&!epure.badge,'Plateau épuré : ni barre du haut, ni logo, ni badge de la régie reliée '+JSON.stringify(epure));
  attendu(epure.haut<80,'Le plateau doit commencer en haut de l’écran : '+JSON.stringify(epure));
  const n=await jeu.evaluate(()=>G.players[G.ch].name);
  attendu((await jeu.textContent('#gaide'))===n+' choisit qui attaquer (case surlignée).','Phrase de l’étape (lecteurs d’écran) : '+await jeu.textContent('#gaide'));
  attendu(!await jeu.evaluate(()=>document.documentElement.scrollHeight>innerHeight+1),'Le plateau déborde en 1920×1080');

  etape('Détails');
  attendu(await jeu.isHidden('#gdetails')&&await jeu.getAttribute('#gdet','aria-expanded')==='false','« Détails » ouvert par défaut');
  await jeu.locator('#gboard path.gz.t').first().dispatchEvent('click');
  await jeu.clock.runFor(400); // fondu de la phrase (0,18 s)
  const d=await jeu.evaluate(()=>({nom:G.players[G.sel].name,cat:DATA[G.cells[G.sel].cat].label}));
  attendu((await jeu.textContent('#gaide'))===n+' défie '+d.nom+' en « '+d.cat+' ».','Phrase après le choix : '+await jeu.textContent('#gaide'));
  await jeu.click('#gdet');
  attendu(await jeu.isVisible('#gdetails')&&await jeu.getAttribute('#gdet','aria-expanded')==='true'&&(await jeu.textContent('#gdett'))==='Masquer les détails','« Détails » ne s’ouvre pas');
  for(const t of ['Lancer le duel','Changer d’adversaire','Quitter la partie'])attendu(await jeu.getByRole('button',{name:t}).isVisible(),'Bouton absent des détails : '+t);
  attendu(/en lice/.test(await jeu.textContent('#gstat'))&&/Adversaires possibles/.test(await jeu.textContent('#ghint')),'Légende ou joueurs en lice absents');
  await jeu.evaluate(()=>gridRender());
  attendu(await jeu.isVisible('#gdetails'),'« Détails » se referme après un nouveau rendu');
  await jeu.click('#gdet');
  attendu(await jeu.isHidden('#gdetails'),'« Détails » ne se ferme pas');

  etape('retour au plateau (story 7.2) puis vague de capture ralentie');
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+500));
  await jeu.evaluate(()=>{S={winP:G.ch,loseP:G.sel,goldUse:[]};gridAfterDuel()});
  await jeu.clock.runFor(300);await pause(50);
  const z=await jeu.evaluate(()=>({hold:G.hold,vague:!!gAnimT,t:document.getElementById('gboard').style.transform,o:document.getElementById('gboard').style.transformOrigin}));
  attendu(z.hold&&!z.vague&&z.t==='scale(2.2)'&&/px .*px/.test(z.o),'Plateau zoomé ×2,2 sur le bord du duel, vague pas encore partie : '+JSON.stringify(z));
  await jeu.clock.runFor(1500);await pause(50); // 1,8 s : dézoom fini (0,45 + 1,3 s), la vague part
  const dz=await jeu.evaluate(()=>({hold:G.hold,vague:!!gAnimT,t:document.getElementById('gboard').style.transform}));
  attendu(!dz.hold&&dz.vague&&dz.t==='','Dézoom fini, vague en cours à 1,8 s : '+JSON.stringify(dz));
  await jeu.clock.runFor(1500);await pause(50);
  attendu(await jeu.evaluate(()=>!!gAnimT),'Vague déjà finie 1,5 s après son départ');
  await jeu.clock.runFor(2000);await pause(50);
  attendu(await jeu.evaluate(()=>!gAnimT),'Vague pas finie 3,5 s après son départ');
  await jeu.clock.resume();

  etape('1440×900');
  await jeu.setViewportSize({width:1440,height:900});await pause(400);
  attendu(!await jeu.evaluate(()=>document.documentElement.scrollHeight>innerHeight+1),'Le plateau déborde en 1440×900');

  etape('mode allégé');
  attendu(await jeu.evaluate(()=>LITE_PAS)===260,'Délai par case du mode allégé : '+await jeu.evaluate(()=>LITE_PAS));

  etape('sacre et nouvelle partie (story 7.3)');
  await jeu.setViewportSize({width:1920,height:1080});await pause(300);
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+500));
  // Dernier duel simulé : il ne reste que le joueur en cours et un voisin, que le joueur en cours bat.
  await jeu.evaluate(()=>{
    G.sel=null;const a=G.ch,x=gfoes()[0];
    G.players.forEach((p,i)=>{if(i!==a&&i!==x){p.alive=false;p.gold=false}});
    G.cells.forEach(c=>{if(c.owner!==x)c.owner=a});G.sel=x;gridRender();
    S={winP:a,loseP:x,goldUse:[]};gridAfterDuel();
  });
  const sac=async()=>jeu.evaluate(()=>{const o=id=>+getComputedStyle(document.getElementById(id)).opacity;
    return{vu:!document.getElementById('gsacre').hidden,carton:o('gsacrec'),voile:o('gsvoile'),eclair:o('gseclair'),t:SACRE&&SACRE.t,nom:document.getElementById('gsacren').textContent,over:G&&G.over}});
  const pas=async ms=>{for(let t=0;t<ms;t+=50){await jeu.clock.runFor(50);await pause(4)}};
  // Le sacre ne part qu'une fois la dernière vague finie, au temps 12,8 s du générique.
  for(let k=0;k<200&&!(await jeu.evaluate(()=>!!SACRE));k++){
    attendu(await jeu.evaluate(()=>document.getElementById('gsacre').hidden),'Sacre affiché avant la fin de la dernière vague');
    await jeu.clock.runFor(50);await pause(4);
  }
  attendu(await jeu.evaluate(()=>!!SACRE&&!gAnimT&&!G.hold),'Le sacre ne part pas après la dernière vague');
  let s=await sac();
  attendu(s.vu&&s.over&&s.carton<.05&&s.nom===await jeu.evaluate(()=>G.players[G.ch].name),'Début du sacre : '+JSON.stringify(s));
  const jusqua=async tc=>{for(let k=0;k<400&&!(await jeu.evaluate(t=>SACRE&&SACRE.t>=t,tc));k++){await jeu.clock.runFor(50);await pause(4)}return sac()};
  s=await jusqua(14.4);attendu(s.voile>.05&&s.carton<.05,'Pénombre à 14,4 s : '+JSON.stringify(s));
  s=await jusqua(15.3);attendu(s.carton>.2&&s.carton<.9,'Carton en fondu à 15,3 s : '+JSON.stringify(s));
  s=await jusqua(16.12);attendu(s.carton>.95&&s.eclair>.1,'Coup final : '+JSON.stringify(s));
  await pas(5500); // fin des échos : le carton reste
  s=await sac();attendu(s.vu&&s.carton===1&&s.eclair===0,'Carton final : '+JSON.stringify(s));
  attendu(await jeu.textContent('#gaide')===(await jeu.evaluate(()=>G.players[G.ch].name))+' a conquis tout le sol !','Phrase de fin pour les lecteurs d’écran');
  await jeu.clock.resume();
  await regie.waitForFunction(()=>/a conquis tout le sol !$/.test(document.getElementById('rinfo').textContent)&&!document.getElementById('rnew').hidden);
  await pas(3000);
  attendu(await jeu.evaluate(()=>!document.getElementById('gsacre').hidden&&!!G&&G.over),'Le carton ne reste pas jusqu’à « Nouvelle partie »');
  // « Nouvelle partie » : fondu au noir, logo seul 2 s, puis préparation.
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+300));
  await regie.click('#rnew');
  for(let k=0;k<60&&!(await jeu.evaluate(()=>document.getElementById('gnoir').classList.contains('on')));k++)await pause(50);
  attendu(await jeu.evaluate(()=>document.getElementById('gnoir').classList.contains('on')&&G.nouv),'Pas de fondu au noir après « Nouvelle partie »');
  await regie.evaluate(()=>cmd('new')); // double appui : ignoré
  await pas(1000);
  const logo=await jeu.evaluate(()=>({mid:!document.getElementById('gmid').hidden&&document.getElementById('gmid').classList.contains('on'),grid:!document.getElementById('grid').hidden}));
  attendu(logo.mid,'Logo central absent pendant le noir : '+JSON.stringify(logo));
  await pas(2200);
  const prep=await jeu.evaluate(()=>({G:G,home:!document.getElementById('home').hidden,noir:document.getElementById('gnoir').classList.contains('on'),mid:document.getElementById('gmid').hidden,sacre:SACRE}));
  attendu(prep.G===null&&prep.home&&!prep.noir&&prep.mid&&prep.sacre===null,'Retour à la préparation : '+JSON.stringify(prep));
  await jeu.clock.resume();
  console.log('Plateau 4×4 : rapport '+ratio.toFixed(2)+', noms '+Math.round(tailles.devant)+' px devant et '+Math.round(tailles.fond)+' px au fond');
},{largeur:1920,hauteur:1080});
