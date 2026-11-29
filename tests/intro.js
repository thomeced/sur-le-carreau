/* Test de l'intro « Allumage », version « Traversée » (mode funky), stories 5.6 et 5.7.
   Lancer depuis la racine du dépôt :   node tests/intro.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie, en suivant le temps de l'intro (SLC_INTRO.t) :
   - les 50 calques se chargent (plateau, logo ; pour les 12 candidats et les 4 poses de l'animateur : allumé,
     silhouette, reflet) ; le plateau est opaque et n'est jamais rendu transparent (la pénombre vient du voile) ;
   - à 6 s (tous les rangs allumés : le dernier à 5,43 s), les candidats encore dans le champ sont allumés, l'animateur est en silhouette, main au menton ;
   - à 9,5 s, l'animateur est allumé (main au menton) ; à 11 s, il pointe le public, cadré à la taille ;
     à 12 s, il présente l'écran ; une seule pose visible à la fois ;
   - à 14 s, l'animateur n'est plus à l'image et le logo est éteint ; à 15,4 s, le logo apparaît en fondu ;
   - à 17,1 s, le logo est allumé, centré et entier, et il rebondit sur l'écho de 17,06 s (plus grand qu'à 17,45 s) ;
   - si la musique joue, l'image la suit (écart de moins de 0,1 s) ;
   - « Passer l'intro » rend la main au jeu. Durée : ~20 s. */
const {lancer,pause}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

lancer('intro',async env=>{
  const p=await env.page('écran');
  await p.goto(env.url+'index.html?mode=funky');
  await p.evaluate(()=>{window.__fin=false;document.addEventListener('slc:intro-end',()=>window.__fin=true);SLC_INTRO.start()});
  await p.waitForSelector('.slci.slci-ready',{timeout:15000});
  const imgs=await p.evaluate(()=>[...document.querySelectorAll('.slci img')].map(i=>({src:i.getAttribute('src').split('?')[0].split('/').pop(),ok:i.complete&&i.naturalWidth>0})));
  const noms=imgs.map(i=>i.src);
  const attendus=['decor.webp','logo.webp'];
  for(const n of [1,2,3,4].map(k=>'host-'+k).concat([1,2,3,4,5,6,7,8,9,10,11,12].map(k=>'cand-'+(k<10?'0':'')+k)))attendus.push(n+'.webp',n+'-nuit.webp',n+'-ref.webp');
  attendu(noms.length===50&&attendus.every(n=>noms.includes(n)),'Calques de l’intro ('+noms.length+') : '+noms.join(', '));
  attendu(imgs.every(i=>i.ok),'Image non chargée : '+JSON.stringify(imgs.filter(i=>!i.ok)));

  const quand=s=>p.waitForFunction(s=>SLC_INTRO.t>=s,s,{timeout:(s+8)*1000,polling:'raf'});
  const etat=()=>p.evaluate(()=>{
    const op=e=>+getComputedStyle(e).opacity,b=e=>{const r=e.getBoundingClientRect();return{top:r.top,bot:r.bottom,h:r.height,cx:r.left+r.width/2,l:r.left,r:r.right,w:r.width}};
    const o=[...document.querySelectorAll('.slci img')],nom=i=>i.getAttribute('src').split('?')[0].split('/').pop(),un=n=>o.find(i=>nom(i)===n);
    const poses=[1,2,3,4].map(k=>({a:op(un('host-'+k+'.webp')),nuit:op(un('host-'+k+'-nuit.webp')),b:b(un('host-'+k+'.webp'))}));
    const vu=x=>x.r>0&&x.l<innerWidth&&x.top<innerHeight&&x.bot>0;
    const cands=o.filter(i=>/^cand-\d\d\.webp$/.test(nom(i))).map(i=>({op:op(i),b:b(i)}));
    return{t:SLC_INTRO.t,musique:SLC_INTRO.musique,W:innerWidth,H:innerHeight,poses,
      hoteVisible:poses.some(q=>(q.a>.01||q.nuit>.01)&&vu(q.b)),
      decor:op(un('decor.webp')),logo:{op:op(un('logo.webp')),b:b(un('logo.webp'))},
      allumes:cands.filter(c=>c.op>.99&&vu(c.b)).length,
      eteints:cands.filter(c=>c.op<.5&&vu(c.b)&&c.b.h>20).length}});
  const pose=(e,k,quoi)=>{
    attendu(e.poses[k-1].a>.99,quoi+' : pose '+k+' pas allumée ('+JSON.stringify(e.poses.map(q=>q.a))+')');
    attendu(e.poses.every((q,i)=>i===k-1||q.a<.01&&q.nuit<.01),quoi+' : plusieurs poses visibles '+JSON.stringify(e.poses.map(q=>[q.a,q.nuit])));
  };
  const synchro=(e,quoi)=>{if(e.musique!=null)attendu(Math.abs(e.musique-e.t)<.1,quoi+' : image à '+e.t.toFixed(2)+' s, musique à '+e.musique.toFixed(2)+' s')};

  await quand(6);let e=await etat();
  attendu(e.allumes>=4&&e.eteints===0,'À 6 s, candidats allumés dans le champ : '+e.allumes+', encore éteints : '+e.eteints);
  attendu(e.poses[0].a<.01&&e.poses[0].nuit>.99,'À 6 s, l’animateur devrait être en silhouette, main au menton : '+JSON.stringify(e.poses[0]));
  attendu(e.decor>.99,'À 6 s, le plateau est transparent : '+e.decor);
  synchro(e,'À 6 s');

  await quand(9.5);e=await etat();pose(e,1,'À 9,5 s');
  await quand(11);e=await etat();pose(e,4,'À 11 s');
  const hb=e.poses[3].b;
  attendu(hb.top>0&&hb.top<e.H*.5&&hb.bot>e.H,'À 11 s, l’animateur n’est pas cadré à la taille : '+JSON.stringify(hb)+' (écran '+e.H+' px)');
  synchro(e,'À 11 s');
  await quand(12);e=await etat();pose(e,3,'À 12 s');

  await quand(14);e=await etat();
  attendu(!e.hoteVisible,'À 14 s, l’animateur est encore à l’image');
  attendu(e.logo.op<.01,'À 14 s, le logo est déjà allumé');
  attendu(e.decor>.99,'À 14 s, le plateau est transparent : '+e.decor);
  await quand(15.4);e=await etat();
  attendu(e.logo.op>.15&&e.logo.op<.5,'À 15,4 s, le logo devrait apparaître en fondu : '+e.logo.op);

  await quand(17.1);e=await etat();
  attendu(e.logo.op>.99,'À 17,1 s, le logo n’est pas allumé');
  attendu(Math.abs(e.logo.b.cx-e.W/2)<e.W*.03,'Logo pas centré : centre à '+Math.round(e.logo.b.cx)+' px pour un écran de '+e.W+' px');
  attendu(e.logo.b.l>0&&e.logo.b.r<e.W&&e.logo.b.top>0&&e.logo.b.bot<e.H,'Logo coupé : '+JSON.stringify(e.logo.b));
  const surLeTemps=e.logo.b.w;
  await quand(17.45);e=await etat();
  attendu(surLeTemps>e.logo.b.w*1.01,'Le logo ne rebondit pas sur l’écho : '+Math.round(surLeTemps)+' px sur le temps, '+Math.round(e.logo.b.w)+' px entre deux');
  synchro(e,'À 17,45 s');
  console.log('   musique pendant le test : '+(e.musique==null?'muette (horloge du navigateur)':'joue, image calée dessus'));

  await p.click('.slci-skip');
  await p.waitForFunction(()=>window.__fin&&!document.querySelector('.slci'),null,{timeout:5000});
  await pause(100);
});
