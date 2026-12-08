/* Test du type « association » (story 8.1) : un mot affiché, on donne le mot associé selon la consigne de la catégorie.
   Lancer depuis la racine du dépôt :   node tests/association.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   categories.js est servi avec 4 catégories de test en plus (aucune catégorie « assoc » réelle avant la story 8.2) :
   - « test_assoc » : consigne propre (« Donnez le petit de l’animal », sans point final), éléments avec variantes,
     un élément sans niveau (niveau 3) et deux éléments invalides (ignorés avec un avertissement) ;
   - « test_assoc2 » : sans consigne (celle du type s'applique) ; « test_assoc3 » : consigne vide (ignorée) ;
   - « test_assoc4 » : consigne propre, pour la grille.
   Déroulé : écran du jeu (1920×1080) et régie (390×844).
   1. Duel simple en « test_assoc » : consigne de la catégorie annoncée avant le départ (« Annoncez : Association,
      donnez le petit de l’animal. ») et rappelée pendant le duel, réplique de l'aide à l'animation, stimulus en grand
      sur l'écran avec la consigne au-dessus, même vignette sur la régie, variantes acceptées dans #arepv,
      réponse en vert puis en rouge (« Passé ») dans le bandeau.
   2. « Arrêter la partie », puis duel simple en « test_assoc2 » : consigne du type.
   3. Grille 2×2 avec les 4 catégories : un duel se joue dans la catégorie du défenseur, avec sa consigne.
   Une réponse longue (sigle développé de « aso_sigles », story 8.2) s'affiche plus petite sur la régie.
   Le test échoue à la moindre erreur JavaScript ou console.error, dans l'un ou l'autre onglet. */
const fs=require('fs');
const path=require('path');
const {lancer,ouvrirEcranEtRegie,pause,etape,allumerEtTirer,RACINE}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

const PETITS=[['vache','veau|veaux',1],['chèvre','chevreau|chevrette',1],['cheval','poulain|pouliche',1],['chat','chaton|chatons',1],
  ['chien','chiot|chiots',2],['mouton','agneau|agnelle',2],['cochon','porcelet|cochonnet',2],['lion','lionceau|lionceaux',3],
  ['ours','ourson|oursons',3],['lapin','lapereau|lapereaux',4],['cerf','faon|faons',5],['canard','caneton|canetons']];
const TEST={
  test_assoc:{label:'Test : le petit de l’animal',type:'assoc',consigne:'Donnez le petit de l’animal',
    items:PETITS.concat([['','rien',1],['oie']])},
  test_assoc2:{label:'Test : sans consigne',type:'assoc',items:[['chaud','froid|glacé',1],['grand','petit',1],['jour','nuit',2],['haut','bas',2],['vrai','faux',3]]},
  test_assoc3:{label:'Test : consigne vide',type:'assoc',consigne:'  ',items:[['France','Paris',1],['Italie','Rome',1],['Espagne','Madrid',2],['Japon','Tokyo',2],['Pérou','Lima',3]]},
  test_assoc4:{label:'Test : capitales',type:'assoc',consigne:'Donnez la capitale.',items:[['Belgique','Bruxelles',1],['Suisse','Berne',1],['Portugal','Lisbonne',2],['Grèce','Athènes',2],['Chili','Santiago',3]]}
};

async function avancerJusqua(jeu,page,cond,{pas=500,max=30000,quoi='condition'}={}){
  for(let t=0;t<=max;t+=pas){
    if(await page.evaluate(cond))return;
    await jeu.clock.runFor(pas);
    await pause(40);
  }
  throw new Error('Toujours pas atteint après '+max/1000+' s simulées : '+quoi);
}
// Encadré de la consigne sur la régie.
const consigne=regie=>regie.evaluate(()=>{const e=document.getElementById('atype');return{txt:e.textContent,mini:e.classList.contains('mini'),h:e.getBoundingClientRect().height}});

// Configure un duel simple sur la régie et le mène jusqu'au départ.
async function duelSimple(jeu,regie,cat){
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','duel');
  await regie.fill('#n0','Léa');
  await regie.fill('#n1','Tom');
  await regie.selectOption('#cat',cat);
  await regie.click('#gosubmit');
  await jeu.waitForSelector('#game:not([hidden])');
  await regie.waitForSelector('#rgo:not([hidden])');
}
async function demarrer(jeu,regie){
  await regie.click('#rgo');
  await avancerJusqua(jeu,jeu,()=>/de jouer/.test(document.getElementById('who').textContent),{quoi:'début du duel'});
  await regie.waitForFunction(()=>document.getElementById('atype').classList.contains('mini'));
}

lancer('association',async env=>{
  // categories.js servi avec les catégories de test ajoutées à la fin (CATEGORIES est lu par js/base.js, chargé après).
  const src=fs.readFileSync(path.join(RACINE,'categories.js'),'utf8')+
    '\nObject.assign(CATEGORIES,'+JSON.stringify(TEST)+');\n';
  await env.contexte.route(u=>/\/categories\.js(\?|$)/.test(u.pathname+u.search),r=>r.fulfill({status:200,contentType:'application/javascript; charset=utf-8',body:src}));

  const {jeu,regie}=await ouvrirEcranEtRegie(env);
  await jeu.setViewportSize({width:1920,height:1080});
  await regie.setViewportSize({width:390,height:844});
  regie.on('dialog',d=>d.accept()); // « Arrêter la partie en cours ? »

  etape('chargement : éléments invalides ignorés, niveau 3 par défaut, consignes');
  const d=await jeu.evaluate(()=>({n:DATA.test_assoc.items.length,canard:DATA.test_assoc.items.find(x=>x[0]==='aso:canard'),
    c1:consigneDe(DATA.test_assoc),c2:consigneDe(DATA.test_assoc2),c3:consigneDe(DATA.test_assoc3),type:TYPES.assoc}));
  attendu(d.n===PETITS.length,'Éléments gardés : '+d.n+' au lieu de '+PETITS.length+' (les 2 invalides doivent être ignorés)');
  attendu(d.canard&&d.canard[2]===3&&d.canard[3].aso==='canard','Élément sans niveau : '+JSON.stringify(d.canard));
  attendu(d.type&&d.type.nom==='Association'&&d.type.icone==='🔗','Type assoc : '+JSON.stringify(d.type));
  attendu(d.c1==='Donnez le petit de l’animal'&&d.c2===d.type.consigne&&d.c3===d.type.consigne,'Consignes : '+JSON.stringify(d));

  etape('1. duel simple avec la consigne de la catégorie');
  await duelSimple(jeu,regie,'test_assoc');
  await regie.waitForFunction(()=>/Annoncez :/.test(document.getElementById('atype').textContent));
  let c=await consigne(regie);
  attendu(c.txt==='🔗 Annoncez : Association, donnez le petit de l’animal.'&&!c.mini,'Consigne avant le départ : '+JSON.stringify(c));
  // Aide à l'animation (story 1.5) : la 2e réplique reprend la consigne de la catégorie.
  const anim=await regie.textContent('#ranim');
  attendu(/la règle est simple : donnez le petit de l’animal\. Pas le temps/.test(anim),'Réplique d’animation sans la consigne : '+anim);

  await demarrer(jeu,regie);
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+1000));
  await pause(200);
  c=await consigne(regie);
  attendu(c.txt==='🔗 Donnez le petit de l’animal'&&c.mini&&c.h<60,'Consigne pendant le duel : '+JSON.stringify(c));

  // Écran du jeu : stimulus en grand, sans guillemets, consigne courte au-dessus en plus petit.
  const ecran=await jeu.evaluate(()=>{const k=document.getElementById('card'),m=k.querySelector('.slcaso'),cs=k.querySelector('.slcaso-c'),r=m.getBoundingClientRect(),K=k.getBoundingClientRect();
    return{cls:k.className,mot:m.textContent,attendu:S.cur[3].aso,px:parseFloat(getComputedStyle(m).fontSize),cons:cs&&cs.textContent,cpx:cs&&parseFloat(getComputedStyle(cs).fontSize),
      dedans:r.left>=K.left-1&&r.right<=K.right+1,avant:cs&&cs.getBoundingClientRect().bottom<=r.top+2,rep:S.cur[1]}});
  attendu(ecran.cls==='aso'&&ecran.mot===ecran.attendu&&!/[«»"]/.test(ecran.mot),'Carte de l’écran : '+JSON.stringify(ecran));
  attendu(ecran.px>=60&&ecran.dedans,'Stimulus pas assez grand ou qui déborde en 1920×1080 : '+JSON.stringify(ecran));
  attendu(ecran.cons==='Donnez le petit de l’animal'&&ecran.avant&&ecran.cpx>=24&&ecran.cpx<ecran.px,'Consigne sur l’écran : '+JSON.stringify(ecran));

  if(process.env.CAPTURES){await jeu.screenshot({path:process.env.CAPTURES+'/assoc-ecran.png'});await regie.screenshot({path:process.env.CAPTURES+'/assoc-regie.png'})}
  // Régie : même vignette (sans la consigne, déjà dans l'encadré #atype), réponse attendue et variantes acceptées.
  await regie.waitForFunction(()=>document.querySelector('#acard .slcaso'));
  const reg=await regie.evaluate(()=>({mot:document.querySelector('#acard .slcaso').textContent,cons:!!document.querySelector('#acard .slcaso-c'),rep:document.getElementById('arept').textContent,v:document.getElementById('arepv').textContent,card:R.card[1]}));
  const vs=ecran.rep.split('|');
  attendu(reg.mot===ecran.mot&&!reg.cons,'Vignette de la régie : '+reg.mot+' ≠ '+ecran.mot);
  attendu(reg.rep.toLowerCase()===vs[0]&&reg.v==='Aussi accepté : '+vs.slice(1).join(' / '),'Réponse et variantes sur la régie : '+JSON.stringify(reg));

  // Réponse longue (story 8.2, sigle développé) : plus petite, boutons de verdict toujours dans l'écran du téléphone.
  const longue=await regie.evaluate(()=>{const av=[R.card,R.disp];
    R.card=['aso:unesco',DATA.aso_sigles.items.find(i=>i[3].aso==='UNESCO')[1],4,{aso:'UNESCO'}];R.disp='UNESCO';arbRender();
    const r={l:document.getElementById('arept').dataset.l,bas:document.getElementById('bpass').getBoundingClientRect().bottom,h:innerHeight};
    [R.card,R.disp]=av;arbRender();return r});
  attendu(longue.l==='3'&&longue.bas<=longue.h,'Réponse longue sur la régie : '+JSON.stringify(longue));

  etape('bonne réponse puis « Passé » : réponse en vert, puis en rouge');
  const rep1=await jeu.evaluate(()=>repTxt(S.cur));
  await regie.click('#bok');
  await jeu.waitForFunction(r=>document.getElementById('dans').classList.contains('good')&&document.getElementById('dtxt').textContent===r,rep1);
  await jeu.clock.runFor(1600);
  await regie.waitForFunction(()=>!document.getElementById('bpass').disabled);
  const rep2=await jeu.evaluate(()=>repTxt(S.cur));
  await regie.click('#bpass');
  await jeu.waitForFunction(r=>document.getElementById('dans').classList.contains('pass')&&document.getElementById('dtxt').textContent===r,rep2);
  await jeu.clock.runFor(1500);
  await jeu.waitForFunction(()=>document.querySelector('#card .slcaso'));

  etape('2. sans consigne : consigne du type');
  await jeu.clock.resume();
  await regie.waitForSelector('#rquit:not([hidden])',{state:'attached'});
  await regie.click('#rmenu');
  await regie.click('#rquit');
  await duelSimple(jeu,regie,'test_assoc2');
  await regie.waitForFunction(()=>/Annoncez :/.test(document.getElementById('atype').textContent));
  c=await consigne(regie);
  attendu(c.txt==='🔗 Annoncez : Association, donnez le mot qui va avec.','Consigne du type avant le départ : '+JSON.stringify(c));
  await demarrer(jeu,regie);
  c=await consigne(regie);
  attendu(c.txt==='🔗 Association','Consigne du type pendant le duel : '+JSON.stringify(c));
  attendu(await jeu.evaluate(()=>document.querySelector('#card .slcaso-c').textContent)==='Donnez le mot qui va avec.','Consigne du type sur l’écran');

  etape('3. grille 2×2 : duel dans la catégorie du défenseur, avec sa consigne');
  await regie.click('#rmenu');
  await regie.click('#rquit');
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','grid');
  await regie.selectOption('#gsize','2');
  await regie.evaluate(k=>{PICK.length=0;PICK.push(...k);pickRender()},Object.keys(TEST));
  await regie.click('#gosubmit');
  await jeu.waitForSelector('#grid:not([hidden])');
  await allumerEtTirer(jeu,regie);
  await avancerJusqua(jeu,jeu,()=>!G.draw,{quoi:'fin du tirage'});
  await regie.waitForFunction(()=>document.querySelector('#rgrid:not([hidden]) [data-f^="sel"]'));
  const f=await regie.getAttribute('#rgrid [data-f^="sel"]','data-f');
  await regie.click('#rgrid [data-f="'+f+'"]');
  await regie.waitForSelector('#rgrid [data-f="duel"]');
  await regie.click('#rgrid [data-f="duel"]');
  await jeu.waitForSelector('#game:not([hidden])');
  await regie.waitForSelector('#rgo:not([hidden])');
  const def=await jeu.evaluate(()=>{const c=DATA[G.cells[G.sel].cat];return{cons:consigneDe(c),propre:!!c.consigne}});
  await regie.waitForFunction(()=>/Annoncez :/.test(document.getElementById('atype').textContent));
  c=await consigne(regie);
  const cc=def.cons.replace(/\.$/,'');
  attendu(c.txt==='🔗 Annoncez : Association, '+cc.charAt(0).toLowerCase()+cc.slice(1)+'.','Consigne du défenseur en grille : '+JSON.stringify(c)+' / '+def.cons);
  await demarrer(jeu,regie);
  c=await consigne(regie);
  attendu(c.txt===(def.propre?'🔗 '+def.cons:'🔗 Association'),'Consigne du défenseur pendant le duel : '+JSON.stringify(c));
  await regie.waitForSelector('#bok:not([disabled])');
  await regie.click('#bok');
  await avancerJusqua(jeu,jeu,()=>!document.getElementById('end').hidden,{pas:2000,max:120000,quoi:'fin du duel en grille'});
  await avancerJusqua(jeu,jeu,()=>!document.getElementById('grid').hidden&&!G.hold,{max:10000,quoi:'retour au plateau'});
  console.log('Association : stimulus en '+Math.round(ecran.px)+' px, consigne en '+Math.round(ecran.cpx)+' px ; grille : « '+def.cons+' »');
});
