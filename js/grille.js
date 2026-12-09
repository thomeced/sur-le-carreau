// Sur le carreau : grille de territoires (état G, case d'or, voisinage, noms des joueurs).
/* ---------- Grille de territoires ----------
   Une case par joueur, chacune avec une catégorie tirée au sort. Le joueur « qui a la main » défie
   le propriétaire d'une case voisine ; le duel se joue dans la catégorie de cette case. Le perdant
   est éliminé, le gagnant prend toutes ses cases et a la main pour le duel suivant. */
let G=null;
/* Case d'or : un joueur qui gagne GOLD_STREAK duels d'affilée (en attaque comme en défense) reçoit la case d'or,
   un bonus de GOLD_SEC secondes qu'il peut ajouter à son chrono au début d'un duel ultérieur (décidé avant le duel).
   Retourner sur le sol remet la série à zéro. Un seul bonus à la fois : une 3e victoire en le détenant déjà est
   sans effet (sauf s'il vient de servir dans ce duel). Le bonus est consommé à la fin du duel où il a servi ; il disparaît avec son détenteur s'il est éliminé. */
const GOLD_STREAK=3,GOLD_SEC=5;
// Le gagnant de ce duel obtiendrait-il la case d'or ? (Pas lors du dernier duel : la partie est finie.)
function goldEarns(w){if(!G||w==null)return false;const p=G.players[w],spent=S&&S.goldUse&&S.goldUse.includes(w);return(!p.gold||spent)&&(p.streak||0)+1>=GOLD_STREAK&&G.players.filter(q=>q.alive).length>2}
const gadj=(size,a,b)=>Math.abs(Math.floor(a/size)-Math.floor(b/size))+Math.abs(a%size-b%size)===1;
// Adversaires possibles : joueurs dont le territoire touche celui du joueur en cours.
function gfoes(){const f=new Set();G.cells.forEach((c,i)=>{if(c.owner!==G.ch&&G.cells.some((d,j)=>d.owner===G.ch&&gadj(G.size,i,j)))f.add(c.owner)});return[...f]}
// Cases cliquables : toutes les cases de ces adversaires (on attaque un joueur, pas une case).
function gtargets(){const f=gfoes();return G.cells.map((_,i)=>i).filter(i=>f.includes(G.cells[i].owner))}
/* ---------- Joueurs et spécialités (story 9.1) ----------
   Sous chaque nom, une catégorie attribuée (« spécialiste » de sa case) ou « Au hasard ». Noms et spécialités des
   16 places sont retenus sur l'appareil qui configure (localStorage slc-joueurs) ; une grille réduite cache les
   joueurs du bout sans les oublier. Une spécialité inconnue sur cet appareil (catégorie perso pas encore arrivée,
   ou supprimée) est ignorée sans être effacée. Le lien avec PICK est dans js/choix-categories.js (pspecMet…). */
const GMAX=16;
let gnbtnRender=null; // bouton « Joueurs et spécialités » de la régie (js/regie.js)
let NOMS=Array(GMAX).fill(''),SPEC=Array(GMAX).fill('');
try{const m=JSON.parse(localStorage.getItem('slc-joueurs')||'null');
  if(m&&Array.isArray(m.names))NOMS=Array.from({length:GMAX},(_,i)=>typeof m.names[i]==='string'?m.names[i].slice(0,14):'');
  if(m&&Array.isArray(m.spec))SPEC=Array.from({length:GMAX},(_,i)=>typeof m.spec[i]==='string'?m.spec[i]:'');
}catch(e){}
function joueursSave(){try{localStorage.setItem('slc-joueurs',JSON.stringify({names:NOMS,spec:SPEC}))}catch(e){}}
const gnb=()=>(+$('gsize').value||2)**2;
const nomDe=i=>NOMS[i].trim()||'Joueur '+(i+1);
// Spécialités en jeu : une par joueur affiché, catégorie connue ici, la première attribution d'une catégorie l'emporte.
function specs(){
  const n=gnb(),out=Array(n).fill(null),vu=new Set();
  for(let i=0;i<n;i++){const k=SPEC[i];if(k&&DATA[k]&&!vu.has(k)){out[i]=k;vu.add(k)}}
  return out;
}
const specKeys=()=>specs().filter(Boolean);
const specQui=k=>specs().indexOf(k); // joueur qui a cette spécialité, ou -1
function gnamesRender(focus){
  const n=gnb(),box=$('gnames');
  box.textContent='';
  for(let i=0;i<n;i++){
    const row=document.createElement('div'),l=document.createElement('label'),inp=document.createElement('input');
    const ls=document.createElement('label'),sel=document.createElement('select');
    row.className='gpl';ls.className='gspl';
    l.append('Joueur '+(i+1),inp);inp.maxLength=14;inp.placeholder='Joueur '+(i+1);inp.autocomplete='off';inp.value=NOMS[i];inp.id='gn'+i;
    sel.id='gs'+i;sel.setAttribute('aria-label','Catégorie de '+nomDe(i));
    const o0=document.createElement('option');o0.value='';o0.textContent='🎲 Au hasard';sel.append(o0);
    for(const t of ptypes()){
      const g=document.createElement('optgroup');g.label=(TYPES[t].icone?TYPES[t].icone+' ':'')+TYPES[t].nom;
      for(const k of pkeys(t)){const o=document.createElement('option');o.value=k;o.dataset.l=plabel(k);g.append(o)}
      sel.append(g);
    }
    inp.oninput=()=>{NOMS[i]=inp.value;joueursSave()};
    inp.onchange=()=>{gspecMaj();pickRender()}; // le nouveau nom apparaît dans les autres listes et sur la puce
    sel.onchange=()=>pspecMet(i,sel.value);
    ls.append('Catégorie',sel);row.append(l,ls);box.appendChild(row);
  }
  const raz=document.createElement('button');
  raz.type='button';raz.id='gsraz';raz.className='lnk';raz.textContent='Tout remettre au hasard';
  raz.onclick=()=>{SPEC.fill('');joueursSave();pnote('Tous les joueurs sont au hasard.');gspecMaj();pickRender();$('pdraw').focus()};
  box.appendChild(raz);
  gspecMaj();
  if(focus){const el=$(focus);if(el)el.focus()}
}
// Met les listes à jour sans les refaire (le focus reste où il est) : choix de chacun, catégories prises par un autre
// joueur grisées avec son nom, libellés pour les lecteurs d'écran, bouton « Tout remettre au hasard », bouton de la régie.
function gspecMaj(){
  const sp=specs();
  sp.forEach((k,i)=>{
    const sel=$('gs'+i);if(!sel)return;
    for(const o of sel.querySelectorAll('option[data-l]')){const j=sp.indexOf(o.value),autre=j>=0&&j!==i;o.disabled=autre;o.textContent=o.dataset.l+(autre?' · '+nomDe(j):'')}
    sel.value=k||'';sel.setAttribute('aria-label','Catégorie de '+nomDe(i));sel.closest('.gpl').classList.toggle('spec',!!k);
  });
  const raz=$('gsraz');if(raz)raz.hidden=!sp.some(Boolean);
  if(gnbtnRender)gnbtnRender();
}
