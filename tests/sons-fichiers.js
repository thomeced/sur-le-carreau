/* Test des bruitages en fichiers (story 6.2).
   Lancer depuis la racine du dépôt :   node tests/sons-fichiers.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie :
   - les 8 fichiers de assets/sons/ sont téléchargés avec la version des fichiers (?v=) et décodés après un geste ;
   - compte à rebours (3, 2 et 1), départ, bonne réponse, fin du tirage, case d'or gagnée et utilisée jouent un fichier,
     sans oscillateur ; les autres sons (passé, buzzer, tirage, capture…) restent synthétisés ;
   - la pulsation du duel joue le battement de cœur en boucle et s'arrête quand le duel s'arrête ;
   - fichiers illisibles (ou absents) : les sons synthétisés d'origine jouent à leur place, sans erreur ;
   - la régie (#arbitre) ne télécharge aucun son.
   On n'écoute rien : on observe les nœuds Web Audio démarrés. L'écoute se fait sur la TV (docs/test-reel.md, A1.10).
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

// Espion : buffers décodés, et nœuds démarrés (oscillateurs, sources de buffer décodé, boucles).
const espion=()=>{
  const dec=new WeakSet();window.__nd={osc:0,fic:0,boucle:0,stop:0};
  const D=BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData=function(...a){return D.apply(this,a).then(d=>{dec.add(d);return d})};
  const O=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.__nd.osc++;return O.apply(this,a)};
  const S=AudioBufferSourceNode.prototype.start,T=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...a){if(dec.has(this.buffer)){window.__nd.fic++;if(this.loop)window.__nd.boucle++}return S.apply(this,a)};
  AudioBufferSourceNode.prototype.stop=function(...a){if(dec.has(this.buffer))window.__nd.stop++;return T.apply(this,a)};
};
const zero=p=>p.evaluate(()=>{for(const k in window.__nd)window.__nd[k]=0});
const nd=p=>p.evaluate(()=>({...window.__nd}));

lancer('sons-fichiers',async env=>{
  etape('téléchargement et décodage');
  const jeu=await env.page('jeu');
  await jeu.addInitScript(espion);
  await jeu.addInitScript(()=>{try{localStorage.setItem('slc-sons','1')}catch(e){}});
  const demandes=[];jeu.on('request',r=>{if(r.url().includes('/assets/sons/'))demandes.push(r.url())});
  await jeu.goto(env.url+'index.html?mode=funky');
  await jeu.waitForSelector('#hcode:text-matches("^[A-Z0-9]{4}$")');
  const v=await jeu.getAttribute('meta[name="slc-version"]','content');
  attendu(demandes.length===8,'Fichiers son demandés : '+demandes.length+' au lieu de 8');
  attendu(demandes.every(u=>u.endsWith('?v='+v)),'Fichier son sans la version des fichiers : '+demandes.find(u=>!u.endsWith('?v='+v)));
  await jeu.mouse.click(5,5); // le geste qui débloque le son et lance le décodage
  await jeu.waitForFunction(()=>SLC_SND.prets().length===8,null,{timeout:10000})
    .catch(async()=>{throw new Error('Fichiers décodés : '+(await jeu.evaluate(()=>SLC_SND.prets().join(', '))))});
  await pause(600); // carillon du déblocage

  etape('sons en fichiers');
  for(const [nom,arg] of [['beep',3],['beep',2],['beep',1],['go'],['good'],['impact'],['gold'],['bonus']]){
    await zero(jeu);
    await jeu.evaluate(([n,a])=>SLC_SND.play(n,a),[nom,arg]);
    const r=await nd(jeu);
    attendu(r.fic===1&&r.osc===0,`« ${nom}${arg?' '+arg:''} » : ${r.fic} fichier(s), ${r.osc} oscillateur(s) (attendu : 1 fichier, aucun oscillateur)`);
  }

  etape('sons restés synthétisés');
  for(const [nom,arg] of [['pass'],['urgent',3],['end'],['tick'],['tock'],['select'],['capture'],['win']]){
    await zero(jeu);
    await jeu.evaluate(([n,a])=>SLC_SND.play(n,a),[nom,arg]);
    const r=await nd(jeu);
    attendu(r.fic===0&&r.osc>0,`« ${nom} » : ${r.fic} fichier(s), ${r.osc} oscillateur(s) (attendu : synthétisé)`);
  }

  etape('pulsation du duel');
  await zero(jeu);
  await jeu.evaluate(()=>{window.__duel=true;SLC_SND.ambiance(()=>window.__duel)});
  await pause(300);
  let r=await nd(jeu);
  attendu(r.boucle===1&&r.osc===0,'Pulsation : '+r.boucle+' boucle(s), '+r.osc+' oscillateur(s)');
  await jeu.evaluate(()=>{window.__duel=false});await pause(300);
  attendu((await nd(jeu)).stop===1,'La pulsation ne s’arrête pas avec le duel');
  await zero(jeu);
  await jeu.evaluate(()=>{window.__duel=true;SLC_SND.ambiance(()=>window.__duel)});await pause(200);
  await jeu.evaluate(()=>SLC_SND.toggle());await pause(300); // sons coupés
  attendu((await nd(jeu)).stop===1,'La pulsation continue après avoir coupé les sons');
  await jeu.evaluate(()=>{window.__duel=false});

  etape('fichiers illisibles : sons synthétisés');
  const j2=await env.page('jeu sans fichiers');
  await j2.addInitScript(espion);
  await j2.addInitScript(()=>{try{localStorage.setItem('slc-sons','1')}catch(e){}});
  await j2.route('**/assets/sons/**',x=>x.fulfill({status:200,contentType:'audio/mpeg',body:'pas un son'})); // un 404 serait compté comme erreur par le navigateur
  await j2.goto(env.url+'index.html?mode=funky');
  await j2.waitForSelector('#hcode:text-matches("^[A-Z0-9]{4}$")');
  await j2.mouse.click(5,5);await pause(800);
  attendu((await j2.evaluate(()=>SLC_SND.prets().length))===0,'Des fichiers illisibles sont annoncés prêts');
  for(const [nom,arg] of [['beep',1],['go'],['good'],['impact'],['gold'],['bonus']]){
    await zero(j2);
    await j2.evaluate(([n,a])=>SLC_SND.play(n,a),[nom,arg]);
    const q=await nd(j2);
    attendu(q.fic===0&&q.osc>0,`Sans fichier, « ${nom} » ne joue pas le son synthétisé`);
  }
  await zero(j2);
  await j2.evaluate(()=>{window.__duel=true;SLC_SND.ambiance(()=>window.__duel)});await pause(900);
  attendu((await nd(j2)).osc>0,'Sans fichier, pas de pulsation synthétisée');
  await j2.evaluate(()=>{window.__duel=false});await pause(200);

  etape('la régie ne télécharge pas les sons');
  const regie=await env.page('régie');
  const dr=[];regie.on('request',x=>{if(x.url().includes('/assets/sons/'))dr.push(x.url())});
  await regie.goto(env.url+'index.html#arbitre=ABCD');
  await pause(800);
  attendu(dr.length===0,'La régie a téléchargé '+dr.length+' son(s)');
},{largeur:1920,hauteur:1080});
