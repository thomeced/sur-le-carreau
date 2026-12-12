/* Sons du jeu « Sur le carreau » : synthétisés avec la Web Audio API, et quelques bruitages en fichiers.
 *
 * Choisis par Ced sur le banc d'écoute (28/11/2026, https://claude.ai/artifact/3ayfd3kxBHusSkLGkTQm5c) : piste « Plateau »
 * (cuivres, cloches, réverbération) partout, sauf le compte à rebours et la bonne réponse en piste « Néon » (synthé sec).
 * Story 6.2 (12/12/2026, banc d'écoute https://claude.ai/artifact/FnMpKkZGgBPx38p4Yt5DQ9) : compte à rebours, départ,
 * bonne réponse, fin du tirage, case d'or gagnée et utilisée, pulsation du duel remplacés par des fichiers de
 * assets/sons/, faits avec Earshot (générateur local, sons libres de droits : ils nous appartiennent). Liste : FICHIERS.
 * Les fichiers sont téléchargés dès le chargement et décodés au premier geste ; tant qu'un fichier n'est pas prêt
 * (ou s'il manque), le son synthétisé d'origine joue à sa place.
 *
 * API : SLC_SND.play(nom, [n]), SLC_SND.ambiance(tantQue), SLC_SND.enabled(), SLC_SND.toggle(), SLC_SND.unlocked(),
 *  SLC_SND.prets() (fichiers son décodés).
 *  - beep : compte à rebours (n = 3, 2, 1 ; le 1 est plus aigu) ; go : départ ; good : bonne réponse ; pass : « passé » ;
 *    urgent : tic-tac des 5 dernières secondes (n = secondes restantes, de 5 à 1, de plus en plus appuyé) ; end : temps écoulé (buzzer) ;
 *    tick / tock : battements du tirage au sort ; impact : coup final du tirage ; select : adversaire choisi ;
 *    capture : prise de territoire ; gold : case d'or gagnée ; bonus : case d'or utilisée (+5 s) ; win : partie gagnée.
 *  - ambiance(tantQue) : pulsation discrète pendant le duel, tant que la fonction tantQue() renvoie vrai (et que les sons sont actifs).
 * Toutes les voix passent par un gain général, un compresseur et une réverbération synthétique (créés au premier son).
 * Réglage retenu dans localStorage (clé « slc-sons », « 1 » ou « 0 »). Sans réglage : actif, sauf en mode sérieux.
 * Le navigateur n'autorise le son qu'après un geste : le contexte audio est réveillé au premier clic ou à la première touche.
 * Un petit bouton 🔊/🔇 (en haut à droite) permet de couper les sons ; il n'apparaît pas sur la vue arbitre.
 * Son bloqué (story 2.9) : tant que personne n'a touché l'écran du jeu (une TV pilotée depuis le téléphone, par exemple),
 *  le navigateur reste muet. Une seule pression suffit pour toute la visite (activation « collante » du navigateur).
 *  SLC_SND.unlocked() dit si le son est permis ; l'événement « slc:son » est émis quand ça change ; un bandeau
 *  « Appuyez sur OK pour le son » (.slc-snd-lock, en haut à gauche) s'affiche tant que les sons
 *  sont actifs mais bloqués, et joue un carillon une fois débloqué. La régie en est prévenue (champ « son » du message gs).
 */
(function(){
  const KEY='slc-sons';
  const root=document.documentElement;
  const get=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}};
  const set=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
  const enabled=()=>{const v=get();return v===null?!root.classList.contains('slc-serieux'):v==='1'};
  let ctx=null,M=null,RV=null,btn=null,lock=null,geste=false;
  // Le navigateur permet-il le son ? navigator.userActivation (Chromium, Safari 16.4+), sinon un geste vu, ou un contexte déjà lancé.
  function unlocked(){
    try{if(navigator.userActivation&&navigator.userActivation.hasBeenActive)return true}catch(e){}
    if(geste&&!('userActivation' in navigator))return true;
    return !!(ctx&&ctx.state==='running');
  }
  // Contexte audio et chaîne de sortie : gain général → compresseur → haut-parleurs, plus une réverbération (bruit qui décroît, 1,8 s).
  function ac(){
    if(!ctx){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
      try{
        ctx=new C();
        M=ctx.createGain();M.gain.value=.9;
        const k=ctx.createDynamicsCompressor();k.threshold.value=-12;k.knee.value=8;k.ratio.value=4;k.attack.value=.003;k.release.value=.2;
        M.connect(k);k.connect(ctx.destination);
        const n=Math.floor(ctx.sampleRate*1.8),b=ctx.createBuffer(2,n,ctx.sampleRate);
        for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}
        RV=ctx.createConvolver();RV.buffer=b;const w=ctx.createGain();w.gain.value=.5;RV.connect(w);w.connect(M);
      }catch(e){ctx=null;return null}
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    return ctx;
  }
  /* Une voix : oscillateur (type, f, glissement vers f1 en glide s) ou bruit (noise), filtre facultatif (filt, ff → ff1, q),
     enveloppe (attaque a, durée dur, volume vol), envoi en réverbération (rev), début à « at » secondes. */
  function v(o){
    const c=ctx,t=c.currentTime+(o.at||0),d=o.dur||.2,vol=o.vol||.2,a=Math.min(o.a||.005,d*.95);
    const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    let s;
    if(o.noise){const n=Math.ceil(c.sampleRate*(d+.05)),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;s=c.createBufferSource();s.buffer=b}
    else{s=c.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f1)s.frequency.exponentialRampToValueAtTime(o.f1,t+(o.glide||d));if(o.det)s.detune.value=o.det}
    let node=s;
    if(o.filt){const f=c.createBiquadFilter();f.type=o.filt;f.frequency.setValueAtTime(o.ff||1000,t);if(o.ff1)f.frequency.exponentialRampToValueAtTime(o.ff1,t+d);f.Q.value=o.q||.7;node.connect(f);node=f}
    node.connect(g);g.connect(M);
    if(o.rev){const r=c.createGain();r.gain.value=o.rev;g.connect(r);r.connect(RV)}
    s.start(t);s.stop(t+d+.05);
  }
  const n={C2:65.4,C3:130.8,G3:196,C4:261.6,F4:349.2,G4:392,A4:440,B4:493.9,C5:523.3,D5:587.3,E5:659.3,G5:784,A5:880,C6:1046.5,D6:1174.7,E6:1318.5,G6:1568,C7:2093};
  // Briques : cloche, cuivre (3 dents de scie désaccordées, filtre qui se ferme), accord de cuivres, bloc de bois, grosse caisse, cymbale, montée de bruit, note de synthé.
  const bell=(f,at,dur,vol,rev=.3)=>{v({f,at,dur,vol,rev});v({f:f*2.76,at,dur:dur*.4,vol:vol*.35,rev});v({type:'triangle',f:f*2,at,dur:dur*.6,vol:vol*.25,rev})};
  const brass=(f,at,dur,vol,rev=.25)=>[-7,0,7].forEach(det=>v({type:'sawtooth',f,det,at,dur,vol:vol/3,a:.025,filt:'lowpass',ff:2800,ff1:600,q:1,rev}));
  const chord=(fs,at,dur,vol,rev)=>fs.forEach(f=>brass(f,at,dur,vol/fs.length*1.6,rev));
  const wood=(f,at,vol)=>{v({f,f1:f*.8,at,dur:.07,vol});v({noise:1,at,dur:.03,vol:vol*.6,filt:'bandpass',ff:f*2,q:6})};
  const kick=(at,vol,f=150)=>v({f,f1:40,at,dur:.45,vol,glide:.25});
  const crash=(at,dur,vol)=>v({noise:1,at,dur,vol,a:.002,filt:'highpass',ff:5000,rev:.4});
  const riser=(at,dur,vol)=>v({noise:1,at,dur,vol,a:dur*.9,filt:'bandpass',ff:400,ff1:5000,q:2});
  const chip=(f,at,dur,vol,type='square')=>v({type,f,at,dur,vol,filt:'lowpass',ff:4200});
  const SOUNDS={
    beep:c=>{const f=c===1?n.E6:n.A5;chip(f,0,.12,.17);v({f:f/2,dur:.15,vol:.12})}, // Néon
    go:()=>{chord([n.C5,n.E5,n.G5],0,.75,.4,.3);kick(0,.5);crash(0,.9,.12);bell(n.C6,0,.6,.14)},
    good:()=>{chip(n.C6,0,.07,.16);chip(n.G6,.07,.18,.16);v({f:3136,at:.07,dur:.1,vol:.05})}, // Néon
    pass:()=>{v({type:'triangle',f:n.F4,dur:.22,vol:.28,filt:'lowpass',ff:900,rev:.2});v({type:'triangle',f:n.C4,at:.18,dur:.45,vol:.28,filt:'lowpass',ff:700,rev:.2});v({noise:1,dur:.25,vol:.06,filt:'bandpass',ff:1200,ff1:400})},
    urgent:s=>{s=Math.max(1,Math.min(5,s||5));const k=5-s;wood(s%2?1600:1200,0,.25+k*.05);if(s<=3)kick(0,.25+k*.08,90);if(s===1)bell(n.G6,.12,.4,.15)},
    end:()=>{v({type:'square',f:98,dur:1.1,vol:.16,a:.01,filt:'lowpass',ff:1400});v({type:'square',f:103.8,dur:1.1,vol:.16,a:.01,filt:'lowpass',ff:1400});v({type:'sawtooth',f:49,dur:1.1,vol:.12,a:.01})},
    tick:()=>wood(1500,0,.28),
    tock:()=>wood(700,0,.28),
    impact:()=>{kick(0,.9,160);v({noise:1,dur:.3,vol:.45,filt:'bandpass',ff:1800});crash(0,2.2,.2);chord([n.C3,n.G3,n.C4],.02,2,.45,.45)},
    select:()=>{v({noise:1,dur:.35,vol:.18,a:.25,filt:'bandpass',ff:300,ff1:2500,q:1.5});kick(.3,.5);chord([n.C3,n.G3],.3,.5,.35,.3)},
    capture:()=>{riser(0,.6,.2);[n.C5,n.E5,n.G5,n.C6].forEach((f,i)=>bell(f,.55+i*.07,.6,.17));chord([n.C5,n.E5,n.G5],.83,1.2,.3,.35)},
    gold:()=>{[n.C5,n.D5,n.E5,n.G5,n.A5,n.C6,n.D6,n.E6,n.G6,n.C7].forEach((f,i)=>v({type:'triangle',f,at:i*.045,dur:.9,vol:.12,rev:.45}));v({noise:1,at:.45,dur:.8,vol:.05,filt:'highpass',ff:8000,rev:.4})},
    bonus:()=>{riser(0,.5,.18);bell(n.G6,.48,.6,.25);bell(n.C7,.56,.8,.2)},
    win:()=>{const I=[n.C5,n.E5,n.G5],IV=[n.F4,n.A4,n.C5],V5=[n.G4,n.B4,n.D5];
      [[I,0,.2],[I,.25,.2],[I,.5,.2],[IV,.75,.35],[V5,1.15,.35]].forEach(([c,at,d])=>{chord(c,at,d,.38,.3);kick(at,.45)});
      chord([n.C5,n.E5,n.G5,n.C6],1.6,2.4,.45,.4);kick(1.6,.7);crash(1.6,2.6,.16);
      [n.C6,n.D6,n.E6,n.G6,n.C7].forEach((f,i)=>v({type:'triangle',f,at:1.7+i*.05,dur:1.2,vol:.1,rev:.45}))}
  };
  /* Bruitages en fichiers (story 6.2) : clé → [fichier de assets/sons/, volume]. Le compte à rebours a deux fichiers :
     « beep3 » pour le 3 et le 2, « beep1 » pour le 1 (plus aigu). Volumes réglés sur l'écoute du banc, compte à rebours
     et pulsation plus bas (« pour qu'on s'entende »). */
  const FICHIERS={beep3:['compte.mp3',.5],beep1:['compte-1.mp3',.5],go:['depart.mp3',.8],good:['bonne-reponse.mp3',.8],
    impact:['tirage-fin.mp3',.8],gold:['case-or.mp3',.8],bonus:['case-or-bonus.mp3',.8],pulse:['pulsation.wav',.3]};
  const RAW={},BUF={};
  const ver=(()=>{try{return document.querySelector('meta[name="slc-version"]').content}catch(e){return ''}})();
  // Téléchargement tout de suite (pas besoin du contexte audio) ; un fichier absent ne fait qu'un avertissement.
  // Pas sur la régie (#arbitre) : le téléphone ne joue aucun son.
  for(const k in FICHIERS){
    if(!window.fetch||location.hash.startsWith('#arbitre'))break;
    RAW[k]=fetch('assets/sons/'+FICHIERS[k][0]+(ver?'?v='+ver:'')).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()})
      .catch(e=>{console.warn('Son « '+FICHIERS[k][0]+' » indisponible, son synthétisé à la place :',e.message);return null});
  }
  // Décodage, une fois le contexte audio créé (au premier son ou au premier geste).
  let decode=false;
  function decoder(){
    if(decode||!ctx)return;decode=true;
    for(const k in RAW)RAW[k].then(b=>b&&ctx.decodeAudioData(b)).then(d=>{if(d)BUF[k]=d})
      .catch(e=>console.warn('Son « '+FICHIERS[k][0]+' » illisible, son synthétisé à la place :',e&&e.message));
  }
  function joue(k){
    const c=ctx,b=BUF[k];if(!b)return false;
    const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=FICHIERS[k][1];s.connect(g);g.connect(M);s.start();
    return true;
  }
  function play(name,arg){
    if(!enabled()||!SOUNDS[name])return;
    const c=ac();if(!c)return;decoder();
    try{
      const k=name==='beep'?(arg===1?'beep1':'beep3'):name;
      if(!(FICHIERS[k]&&joue(k)))SOUNDS[name](arg);
    }catch(e){console.error('Son « '+name+' » :',e)} // signalé (les tests échouent dessus), sans casser le jeu
  }
  /* Pulsation pendant le duel (piste « Plateau », 100 battements par minute) : tambour sourd à chaque temps, charleston à
     contretemps, basse tenue sur deux temps. Volume bas (Ced : « pour qu'on s'entende »). Démarre 0,6 s après l'appel (après
     le « go ») et s'arrête dès que tantQue() est faux ou que les sons sont coupés. */
  const AMB=.4; // niveau de la pulsation synthétisée par rapport au banc d'écoute
  let ambH=null,ambS=null;
  function ambStop(){if(ambH){clearInterval(ambH);ambH=null}if(ambS){try{ambS.stop()}catch(e){}ambS=null}}
  function ambiance(tantQue){
    ambStop();
    if(!enabled()||typeof tantQue!=='function')return;
    const c=ac();if(!c)return;decoder();
    /* Story 6.2 : battement de cœur en boucle (pulsation.wav), volume FICHIERS.pulse, même départ (0,6 s) et même arrêt. */
    if(BUF.pulse){
      try{
        const s=c.createBufferSource(),g=c.createGain();s.buffer=BUF.pulse;s.loop=true;g.gain.value=FICHIERS.pulse[1];
        s.connect(g);g.connect(M);s.start(c.currentTime+.6);ambS=s;
        ambH=setInterval(()=>{let ok=false;try{ok=enabled()&&tantQue()}catch(e){}if(!ok)ambStop()},100);
        return;
      }catch(e){ambStop();console.error('Pulsation :',e);return}
    }
    const beat=60/100;let next=c.currentTime+.6,i=0;
    ambH=setInterval(()=>{
      let ok=false;try{ok=enabled()&&tantQue()}catch(e){}
      if(!ok){clearInterval(ambH);ambH=null;return}
      try{while(next<c.currentTime+.15){const o=Math.max(0,next-c.currentTime);
        v({f:70,f1:55,at:o,dur:.3,vol:.25*AMB});
        v({noise:1,at:o+beat/2,dur:.05,vol:.03*AMB,filt:'highpass',ff:8000});
        if(i%2===0)v({type:'sawtooth',f:n.C2,at:o,dur:beat*1.8,vol:.07*AMB,filt:'lowpass',ff:300});
        next+=beat;i++}}catch(e){clearInterval(ambH);ambH=null;console.error('Pulsation :',e)}
    },25);
  }
  // Bandeau « son bloqué » : seulement sur l'écran du jeu, sons actifs, son pas encore permis (masqué pendant l'intro, qui a son bouton).
  function lockShow(){if(!lock)return;const u=unlocked();lock.hidden=!enabled()||u;root.dataset.son=u?'ok':'bloque'}
  function show(){lockShow();if(!btn)return;const on=enabled();btn.textContent=on?'🔊':'🔇';btn.setAttribute('aria-pressed',on?'true':'false');btn.setAttribute('aria-label',on?'Couper les sons du jeu':'Activer les sons du jeu');btn.title=on?'Sons du jeu : activés':'Sons du jeu : coupés'}
  function toggle(){set(enabled()?'0':'1');show();if(enabled())play('beep',3)}
  function mount(){
    if(location.hash.startsWith('#arbitre')||btn)return;
    btn=document.createElement('button');btn.type='button';btn.className='slc-snd-btn';
    btn.onclick=toggle;document.body.appendChild(btn);
    lock=document.createElement('button');lock.type='button';lock.className='slc-snd-lock';lock.hidden=true;
    lock.innerHTML='<span aria-hidden="true">🔇</span> Appuyez sur <b>OK</b> pour le son';
    lock.setAttribute('aria-label','Son bloqué par le navigateur : appuyez ici pour activer le son du jeu');
    lock.onclick=()=>{lock.hidden=true}; // le geste lui-même débloque (wake), le carillon suit
    document.body.appendChild(lock);show();
    // À l'ouverture, le bandeau prend le focus si rien d'autre ne l'a : le premier OK de la télécommande tombe dessus.
    setTimeout(()=>{if(!lock.hidden&&(document.activeElement===document.body||!document.activeElement))lock.focus({preventScroll:true})},300);
  }
  let was=false;
  function wake(e){
    if(e&&e.type==='keydown'&&(e.key==='Escape'||e.keyCode===10009))return; // Échap et « Retour » de la télécommande ne comptent pas
    geste=true;ac();decoder(); // créé et relancé pendant le geste : le contexte démarre ; les fichiers son se décodent
    setTimeout(()=>{const u=unlocked();if(u===was)return;was=u;lockShow();
      document.dispatchEvent(new CustomEvent('slc:son',{detail:{ok:u}}));
      setTimeout(()=>{if(u&&enabled())play('good')},400)},0); // après le clic (un clic sur « Sérieux » coupe les sons : pas de carillon)
  }
  addEventListener('pointerdown',wake,{capture:true});addEventListener('keydown',wake,{capture:true});
  addEventListener('hashchange',()=>{if(location.hash.startsWith('#arbitre')&&btn){btn.remove();btn=null;if(lock){lock.remove();lock=null}}else mount()});
  // Le mode (funky / sérieux) est choisi après le chargement : on réaffiche l'état du bouton à ce moment.
  document.addEventListener('slc:intro-end',show);
  document.addEventListener('slc:mode',show);
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});
  // prets() : clés des fichiers son décodés (story 6.2, pour les tests)
  window.SLC_SND={play,ambiance,enabled,toggle,unlocked,prets:()=>Object.keys(BUF)};
})();
