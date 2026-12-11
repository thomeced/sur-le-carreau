/* Intro « Sur le carreau » : générique animé « Allumage », version « Traversée » (stories 5.6 et 5.7), 20 s,
 * avant la préparation de la partie.
 *
 * Installation : une seule ligne dans le <head> de index.html, après la feuille de style du jeu :
 *   balise script avec src="intro.js" (sans defer ni async, pour masquer le jeu dès l'ouverture)
 * Le script charge intro.css et les calques de assets/intro/ (fabriqués par tools/intro/calques.py).
 * Mise en scène « Traversée » (validée par Ced le 29/11/2026 sur https://claude.ai/artifact/LgmWW6rNztagcA4no6eygg) :
 *   plateau dans le noir, 12 candidats en silhouette, chacun sur son carreau. Tout est calé sur les coups du générique
 *   (repérés dans le fichier, à 50 ms près) : le bord doré et le 1er rang s'allument sur le coup d'entrée (1,56 s), les
 *   autres rangs sur les coups de 2, 3, 4, 5 s et la relance de 5,43 s ; la caméra traverse l'allée ; l'animateur
 *   s'allume à 9,06 s (main au menton), puis change de pose sur les coups : bras ouvert (10,05 s), il pointe le public
 *   (10,81 s), il présente l'écran (11,81 s) ; la caméra s'arrête sur lui jusqu'à 12,1 s, puis passe à côté de son
 *   visage d'un seul mouvement lent (il sort du cadre par le côté vers 13,7 s) et arrive face à l'écran du plateau.
 *   Le logo apparaît en fondu à partir de 14,5 s (pause), s'allume en plein sur le coup de 16,06 s, puis carreaux,
 *   projecteurs et logo rebondissent avec les échos, toutes les demi-secondes, de plus en plus faiblement.
 * Synchro : l'image suit le temps de la musique dès qu'elle joue (elle l'attend au plus 0,6 s au départ) ; sans
 *   musique, elle suit l'horloge du navigateur. Avant (5.6), elle partait seule et la musique arrivait en retard.
 * Décor et sol toujours opaques : la pénombre vient d'un voile noir posé dessus (.slci-voile), sous logo et personnes.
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
 *   au lancement de la partie (et plus à la connexion du téléphone, Ced, 11/12) : intro en funky, rien en sérieux.
 *   Liens directs : ?mode=serieux et ?mode=funky (pour cette page). Une intro jouée (ou passée) est retenue pour
 *   l'onglet (sessionStorage « slc-intro-vue ») : pas rejouée aux parties suivantes ni au retour de l'éditeur.
 *   SLC_INTRO.stop() arrête une intro en cours (partie arrêtée pendant l'intro).
 * - Mouvement réduit : plan final fixe (écran et logo), 3 s.
 * - Mode allégé (classe « lite » sur <html>, TV) : ni halo sur les lignes du sol, ni faisceaux de projecteurs.
 * - Si une image ne se charge pas, l'intro est sautée.
 * - Fin de l'intro : événement « slc:intro-end » sur document, et window.SLC_INTRO_DONE = true.
 *   SLC_INTRO.t : temps écoulé dans l'intro, en secondes ; SLC_INTRO.musique : position de la musique, ou null si elle
 *   ne joue pas (pour les tests).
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

  let box=null,done=false,timer=0,t0=0,audio=null,sndBtn=null,waitA=0,tNow=0,seekT=0,seekN=0;
  /* Recaler la musique sur l'image (gros écart). Si le serveur ne permet pas d'avancer dans le fichier (pas de requêtes
     partielles), la musique repart de 0 : après 2 essais espacés d'1 s, c'est l'image qui suit la musique. */
  function caler(now,ta){
    if(seekN<2){if(now-seekT>1000){seekT=now;seekN++;try{audio.currentTime=tNow}catch(e){}}}
    else t0=now-ta*1000;
  }
  /* Synchro (story 5.7) : quand la musique démarre, l'image se cale sur elle (petit écart) ou la musique se cale sur
     l'image (gros écart : musique débloquée tard, story 2.9). Au départ, l'image attend la musique au plus 0,6 s. */
  function mkAudio(){
    if(audio)return audio;audio=new Audio(MUSIC);audio.preload='auto';
    audio.addEventListener('playing',()=>{
      if(!box||done||!t0||reduce)return;waitA=0;
      const gap=audio.currentTime-tNow;
      if(Math.abs(gap)>.25)caler(performance.now(),audio.currentTime);else t0=performance.now()-audio.currentTime*1000;
    });
    return audio;
  }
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
    mkAudio();audio.volume=1;
    try{audio.currentTime=t0?Math.max(0,tNow):0}catch(e){}
    if(t0&&!reduce)waitA=performance.now(); // l'image attend la musique (0,6 s au plus)
    const p=audio.play();showSnd(true);
    // Lecture refusée (personne n'a encore touché la TV, story 2.9) : on reste muet, et le focus passe de « Passer » à
    // « Son », pour que le premier OK de la télécommande lance la musique au lieu de passer l'intro.
    if(p&&p.catch)p.catch(()=>{waitA=0;showSnd(false);const sk=box&&box.querySelector('.slci-skip');if(sndBtn&&!done&&document.activeElement===sk)sndBtn.focus({preventScroll:true})});
  }
  function toggleSnd(){if(audio&&!audio.paused){fadeOut(250);showSnd(false);setPref(false)}else{setPref(true);soundOn()}}
  function end(){
    if(done)return;done=true;clearTimeout(timer);
    removeEventListener('keydown',onKey);removeEventListener('resize',onResize);
    fadeOut(450);
    root.classList.remove('slci-on');
    const fin=()=>{if(box)box.remove();hide.remove();window.SLC_INTRO_DONE=true;try{sessionStorage.setItem(VKEY,'1')}catch(e){}document.dispatchEvent(new CustomEvent('slc:intro-end'))};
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
  /* Temps, calés sur les coups du générique (generique.mp3, repérés par analyse du fichier) : silence jusqu'à 1,5 s,
     coup d'entrée à 1,56 s, un coup par seconde de 2 à 10 s (relances à 5,43 et 9,43 s), accents à 10,81 et 11,81 s,
     roulement de 13,06 à 13,8 s, pause de 14 à 15,5 s, relance à 15,56 s, coup final à 16,06 s, puis échos toutes les
     demi-secondes jusqu'à 19,5 s. */
  const ROWS=[1.56,2.05,3.05,4.05,5.06,5.43],HOST_T=9.06,HOST_UP=10.05,HIT=16.06,HOLD=12.1,LOGO_T=14.5;
  const POSES=[[0,1],[10.05,2],[10.81,4],[11.81,3]]; // pose de l'animateur : 1 menton, 2 bras ouvert, 3 présente, 4 pointe
  const ROLL=[13.06,13.31,13.56,13.8];
  // Pulsations : [temps, force] ; chaque coup entendu jusqu'au roulement, puis le coup final et ses échos.
  const PULS=[[2.05,1],[3.05,.62],[4.05,.62],[5.06,.71],[5.43,1],[6.06,.68],[6.44,.28],[7.06,.71],[8.06,.73],[9.06,.94],
    [9.43,.82],[10.05,.9],[10.55,.61],[10.81,1],[11.55,.47],[11.81,.84],[13.06,.44],[13.31,.63],[13.56,.53],[13.8,.57]]
    .map(c=>[c[0],.4+.6*c[1]]).concat([[16.06,1],[16.56,.92],[17.06,.82],[17.55,.7],[18.05,.58],[18.55,.44],[19.05,.3],[19.55,.18]]);
  const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,e)=>a+(b-a)*e;
  const ease=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,smooth=p=>p*p*(3-2*p);
  const on=(t,b,d=.25)=>cl((t-b)/d),pop=(t,b,k=3)=>t>=b?Math.exp(-(t-b)*k):0;
  function pulse(t){let r=0;for(const c of PULS)if(c[0]<=t)r=c[1]*Math.exp(-(t-c[0])*6);else break;return r} // dernier coup, qui décroît
  // Lumière du plateau (0 noir … 1 plein) : nuit, coup d'entrée, animateur, montée du roulement, pause, coup final.
  function ambiance(t){
    const e=on(t,1.56,.12),h=on(t,HOST_UP,.3),f=on(t,HIT,.12),brk=on(t,14,.35)*(1-f);
    const roll=ROLL.reduce((s,b)=>s+.05*on(t,b,.05),0)*(1-on(t,14,.35));
    return lerp(lerp(lerp(.16,.32,e),.62,h)+roll,1,f)-.24*brk+.1*pop(t,15.56,5)+.12*pop(t,1.56,4);
  }
  /* Caméra : 1,5 → 10,06 s, avancée régulière dans l'allée (démarrage et arrivée en douceur) jusqu'à l'animateur,
     cadré à la taille ; 10,06 → 12,1 s, arrêt sur lui, en reculant un peu pour ses gestes ; 12,1 → 15,9 s, une seule
     courbe lente (Bézier) à hauteur de visage, qui passe à côté de lui (à 0,45 m) et arrive face à l'écran du plateau,
     en s'ouvrant (focale de 1,1 à 0,83 × la hauteur : l'écran garde sa taille, la caméra étant plus près). */
  function camera(t){
    const trap=(q,a)=>q<a?q*q/(2*a*(1-a)):q<1-a?(q-a/2)/(1-a):1-(1-q)*(1-q)/(2*a*(1-a));
    const A={z:-1,y:1.8,p:.03,x:-.1},B={z:6.66,y:1.66,p:.01,x:-.22};
    if(t<10.06){const e=trap(cl((t-1.5)/(10.06-1.5)),.15);return{z:lerp(A.z,B.z,e),y:lerp(A.y,B.y,e),p:lerp(A.p,B.p,e),x:lerp(A.x,B.x,e),f:FOCALE}}
    if(t<HOLD){const e=smooth(cl((t-10.06)/(HOLD-10.06)));return{z:lerp(B.z,6.5,e),y:lerp(B.y,1.62,e),p:B.p,x:lerp(B.x,-.12,e),f:FOCALE}}
    const w=smooth(cl((t-HOLD)/(15.9-HOLD))),v=1-w,b3=(a,b,c,d)=>v*v*v*a+3*v*v*w*b+3*v*w*w*c+w*w*w*d;
    return{x:b3(-.12,-.55,-.45,0),z:b3(6.5,7.9,8.4,8.6),y:b3(1.62,1.64,2.0,LOGO_Y),p:b3(.01,0,0,0),f:b3(FOCALE,1.05,.88,.83)};
  }
  let S=null; // éléments de la scène
  function scene(){
    const q=s=>box.querySelector(s),ppl=CANDS.map((c,i)=>({X:c[0],Z:c[1],h:c[2],n:'cand-'+(i<9?'0':'')+(i+1),lt:ROWS[c[1]-2]}));
    ppl.push({X:0,Z:HOST_Z,h:1.78,n:'host-1',lt:HOST_T,host:1});
    const objs=q('.slci-objs'),mk=(tag,cls,s)=>{const e=document.createElement(tag);e.className=cls;if(s){e.src=s;e.alt=''}objs.appendChild(e);return e};
    S={decor:mk('img','slci-o',src('decor.webp')),voile:mk('div','slci-voile'),logo:mk('img','slci-o slci-logo',src('logo.webp')),flash:mk('div','slci-flash'),
       cam:q('.slci-cam'),solg:q('.slci-solg'),base:q('.slci-fbase'),lines:q('.slci-lines'),glow:q('.slci-glow'),rim:q('.slci-rim'),pool:q('.slci-pool'),
       lite:root.classList.contains('lite'),ppl};
    S.decor.style.zIndex=1;S.voile.style.zIndex=50;S.logo.style.zIndex=S.flash.style.zIndex=60; // voile : sur le sol et le décor, sous le logo et les personnes
    for(const o of ppl){
      o.sh=mk('div','slci-sh');o.sh.style.zIndex=3;
      o.ref=mk('img','slci-o',src(o.n+'-ref.webp'));o.ref.style.zIndex=4;
      o.nt=mk('img','slci-o',src(o.n+'-nuit.webp'));o.a=mk('img','slci-o',src(o.n+'.webp'));
      const z=100+2*Math.round((20-o.Z)*10);o.nt.style.zIndex=z;o.a.style.zIndex=z+1; // allumé par-dessus la silhouette
      if(o.host){ // les 4 poses : mêmes réglages, une seule visible à la fois (fondu de 80 ms aux changements)
        o.P=[{a:o.a,nt:o.nt,ref:o.ref}];
        for(let k=2;k<=4;k++){const r=mk('img','slci-o',src('host-'+k+'-ref.webp')),nt=mk('img','slci-o',src('host-'+k+'-nuit.webp')),a=mk('img','slci-o',src('host-'+k+'.webp'));
          r.style.zIndex=4;nt.style.zIndex=z;a.style.zIndex=z+1;o.P.push({a,nt,ref:r})}
      }
    }
    const ns='http://www.w3.org/2000/svg';
    for(const o of ppl){
      o.tile=document.createElementNS(ns,'path');o.tile.setAttribute('fill',o.host?'#8A4DF0':'#5B95F5');q('.slci-tiles').appendChild(o.tile);
      o.beam=document.createElementNS(ns,'path');o.beam.setAttribute('fill','url(#slci-beam)');if(!S.lite)q('.slci-beams g').appendChild(o.beam);
    }
  }
  function frame(t){
    if(!S)return;
    const W=box.clientWidth,H=box.clientHeight,C=camera(t),F=C.f*H,pu=reduce?0:pulse(t);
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
    // Lumière générale (ambiance) : rendue par le voile noir, jamais par la transparence du décor ou du sol.
    const amb=cl(ambiance(t));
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
    S.rim.setAttribute('stroke-opacity',(.9*on(t,1.56,.1)*(1+.3*pu)).toFixed(3)); // bord doré : allumé sur le coup d'entrée
    // Plateau (décor), posé au fond
    const dh=512*SC,db=P3(0,0,FOND),dt=P3(0,dh,FOND),k=(db[1]-dt[1])/40; // calque de 100 px de large → 40 px de haut
    S.decor.style.transform='translate3d('+(db[0]-50*k).toFixed(1)+'px,'+dt[1].toFixed(1)+'px,0) scale('+k.toFixed(4)+')';
    S.decor.style.opacity=1;S.voile.style.opacity=(.9*(1-amb)).toFixed(3);
    // Logo : fondu à partir de 14,5 s (jusqu'à 42 %), plein sur le coup final, puis rebondit avec les échos
    const lc=P3(0,LOGO_Y,FOND),lw=LOGO_W*F/lc[2],pre=smooth(on(t,LOGO_T,1.5));
    const lo=reduce?1:Math.max(t<HIT?.42*pre:0,cl((t-HIT)/.12));let ls=t>HIT&&!reduce?1+.12*Math.exp(-(t-HIT)*6):(reduce?1:.94+.06*pre);if(t>HIT+.3)ls*=1+.05*pu;
    const lk=lw/100*ls;
    S.logo.style.transform='translate3d('+(lc[0]-50*lk).toFixed(1)+'px,'+(lc[1]-20*lk).toFixed(1)+'px,0) scale('+lk.toFixed(4)+')';S.logo.style.opacity=lo;
    const fo=t>HIT&&!reduce?Math.max(.9*Math.exp(-(t-HIT)*3.5),.32*pu):0,fk=lw*1.9/100;
    S.flash.style.transform='translate3d('+(lc[0]-50*fk).toFixed(1)+'px,'+(lc[1]-50*fk).toFixed(1)+'px,0) scale('+fk.toFixed(4)+')';S.flash.style.opacity=fo.toFixed(3);
    // Personnes
    for(const o of S.ppl){
      const f=P3(o.X,0,o.Z),hd=P3(o.X,o.h,o.Z),lit=on(t,o.lt,o.host?.25:.12);
      // l'animateur reste allumé ; il disparaît seulement quand la caméra arrive à sa hauteur (déjà sorti du cadre)
      const off=0,gone=o.host&&!reduce?cl((.22-P3(o.X,o.h*.6,o.Z)[2])/.12):0;
      if(f[2]<.3||gone>=1){o.sh.style.opacity=0;for(const q of o.P||[o])q.a.style.opacity=q.nt.style.opacity=q.ref.style.opacity=0;o.tile.setAttribute('d','');o.beam.setAttribute('d','');continue}
      const hs=f[1]-hd[1],hpx=100*o.a.naturalHeight/o.a.naturalWidth,k=hs/hpx;
      const b=reduce?0:.007*Math.sin(t*6.283/(3.6+o.Z*.17)+o.X*2+o.Z),sw=reduce?0:.006*hs*Math.sin(t*.9+o.X*1.3+o.Z); // respiration
      const tr='translate3d('+(f[0]-50*k+sw).toFixed(1)+'px,'+(hd[1]-hs*b).toFixed(1)+'px,0) scale('+k.toFixed(4)+','+(k*(1+b)).toFixed(4)+')';
      if(gone<1){
        const rtr='translate3d('+(f[0]-50*k).toFixed(1)+'px,'+f[1].toFixed(1)+'px,0) scale('+k.toFixed(4)+')';
        const set=(q,w)=>{q.a.style.transform=q.nt.style.transform=tr;q.ref.style.transform=rtr;
          q.a.style.opacity=(w*lit*(1-off)).toFixed(3);q.nt.style.opacity=(w*(lit<1||off>0?1:0)*(1-gone)).toFixed(3);
          q.ref.style.opacity=(w*(.25+.75*lit)*(1-gone)).toFixed(3)};
        if(o.host){ // pose en cours, et fondu de 80 ms depuis la précédente
          let i=0;while(i<POSES.length-1&&t>=POSES[i+1][0])i++;
          const g=i&&!reduce?cl((t-POSES[i][0])/.08):1,w=[0,0,0,0];w[POSES[i][1]-1]+=g;if(i)w[POSES[i-1][1]-1]+=1-g;
          o.P.forEach((q,n)=>set(q,w[n]));
        }else set(o,1);
        const sa=P3(o.X,0,o.Z-.32),sb=P3(o.X,0,o.Z+.32),sw2=.95*F/f[2],sh2=Math.max(2,sa[1]-sb[1]);
        o.sh.style.transform='translate3d('+(f[0]-sw2/2).toFixed(1)+'px,'+(f[1]-sh2/2).toFixed(1)+'px,0) scale('+(sw2/100).toFixed(4)+','+(sh2/100).toFixed(4)+')';
        o.sh.style.opacity=(1-gone).toFixed(3);
      }
      // carreau allumé (il reste allumé après le départ de l'animateur) et faisceau de projecteur
      const c4=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(v=>P3(o.X+v[0],0,o.Z+v[1]));
      o.tile.setAttribute('d',c4.every(v=>v[2]>.15)?'M'+c4.map(pt).join('L')+'Z':'');
      o.tile.setAttribute('fill-opacity',Math.min(1,(o.host?.55:.42)*lit*(1+.8*pop(t,o.lt,o.host?3:2.5))*(1+(o.host?.9:.7)*pu)).toFixed(3));
      if(!S.lite){
        const b4=[[-.06,6.5],[.06,6.5],[.5,0],[-.5,0]].map(v=>P3(o.X+v[0],v[1],o.Z));
        o.beam.setAttribute('d',b4.every(v=>v[2]>.3)&&off<1?'M'+b4.map(pt).join('L')+'Z':'');
        o.beam.setAttribute('opacity',Math.min(1,lit*(1-off)*(.55+.45*pop(t,o.lt,o.host?3:2.5))*(1+.5*pu)).toFixed(3));
      }
    }
  }
  function loop(now){
    if(done||!box)return;
    if(reduce)tNow=17.5;
    else{
      if(waitA){if(now-waitA<600)t0=now-tNow*1000;else waitA=0} // en attente de la musique : l'image ne part pas sans elle
      else if(audio&&!audio.paused&&!audio.seeking&&audio.currentTime>0){ // la musique joue : l'image la suit
        const ta=audio.currentTime,tp=(now-t0)/1000,d=ta-tp;
        if(Math.abs(d)>.3)caler(now,ta);else if(Math.abs(d)>.04)t0=now-ta*1000;
      }
      tNow=(now-t0)/1000;
      if(tNow>=DUR/1000){frame(DUR/1000);end();return}
    }
    frame(tNow);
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
    sndBtn=box.querySelector('.slci-snd');if(sndBtn){sndBtn.onclick=toggleSnd;showSnd(false);mkAudio()}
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
        timer=setTimeout(end,reduce?DUR:DUR+4000); // la fin vient de la boucle (temps de l'intro) ; ceci n'est qu'un filet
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
    try{mkAudio();audio.muted=true;
      const p=audio.play();const un=()=>{try{audio.pause();audio.currentTime=0;audio.muted=false}catch(e){}};
      if(p&&p.then)p.then(un,()=>{audio.muted=false});else un()}catch(e){}
  }
  /* PRE : choix imposé pour cette page : ?mode=serieux, ?mode=funky, ou « skip » au retour de l'éditeur ou des crédits
     (l'intro déjà vue dans l'onglet n'est pas rejouée). Le jeu appelle SLC_INTRO.start() au lancement de la partie. */
  let PRE=null,started=false;
  const VKEY='slc-intro-vue';
  const q=new URLSearchParams(location.search).get('mode');
  if(q==='serieux'||q==='sérieux')PRE='serieux';
  else if(q==='funky')PRE='funky';
  // Intro déjà vue dans cet onglet (partie précédente, rechargement, retour de l'éditeur ou des crédits) : pas rejouée.
  try{if(sessionStorage.getItem(VKEY))PRE=PRE||'skip'}catch(e){}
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
  window.SLC_INTRO={start,setMode,mode,stop(){if(box&&!done)end()},get started(){return started},get t(){return box&&t0?tNow:0},
    get musique(){return audio&&!audio.paused?audio.currentTime:null}}; // musique : position de lecture (tests de synchro)
  addEventListener('hashchange',()=>{if(location.hash.startsWith('#arbitre')){if(box)end();else skipAll()}});
})();
