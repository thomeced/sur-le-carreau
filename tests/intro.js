/* Test de l'intro « Allumage » (mode funky), story 5.6.
   Lancer depuis la racine du dépôt :   node tests/intro.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie, en suivant le temps de l'intro (SLC_INTRO.t) :
   - les 41 calques se chargent (plateau, logo, et pour l'animateur et les 12 candidats : allumé, silhouette, reflet) ;
   - à 5 s, les candidats encore dans le champ sont allumés, l'animateur est en silhouette ;
   - à 11 s, l'animateur est allumé et cadré à la taille (tête dans l'écran, bas du corps coupé) ;
   - à 14 s, l'animateur a disparu et le logo n'est pas encore allumé ;
   - à 17 s, le logo est allumé, centré et entier à l'écran, et il bat en rythme (plus grand sur le temps qu'entre deux) ;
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
  for(const n of ['host'].concat([1,2,3,4,5,6,7,8,9,10,11,12].map(k=>'cand-'+(k<10?'0':'')+k)))attendus.push(n+'.webp',n+'-nuit.webp',n+'-ref.webp');
  attendu(noms.length===41&&attendus.every(n=>noms.includes(n)),'Calques de l’intro : '+noms.join(', '));
  attendu(imgs.every(i=>i.ok),'Image non chargée : '+JSON.stringify(imgs.filter(i=>!i.ok)));

  const quand=s=>p.waitForFunction(s=>SLC_INTRO.t>=s,s,{timeout:(s+8)*1000,polling:'raf'});
  const etat=()=>p.evaluate(()=>{
    const op=e=>+getComputedStyle(e).opacity,b=e=>{const r=e.getBoundingClientRect();return{top:r.top,bot:r.bottom,h:r.height,cx:r.left+r.width/2,l:r.left,r:r.right,w:r.width}};
    const o=[...document.querySelectorAll('.slci img')],nom=i=>i.getAttribute('src').split('?')[0].split('/').pop();
    const host=o.find(i=>nom(i)==='host.webp'),nuit=o.find(i=>nom(i)==='host-nuit.webp'),logo=o.find(i=>nom(i)==='logo.webp');
    const cands=o.filter(i=>/^cand-\d\d\.webp$/.test(nom(i))).map(i=>({op:op(i),b:b(i)}));
    return{t:SLC_INTRO.t,W:innerWidth,H:innerHeight,host:{op:op(host),b:b(host)},nuit:op(nuit),logo:{op:op(logo),b:b(logo)},
      allumes:cands.filter(c=>c.op>.99&&c.b.r>0&&c.b.l<innerWidth&&c.b.top<innerHeight).length,
      eteints:cands.filter(c=>c.op<.5&&c.b.r>0&&c.b.l<innerWidth&&c.b.top<innerHeight&&c.b.h>20).length}});

  await quand(5);let e=await etat();
  attendu(e.allumes>=4&&e.eteints===0,'À 5 s, candidats allumés dans le champ : '+e.allumes+', encore éteints : '+e.eteints);
  attendu(e.host.op<.01&&e.nuit>.99,'À 5 s, l’animateur devrait être en silhouette : '+JSON.stringify({allume:e.host.op,silhouette:e.nuit}));

  await quand(11);e=await etat();
  attendu(e.host.op>.99,'À 11 s, l’animateur n’est pas allumé');
  attendu(e.host.b.top>0&&e.host.b.top<e.H*.5&&e.host.b.bot>e.H,'À 11 s, l’animateur n’est pas cadré à la taille : '+JSON.stringify(e.host.b)+' (écran '+e.H+' px)');

  await quand(14);e=await etat();
  attendu(e.host.op<.01&&e.nuit<.01,'À 14 s, l’animateur est encore visible');
  attendu(e.logo.op<.01,'À 14 s, le logo est déjà allumé');

  await quand(17.02);e=await etat();
  attendu(e.logo.op>.99,'À 17 s, le logo n’est pas allumé');
  attendu(Math.abs(e.logo.b.cx-e.W/2)<e.W*.03,'Logo pas centré : centre à '+Math.round(e.logo.b.cx)+' px pour un écran de '+e.W+' px');
  attendu(e.logo.b.l>0&&e.logo.b.r<e.W&&e.logo.b.top>0&&e.logo.b.bot<e.H,'Logo coupé : '+JSON.stringify(e.logo.b));
  const surLeTemps=e.logo.b.w;
  await quand(17.75);e=await etat();
  attendu(surLeTemps>e.logo.b.w*1.01,'Le logo ne bat pas en rythme : '+Math.round(surLeTemps)+' px sur le temps, '+Math.round(e.logo.b.w)+' px entre deux');

  await p.click('.slci-skip');
  await p.waitForFunction(()=>window.__fin&&!document.querySelector('.slci'),null,{timeout:5000});
  await pause(100);
});
