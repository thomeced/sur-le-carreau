/* Test du son bloqué sur l'écran du jeu (story 2.9).
   Lancer depuis la racine du dépôt :   node tests/son.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Le navigateur ne joue aucun son tant que personne n'a touché l'écran du jeu (une TV pilotée depuis le téléphone).
   Vérifie, en 1920×1080 :
   - en funky, sans geste : bandeau « Appuyez sur OK pour le son » visible, d'au moins 28 px, avec le focus ;
     SLC_SND.unlocked() faux ; Échap ne débloque pas ;
   - la régie reliée affiche l'alerte #rsnd ;
   - pendant l'intro (lancée par la configuration envoyée de la régie), le bandeau est masqué et le focus est sur « Son » (OK ne doit pas passer l'intro) ;
   - Entrée (OK de la télécommande) : son permis, l'intro continue, la musique démarre, le focus revient sur « Passer »,
     et l'alerte de la régie disparaît ;
   - en sérieux (sons coupés) : ni bandeau ni alerte.
   Attention : toute commande Playwright sur une page (evaluate, waitForSelector…) la marque comme « activée » par
   l'utilisateur. Sur l'écran du jeu, navigator.userActivation est donc remplacé (addInitScript) par une imitation de
   la règle du navigateur : actif après une touche (sauf Échap) ou un clic. Le test vérifie la logique du jeu ; le vrai
   blocage se vérifie sur la TV (docs/test-reel.md).
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};
const code=p=>p.waitForSelector('#hcode:text-matches("^[A-Z0-9]{4}$")').then(()=>p.textContent('#hcode'));

const imiter=()=>{
  let a=false;
  const on=e=>{if(!(e.type==='keydown'&&e.key==='Escape'))a=true};
  addEventListener('keydown',on,{capture:true});addEventListener('pointerdown',on,{capture:true});
  // Lecture audio refusée sans geste, comme sur la TV (le navigateur des tests, lui, l'autorise).
  const lire=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){return a||this.muted?lire.call(this):Promise.reject(new DOMException('Lecture refusée','NotAllowedError'))};
  Object.defineProperty(navigator,'userActivation',{configurable:true,value:{get hasBeenActive(){return a},get isActive(){return a}}});
};

lancer('son',async env=>{
  const jeu=await env.page('jeu');
  await jeu.addInitScript(imiter);
  await jeu.goto(env.url+'index.html?mode=funky');
  const c=await code(jeu);

  etape('bandeau « son bloqué » sans geste');
  await jeu.waitForSelector('.slc-snd-lock',{state:'visible'});
  attendu(await jeu.evaluate(()=>!SLC_SND.unlocked()),'Son annoncé permis alors que personne n’a touché l’écran');
  await jeu.waitForSelector('.slc-snd-lock:focus');
  await jeu.keyboard.press('Escape');await pause(100);
  attendu(await jeu.isVisible('.slc-snd-lock')&&await jeu.isVisible('html[data-son="bloque"]'),'Échap a débloqué le son');

  etape('alerte sur la régie');
  const regie=await env.page('régie');
  await regie.addInitScript(()=>{try{localStorage.setItem('slc-guide-vu','1')}catch(e){}});
  await regie.goto(env.url+'index.html#arbitre='+c);
  await regie.waitForSelector('#rsnd',{state:'visible',timeout:20000});

  etape('intro au lancement de la partie : focus sur « Son »');
  await regie.waitForSelector('#arb #setup:not([hidden])');
  attendu(await jeu.evaluate(()=>!document.querySelector('.slci')),'Intro lancée à la connexion du téléphone');
  await regie.selectOption('#gmode','duel');
  await regie.click('#gosubmit');
  await jeu.waitForSelector('.slci-run',{timeout:20000});
  attendu(!await jeu.isVisible('.slc-snd-lock'),'Bandeau visible par-dessus l’intro');
  await jeu.waitForSelector('.slci-snd:focus',{timeout:5000}).catch(()=>{throw new Error('Le focus n’est pas sur « Son » pendant l’intro')});

  etape('OK de la télécommande');
  await jeu.keyboard.press('Enter');
  await jeu.waitForSelector('html[data-son="ok"]',{state:'attached'});
  await pause(300);
  attendu(await jeu.evaluate(()=>document.documentElement.classList.contains('slci-on')),'OK a passé l’intro au lieu d’activer le son');
  attendu(await jeu.getAttribute('.slci-snd','aria-pressed')==='true','La musique de l’intro n’a pas démarré');
  attendu(await jeu.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('slci-skip')),'Le focus n’est pas revenu sur « Passer »');
  await regie.waitForSelector('#rsnd',{state:'hidden',timeout:10000});

  etape('taille du bandeau sur une TV');
  const j3=await env.page('jeu 2');
  await j3.addInitScript(imiter);
  await j3.goto(env.url+'index.html?mode=funky');
  await j3.waitForSelector('.slc-snd-lock',{state:'visible'});
  attendu(await j3.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.slc-snd-lock')).fontSize))>=27.5,'Bandeau trop petit pour une TV');

  etape('sérieux : rien à signaler');
  const j2=await env.page('jeu sérieux');
  await j2.goto(env.url+'index.html?mode=serieux');
  await code(j2);await j2.waitForFunction(()=>typeof LINK!=='undefined'&&LINK);await pause(300);
  attendu(!await j2.isVisible('.slc-snd-lock'),'Bandeau affiché alors que les sons sont coupés');
  attendu(await j2.evaluate(()=>{let d=null;const o=LINK.send;LINK.send=(t,x)=>{if(t==='gs')d=x;o.call(LINK,t,x)};gsSend(true);LINK.send=o;return d&&d.son&&d.son.on===false}),'Le message gs ne dit pas que les sons sont coupés');
},{largeur:1920,hauteur:1080});
