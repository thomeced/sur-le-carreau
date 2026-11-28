/* Intro « Sur le carreau » : générique animé « Allumage » (story 5.6), 20 s, avant la préparation de la partie.
 *
 * Installation : une seule ligne dans le <head> de index.html, après la feuille de style du jeu :
 *   balise script avec src="intro.js" (sans defer ni async, pour masquer le jeu dès l'ouverture)
 * Le script charge intro.css et les calques de assets/intro/ (fabriqués par tools/intro/calques.py).
 * Mise en scène (validée par Ced le 28/11/2026 sur https://claude.ai/artifact/883S74X4pdbZFCgvJGbKoA) :
 *   plateau dans le noir, 12 candidats en silhouette, chacun sur son carreau ; dans la première mesure, les rangs
 *   s'allument un à un (carreau, projecteur) ; la caméra traverse l'allée jusqu'à l'animateur, qui s'allume à 10 s,
 *   cadré à la taille ; elle le contourne par sa gauche (il s'éteint et s'efface), se recentre face à l'écran du plateau,
 *   et sur le coup de la musique (16 s) le logo s'allume au centre de l'écran ; carreaux, projecteurs et logo battent
 *   ensuite en rythme jusqu'à 20 s.
 * Il ne touche pas à la logique du jeu : il pose un calque par-dessus la page, puis le retire.
 *
 * - Bouton « Passer l'intro » (et touche Échap).
 * - Bouton son (générique assets/intro/generique.mp3, 20 s) : essayé par défaut ; les navigateurs bloquent le son tant
 *   que personne n'a touché l'écran : le focus passe alors sur « Son », et la musique démarre au premier geste (story 2.9).
 *   Le choix « son coupé » est retenu (localStorage « slc-intro-son »).
 * - Pas d'intro sur la vue arbitre (#arbitre).
 * - Mode « funky » (intro + son) ou « sérieux » (sans intro, fond noir épuré, classe slc-serieux sur <html>), retenu
 *   dans localStorage (« slc-mode », funky par défaut) et changé à tout moment par SLC_INTRO.setMode(m, geste) (bascule
 *   « Lancement » de l'accueil et de la régie, story 5.1 ; événement « slc:mode »). Le jeu appelle SLC_INTRO.start()
 *   une fois le téléphone (la régie) connecté : intro en funky, rien en sérieux. Liens directs : ?mode=serieux et
 *   ?mode=funky (pour cette page) ; au retour de l'éditeur ou des crédits, l'intro n'est pas rejouée.
 * - Mouvement réduit : plan final fixe (écran et logo), 3 s.
 * - Mode allégé (classe « lite » sur <html>, TV) : ni halo sur les lignes du sol, ni faisceaux de projecteurs.
 * - Si une image ne se charge pas, l'intro est sautée.
 * - Fin de l'intro : événement « slc:intro-end » sur document, et window.SLC_INTRO_DONE = true.
 *   SLC_INTRO.t : temps écoulé dans l'intro, en secondes (pour les tests).
 * - Version autonome (artefact claude.ai) : définir avant ce script window.SLC_INTRO_ASSETS = {nom de fichier: adresse},
 *   par exemple {'decor.webp': 'data:…', 'generique.mp3': 'data:…'}, et window.SLC_INTRO_CSS_INLINE = true.
 */
(function(){
  if(location.hash.startsWith('#arbitre')){window.SLC_INTRO_DONE=true;return}
  const root=document.documentElement,me=document.currentScript;
  const base=(me&&me.src?me.src.replace(/[^/]*$/,''):'');
  const src=n=>(window.SLC_INTRO_ASSETS&&window.SLC_INTRO_ASSETS[n])||base+'assets/intro/'+n;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DUR=reduce?3000:20000;

  // Le calque qui masque le jeu n'est posé qu'au lancement de l'intro (l'écran d'accueil reste visible avant).
  const hide=document.createElement('style');
  hide.textContent='html.slci-on body>main{visibility:hidden}.slci:not(.slci-ready)>*{visibility:hidden}.slci{position:fixed;inset:0;z-index:1000;background:#03040E}';
  let cssReady=Promise.resolve();
  if(!window.SLC_INTRO_CSS_INLINE){
    const l=document.createElement('link');l.rel='stylesheet';l.href=base+'intro.css'+((me&&me.src.match(/\?v=[^#]*/))||[''])[0]; // même version qu'intro.js (cache de la TV)
    cssReady=new Promise((ok,ko)=>{l.onload=ok;l.onerror=ko});
    document.head.appendChild(l);
  }

  let box=null,done=false,timer=0,t0=0,audio=null,sndBtn=null;
  const MUSIC=src('generique.mp3');
  const KEY='slc-intro-son';
  const getPref=()=>{try{return localStorage.getItem(KEY)!=='0'}catch(e){return true}}; // musique par défaut (story 2.9), sauf si coupée à la main
  const setPref=v=>{try{localStorage.setItem(KEY,v?'1':'0')}catch(e){}};
  function showSnd(on){if(!sndBtn)return;sndBtn.setAttribute('aria-pressed',on?'true':'false');sndBtn.textContent=on?'🔊 Son':'🔇 Son';sndBtn.setAttribute('aria-label',on?'Couper le son':'Activer le son')}
  function fadeOut(ms){
    if(!audio||audio.paused)return;const a=audio,v0=a.volume,s=performance.now();
    const f=()=>{const k=Math.min(1,(performance.now()-s)/ms);a.volume=v0*(1-k);if(k<1)requestAnimationFrame(f);else{a.pause();a.volume=1}};f();
  }
  function soundOn(){
    if(done||!MUSIC)return;
    if(!audio){audio=new Audio(MUSIC);audio.preload='auto'}
    audio.volume=1;
    try{audio.currentTime=t0?Math.max(0,(performance.now()-t0)/1000):0}catch(e){}
    const p=audio.play();showSnd(true);
    // Lecture refusée (personne n'a encore touché la TV, story 2.9) : on reste muet, et le focus passe de « Passer » à
    // « Son », pour que le premier OK de la télécommande lance la musique au lieu de passer l'intro.
    if(p&&p.catch)p.catch(()=>{showSnd(false);const sk=box&&box.querySelector('.slci-skip');if(sndBtn&&!done&&document.activeElement===sk)sndBtn.focus({preventScroll:true})});
  }
  function toggleSnd(){if(audio&&!audio.paused){fadeOut(250);showSnd(false);setPref(false)}else{setPref(true);soundOn()}}
  function end(){
    if(done)return;done=true;clearTimeout(timer);
    removeEventListener('keydown',onKey);removeEventListener('resize',onResize);
    fadeOut(450);
    root.classList.remove('slci-on');
    const fin=()=>{if(box)box.remove();hide.remove();window.SLC_INTRO_DONE=true;document.dispatchEvent(new CustomEvent('slc:intro-end'))};
    if(box&&box.classList.contains('slci-ready')){box.classList.add('slci-out');setTimeout(fin,500)}else fin();
  }
  function onKey(e){if(e.key==='Escape')end()}
  const load=s=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=ko;i.src=s});

  /* ---- La scène ----
     Unités : mètres. Sol quadrillé en carreaux d'1 m (lignes aux demi-mètres : chaque personne est au centre d'un
     carreau, l'allée est la colonne du milieu). Écran du plateau (decor.webp, 1280×512, coupé au pied du mur) à
     FOND m, à l'échelle SC m par pixel ; animateur à HOST_Z m. Projection : lacet, inclinaison, focale F = FOCALE ×
     hauteur de l'écran (plus serrée que l'ancienne intro : les candidats vont jusqu'au bord du cadre).
     Chaque calque (img.slci-o, 100 px de large) est placé par translate3d + scale à chaque image ; l'ordre d'empilement
     est fixé une fois pour toutes (le plus loin derrière) : rien d'autre ne change que transform et opacity. */
  const FOND=12.2,SC=.0123,HOST_Z=8,FOCALE=1.1,XM=9.5;
  const CANDS=[ // [X, Z, taille], sur les carreaux, en quinconce de part et d'autre de l'allée
    [-1,2,1.82],[2,2,1.8],[1,3,1.72],[-2,3,1.85],[-1,4,1.78],[2,4,1.7],[1,5,1.84],[-2,5,1.76],[-1,6,1.7],[2,6,1.8],[1,7,1.75],[-2,7,1.82]];
  const LOGO_Y=(512-327)*SC,LOGO_W=4.4; // logo au centre de l'écran du plateau
  /* Temps, calés sur le générique (un temps par seconde à partir de 2,06 s ; une mesure = 4 temps) : les 6 rangs
     s'allument sur les demi-temps de la première mesure, l'animateur au début de la 3e mesure, pause de 14,06 à
     16,06 s, coup final (logo) à 16,06 s. */
  const ROWS=[2.06,2.56,3.06,3.56,4.06,4.56],HOST_T=10.06,HIT=16.06;
  const GRID=[];for(let b=2.06;b<14;b++)GRID.push(b);GRID.push(16.06,17.06,18.06,19.06);
  const BAR=[2.06,6.06,10.06,16.06];
  const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,e)=>a+(b-a)*e;
  const ease=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,smooth=p=>p*p*(3-2*p);
  function pulse(t){ // battement : 1 au temps (plus fort en début de mesure), puis décroît
    let b=-1;for(const g of GRID)if(g<=t)b=g;if(b<0)return 0;
    const a=BAR.indexOf(b)>=0?1:.55,fin=b>17?Math.max(0,1-(b-17)*.3):1;return a*fin*Math.exp(-(t-b)*6);
  }
  /* Caméra : 1,5 → 10,06 s, avancée régulière dans l'allée (démarrage et arrivée en douceur) jusqu'à l'animateur,
     cadré à la taille ; 10,06 → 15,9 s, courbe qui le contourne par sa gauche, puis se recentre face à l'écran. */
  function camera(t){
    const trap=(q,a)=>q<a?q*q/(2*a*(1-a)):q<1-a?(q-a/2)/(1-a):1-(1-q)*(1-q)/(2*a*(1-a));
    const A={z:-1,y:1.8,p:.03,x:-.1},B={z:6.66,y:1.66,p:.01,x:-.22};
    if(t<HOST_T){const e=trap(cl((t-1.5)/(HOST_T-1.5)),.15);return{z:lerp(A.z,B.z,e),y:lerp(A.y,B.y,e),p:lerp(A.p,B.p,e),x:lerp(A.x,B.x,e)}}
    const u=ease(cl((t-HOST_T)/(15.9-HOST_T))),v=1-u,b3=(a,b,c,d)=>v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d;
    return{x:b3(B.x,-.7,-1.25,0),z:b3(B.z,7.0,7.5,7.4),y:lerp(B.y,LOGO_Y,smooth(u)),p:lerp(B.p,0,u)};
  }
  let S=null; // éléments de la scène
  function scene(){
    const q=s=>box.querySelector(s),ppl=CANDS.map((c,i)=>({X:c[0],Z:c[1],h:c[2],n:'cand-'+(i<9?'0':'')+(i+1),lt:ROWS[c[1]-2]}));
    ppl.push({X:0,Z:HOST_Z,h:1.78,n:'host',lt:HOST_T,host:1});
    const objs=q('.slci-objs'),mk=(tag,cls,s)=>{const e=document.createElement(tag);e.className=cls;if(s){e.src=s;e.alt=''}objs.appendChild(e);return e};
    S={decor:mk('img','slci-o',src('decor.webp')),logo:mk('img','slci-o slci-logo',src('logo.webp')),flash:mk('div','slci-flash'),
       cam:q('.slci-cam'),solg:q('.slci-solg'),base:q('.slci-fbase'),lines:q('.slci-lines'),glow:q('.slci-glow'),rim:q('.slci-rim'),pool:q('.slci-pool'),
       lite:root.classList.contains('lite'),ppl};
    S.decor.style.zIndex=1;S.logo.style.zIndex=S.flash.style.zIndex=2;
    for(const o of ppl){
      o.sh=mk('div','slci-sh');o.sh.style.zIndex=3;
      o.ref=mk('img','slci-o',src(o.n+'-ref.webp'));o.ref.style.zIndex=4;
      o.nt=mk('img','slci-o',src(o.n+'-nuit.webp'));o.a=mk('img','slci-o',src(o.n+'.webp'));
      const z=100+2*Math.round((20-o.Z)*10);o.nt.style.zIndex=z;o.a.style.zIndex=z+1; // allumé par-dessus la silhouette
    }
    const ns='http://www.w3.org/2000/svg';
    for(const o of ppl){
      o.tile=document.createElementNS(ns,'path');o.tile.setAttribute('fill',o.host?'#8A4DF0':'#5B95F5');q('.slci-tiles').appendChild(o.tile);
      o.beam=document.createElementNS(ns,'path');o.beam.setAttribute('fill','url(#slci-beam)');if(!S.lite)q('.slci-beams g').appendChild(o.beam);
    }
  }
  function frame(t){
    if(!S)return;
    const W=box.clientWidth,H=box.clientHeight,F=FOCALE*H,C=camera(t),pu=reduce?0:pulse(t);
    if(!reduce){C.x+=.035*Math.sin(t*.7)+.012*Math.sin(t*1.9);C.y+=.02*Math.sin(t*1.1+1);C.p+=.004*Math.sin(t*.8)} // caméra portée
    S.cam.style.transform='rotate('+(reduce?0:.35*Math.sin(t*.5+.4)).toFixed(3)+'deg) scale(1.04)';
    const cs=Math.sin(C.p),cc=Math.cos(C.p);
    const T3=(X,Y,Z)=>{const y=Y-C.y,z=Z-C.z;return[X-C.x,y*cc+z*cs,-y*cs+z*cc]};
    const P3=(X,Y,Z)=>{const q=T3(X,Y,Z);return[W/2+q[0]*F/q[2],H/2-q[1]*F/q[2],q[2]]};
    const pt=a=>a[0].toFixed(1)+' '+a[1].toFixed(1);
    const seg=(a,b)=>{ // segment au sol, coupé juste devant la caméra
      const da=T3(a[0],a[1],a[2])[2],db=T3(b[0],b[1],b[2])[2];if(da<.15&&db<.15)return'';
      const cut=(u,v,du,dv)=>{const k=(.15-du)/(dv-du);return u.map((x,i)=>x+(v[i]-x)*k)};
      if(da<.15)a=cut(a,b,da,db);else if(db<.15)b=cut(b,a,db,da);
      return'M'+pt(P3(a[0],a[1],a[2]))+'L'+pt(P3(b[0],b[1],b[2]))};
    // Lumière générale : plateau sombre, un peu plus clair quand l'animateur s'allume, baissé pendant la pause, plein au coup.
    const hostOn=cl((t-HOST_T)/.3),hitOn=cl((t-HIT)/.25),brk=cl((t-14.06)/.6)*(1-hitOn);
    const amb=lerp(lerp(.32,.62,hostOn),1,hitOn)-.2*brk;
    // Sol
    const zN=C.z-12;let d='';
    for(let X=-XM;X<=XM;X++)d+=seg([X,0,zN],[X,0,FOND]);
    for(let Z=Math.ceil(zN-.5)+.5;Z<=FOND;Z++)d+=seg([-XM,0,Z],[XM,0,Z]);
    S.lines.setAttribute('d',d);if(!S.lite)S.glow.setAttribute('d',d);
    const fl=P3(-XM,0,FOND),fr=P3(XM,0,FOND);
    S.base.setAttribute('d','M'+pt(fl)+'L'+pt(fr)+'L'+(W*4)+' '+(H*3)+'L'+(-W*3)+' '+(H*3)+'Z');
    S.rim.setAttribute('d',seg([-XM,0,zN],[-XM,0,FOND])+seg([-XM,0,FOND],[XM,0,FOND])+seg([XM,0,FOND],[XM,0,zN]));
    const hp=P3(0,0,HOST_Z),pw=hp[2]>.3?2.4*F/hp[2]:0;
    S.pool.setAttribute('cx',hp[0].toFixed(1));S.pool.setAttribute('cy',hp[1].toFixed(1));S.pool.setAttribute('rx',pw.toFixed(1));S.pool.setAttribute('ry',(pw*.28).toFixed(1));
    S.solg.style.opacity=lerp(lerp(.5,.8,hostOn),1,hitOn).toFixed(3);
    // Plateau (décor), posé au fond
    const dh=512*SC,db=P3(0,0,FOND),dt=P3(0,dh,FOND),k=(db[1]-dt[1])/40; // calque de 100 px de large → 40 px de haut
    S.decor.style.transform='translate3d('+(db[0]-50*k).toFixed(1)+'px,'+dt[1].toFixed(1)+'px,0) scale('+k.toFixed(4)+')';
    S.decor.style.opacity=amb.toFixed(3);
    // Logo : s'allume au coup final, puis bat en rythme
    const lc=P3(0,LOGO_Y,FOND),lw=LOGO_W*F/lc[2];
    const lo=reduce?1:cl((t-HIT)/.12);let ls=t>HIT&&!reduce?1+.12*Math.exp(-(t-HIT)*6):1;if(t>HIT+.3)ls*=1+.045*pu;
    const lk=lw/100*ls;
    S.logo.style.transform='translate3d('+(lc[0]-50*lk).toFixed(1)+'px,'+(lc[1]-20*lk).toFixed(1)+'px,0) scale('+lk.toFixed(4)+')';S.logo.style.opacity=lo;
    const fo=t>HIT&&!reduce?Math.max(.9*Math.exp(-(t-HIT)*3.5),.32*pu):0,fk=lw*1.9/100;
    S.flash.style.transform='translate3d('+(lc[0]-50*fk).toFixed(1)+'px,'+(lc[1]-50*fk).toFixed(1)+'px,0) scale('+fk.toFixed(4)+')';S.flash.style.opacity=fo.toFixed(3);
    // Personnes
    for(const o of S.ppl){
      const f=P3(o.X,0,o.Z),hd=P3(o.X,o.h,o.Z),lit=cl((t-o.lt)/.25);
      // l'animateur : son projecteur s'éteint quand la caméra le contourne, puis sa silhouette s'efface
      const off=o.host&&!reduce?cl((t-12.5)/.4):0,gone=o.host&&!reduce?cl((t-12.95)/.5):0;
      if(f[2]<.3||gone>=1){o.a.style.opacity=o.nt.style.opacity=o.ref.style.opacity=o.sh.style.opacity=0;o.tile.setAttribute('d','');o.beam.setAttribute('d','');if(f[2]<.3||!o.host)continue}
      const hs=f[1]-hd[1],hpx=100*o.a.naturalHeight/o.a.naturalWidth,k=hs/hpx;
      const b=reduce?0:.007*Math.sin(t*6.283/(3.6+o.Z*.17)+o.X*2+o.Z),sw=reduce?0:.006*hs*Math.sin(t*.9+o.X*1.3+o.Z); // respiration
      const tr='translate3d('+(f[0]-50*k+sw).toFixed(1)+'px,'+(hd[1]-hs*b).toFixed(1)+'px,0) scale('+k.toFixed(4)+','+(k*(1+b)).toFixed(4)+')';
      if(gone<1){
        o.a.style.transform=o.nt.style.transform=tr;
        o.a.style.opacity=(lit*(1-off)).toFixed(3);o.nt.style.opacity=((lit<1||off>0?1:0)*(1-gone)).toFixed(3);
        o.ref.style.transform='translate3d('+(f[0]-50*k).toFixed(1)+'px,'+f[1].toFixed(1)+'px,0) scale('+k.toFixed(4)+')';
        o.ref.style.opacity=((.25+.75*lit)*(1-gone)).toFixed(3);
        const sa=P3(o.X,0,o.Z-.32),sb=P3(o.X,0,o.Z+.32),sw2=.95*F/f[2],sh2=Math.max(2,sa[1]-sb[1]);
        o.sh.style.transform='translate3d('+(f[0]-sw2/2).toFixed(1)+'px,'+(f[1]-sh2/2).toFixed(1)+'px,0) scale('+(sw2/100).toFixed(4)+','+(sh2/100).toFixed(4)+')';
        o.sh.style.opacity=(1-gone).toFixed(3);
      }
      // carreau allumé (il reste allumé après le départ de l'animateur) et faisceau de projecteur
      const c4=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(v=>P3(o.X+v[0],0,o.Z+v[1]));
      o.tile.setAttribute('d',c4.every(v=>v[2]>.15)?'M'+c4.map(pt).join('L')+'Z':'');
      o.tile.setAttribute('fill-opacity',Math.min(1,(o.host?.55:.42)*lit*(1+.6*Math.exp(-(t-o.lt)*3)*(t>o.lt))*(1+(o.host?.9:.7)*pu)).toFixed(3));
      if(!S.lite){
        const b4=[[-.06,6.5],[.06,6.5],[.5,0],[-.5,0]].map(v=>P3(o.X+v[0],v[1],o.Z));
        o.beam.setAttribute('d',b4.every(v=>v[2]>.3)&&off<1?'M'+b4.map(pt).join('L')+'Z':'');
        o.beam.setAttribute('opacity',Math.min(1,lit*(1-off)*(.55+.45*Math.exp(-(t-o.lt)*2.5))*(1+.5*pu)).toFixed(3));
      }
    }
  }
  let tNow=0;
  function loop(now){
    if(done||!box)return;
    tNow=reduce?17.5:(now-t0)/1000;frame(tNow);
    if(!reduce)requestAnimationFrame(loop);
  }
  function onResize(){if(box&&!done)frame(tNow)} // écran redimensionné : on recalcule la scène
  function build(){
    root.classList.add('slci-on');document.head.appendChild(hide);
    box=document.createElement('div');box.className='slci';
    box.innerHTML=
      '<div class="slci-sky" aria-hidden="true"></div>'+
      '<div class="slci-cam" aria-hidden="true">'+
        '<svg class="slci-sol"><defs>'+
          '<linearGradient id="slci-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071A6A"/><stop offset="1" stop-color="#1A47D2"/></linearGradient>'+
          '<radialGradient id="slci-pool"><stop offset="0" stop-color="#9DB8FF" stop-opacity=".35"/><stop offset="1" stop-color="#9DB8FF" stop-opacity="0"/></radialGradient></defs>'+
          '<g class="slci-solg"><path class="slci-fbase" fill="url(#slci-g)"/><ellipse class="slci-pool" fill="url(#slci-pool)"/><g class="slci-tiles"></g>'+
          '<path class="slci-glow" fill="none" stroke="#8FB4FF" stroke-opacity=".14" stroke-width="7"/>'+
          '<path class="slci-lines" fill="none" stroke="#CFE0FF" stroke-opacity=".6" stroke-width="1.6"/>'+
          '<path class="slci-rim" fill="none" stroke="#F2C44E" stroke-opacity=".9" stroke-width="3"/></g></svg>'+
        '<div class="slci-objs"></div>'+
        '<svg class="slci-beams"><defs><linearGradient id="slci-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8EEFF" stop-opacity=".26"/>'+
          '<stop offset=".7" stop-color="#9DB8FF" stop-opacity=".05"/><stop offset="1" stop-color="#9DB8FF" stop-opacity="0"/></linearGradient></defs><g></g></svg>'+
      '</div>'+
      '<div class="slci-vign" aria-hidden="true"></div>'+
      '<div class="slci-black" aria-hidden="true"></div>'+
      '<div class="slci-ctrl">'+(MUSIC?'<button type="button" class="slci-snd" aria-pressed="false">🔇 Son</button>':'')+'<button type="button" class="slci-skip">Passer l’intro</button></div>';
    document.body.appendChild(box);
    box.querySelector('.slci-skip').onclick=end;
    sndBtn=box.querySelector('.slci-snd');if(sndBtn){sndBtn.onclick=toggleSnd;showSnd(false);if(!audio){audio=new Audio(MUSIC);audio.preload='auto'}}
    addEventListener('keydown',onKey);
    scene();
    const fail=setTimeout(end,8000); // réseau trop lent : on n'attend pas plus
    Promise.all([cssReady].concat([...box.querySelectorAll('img')].map(i=>load(i.src)))).then(()=>{
      clearTimeout(fail);if(done)return;
      box.classList.add('slci-ready');
      requestAnimationFrame(()=>requestAnimationFrame(now=>{
        box.classList.add('slci-run');t0=now;loop(now);addEventListener('resize',onResize);
        box.querySelector('.slci-skip').focus({preventScroll:true});
        if(getPref())soundOn();
        timer=setTimeout(end,DUR);
      }));
    },()=>{clearTimeout(fail);end()});
  }
  // ---- Mode « funky » (intro + son) ou « sérieux » (sans intro, fond noir), choisi à tout moment (story 5.1) ----
  // Plus d'écran de lancement : la bascule « Lancement » de l'accueil (et de la régie) appelle SLC_INTRO.setMode().
  const MKEY='slc-mode';
  const getMode=()=>{try{return localStorage.getItem(MKEY)==='serieux'?'serieux':'funky'}catch(e){return'funky'}};
  function serious(on){root.classList.toggle('slc-serieux',on!==false)}
  function skipAll(){ // pas d'intro : on rend la main au jeu tout de suite
    done=true;root.classList.remove('slci-on');hide.remove();
    window.SLC_INTRO_DONE=true;document.dispatchEvent(new CustomEvent('slc:intro-end'));
  }
  // Le clic sur « Funky » est le geste qui autorise le son : on « débloque » l'élément audio (utile sur iPhone et sur la TV).
  function prime(){
    if(!MUSIC||audio)return;
    try{audio=new Audio(MUSIC);audio.preload='auto';audio.muted=true;
      const p=audio.play();const un=()=>{try{audio.pause();audio.currentTime=0;audio.muted=false}catch(e){}};
      if(p&&p.then)p.then(un,()=>{audio.muted=false});else un()}catch(e){}
  }
  /* PRE : choix imposé pour cette page : ?mode=serieux, ?mode=funky, ou « skip » au retour de l'éditeur ou des crédits
     (l'intro n'est pas rejouée). Le jeu appelle SLC_INTRO.start() quand le téléphone (la régie) est connecté. */
  let PRE=null,started=false;
  const q=new URLSearchParams(location.search).get('mode');
  if(q==='serieux'||q==='sérieux')PRE='serieux';
  else if(q==='funky')PRE='funky';
  try{if(sessionStorage.getItem('slc-retour')){sessionStorage.removeItem('slc-retour');PRE=PRE||'skip'}}catch(e){}
  const mode=()=>PRE==='serieux'||PRE==='funky'?PRE:getMode();
  serious(mode()==='serieux');
  function setMode(m,geste){
    if(m!=='funky'&&m!=='serieux')return;
    if(PRE!=='skip')PRE=null;
    try{localStorage.setItem(MKEY,m);localStorage.setItem('slc-sons',m==='funky'?'1':'0')}catch(e){}
    setPref(m==='funky');serious(m==='serieux');
    if(m==='funky'&&geste)prime();
    if(m==='serieux'&&box&&!done)end(); // intro en cours : on l'arrête
    document.dispatchEvent(new CustomEvent('slc:mode',{detail:m}));
  }
  function start(){
    if(started)return;started=true;
    if(PRE==='skip'||mode()==='serieux')return skipAll();
    build();
  }
  // Son débloqué pendant l'intro (premier geste sur l'écran du jeu) : la musique démarre là où en est l'intro.
  document.addEventListener('slc:son',e=>{
    if(!box||done||!e.detail||!e.detail.ok||!getPref())return;
    if(!audio||audio.paused)soundOn();
    const sk=box.querySelector('.slci-skip');if(sk&&document.activeElement===sndBtn)sk.focus({preventScroll:true});
  });
  window.SLC_INTRO={start,setMode,mode,get started(){return started},get t(){return box&&t0?tNow:0}};
  addEventListener('hashchange',()=>{if(location.hash.startsWith('#arbitre')){if(box)end();else skipAll()}});
})();
