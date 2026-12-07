// Sur le carreau : sacre du gagnant et passage à la nouvelle partie (story 7.3, docs/ux.md §6.3).
/* ---------- Sacre ----------
   Après la dernière vague, la fin du générique (generique.mp3 à partir de 12,8 s) : scintillement des cases sur les coups
   du roulement (13,06 à 13,8 s), pénombre (14 à 15,5 s), carton en fondu dès 14,5 s, plein sur le coup final (16,06 s)
   avec un éclair, puis pulsations sur les échos (toutes les demi-secondes jusqu'à 19,55 s). Le carton reste affiché
   jusqu'à « Nouvelle partie ». L'image suit la musique quand elle joue ; sans musique (mode sérieux, sons coupés, lecture
   refusée), horloge du navigateur, et le son « win » est lancé pour que son accord final tombe sur le coup.
   Seules opacity et transform sont animées. Mode allégé : ni éclair ni scintillement blanc ; mouvement réduit : carton en
   fondu, sans pulsations. */
const SAC={T0:12.8,HIT:16.06,BEATS:[13.06,13.31,13.56,13.8],ECHO:[16.56,17.06,17.55,18.05,18.55,19.05,19.55],FIN:21,
  ATTENTE:600,WIN_AVANT:1.6}; // WIN_AVANT : l'accord final du son « win » arrive 1,6 s après son début
let SACRE=null;
const sacreMusique=()=>(window.SLC_INTRO_ASSETS&&window.SLC_INTRO_ASSETS['generique.mp3'])||'assets/intro/generique.mp3';
function gsacre(w){
  gsacreStop();
  const g0=G,box=$('gsacre'),card=$('gsacrec'),voile=$('gsvoile'),eclair=$('gseclair');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('gsacren').textContent=G.players[w].name;
  box.hidden=false;card.style.opacity='0';card.style.transform='scale(.9)';voile.style.opacity='0';eclair.style.opacity='0';
  const S0=SACRE={g:G,raf:0,audio:null,t0:null,fired:new Set(),attT:0,musique:false};
  const ok=()=>SACRE===S0&&G===g0;
  if(reduce){
    // Mouvement réduit : carton en fondu (0,6 s), pénombre fixe, pas de pulsations ; le son « win » seul.
    card.classList.add('fondu');voile.style.opacity='.35';void card.offsetWidth;card.style.opacity='1';card.style.transform='none';
    snd('win');return;
  }
  // Éclairs des cases (pas en mode allégé) : un calque blanc par case, au-dessus du plateau.
  const V0=GV,fl=!LITE&&V0?V0.cells.map(c=>sv('path',{d:c.d,class:'gsfl'},V0.svg)):[];
  const flash=(i,a,ms)=>{const f=fl[i];if(!f)return;f.style.setProperty('--a',a);f.style.animationDuration=ms+'ms';f.classList.remove('on');f.getBoundingClientRect();f.classList.add('on')};
  const neon=V0&&V0.svg.querySelector('.gneon');
  // Musique : mode funky avec les sons actifs.
  const avecMusique=window.SLC_SND&&SLC_SND.enabled()&&!(document.documentElement.classList.contains('slc-serieux'));
  const depart=()=>{if(S0.t0==null)S0.t0=performance.now()};
  if(avecMusique){
    try{
      const a=S0.audio=new Audio(sacreMusique());a.preload='auto';
      a.addEventListener('playing',()=>{if(!ok())return;S0.musique=true;S0.t0=performance.now()-(a.currentTime-SAC.T0)*1000});
      try{a.currentTime=SAC.T0}catch(e){}
      const p=a.play();if(p&&p.catch)p.catch(()=>{S0.audio=null;depart()});
    }catch(e){S0.audio=null}
    S0.attT=setTimeout(depart,SAC.ATTENTE); // l'image n'attend pas la musique plus de 0,6 s
  }else depart();
  const on=(t,b,d)=>Math.max(0,Math.min(1,(t-b)/d)),pop=(t,b,k)=>t>=b?Math.exp(-(t-b)*k):0;
  const fire=(k,f)=>{if(!S0.fired.has(k)){S0.fired.add(k);f()}};
  const loop=()=>{
    if(!ok())return;
    const a=S0.audio,now=performance.now();
    let t=SAC.T0;
    if(S0.t0!=null){
      t=SAC.T0+(now-S0.t0)/1000;
      // La musique joue : l'image la suit.
      if(S0.musique&&a&&!a.paused&&!a.seeking&&a.currentTime>SAC.T0-.05)t=a.currentTime;
    }
    S0.t=t;
    const sansMusique=!S0.musique;
    if(sansMusique&&S0.t0!=null&&t>=SAC.HIT-SAC.WIN_AVANT)fire('win',()=>snd('win'));
    SAC.BEATS.forEach((b,n)=>{if(t>=b)fire(b,()=>{if(sansMusique)snd(n%2?'tock':'tick');
      fl.map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,Math.ceil(fl.length*(.35+n*.15))).forEach(i=>flash(i,.9,500))})});
    if(t>=SAC.HIT)fire(SAC.HIT,()=>fl.forEach((_,i)=>flash(i,1,900)));
    SAC.ECHO.forEach(b=>{if(t>=b)fire(b,()=>fl.forEach((_,i)=>flash(i,.35,450)))});
    let p=0;[SAC.HIT,...SAC.ECHO].forEach((b,n)=>{p=Math.max(p,pop(t,b,6)*(1-n*.1))});
    voile.style.opacity=(t<SAC.HIT?.6*on(t,14,1.2):.35).toFixed(3);
    card.style.opacity=(on(t,14.5,1.4)*.85+on(t,SAC.HIT,.1)*.15).toFixed(3);
    card.style.transform='scale('+(.9+.1*on(t,14.5,1.56)+.035*p).toFixed(4)+')';
    eclair.style.opacity=LITE?'0':(.55*pop(t,SAC.HIT,8)).toFixed(3);
    if(neon)neon.style.opacity=(.5+.5*p).toFixed(3);
    if(t<SAC.FIN)S0.raf=requestAnimationFrame(loop);
    else{card.style.opacity='1';card.style.transform='none';eclair.style.opacity='0';if(neon)neon.style.opacity=''}
  };
  S0.raf=requestAnimationFrame(loop);
}
// Arrête le sacre (nouvelle partie, partie arrêtée) : musique coupée, carton masqué.
function gsacreStop(fondu){
  const S0=SACRE;SACRE=null;
  if(S0){cancelAnimationFrame(S0.raf);clearTimeout(S0.attT);
    const a=S0.audio;if(a){if(fondu&&!a.paused){const v0=a.volume,s=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-s)/fondu);a.volume=v0*(1-k);if(k<1)requestAnimationFrame(f);else a.pause()};f()}else a.pause()}}
  if(fondu)return; // le carton reste visible pendant le fondu au noir
  const box=$('gsacre');box.hidden=true;$('gsacrec').classList.remove('fondu');
  document.querySelectorAll('#gboard .gsfl').forEach(e=>e.remove());
  const n=document.querySelector('#gboard .gneon');if(n)n.style.opacity='';
}
/* ---------- Nouvelle partie ----------
   « Nouvelle partie » après le sacre (régie ou panneau « Détails ») : la musique s'éteint en 0,8 s, fondu au noir, logo
   seul au centre 2 s, puis « Partie en préparation » (toPrep) ou, pour une partie configurée sur l'écran, l'écran de
   départ (backToStart). Mouvement réduit : mêmes étapes, sans mouvement (le logo apparaît en fondu court). */
const NOUV={noir:900,logo:2000};
let NOUVT=0;
function gnouvelle(){
  if(!G||!G.over||G.nouv)return;
  G.nouv=true;gsSend(true);
  const g0=G,noir=$('gnoir'),mid=$('gmid');
  gsacreStop(800);noir.classList.add('on');
  clearTimeout(NOUVT);
  NOUVT=setTimeout(()=>{
    if(G!==g0)return;
    gsacreStop();mid.hidden=false;void mid.offsetWidth;mid.classList.add('on');snd('select');
    NOUVT=setTimeout(()=>{
      if(G!==g0)return;
      mid.classList.remove('on');mid.hidden=true;
      if(ORIGIN==='screen')backToStart();else toPrep();
      noir.classList.remove('on');
    },NOUV.logo);
  },NOUV.noir);
}
function gnouvelleStop(){clearTimeout(NOUVT);const m=$('gmid');m.classList.remove('on');m.hidden=true}
