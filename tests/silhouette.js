/* Test du type « silhouette » et de la catégorie « Pays en silhouette » (story 8.4).
   Lancer depuis la racine du dépôt :   node tests/silhouette.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Écran du jeu en 1920×1080, régie en 390×844 :
   - catégorie chargée : 60 pays, 12 par niveau, chaque forme présente dans SILHOUETTES ; un code sans forme est
     ignoré par normItem ;
   - duel simple : consigne « 🗺️ Annoncez : Silhouette, trouvez le pays. » avant le départ, « 🗺️ Silhouette » pendant ;
   - écran : la silhouette du pays tiré (même tracé que SILHOUETTES), en SVG, aux proportions du pays (ratio), d'au moins
     300 px de haut ou 400 px de large, dans le cadre, sans aucun texte, halo hors mode allégé et aucun en mode allégé ;
   - régie : la même silhouette dans la vignette, dans ses 120 px, et la réponse attendue avec ses variantes ;
   - « Bonne réponse » : le nom du pays en vert, puis la silhouette suivante.
   `CAPTURES=dossier` enregistre l'écran et la régie. Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

lancer('silhouette',async env=>{
  const {jeu,regie}=await ouvrirEcranEtRegie(env);
  await jeu.setViewportSize({width:1920,height:1080});
  await regie.setViewportSize({width:390,height:844});

  etape('catégorie chargée');
  const cat=await jeu.evaluate(()=>{const d=DATA.pays_silhouette;return{type:d&&d.type,n:d&&d.items.length,
    niv:LVLS.map(l=>d.items.filter(i=>i[2]===l).length),formes:d.items.every(i=>SILHOUETTES[i[3].sil]&&SILHOUETTES[i[3].sil].d.length>50),
    faux:normItem('silhouette',['ZZZ','Nulle part',1]),dom:domaineDe('pays_silhouette'),t:TYPES.silhouette}});
  attendu(cat.type==='silhouette'&&cat.n===60&&cat.niv.every(x=>x===12),'Catégorie : '+JSON.stringify(cat));
  attendu(cat.formes&&cat.faux===null&&cat.dom==='geo','Formes, code inconnu ou domaine : '+JSON.stringify(cat));
  attendu(cat.t&&cat.t.nom==='Silhouette'&&cat.t.icone==='🗺️','Type : '+JSON.stringify(cat.t));

  etape('duel simple : consigne');
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.selectOption('#gmode','duel');
  await regie.fill('#n0','Léa');
  await regie.fill('#n1','Tom');
  await regie.selectOption('#cat','pays_silhouette');
  await regie.click('#gosubmit');
  await jeu.waitForSelector('#game:not([hidden])');
  await regie.waitForSelector('#rgo:not([hidden])');
  await regie.waitForFunction(()=>/Annoncez :/.test(document.getElementById('atype').textContent));
  let c=await regie.textContent('#atype');
  attendu(c==='🗺️ Annoncez : Silhouette, trouvez le pays.','Consigne avant le départ : '+c);
  const anim=await regie.textContent('#ranim');
  attendu(/un pays, vu du ciel/.test(anim),'Réplique d’animation du type : '+anim);

  await regie.click('#rgo');
  for(let t=0;t<20&&!(await jeu.evaluate(()=>/de jouer/.test(document.getElementById('who').textContent)));t++){await jeu.clock.runFor(500);await pause(40)}
  await jeu.clock.pauseAt(await jeu.evaluate(()=>Date.now()+1000));
  await regie.waitForFunction(()=>document.getElementById('atype').classList.contains('mini'));
  c=await regie.textContent('#atype');
  attendu(c==='🗺️ Silhouette','Consigne pendant le duel : '+c);

  etape('écran : la silhouette du pays tiré');
  const ecran=await jeu.evaluate(()=>{const k=document.getElementById('card'),s=k.querySelector('svg.slcsil'),p=s&&s.querySelector('path');
    if(!p)return{cls:k.className};const r=s.getBoundingClientRect(),K=k.closest('.dscreen').getBoundingClientRect(),bb=p.getBoundingClientRect(),f=SILHOUETTES[S.cur[3].sil];
    return{cls:k.className,code:S.cur[3].sil,egal:p.getAttribute('d')===f.d,ratio:f.ratio,vu:bb.width/bb.height,w:bb.width,h:bb.height,
      dedans:bb.left>=K.left&&bb.right<=K.right&&bb.top>=K.top&&bb.bottom<=K.bottom,texte:k.textContent.trim(),cache:s.getAttribute('aria-hidden'),
      filtre:getComputedStyle(s).filter,regle:p.getAttribute('fill-rule'),fond:getComputedStyle(p).fill}});
  attendu(ecran.cls==='sil'&&ecran.egal,'Silhouette sur l’écran : '+JSON.stringify(ecran));
  attendu(Math.abs(ecran.vu/ecran.ratio-1)<0.08,'Proportions du pays non respectées : '+JSON.stringify(ecran));
  attendu((ecran.h>=300||ecran.w>=400)&&ecran.dedans,'Silhouette trop petite ou hors du cadre : '+JSON.stringify(ecran));
  attendu(ecran.texte===''&&ecran.cache==='true'&&ecran.regle==='evenodd','Texte ou attributs : '+JSON.stringify(ecran));
  attendu(/drop-shadow/.test(ecran.filtre),'Halo attendu hors mode allégé : '+ecran.filtre);
  const lite=await jeu.evaluate(()=>{document.documentElement.classList.add('lite');const f=getComputedStyle(document.querySelector('#card svg')).filter;document.documentElement.classList.remove('lite');return f});
  attendu(lite==='none','Filtre en mode allégé : '+lite);

  etape('régie : même silhouette et réponse attendue');
  await regie.waitForFunction(()=>document.querySelector('#acard svg.slcsil path'));
  const reg=await regie.evaluate(()=>{const k=document.getElementById('acard'),p=k.querySelector('path'),bb=p.getBoundingClientRect(),K=k.getBoundingClientRect();
    return{d:p.getAttribute('d'),dedans:bb.left>=K.left-1&&bb.right<=K.right+1&&bb.top>=K.top-1&&bb.bottom<=K.bottom+1,taille:Math.max(bb.width,bb.height),
      rep:document.getElementById('arept').textContent,v:document.getElementById('arepv').textContent,card:R.card[1]}});
  const dEcran=await jeu.evaluate(()=>SILHOUETTES[S.cur[3].sil].d);
  attendu(reg.d===dEcran&&reg.dedans&&reg.taille>=80,'Vignette de la régie : '+JSON.stringify({...reg,d:reg.d.length}));
  const vs=reg.card.split('|');
  attendu(reg.rep===vs[0]&&reg.v===(vs.length>1?'Aussi accepté : '+vs.slice(1).join(' / '):''),'Réponse sur la régie : '+JSON.stringify({rep:reg.rep,v:reg.v,card:reg.card}));
  if(process.env.CAPTURES){await jeu.screenshot({path:process.env.CAPTURES+'/sil-ecran.png'});await regie.screenshot({path:process.env.CAPTURES+'/sil-regie.png'})}

  etape('bonne réponse : nom du pays en vert, puis silhouette suivante');
  const rep=await jeu.evaluate(()=>repTxt(S.cur)),avant=ecran.code;
  await regie.click('#bok');
  await jeu.waitForFunction(r=>document.getElementById('dans').classList.contains('good')&&document.getElementById('dtxt').textContent===r,rep);
  await jeu.clock.runFor(1600);
  await jeu.waitForFunction(a=>{const p=document.querySelector('#card svg.slcsil path');return p&&S.cur[3].sil!==a&&p.getAttribute('d')===SILHOUETTES[S.cur[3].sil].d},avant);
  console.log('Silhouette : '+ecran.code+' en '+Math.round(ecran.w)+'×'+Math.round(ecran.h)+' px (ratio '+ecran.ratio+'), vignette '+Math.round(reg.taille)+' px');
});
