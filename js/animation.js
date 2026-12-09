// Sur le carreau : aide à l'animation dans la régie (story 1.5).
/* ---------- Aide à l'animation (téléphone) ----------
   Encadré « 🎤 À dire » (#ranim) : 2 répliques d'animateur au plus, choisies selon l'étape de l'écran du jeu (GS, GS.grid)
   et du duel (R), avec les vrais prénoms et catégories. Masqué pendant le compte à rebours et le duel. « ↻ Autre idée »
   fait tourner les répliques de l'étape ; « Masquer » replie l'encadré (localStorage slc-anim). « Tout le script »
   (#ranfull et menu « ⋯ ») ouvre le script complet (#rscript). Source : doc « Sur le carreau : script de l'animateur ».
   Chaque réplique est un modèle : {a}, {b}… sont remplacés par animCtx() ; un modèle dont un champ manque est écarté. */
const ANIM={
  prep:[[
    'Mesdames et messieurs, les petits, les grands, les mauvais perdants et les très mauvais perdants… bonsoir et bienvenue sur le plateau le plus impitoyable du salon : Sur le carreau !',
    'Chacun commence avec une seule case, et chaque case cache une catégorie. À la fin, il n’en restera qu’un pour régner sur tout le carreau. Les autres ? Ils finiront… sur le carreau.',
    'Pour veiller au grain, notre arbitre : incorruptible, impartial, et uniquement sensible aux chocolats. Si l’arbitre dit « Passé »… on ne discute pas.',
    'Bonsoir à tous. Une seule règle : répondre plus vite que son adversaire. Un seul objectif : conquérir tout le carreau. Candidats, à vos places.'
  ],[
    'Les règles : on attaque un voisin, mais on joue dans SA catégorie. 40 secondes chacun ; « Passé » coûte 3 secondes ; celui qui tombe à zéro a perdu.',
    'Trois duels gagnés d’affilée, et c’est la case d’or : 5 secondes de bonus. Mais retourner sur le sol remet la série à zéro. Plutôt fourmi ou cigale ?',
    'Question pour chaque candidat : sur une échelle de 1 à 10, à quel point êtes-vous mauvais perdant ?',
    'Votre stratégie ce soir : attaquer tout le monde ou vous faire oublier dans votre coin ?',
    'Qui, dans cette pièce, avez-vous envie d’éliminer en premier ? Vous avez le droit de mentir.',
    'Votre cri de victoire, on peut l’entendre maintenant, pour l’ambiance ?',
    'Quel est votre super-pouvoir caché : mémoire d’éléphant, rapidité de guépard, ou mauvaise foi olympique ?'
  ]],
  choix:[[
    '{ch}, c’est à vous. Vos voisins : {foes}. Regardez-les bien… Lequel a l’air le plus fragile ?',
    '{ch} a la main ! Qui sera la prochaine victime : {foes} ?',
    '{ch}, vous attaquez qui ? Et attention : on joue dans la catégorie de celui qu’on attaque.'
  ],[
    'On ne se presse pas, on réfléchit… mais pas trop non plus.',
    'Vengeance personnelle ou choix stratégique ? On veut savoir.',
    '{foe1} fait des yeux de chiot. Ça marche sur vous, {ch} ?',
    'La catégorie de l’autre, c’est toujours plus dur que la sienne.'
  ]],
  choixSol:[[
    '{ch}, la question qui tue : vous continuez sur votre lancée, ou vous retournez sur le sol et vous laissez le hasard choisir ?'
  ],[
    'S’il continue : « Il a faim ! Qui sera le prochain sur la liste ? »',
    'S’il retourne sur le sol : « Sage décision. Le hasard va désigner notre prochain joueur… »'
  ]],
  or:[[
    'Arrêtez tout ! {ch} vient de gagner trois duels de suite… et décroche la case d’or ! Cinq secondes de bonus. Regardez son territoire : il brille !'
  ],[
    '{ch}, vous la gardez précieusement ou vous la sortez tout de suite ?',
    'Tout le monde veut votre case d’or, {ch}. Méfiez-vous de vos voisins.'
  ]],
  dernier:[[
    'Nous y sommes. Il ne reste plus que deux candidats sur le carreau : {ch} et {foe1}. Tout ce que vous voyez à l’écran va revenir à l’un d’eux. Dernier duel !',
    'Dernier duel ! {ch} contre {foe1}, pour tout le carreau. Est-ce que tout le monde est bien réveillé ?'
  ],[
    'Le public retient son souffle !',
    'Un territoire, ça se gagne, ça se perd, ça se reprend. Mais là, plus de deuxième chance.'
  ]],
  defi:[[
    '{foe}, vous êtes attaqué chez vous, en « {cat} ». Un mot pour votre adversaire ?',
    '{foe}, {ch} vient vous chercher sur votre terrain, en « {cat} ». Confiant ?',
    '{ch} contre {foe}, en « {cat} ». {ch}, vous savez ce que c’est, au moins, « {cat} » ?'
  ],[
    'Une phrase d’intimidation chacun ? Sans être méchant !',
    'Les éliminés, vos pronostics à main levée : qui va gagner ?',
    'Vous avez la main… et le stress qui va avec.'
  ]],
  defiOr:[[
    '{orq} sort l’arme secrète : la case d’or ! Quarante-cinq secondes au lieu de quarante !'
  ],[]],
  avant:[[
    'Duel ! {a} contre {b}, en « {cat} ». Quarante secondes chacun. Et c’est {a} qui commence. Silence dans la salle…',
    '{a} contre {b}, en « {cat} ». Le chrono ne ment jamais. Prêts ?'
  ],null], // la 2e réplique dépend du type de jeu (ANIM_TYPE)
  fin:[[
    'Et c’est {win} qui l’emporte ! Ce duel est à vous ! Comment vous vous sentez ?',
    'Un duel de patron, {win}. Rien à dire.',
    'Victoire de {win} ! On appelle ça une victoire au mental.'
  ],[
    '{lose}, c’est terminé pour vous ce soir. Mais vous partez la tête haute. Une dernière déclaration ?',
    'Un tonnerre d’applaudissements pour {lose} !',
    '{lose}, vous êtes éliminé, mais vous gardez un rôle essentiel : supporter officiel. Choisissez votre camp.'
  ]],
  // Plateau allumé, avant « Lancer le tirage » (story 7.1) : l'animateur présente les joueurs.
  attente:[[
    '{nb} candidats, {nb} catégories, un seul vainqueur ! Avant le premier duel, présentons nos joueurs.',
    'Le plateau est allumé, les candidats sont à leur place. Faisons les présentations : chacun dit son prénom et sa catégorie !',
    'Regardez-les bien : dans quelques minutes, ils ne se parleront plus. Présentez-vous, candidats !'
  ],[
    'Votre catégorie : bonne nouvelle ou catastrophe ?',
    'Sur une échelle de 1 à 10, à quel point êtes-vous mauvais perdant ?',
    'Votre stratégie ce soir : attaquer tout le monde ou vous faire oublier dans votre coin ?',
    'Si vous gagnez ce soir, à qui dédiez-vous la victoire ?',
    'Quand tout le monde est présenté, lancez le tirage : le hasard désigne le premier attaquant.'
  ]],
  // Spécialistes (story 9.1) : remplace la 2e réplique de l'attente quand des joueurs ont une catégorie attribuée.
  // {spec} = « Léa en « Animaux » et Papa en « Les sigles » ».
  specialistes:[[
    'Et ce soir, nous avons des spécialistes : {spec}. Les attaquer chez eux, c’est du courage… ou de l’inconscience !',
    'Attention, il y a des experts sur le plateau : {spec}. On ne les défie pas sur leur terrain sans réfléchir !',
    'Nos spécialistes ont révisé, paraît-il : {spec}. Qui osera aller les chercher ?'
  ]],
  tirage:[[
    'Le hasard va désigner notre prochain joueur… Tirage…',
    'Le hasard fait bien les choses. Parfois.'
  ],[
    'Qui sera le prochain à attaquer ? Les paris sont ouverts !'
  ]],
  sacre:[[
    'Mesdames et messieurs, le carreau a un maître… ou une maîtresse ! {win}, vous êtes le grand vainqueur de Sur le carreau ! Un discours ? Des excuses à vos victimes ?'
  ],[
    'Merci à nos candidats, merci à notre arbitre, et merci au public. Revanche dans cinq minutes pour ceux qui ont des comptes à régler !'
  ]]
};
// 2e réplique avant le départ : une phrase par type de jeu (clés de TYPES).
const ANIM_TYPE={
  photo:['Une photo va apparaître. Vous la reconnaissez, vous la dites. Ouvrez grand les yeux.'],
  emoji:['Des petits dessins, à vous de les déchiffrer. Ceux qui envoient des emojis toute la journée sont avantagés. Ou pas.'],
  trous:['Il manque des lettres. Votre cerveau, lui, ne doit rien manquer.'],
  indices:['Plusieurs indices à l’écran, une seule réponse. Jouez les détectives.'],
  melange:['Les lettres ont fait la fête toute la nuit, elles sont dans le désordre. Remettez-les en place.'],
  envers:['Un titre célèbre, mais chaque mot a été remplacé par son contraire. « Départ vers le passé »… Retour vers le futur ! À vous.'],
  // Association (story 8.1) : {consigne} = consigne de la catégorie (ou du type), sans majuscule, avec sa ponctuation finale
  // (« donnez la capitale. », « que veut dire ce sigle ? »).
  assoc:['Un mot va apparaître, et la règle est simple : {consigne} Pas le temps de réfléchir !'],
  silhouette:['Une forme va apparaître à l’écran : c’est un pays, vu du ciel, sans aucun nom. À vous de le reconnaître !']
};
/* Étape de l'animation et valeurs des modèles, d'après l'état reçu de l'écran du jeu.
   null = rien à dire (pas de partie, ou compte à rebours et duel en cours). */
function animCtx(){
  if(typeof GS==='undefined'||!GS||!RCODE)return null;
  const ph=GS.phase,g=GS.grid;
  if(ph==='prep')return{k:'prep'};
  if(ph!=='play'&&ph!=='over')return null;
  const fin=()=>{
    if(!R||!R.over||!R.names)return null;
    const w=R.t[0]>R.t[1]?0:1;
    return{win:R.names[w],lose:R.names[1-w]};
  };
  if(ph==='over'){const f=fin();return f?{k:'sacre',...f}:{k:'sacre'}}
  if(g){
    if(g.over)return null;
    if(g.attente){
      const sp=(g.spec||[]).map(x=>x[0]+' en « '+x[1]+' »'),spec=sp.length<2?sp.join(''):sp.slice(0,-1).join(', ')+' et '+sp[sp.length-1];
      return spec?{k:'attente',nb:g.nb?String(g.nb):'',suite:'specialistes',spec}:{k:'attente',nb:g.nb?String(g.nb):''};
    }
    if(g.draw)return{k:'tirage'};
    const foes=g.foes||[],noms=foes.map(f=>f[1]),liste=noms.length<2?noms.join(''):noms.slice(0,-1).join(', ')+' et '+noms[noms.length-1];
    const v={ch:g.name,foes:liste,foe1:noms[0]};
    if(g.sel!=null){
      const f=foes.find(x=>x[0]===g.sel);if(f){v.foe=f[1];v.cat=f[2]}
      const or=(g.gold||[]).filter(x=>x[2]).map(x=>x[1]);
      if(or.length)return{k:'defiOr',suite:'defi',...v,orq:or.join(' et ')};
      return{k:'defi',...v};
    }
    const vivants=g.mini?new Set(g.mini.c).size:0;
    if(vivants===2)return{k:'dernier',...v};
    if(g.hold&&g.streak===GOLD_STREAK)return{k:'or',suite:'choix',...v};
    return{k:g.sol&&g.streak>0?'choixSol':'choix',...v};
  }
  if(!R||GS.duel&&R.over)return null; // un nouveau duel s'ouvre : on attend son premier message
  if(R.over){const f=fin();return f?{k:'fin',...f}:null}
  if(R.started||R.count)return null; // l'arbitre arbitre : rien d'autre à l'écran
  const cs=String(R.consigne||'').trim(),point=/[.!?…]$/.test(cs)?'':'.',consigne=cs?cs.charAt(0).toLowerCase()+cs.slice(1)+point:'';
  return{k:'avant',a:R.names[0],b:R.names[1],cat:R.cat,type:R.type,consigne};
}
const ANIMST={k:'',n:0,vus:{},rendu:'',cache:false};
try{ANIMST.cache=localStorage.getItem('slc-anim')==='0'}catch(e){}
const animFill=(m,v)=>{let ok=true;const s=m.replace(/\{(\w+)\}/g,(_,x)=>{if(v[x]==null||v[x]==='')ok=false;return v[x]==null?'':v[x]});return ok?s:null};
// Répliques de l'étape : la 1re de chaque groupe, décalée de n (« Autre idée »), en écartant les modèles incomplets.
function animLignes(c){
  const e=ANIM[c.k];if(!e)return[];
  const grp=[e[0],e[1]===null?(ANIM_TYPE[c.type]||[]):e[1]];
  if(c.suite&&ANIM[c.suite])grp[1]=ANIM[c.suite][0]; // case d'or : l'annonce passe d'abord, puis le choix habituel
  const out=[];
  for(const p of grp){
    const ok=(p||[]).map(m=>animFill(m,c)).filter(Boolean);if(!ok.length)continue;
    out.push(ok[(ANIMST.n+(ANIMST.vus[c.k]||0))%ok.length]);
  }
  return out.slice(0,2);
}
function animRender(){
  const box=$('ranim');if(!box)return;
  const c=isArb?animCtx():null;
  box.hidden=!c;
  if(!c){ANIMST.rendu='';return}
  if(c.k!==ANIMST.k){ANIMST.k=c.k;ANIMST.n=0;ANIMST.vus[c.k]=(ANIMST.vus[c.k]||0)+1} // chaque retour à l'étape montre d'autres répliques
  const l=animLignes(c),key=ANIMST.cache+'|'+l.join('\n');
  if(key===ANIMST.rendu)return; // arbRender tourne toutes les 100 ms : on ne touche au DOM que si ça change
  ANIMST.rendu=key;
  $('ranbody').hidden=ANIMST.cache;box.classList.toggle('replie',ANIMST.cache);
  $('ranhide').textContent=ANIMST.cache?'Afficher':'Masquer';$('ranhide').setAttribute('aria-expanded',String(!ANIMST.cache));
  $('ranext').hidden=ANIMST.cache;
  const ul=$('ranl');ul.textContent='';
  for(const t of l){const li=document.createElement('li');li.textContent=t;ul.append(li)}
}
$('ranext').onclick=()=>{ANIMST.n++;animRender()};
$('ranhide').onclick=()=>{ANIMST.cache=!ANIMST.cache;try{localStorage.setItem('slc-anim',ANIMST.cache?'0':'1')}catch(e){}animRender()};

/* Script complet (#rscript) : par-dessus la régie, construit une fois à la première ouverture.
   Blocs : ['p', texte] paragraphe, ['q', texte] réplique à dire, ['ul', [lignes]] liste. */
const ANIM_SCRIPT=[
  ['Mode d’emploi',[
    ['p','Des répliques à piocher, pas à lire mot pour mot. L’encadré « À dire » de la régie en propose deux à chaque étape, avec les vrais prénoms ; ici, tout le script.']]],
  ['1. L’ouverture',[
    ['p','Version funky, pendant ou juste après l’intro :'],
    ['q','Mesdames et messieurs, les petits, les grands, les mauvais perdants et les très mauvais perdants… bonsoir et bienvenue sur le plateau le plus impitoyable du salon : Sur le carreau !'],
    ['q','Ce soir, [nombre] candidats vont se partager ce sol. Chacun commence avec une seule case, et chaque case cache une catégorie. Votre case, c’est votre maison, votre royaume, votre spécialité. Mais attention : à la fin de la soirée, il n’en restera qu’un. Un seul pour régner sur tout le carreau !'],
    ['q','Les autres ? Ils finiront… sur le carreau. (Pause. On laisse rire, ou pas.)'],
    ['q','Pour veiller au grain, notre arbitre, [prénom de l’arbitre], incorruptible, impartial, et uniquement sensible aux chocolats. Son téléphone, c’est la loi. Si l’arbitre dit « Bonne réponse », c’est une bonne réponse. Si l’arbitre dit « Passé »… on ne discute pas.'],
    ['q','Alors, êtes-vous prêts ? Je n’ai pas entendu. ÊTES-VOUS PRÊTS ? Alors… que le carreau commence !'],
    ['p','Version sérieuse, plus courte :'],
    ['q','Bonsoir à tous. [Nombre] candidats, [nombre] cases, [nombre] catégories. Une seule règle : répondre plus vite que son adversaire. Un seul objectif : conquérir tout le carreau. Le dernier debout l’emporte. Candidats, à vos places.']]],
  ['2. Les règles, dites par l’animateur',[
    ['p','Pendant les cartes « Comment jouer » sur l’écran, ou juste avant la première partie.'],
    ['q','Le principe est simple. Chacun a sa case et sa catégorie.'],
    ['q','Quand c’est votre tour, vous attaquez un voisin, une case qui touche la vôtre, sur le côté, pas en diagonale. Et attention, le piège : on joue dans la catégorie de celui qu’on attaque. Vous voulez prendre la case de votre petite sœur ? Il faudra jouer sur son terrain.'],
    ['q','Le duel : chacun a 40 secondes. Une image ou un mot apparaît, le premier répond à voix haute. Bonne réponse ? La main passe à l’autre, et c’est son chrono qui tourne. Vous séchez ? Dites « Passé » : on vous montre la réponse, mais ça vous coûte 3 secondes. Celui dont le chrono tombe à zéro a perdu.'],
    ['q','Le gagnant prend toutes les cases du perdant. Et ensuite, il choisit : il attaque encore, ou il retourne sur le sol et le hasard désigne le prochain joueur.'],
    ['q','Enfin, la case d’or : gagnez trois duels d’affilée et vous gagnez 5 secondes de bonus, à utiliser quand vous voulez dans un duel suivant. Mais si vous retournez sur le sol, votre série repart à zéro. À vous de voir si vous êtes plutôt fourmi ou cigale.']]],
  ['3. Présenter les candidats',[
    ['q','Sur la case en haut à gauche, voici [prénom], dont la catégorie est [catégorie]. [Prénom], une question simple : sur une échelle de 1 à 10, à quel point êtes-vous mauvais perdant ?'],
    ['p','Questions brise-glace à piocher :'],
    ['ul',['Votre stratégie ce soir : attaquer tout le monde ou vous faire oublier dans votre coin ?','Qui, dans cette pièce, avez-vous envie d’éliminer en premier ? Vous avez le droit de mentir.','Votre catégorie, c’est [catégorie] : bonne nouvelle ou catastrophe ?','Si vous gagnez ce soir, à qui dédiez-vous la victoire ?','Votre cri de victoire, on peut l’entendre maintenant, pour l’ambiance ?','Quel est votre super-pouvoir caché : mémoire d’éléphant, rapidité de guépard, ou mauvaise foi olympique ?','(Pour un enfant) Tu as déjà battu tes parents à un jeu ? Ce soir, ça va recommencer ?','(Pour un adulte) Vous sentez la pression face à [enfant], qui a révisé toute la semaine ?']],
    ['p','Si l’arbitre a attribué des catégories (« Joueurs et spécialités ») :'],
    ['q','Et ce soir, nous avons des spécialistes : [prénom] en [catégorie], [prénom] en [catégorie]. Les attaquer chez eux, c’est du courage… ou de l’inconscience !'],
    ['q','Merci à tous. Vous avez l’air charmants. Dans dix minutes, vous ne vous parlerez plus.'],
    ['p','Le plateau reste allumé et attend : quand tout le monde est présenté, l’arbitre appuie sur « Lancer le tirage » et le hasard désigne le premier attaquant.']]],
  ['4. Avant chaque duel',[
    ['q','[Prénom], c’est à vous. Vos voisins sont [A], [B] et [C]. Regardez-les bien… Lequel a l’air le plus fragile ?'],
    ['ul',['On ne se presse pas, on réfléchit… mais pas trop non plus.','[A] fait des yeux de chiot. Ça marche sur vous ?','Attention, vous attaquez [B] en [catégorie]. Vous savez ce que c’est, au moins, [catégorie] ?','Vengeance personnelle ou choix stratégique ? On veut savoir.']],
    ['p','Une fois le choix fait, au défenseur :'],
    ['q','[B], vous êtes attaqué chez vous, dans votre catégorie. Un mot pour votre adversaire ?'],
    ['p','L’arbitre lit la consigne affichée (« Annoncez : … »), puis :'],
    ['q','Duel ! [A] contre [B], en [catégorie]. Quarante secondes chacun. Et c’est [A] qui commence. Silence dans la salle… Trois… deux… un…'],
    ['p','Selon le type de catégorie :'],
    ['ul',['Photos : « Une photo va apparaître. Vous la reconnaissez, vous la dites. Ouvrez grand les yeux. »','Emojis : « Des petits dessins, à vous de les déchiffrer. Ceux qui envoient des emojis toute la journée sont avantagés. Ou pas. »','Mot à trous : « Il manque des lettres. Votre cerveau, lui, ne doit rien manquer. »','Indices : « Plusieurs indices à l’écran, une seule réponse. Jouez les détectives. »','Lettres mélangées : « Les lettres ont fait la fête toute la nuit, elles sont dans le désordre. Remettez-les en place. »','Titres à l’envers : « Un titre célèbre, mais chaque mot a été remplacé par son contraire. « Départ vers le passé »… Retour vers le futur ! À vous. »','Association : « Un mot va apparaître, et la règle est simple : donnez le petit de l’animal (ou le contraire, la capitale… selon la catégorie). Pas le temps de réfléchir ! »','Silhouette : « Une forme va apparaître à l’écran : c’est un pays, vu du ciel, sans aucun nom. À vous de le reconnaître ! »']]]],
  ['5. Pendant le duel',[
    ['p','Parler peu (les joueurs doivent entendre et réfléchir), mais réagir vite.'],
    ['ul',['Série de bonnes réponses : « Ça va vite, ça va très vite ! », « Ping, pong, ping, pong ! », « Ils sont chauds ce soir ! »','Sur un « Passé » : « Ouh, trois secondes qui s’envolent… », « Pas de honte à passer. Enfin, un petit peu quand même. »','Chrono au rouge : « Attention, ça devient rouge, ça devient chaud ! », « Cinq secondes… vous entendez le tic-tac ? »','Le niveau monte : « On monte d’un niveau ! Fini l’échauffement. », « Là, ça commence à piquer. »']]]],
  ['6. Après le duel',[
    ['q','Et c’est [A] qui l’emporte ! [A] prend toutes les cases de [B]. Regardez la vague sur le plateau… Ce territoire est à vous ! Comment vous vous sentez ?'],
    ['ul',['Un duel de patron. Rien à dire.','Il vous restait combien, deux secondes ? On appelle ça une victoire au mental.','Votre territoire grandit… Vos voisins commencent à transpirer.']],
    ['p','Pour le perdant, toujours gentiment :'],
    ['q','[B], c’est terminé pour vous ce soir. Mais vous partez la tête haute. Une dernière déclaration ?'],
    ['ul',['Vous êtes éliminé, mais vous gardez un rôle essentiel : supporter officiel. Choisissez votre camp.','Un tonnerre d’applaudissements pour [B] !','(Pour un enfant) Tu as été super courageux. La prochaine partie, c’est toi qui gagnes, d’accord ?']],
    ['p','Attaquer ou retourner sur le sol :'],
    ['q','[A], la question qui tue : vous continuez sur votre lancée, ou vous retournez sur le sol et vous laissez le hasard choisir ?']]],
  ['7. La case d’or',[
    ['q','Arrêtez tout ! [Prénom] vient de gagner trois duels de suite… et décroche la case d’or ! Cinq secondes de bonus à utiliser quand il le voudra. Regardez son territoire : il brille !'],
    ['ul',['Vous la gardez précieusement ou vous la sortez tout de suite ?','Tout le monde veut votre case d’or. Méfiez-vous de vos voisins.','Quand il l’utilise : « Il sort l’arme secrète ! Quarante-cinq secondes au lieu de quarante ! »','S’il est éliminé avec : « Oh non… la case d’or part avec lui. Quel gâchis. »']]]],
  ['8. Le dernier duel et la victoire',[
    ['q','Nous y sommes. Il ne reste plus que deux candidats sur le carreau : [A] et [C]. Tout ce que vous voyez à l’écran va revenir à l’un d’eux. Est-ce que tout le monde est bien assis ? Bien réveillé ? Alors… dernier duel !'],
    ['q','Mesdames et messieurs, le carreau a un maître… ou une maîtresse ! [Prénom], vous êtes le grand vainqueur de Sur le carreau ! Le plateau entier est à vous ! Un discours ? Des remerciements ? Des excuses à vos victimes ?']]],
  ['9. Petites scènes',[
    ['p','L’enfant contre le parent :'],
    ['q','[Enfant], tu peux attaquer Papa ou [prénom]. Qui tu choisis ? — Papa ! — Ouh, règlement de comptes en famille ! Papa, confiant ? — Très confiant. — Il est très confiant. On note. On en reparle dans quarante secondes. (Si l’enfant gagne) Papa, vous étiez « très confiant ». Vous voulez reformuler ?'],
    ['p','La catégorie que personne ne connaît :'],
    ['q','Vous attaquez [B] en Instruments de musique. Vous jouez d’un instrument ? — De la flûte en CM1. — De la flûte en CM1. Le carreau a vu des débuts de carrière plus impressionnants. On y va ?'],
    ['p','Le duel au finish :'],
    ['q','Trois secondes contre quatre ! Personne ne respire ! (Il passe et perd) Ohhh ! Perdu à une seconde près. Mais c’était beau.'],
    ['p','La contestation :'],
    ['q','Mais j’ai dit la bonne réponse ! — Je me tourne vers l’arbitre. Votre décision ? — La décision est maintenue. — Sur le carreau, l’arbitre a toujours raison, et quand il a tort, il a quand même raison. Duel suivant !']]],
  ['10. Animations entre les duels',[
    ['ul',['Le pronostic du public : avant chaque duel, les éliminés votent à main levée. Le meilleur pronostiqueur gagne le titre de « Voyant du carreau ».','La phrase de défi : chaque joueur dit une phrase d’intimidation à son adversaire, sans être méchant. Le public applaudit la meilleure.','Le commentateur invité : un éliminé commente le duel suivant façon match de foot, à voix basse.','Le roi du « Passé » : compter les « Passé » de chacun ; titre honorifique à la fin.','La question du public : un éliminé pose une question bonus à l’oral (sans effet sur le jeu).','Le portrait-minute : demander à celui qui vient de conquérir un gros territoire comment il va appeler son royaume.']]]],
  ['11. Petites phrases sous le coude',[
    ['ul',['Sur le carreau, on ne pleure pas. Ou alors en silence.','Un territoire, ça se gagne, ça se perd, ça se reprend.','La catégorie de l’autre, c’est toujours plus dur que la sienne.','Le chrono ne ment jamais.','Vous avez la main… et le stress qui va avec.','Le hasard fait bien les choses. Parfois.','On applaudit le courage, on applaudit le talent, et on applaudit aussi quand on ne comprend pas ce qui s’est passé.']]]],
  ['12. La clôture',[
    ['q','C’est la fin de cette partie de Sur le carreau. Merci à nos candidats, merci à notre arbitre, et merci au public, qui a crié juste ce qu’il fallait. Revanche dans cinq minutes pour ceux qui ont des comptes à régler ! Bonne soirée à tous… et à bientôt sur le carreau !']]]
];
const SCRIPT={ouvert:false,retour:null,fait:false};
function scriptConstruire(){
  if(SCRIPT.fait)return;SCRIPT.fait=true;
  const b=$('rscbody'),el=(t,x,cl)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(cl)e.className=cl;return e};
  for(const[titre,blocs]of ANIM_SCRIPT){
    const s=el('section');s.append(el('h3',titre));
    for(const[t,x]of blocs){
      if(t==='ul'){const u=el('ul');x.forEach(l=>u.append(el('li',l)));s.append(u)}
      else s.append(el(t==='q'?'blockquote':'p',x));
    }
    b.append(s);
  }
}
function scriptOuvrir(depuis){
  if(SCRIPT.ouvert)return;scriptConstruire();
  SCRIPT.ouvert=true;SCRIPT.retour=depuis||null;
  $('rscript').hidden=false;$('rscbody').scrollTop=0;document.documentElement.classList.add('slc-script');
  $('rsct').focus();
}
function scriptFermer(){
  if(!SCRIPT.ouvert)return;SCRIPT.ouvert=false;
  $('rscript').hidden=true;document.documentElement.classList.remove('slc-script');
  const r=SCRIPT.retour&&!SCRIPT.retour.hidden&&SCRIPT.retour.offsetParent?SCRIPT.retour:$('rmenu').hidden?$('rhelp'):$('rmenu');r.focus();
}
$('ranfull').onclick=()=>scriptOuvrir($('ranfull'));
$('rscr').onclick=()=>{menuOpen(false);scriptOuvrir($('rmenu'))};
$('rscclose').onclick=scriptFermer;
$('rscript').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();scriptFermer()}});
