/* Test des spécialistes (story 9.1) : catégorie attribuée à un joueur, régie en 390×844, écran en 1920×1080.
   Lancer depuis la racine du dépôt :   node tests/specialistes.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Vérifie :
   - « Joueurs et spécialités » : une liste « Catégorie » par joueur (« Au hasard » par défaut, libellé « Catégorie de NOM ») ;
     attribuer une catégorie l'ajoute aux catégories de la partie (grille pleine : une catégorie libre est retirée),
     la puce porte le nom du joueur, la catégorie est grisée chez les autres, le bouton compte les spécialistes ;
   - « Nouveau tirage » et « Retirer au hasard » gardent les catégories attribuées ; ✕ sur l'une d'elles remet le joueur au hasard ;
   - un joueur caché par une grille réduite retrouve nom et spécialité quand la grille regrandit ;
   - « Tout remettre au hasard » ; mémoire après rechargement de la régie (localStorage slc-joueurs) ;
   - applyCfg refuse une catégorie attribuée deux fois ou absente de la partie ;
   - partie lancée depuis la régie : chaque spécialiste a sa catégorie sur sa case, réplique « spécialistes » à présenter.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,ouvrirEcranEtRegie,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

lancer('specialistes',async env=>{
  const {jeu,regie}=await ouvrirEcranEtRegie(env,{});
  await jeu.setViewportSize({width:1920,height:1080});
  await regie.setViewportSize({width:390,height:844});
  await regie.waitForSelector('#arb #setup:not([hidden])');
  const taille=t=>regie.locator('#setup .segw[aria-label="Taille de la grille"] button').filter({hasText:t+'×'+t}).click();
  const pick=()=>regie.evaluate(()=>PICK.slice());
  const lab=k=>regie.evaluate(k=>DATA[k].label,k);

  etape('liste des joueurs');
  await taille(2);
  await regie.click('#ptrim'); // 16 catégories du 4×4 → 4
  attendu((await regie.textContent('#gnbtn'))==='Joueurs et spécialités','Bouton : '+await regie.textContent('#gnbtn'));
  await regie.click('#gnbtn');
  attendu(await regie.locator('#gnames .gpl').count()===4&&await regie.locator('#gnames select').count()===4,'4 joueurs attendus');
  attendu(await regie.inputValue('#gs0')===''&&(await regie.locator('#gs0 option').first().textContent()).includes('Au hasard'),'« Au hasard » par défaut');
  for(const [i,n] of [[0,'Léa'],[1,'Tom'],[2,'Papa'],[3,'Zoé']]){await regie.fill('#gn'+i,n);await regie.dispatchEvent('#gn'+i,'change')}
  attendu(await regie.getAttribute('#gs0','aria-label')==='Catégorie de Léa','Libellé de la liste : '+await regie.getAttribute('#gs0','aria-label'));
  const w=await regie.evaluate(()=>document.querySelector('#gnames .gpl').getBoundingClientRect().right);
  attendu(w<=390,'Ligne de joueur plus large que le téléphone : '+w);

  etape('attribution');
  const p0=await pick();
  const [A,B]=await regie.evaluate(p=>Object.keys(DATA).filter(k=>!p.includes(k)).slice(0,2),p0);
  await regie.selectOption('#gs0',A);
  let p=await pick();
  attendu(p.length===4&&p.includes(A),'Spécialité A absente des catégories : '+p);
  attendu(p.filter(k=>!p0.includes(k)).length===1,'Une seule catégorie devait être remplacée');
  attendu((await regie.textContent('#pnote')).startsWith(await lab(A)+' attribuée à Léa, '),'Note : '+await regie.textContent('#pnote'));
  await regie.selectOption('#gs2',B);
  p=await pick();
  attendu(p.length===4&&p.includes(A)&&p.includes(B),'Spécialités A et B : '+p);
  const puces=await regie.evaluate(()=>[...document.querySelectorAll('#pchosen .chip.spec .cn')].map(c=>c.textContent));
  attendu(puces.length===2&&puces.includes(await lab(A)+' · Léa')&&puces.includes(await lab(B)+' · Papa'),'Puces : '+puces);
  const opt=await regie.evaluate(B=>{const o=document.querySelector('#gs0 option[value="'+B+'"]');return{d:o.disabled,t:o.textContent}},B);
  attendu(opt.d&&opt.t.endsWith(' · Papa'),'B pas grisée chez Léa : '+JSON.stringify(opt));
  attendu(await regie.evaluate(()=>document.querySelectorAll('#gnames .gpl.spec').length)===2,'Liseré des spécialistes');
  await regie.click('#gnbtn');
  attendu((await regie.textContent('#gnbtn'))==='Joueurs et spécialités · 2','Compteur : '+await regie.textContent('#gnbtn'));
  await regie.click('#gnbtn');

  etape('nouveau tirage, retrait');
  for(let k=0;k<4;k++){await regie.click('#pdraw');p=await pick();attendu(p.length===4&&p.includes(A)&&p.includes(B),'Nouveau tirage sans les spécialités : '+p)}
  attendu((await regie.textContent('#pnote')).includes('2 spécialités gardées'),'Note du tirage : '+await regie.textContent('#pnote'));
  await regie.click('#pchosen button[data-k="'+B+'"]');
  attendu(await regie.inputValue('#gs2')===''&&!(await pick()).includes(B),'✕ ne remet pas Papa au hasard');
  attendu((await regie.textContent('#pnote')).includes('Papa repasse au hasard'),'Note du retrait : '+await regie.textContent('#pnote'));
  await regie.selectOption('#gs2',B); // 3 catégories : B s'ajoute sans rien retirer
  p=await pick();attendu(p.length===4&&p.includes(B),'B pas remise : '+p);

  etape('grille agrandie puis réduite');
  await taille(4);
  attendu(await regie.locator('#gnames .gpl').count()===16&&(await pick()).length===16,'4×4 : 16 joueurs et 16 catégories');
  const C=await regie.evaluate(()=>Object.keys(DATA).find(k=>!PICK.includes(k)));
  await regie.fill('#gn9','Mamie');await regie.dispatchEvent('#gn9','change');
  await regie.selectOption('#gs9',C);
  attendu((await pick()).includes(C)&&(await pick()).length===16,'C pas dans les 16');
  await taille(2);await regie.click('#ptrim');
  p=await pick();
  // C (spécialité de Mamie, cachée en 2×2) redevient libre : « Retirer au hasard » peut la garder par hasard,
  // mais elle n'est plus marquée comme spécialité (seules A et B le sont).
  attendu(p.length===4&&p.includes(A)&&p.includes(B),'« Retirer au hasard » en 2×2 : '+p);
  const marquees=await regie.evaluate(()=>[...document.querySelectorAll('#pchosen .chip.spec')].length);
  attendu(marquees===2,'Puces de spécialistes en 2×2 : '+marquees+' au lieu de 2');
  attendu(await regie.evaluate(()=>specKeys().length)===2,'Mamie compte encore en 2×2');
  await taille(4);
  attendu(await regie.inputValue('#gn9')==='Mamie'&&await regie.inputValue('#gs9')===C&&(await pick()).includes(C),'Mamie n’a pas retrouvé sa spécialité');
  await regie.click('#gsraz');
  attendu(await regie.evaluate(()=>specKeys().length)===0&&await regie.isHidden('#gsraz'),'« Tout remettre au hasard » n’a pas tout remis');
  await taille(2);await regie.click('#ptrim');
  await regie.selectOption('#gs0',A);await regie.selectOption('#gs2',B);

  etape('mémoire après rechargement');
  await regie.reload();
  await regie.waitForSelector('#arb #setup:not([hidden])');
  await regie.waitForFunction(()=>document.getElementById('gsize').value==='4'||document.getElementById('gsize').value==='2');
  await taille(2);
  const mem=await regie.evaluate(()=>({n:[0,1,2,3].map(i=>document.getElementById('gn'+i).value),s:[0,1,2,3].map(i=>document.getElementById('gs'+i).value),b:document.getElementById('gnbtn').textContent}));
  attendu(mem.n.join()==='Léa,Tom,Papa,Zoé'&&mem.s.join()===A+',,'+B+','&&mem.b==='Joueurs et spécialités · 2','Mémoire : '+JSON.stringify(mem));
  await regie.click('#ptrim');
  p=await pick();attendu(p.length===4&&p.includes(A)&&p.includes(B),'Après rechargement, catégories : '+p);

  etape('applyCfg refuse les doublons');
  const refus=await jeu.evaluate(([A,B,p])=>[
    applyCfg({mode:'grid',size:2,names:['a','b','c','d'],keys:p,spec:[A,null,A,null]}),
    applyCfg({mode:'grid',size:2,names:['a','b','c','d'],keys:p.filter(k=>k!==B).concat(Object.keys(DATA).find(k=>!p.includes(k))),spec:[null,B,null,null]})],[A,B,p]);
  attendu(/attribuée à deux joueurs/.test(refus[0])&&/n’est pas dans les catégories/.test(refus[1]),'Refus : '+refus.join(' / '));

  etape('partie lancée depuis la régie');
  await regie.click('#gosubmit');
  await jeu.waitForSelector('#grid:not([hidden])');
  const g=await jeu.evaluate(()=>({c:G.cells.map(c=>c.cat),n:G.players.map(p=>p.name),s:G.players.map(p=>p.spec)}));
  attendu(g.c[0]===A&&g.c[2]===B&&g.n.join()==='Léa,Tom,Papa,Zoé'&&g.s.join()==='true,false,true,false','Plateau : '+JSON.stringify(g));
  attendu(g.c.slice().sort().join()===p.slice().sort().join(),'Les 4 catégories de la partie ne sont pas toutes sur le plateau');
  for(let k=0;k<60&&!(await jeu.evaluate(()=>G.lit==='attente'));k++){await jeu.clock.runFor(250);await pause(20)}
  await regie.waitForFunction(()=>/spécialistes|experts/.test(document.getElementById('ranl').textContent),null,{timeout:8000});
  const rep=await regie.textContent('#ranl');
  attendu(rep.includes('Léa en « '+await lab(A)+' »')&&rep.includes('Papa en « '+await lab(B)+' »'),'Réplique : '+rep);
  console.log('Spécialistes : Léa en « '+await lab(A)+' », Papa en « '+await lab(B)+' » ; plateau '+g.c.map((c,i)=>g.n[i]+'='+c).join(', '));
},{largeur:390,hauteur:844});
