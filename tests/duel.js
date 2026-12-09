/* Test du duel en bandeau (story 5.2, docs/ux.md §5.5), écran en 1920×1080, régie en 390×844.
   Lancer depuis la racine du dépôt :   node tests/duel.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie, sur un duel photo puis un duel mot à trous :
   - attente : étape ph-wait, logo seul (ni « A contre B », ni consigne, ni état de la régie, ni boutons), « Prêts ? », chronos éteints ;
   - compte à rebours : ph-cd, « X commence » et le chiffre, le chrono du joueur qui commence allumé, « Départ dans 3… » ;
   - en cours : ph-run, photo qui remplit le grand écran, niveau dans la zone de réponse ;
   - « Bonne réponse » : zone verte avec la réponse, sans étiquette, la main passe ;
   - « Passé » (mot à trous) : zone rouge avec la réponse, sans étiquette, lettres manquantes révélées ;
   - fin : ph-end, coupe et « NOM remporte le duel ! » dans le grand écran, zone violette « NOM gagne », chrono du
     vainqueur allumé ;
   - 5 indices (story 10.2) : chaque élément à 5 indices tient dans le grand écran, en 28 px au moins ;
   - à chaque étape : rien à faire défiler, aucun texte visible sous 28 px dans #game.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

const etat=jeu=>jeu.evaluate(()=>{
  const g=document.getElementById('game'),tailles=[];
  g.querySelectorAll('*').forEach(e=>{
    if(e.closest('.sr,form,#pass'))return;
    if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;
    const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
    tailles.push([parseFloat(getComputedStyle(e).fontSize),e.id||e.className||e.tagName]);
  });
  tailles.sort((a,b)=>a[0]-b[0]);
  const vis=id=>{const e=document.getElementById(id);return!!e&&e.getBoundingClientRect().height>0};
  return{ph:g.className,dans:document.getElementById('dans').className,tag:document.querySelectorAll('#dans .dtag').length,
    txt:document.getElementById('dtxt').textContent,on:[0,1].map(i=>document.getElementById('s'+i).classList.contains('on')),
    min:tailles[0],deborde:document.documentElement.scrollHeight>innerHeight+1,
    attente:vis('dwait'),cd:vis('dcd'),carte:vis('card'),fin:vis('end'),cdw:document.getElementById('dcdw').textContent,
    cdn:document.getElementById('dcdn').textContent,win:document.getElementById('win').textContent,
    names:S&&S.names,turn:S&&S.turn};
});
const verifier=(e,quoi)=>{
  attendu(!e.deborde,quoi+' : l’écran déborde en 1920×1080');
  attendu(!e.min||e.min[0]>=27.5,quoi+' : texte trop petit '+JSON.stringify(e.min));
};

async function duel(jeu,regie,cat){
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','duel');await regie.fill('#n0','Léa');await regie.fill('#n1','Hugo');
  await regie.selectOption('#cat',cat);await regie.click('#gosubmit');
  await jeu.waitForSelector('#game:not([hidden])');await regie.waitForSelector('#rgo:not([hidden])');await pause(200);
  let e=await etat(jeu);
  attendu(e.ph==='ph-wait'&&e.attente&&!e.carte&&!e.cd,'Attente : '+JSON.stringify(e));
  attendu(e.txt==='Prêts ?','Zone de réponse en attente : '+e.txt);
  const onglet=await jeu.textContent('#dcat');
  attendu(onglet===await jeu.evaluate(()=>S.cat),'Onglet de la catégorie : la catégorie seule, sans son type (« '+onglet+' »)');
  const seul=await jeu.evaluate(()=>{const w=document.getElementById('dwait');return{texte:[...w.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().height>0&&e.textContent.trim()).map(e=>e.id||e.tagName),logo:document.querySelector('#dwait .dlogo').getBoundingClientRect(),boutons:[...document.querySelectorAll('#game button')].filter(b=>b.getBoundingClientRect().height>0&&!b.closest('#end')).map(b=>b.id||b.textContent)}});
  attendu(!seul.texte.length&&!seul.boutons.length,'Attente : il ne doit rester que le logo '+JSON.stringify(seul));
  attendu(await jeu.isHidden('#arbadge'),'Attente : le badge « Régie connectée » doit être masqué');
  attendu(Math.abs(seul.logo.x+seul.logo.width/2-960)<30,'Attente : logo pas centré '+JSON.stringify(seul.logo));
  attendu(await jeu.evaluate(()=>getComputedStyle(document.querySelector('#s0 .nm')).backgroundColor===getComputedStyle(document.querySelector('#s1 .nm')).backgroundColor),'Un chrono est allumé avant le départ');
  verifier(e,'Attente');
  await regie.click('#rgo');await pause(200);
  e=await etat(jeu);
  attendu(e.ph==='ph-cd'&&e.cd&&e.cdn==='3'&&e.cdw===e.names[e.turn]+' commence'&&/Départ dans 3/.test(e.txt),'Compte à rebours : '+JSON.stringify(e));
  attendu(e.on[e.turn],'Le chrono du joueur qui commence n’est pas allumé pendant le compte à rebours');
  verifier(e,'Compte à rebours');
  await jeu.clock.runFor(3500);await jeu.waitForFunction(()=>S.started);
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+1000));await pause(200);
  e=await etat(jeu);
  attendu(e.ph==='ph-run'&&e.carte&&/Niveau 1/.test(e.txt)&&/\brun\b/.test(e.dans),'En cours : '+JSON.stringify(e));
  verifier(e,'En cours');
  return e;
}

lancer('duel',async env=>{
  const {jeu,regie}=await ouvrirEcranEtRegie(env,{});
  await regie.setViewportSize({width:390,height:844});

  etape('duel photo');
  let e=await duel(jeu,regie,'pho_outils');
  const img=await jeu.evaluate(()=>{const i=document.querySelector('#card img'),r=i.getBoundingClientRect(),s=document.querySelector('.dscreen').getBoundingClientRect();return{h:r.height,H:s.height}});
  attendu(img.h>img.H*0.85,'La photo ne remplit pas le grand écran : '+JSON.stringify(img));
  const rep=await jeu.evaluate(()=>{const a=S.cur[1].split('|')[0];return a.charAt(0).toUpperCase()+a.slice(1)});
  const avant=e.turn;
  await regie.click('#bok');await pause(150);
  e=await etat(jeu);
  attendu(/\bgood\b/.test(e.dans)&&e.tag===0&&e.txt===rep,'Bonne réponse : '+JSON.stringify(e));
  attendu(e.turn===(avant^1)&&e.on[avant^1],'La main n’est pas passée');
  verifier(e,'Bonne réponse');
  await jeu.clock.runFor(1500);await pause(100);
  e=await etat(jeu);
  attendu(/\brun\b/.test(e.dans),'La zone de réponse ne revient pas au niveau après 1,4 s : '+e.dans);

  etape('5 indices tiennent dans le grand écran (story 10.2)');
  const ind=await jeu.evaluate(()=>{const c=document.getElementById('card'),trop=[];let n=0;
    for(const k in CATEGORIES){if(CATEGORIES[k].type!=='indices')continue;
      for(const it of CATEGORIES[k].items){if(!Array.isArray(it[0])||it[0].length<5)continue;n++;
        SLC_PERSO.renderInd(c,it[0].join('\n'));
        const u=c.querySelector('ul').getBoundingClientRect(),r=c.getBoundingClientRect();
        if(u.top<r.top-1||u.bottom>r.bottom+1||parseFloat(c.querySelector('ul').style.fontSize)<28)trop.push(it[1])}}
    return{n,trop}});
  attendu(ind.n>0,'Aucun élément à 5 indices pour vérifier l’affichage');
  attendu(!ind.trop.length,'Indices qui débordent du grand écran ou trop petits : '+ind.trop.join(', '));

  etape('fin du duel');
  await jeu.evaluate(()=>{S.t[S.turn]=800});
  await jeu.clock.resume();await jeu.clock.runFor(2500);
  await jeu.waitForFunction(()=>S.over);await pause(200);
  e=await etat(jeu);
  const gagnant=e.names[e.turn^1];
  attendu(e.ph==='ph-end'&&e.fin&&e.win===gagnant+' remporte le duel !','Fin : '+JSON.stringify(e));
  attendu(/\bend\b/.test(e.dans)&&e.txt===gagnant+' gagne'&&e.tag===0,'Zone de fin : '+JSON.stringify(e));
  attendu(await jeu.evaluate(w=>getComputedStyle(document.querySelector('#s'+w+' .nm')).backgroundColor!=='rgb(38, 50, 110)',e.turn^1),'Le chrono du vainqueur n’est pas allumé');
  // Duel simple (story 7.2) : ni barre dorée ni retour automatique.
  const simple=await jeu.evaluate(()=>({barre:!document.getElementById('dprog').hidden,retour:!!S.retourT}));
  if(simple.barre||simple.retour)throw new Error('Retour automatique en duel simple : '+JSON.stringify(simple));
  const fin=await jeu.evaluate(()=>{const W=document.querySelector('#win .wl'),n=document.querySelector('#win span');return{bouton:document.getElementById('again').getBoundingClientRect().height,bilan:document.getElementById('res').classList.contains('sr'),ligne:!!W&&W.getBoundingClientRect().top>n.getBoundingClientRect().top,trouves:[...document.querySelectorAll('#game .sc')].some(e=>e.getBoundingClientRect().height>0)}});
  attendu(!fin.bouton&&fin.bilan&&fin.ligne&&!fin.trouves,'Fin épurée (pas de bouton, bilan masqué, « remporte le duel ! » à la ligne, pas de « trouvés ») : '+JSON.stringify(fin));
  verifier(e,'Fin');
  await regie.click('#rnew');

  etape('duel mot à trous : « Passé »');
  e=await duel(jeu,regie,'anatomie');
  const mot=await jeu.evaluate(()=>({rep:S.cur[1].split('|')[0],trous:[...S.disp].filter(c=>c==='_').length,nom:S.names[S.turn]}));
  await jeu.evaluate(()=>{S.t[S.turn]=20000});
  await regie.click('#bpass');await pause(150);
  e=await etat(jeu);
  attendu(/\bpass\b/.test(e.dans)&&e.tag===0&&e.txt.toLowerCase()===mot.rep.toLowerCase(),'Passé : '+JSON.stringify(e));
  const rev=await jeu.evaluate(()=>({r:document.querySelectorAll('#card .slcm-l.r').length,h:document.querySelectorAll('#card .slcm-l.h').length,
    mot:[...document.querySelectorAll('#card .slcm-l,#card .slcm-p')].map(x=>x.textContent).join('')}));
  attendu(rev.r===mot.trous&&rev.h===0&&rev.mot===mot.rep.toUpperCase().replace(/\s/g,''),'Lettres révélées : '+JSON.stringify(rev)+' pour '+JSON.stringify(mot));
  verifier(e,'Passé');
  console.log('Duel en bandeau : attente, 3-2-1, photo, bonne réponse, fin, « Passé » révélé ('+mot.rep+')');
},{largeur:1920,hauteur:1080});
