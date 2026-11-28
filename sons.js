/* Sons du jeu « Sur le carreau » : tous synthétisés avec la Web Audio API (aucun fichier audio, aucun droit à gérer).
 *
 * API : SLC_SND.play('beep' | 'go' | 'good' | 'pass' | 'end' | 'capture' | 'tick' | 'tock' | 'impact' | 'urgent' | 'gold', [n]), SLC_SND.enabled(), SLC_SND.toggle().
 *  - beep : bip du compte à rebours 3-2-1 ; go : départ ; good : bonne réponse ; pass : « passé » ; end : fin de temps ; capture : prise de territoire sur le plateau ;
 *  tick / tock : battements du tirage « Retourner sur le sol » ; impact : coup de batterie quand le candidat est tiré ; gold : carillon de la case d'or ;
 *  urgent : tic-tac des 5 dernières secondes du chrono (n = secondes restantes, de 5 à 1 : tic et tac alternés, de plus en plus aigus et forts).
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
  let ctx=null,btn=null,lock=null,geste=false;
  // Le navigateur permet-il le son ? navigator.userActivation (Chromium, Safari 16.4+), sinon un geste vu, ou un contexte déjà lancé.
  function unlocked(){
    try{if(navigator.userActivation&&navigator.userActivation.hasBeenActive)return true}catch(e){}
    if(geste&&!('userActivation' in navigator))return true;
    return !!(ctx&&ctx.state==='running');
  }
  function ac(){
    if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ctx=new C()}catch(e){return null}}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    return ctx;
  }
  // Une note : forme d'onde, fréquence (ou glissando f0→f1), début (s), durée (s), volume.
  function note(c,type,f0,f1,at,dur,vol){
    const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+0.05);
  }
  // Un bruit filtré (caisse claire, cymbale, charleston) : début (s), durée (s), volume, filtre, fréquence.
  function noise(c,at,dur,vol,type,freq){
    const t=c.currentTime+at,n=Math.ceil(c.sampleRate*(dur+0.05)),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=b;f.type=type;f.frequency.value=freq;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+dur+0.05);
  }
  const SOUNDS={
    beep:c=>note(c,'sine',660,0,0,0.18,0.25),
    go:c=>{note(c,'sine',988,0,0,0.12,0.28);note(c,'sine',1319,0,0.12,0.4,0.28)},
    good:c=>{note(c,'triangle',784,0,0,0.12,0.3);note(c,'triangle',1175,0,0.1,0.28,0.3)},
    pass:c=>{note(c,'sawtooth',260,150,0,0.3,0.18)},
    capture:c=>{note(c,'sawtooth',220,880,0,0.45,0.07);note(c,'triangle',523,0,0.3,0.45,0.22);note(c,'triangle',659,0,0.38,0.45,0.2);note(c,'triangle',784,0,0.46,0.7,0.22)},
    tick:c=>{note(c,'sine',1320,0,0,0.05,0.12);noise(c,0,0.04,0.12,'highpass',7000)},
    tock:c=>{note(c,'triangle',196,0,0,0.09,0.22);noise(c,0,0.05,0.08,'highpass',5000)},
    impact:c=>{note(c,'sine',160,38,0,0.6,0.9);noise(c,0,0.3,0.5,'bandpass',1800);noise(c,0.01,2.2,0.22,'highpass',6000);
      note(c,'sawtooth',110,0,0.02,2.1,0.06);note(c,'sawtooth',164.8,0,0.02,2.1,0.05);note(c,'triangle',220,0,0.02,2.1,0.07)},
    urgent:(c,n)=>{n=Math.max(1,Math.min(5,n||5));const k=5-n,tic=n%2===1;
      note(c,'square',tic?1100+k*80:820+k*60,0,0,0.05,0.07+k*0.02);noise(c,0,0.035,0.1+k*0.02,'highpass',tic?7000:4500);
      if(n===1)note(c,'sine',1760,0,0.09,0.12,0.12)},
    gold:c=>{[1047,1319,1568,2093].forEach((f,k)=>note(c,'triangle',f,0,k*0.09,0.5,0.2));note(c,'sine',2637,0,0.36,0.9,0.12);noise(c,0.36,0.6,0.06,'highpass',9000)},
    end:c=>{note(c,'square',150,70,0,0.9,0.2);note(c,'sawtooth',100,50,0,0.9,0.15)}
  };
  function play(name,arg){
    if(!enabled()||!SOUNDS[name])return;
    const c=ac();if(!c)return;
    try{SOUNDS[name](c,arg)}catch(e){}
  }
  // Bandeau « son bloqué » : seulement sur l'écran du jeu, sons actifs, son pas encore permis (masqué pendant l'intro, qui a son bouton).
  function lockShow(){if(!lock)return;const u=unlocked();lock.hidden=!enabled()||u;root.dataset.son=u?'ok':'bloque'}
  function show(){lockShow();if(!btn)return;const on=enabled();btn.textContent=on?'🔊':'🔇';btn.setAttribute('aria-pressed',on?'true':'false');btn.setAttribute('aria-label',on?'Couper les sons du jeu':'Activer les sons du jeu');btn.title=on?'Sons du jeu : activés':'Sons du jeu : coupés'}
  function toggle(){set(enabled()?'0':'1');show();if(enabled())play('beep')}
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
    geste=true;ac(); // créé et relancé pendant le geste : le contexte démarre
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
  window.SLC_SND={play,enabled,toggle,unlocked};
})();
