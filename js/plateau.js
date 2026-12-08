// Sur le carreau : plateau SVG, vague de capture, « Retourner sur le sol » (gdraw), rendu de la grille et enchaînement des duels.
/* ---------- Plateau SVG ----------
   Le plateau est un quadrillage droit : une case par joueur au départ. Les formes irrégulières
   (façon pièces de Tetris) naissent des captures : les cases d'un même joueur sont fusionnées
   visuellement (même couleur, frontière blanche seulement entre joueurs différents).
   Story 5.3 (docs/ux.md §5.4) : plateau vu en perspective, comme depuis les gradins. Chaque point de la grille est
   projeté (gproj) : le rang du fond est 1,6 fois plus étroit que le premier. Ce sont de simples polygones SVG
   (pas de transformation 3D en CSS, mal gérée par la TV Samsung) ; les étiquettes restent droites, plus petites au fond. */
const GNS='http://www.w3.org/2000/svg';
const sv=(tag,at,par)=>{const e=document.createElementNS(GNS,tag);for(const k in at)e.setAttribute(k,at[k]);if(par)par.appendChild(e);return e};
function grng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
function gshape(){
  if(G.shape)return G.shape;
  const n=G.size,P=[],H=[],V=[];
  for(let y=0;y<=n;y++){P[y]=[];H[y]=[];V[y]=[];for(let x=0;x<=n;x++){P[y][x]=[x,y];H[y][x]=V[y][x]=[0,0]}}
  return G.shape={P,H,V};
}
/* Projection en perspective d'un point (x, y) de la grille n×n (0 à n, y = 0 au fond) vers l'écran (largeur Wd au
   premier rang, hauteur Ht). K : profondeur (le fond est 1+K fois plus étroit que le premier rang). */
function gproj(n,Wd,Ht,K){
  const s=v=>1/(1+K*(1-v)),s0=s(0);
  return q=>{const u=q[0]/n,v=q[1]/n,k=s(v);return[Wd/2+(u-.5)*Wd*k,Ht*(k-s0)/(1-s0)]};
}
/* Couleurs du plateau : un bleu unique pour toutes les cases, violet pour le joueur en cours,
   bleu clair pour les adversaires qu'il peut défier, plus clair encore pour l'adversaire choisi. */
const GC={dark:'#0B1548',gold:'#E0AC22',goldSel:'#F2C44E',base:'#2457D6',me:'#7A3FD8',foe:'#5B95F5',sel:'#A9C8FF',pick:'#7A3FD8',flash:['#4F86F7','#6E9BFF','#3F74E8','#8DB0FF','#5A8FFF']};
// Le détenteur de la case d'or garde son territoire en jaune (plus clair s'il est l'adversaire choisi).
function gfill(o,foes){
  if(G.players[o].gold&&!G.over)return G.sel===o?GC.goldSel:GC.gold;
  if(G.draw||G.lit!==true)return GC.base; // allumage et attente du tirage (story 7.1) : personne n'a encore la main
  if(o===G.ch)return GC.me;
  if(G.sel===o)return GC.sel;
  return foes.includes(o)?GC.foe:GC.base;
}
let GV=null,gAnimT=null;
const gctx=document.createElement('canvas').getContext('2d');
const gmeasure=(t,px,w)=>{gctx.font=w+' '+px+'px Poppins,"DM Sans",system-ui,sans-serif';return gctx.measureText(t).width};
function gfit(t,px,w,max){
  if(gmeasure(t,px,w)<=max)return t;
  let a=0,b=t.length;while(a<b){const m=(a+b+1)>>1;gmeasure(t.slice(0,m).trimEnd()+'…',px,w)<=max?a=m:b=m-1}
  return t.slice(0,Math.max(1,a)).trimEnd()+'…';
}
function gwrap(t,px,w,max,lines){
  const words=t.split(' '),out=[];let cur='';
  for(let k=0;k<words.length;k++){
    const tryL=cur?cur+' '+words[k]:words[k];
    if(gmeasure(tryL,px,w)<=max||!cur){cur=tryL;continue}
    if(out.length===lines-1){cur+=' '+words.slice(k).join(' ');break}
    out.push(cur);cur=words[k];
  }
  out.push(cur);
  return out.map(l=>gfit(l,px,w,max));
}
/* Dessin complet du plateau. own(i) donne le propriétaire affiché de la case i (pendant une capture,
   les cases prises gardent l'ancien propriétaire jusqu'au passage de la vague). */
function gboardBuild(tg){
  const box=$('gboard'),n=G.size,{P,H,V}=gshape();
  const Wd=Math.max(260,Math.round(box.clientWidth||700)),narrow=Wd<560,Ht=Math.round(Wd*(narrow?.85:.5));
  const sx=Wd/n,sy=Ht/n,pt=gproj(n,Wd,Ht,narrow?.35:.6),f=v=>Math.round(v*10)/10;
  // Un bord : de A à B, deux points de contrôle décalés perpendiculairement (forme en S).
  const edge=(A,B,o)=>{const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1,px=-dy/L,py=dx/L;
    return[A,[A[0]+dx/3+px*o[0],A[1]+dy/3+py*o[0]],[A[0]+2*dx/3+px*o[1],A[1]+2*dy/3+py*o[1]],B].map(pt)};
  const E=[],cellE=[...Array(n*n)].map(()=>[]);
  const addE=(c,a,b)=>{const e={c,a,b,d:'M'+c[0].map(f)+'C'+c[1].map(f)+' '+c[2].map(f)+' '+c[3].map(f)};E.push(e);if(a>=0)cellE[a].push(e);if(b>=0)cellE[b].push(e);return e};
  const hE=[],vE=[];
  for(let y=0;y<=n;y++){hE[y]=[];for(let x=0;x<n;x++)hE[y][x]=addE(edge(P[y][x],P[y][x+1],H[y][x]),y>0?(y-1)*n+x:-1,y<n?y*n+x:-1)}
  for(let y=0;y<n;y++){vE[y]=[];for(let x=0;x<=n;x++)vE[y][x]=addE(edge(P[y][x],P[y+1][x],V[y][x]),x>0?y*n+x-1:-1,x<n?y*n+x:-1)}
  const seg=(e,rev)=>{const c=rev?[...e.c].reverse():e.c;return'C'+c[1].map(f)+' '+c[2].map(f)+' '+c[3].map(f)};
  const cells=G.cells.map((_,i)=>{
    const y=Math.floor(i/n),x=i%n,co=[P[y][x],P[y][x+1],P[y+1][x+1],P[y+1][x]].map(pt);
    return{d:'M'+co[0].map(f)+seg(hE[y][x])+seg(vE[y][x+1])+seg(hE[y+1][x],1)+seg(vE[y][x],1)+'Z',
      cx:co.reduce((a,q)=>a+q[0],0)/4,cy:co.reduce((a,q)=>a+q[1],0)/4,
      w:(co[1][0]-co[0][0]+co[2][0]-co[3][0])/2,h:co[3][1]-co[0][1]}; // largeur et hauteur de la case à l'écran
  });
  box.textContent='';
  const M=Math.round(Wd*.03),svg=sv('svg',{viewBox:(-M)+' '+(-M)+' '+(Wd+2*M)+' '+(Ht+2*M),role:'group','aria-label':'Plateau de jeu'},box);
  // Allumage (story 7.1) : liseré pas encore tracé (goff), puis liseré qui « respire » une fois le plateau allumé (gresp).
  svg.setAttribute('class',G.lit===false&&!G.litTrace?'goff':G.lit===false?'gtrace':!G.draw&&!G.over?'gresp':'');
  const defs=sv('defs',{},svg);
  const glow=sv('filter',{id:'gglow',x:'-20%',y:'-20%',width:'140%',height:'140%'},defs);
  sv('feGaussianBlur',{stdDeviation:'4',result:'b'},glow);
  const fm=sv('feMerge',{},glow);sv('feMergeNode',{in:'b'},fm);sv('feMergeNode',{in:'SourceGraphic'},fm);
  // Rang du fond légèrement assombri (profondeur).
  const lg=sv('linearGradient',{id:'gsheen',x1:0,y1:0,x2:0,y2:1},defs);
  sv('stop',{offset:0,'stop-color':'#03040E','stop-opacity':.5},lg);sv('stop',{offset:.45,'stop-color':'#03040E','stop-opacity':0},lg);
  // Liseré violet néon autour du sol (halo flou hors mode allégé).
  const poly=m=>[[-m,-m],[n+m,-m],[n+m,n+m],[-m,n+m]].map(q=>pt(q).map(f).join(',')).join(' ');
  sv('polygon',{points:poly(.12),fill:'none',stroke:'#A24DFF','stroke-width':Math.max(8,Wd*.012),'stroke-opacity':.85,filter:'url(#gglow)',class:'gneon',pathLength:1},svg);
  sv('polygon',{points:poly(.12),fill:'#0E1E66',stroke:'#C07BFF','stroke-width':Math.max(3,Wd*.004),'stroke-linejoin':'round',class:'gbed',pathLength:1},svg);
  const gz=sv('g',{},svg),gsh=sv('polygon',{points:poly(0),fill:'url(#gsheen)','pointer-events':'none'},svg);
  // Éclairs blancs de l'allumage, un par case (seulement pendant l'allumage, hors mode allégé).
  const fl=G.lit===false&&!LITE?cells.map(c=>sv('path',{d:c.d,class:'gfl'},svg)):null;
  const gan=sv('g',{'pointer-events':'none'},svg),ge=sv('g',{},svg),go=sv('g',{filter:'url(#gglow)'},svg),gt=sv('g',{},svg),gl=sv('g',{},svg);
  const zones=cells.map((c,i)=>{
    const isT=tg.includes(i),z=sv('path',{d:c.d,class:'gz'+(isT?' t':''),'data-i':i},gz);
    if(isT){
      z.setAttribute('tabindex','0');z.setAttribute('role','button');
      const pick=()=>{const o=G.cells[i].owner;G.sel=G.sel===o?null:o;gridRender();const again=GV&&GV.zones[i];if(again)again.focus()};
      z.addEventListener('click',pick);
      z.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});
      const o=sv('path',{d:c.d,class:'gt'},gt);
      z.addEventListener('focus',()=>o.classList.add('foc'));z.addEventListener('blur',()=>o.classList.remove('foc'));
    }
    return z;
  });
  E.forEach(e=>{e.el=sv('path',{d:e.d,class:'ge'},ge);e.ol=sv('path',{d:e.d,class:'go'},go)});
  GV={svg,zones,cells,E,cellE,gan,gl,gt,fl,Wd,Ht,sx,sy,narrow};
}
// Couleurs, frontières, contours et étiquettes, d'après own(i).
// Allumage (story 7.1) : une case est encore éteinte tant que son rang n'est pas allumé (G.litRows rangs, depuis l'avant).
const gdark=i=>G.lit===false&&Math.floor(i/G.size)<G.size-(G.litRows||0);
function gedges(own){
  const lit=G.lit===true;
  GV.E.forEach(e=>{
    const oa=e.a<0?-1:own(e.a),ob=e.b<0?-1:own(e.b),dk=(e.a>=0&&gdark(e.a))||(e.b>=0&&gdark(e.b));
    e.el.setAttribute('class','ge '+(dk?'in':e.a<0||e.b<0?'bd':oa===ob?'in':'fr'));
    e.ol.classList.toggle('on',lit&&!G.over&&!G.draw&&((oa===G.ch)!==(ob===G.ch)||(G.sel!=null&&(oa===G.sel)!==(ob===G.sel))));
  });
}
function gpaint(own){
  const V0=GV,foes=G.over||G.draw||G.lit!==true?[]:gfoes();
  V0.zones.forEach((z,i)=>z.setAttribute('fill',gdark(i)?GC.dark:gfill(own(i),foes)));
  gedges(own);
  /* Étiquettes : seulement sur la case d'origine de chaque joueur en lice (nom + catégorie d'origine).
     Les catégories des cases conquises disparaissent : un joueur ne peut être attaqué que sur la sienne. */
  V0.gl.textContent='';
  const size={};G.cells.forEach((_,i)=>{size[own(i)]=(size[own(i)]||0)+1});
  // Tailles d'après la largeur de la case à l'écran (plus petites au fond) : 44 et 30 px au premier rang en 4×4 sur une TV.
  const near=V0.Wd/G.size,base=Math.min(48,near*.115);
  G.cells.forEach((c,i)=>{
    const o=own(i);
    V0.zones[i].setAttribute('aria-label',G.players[o].name+', '+DATA[G.cells[o].cat].label+(G.players[o].gold?', case d’or':'')+(V0.zones[i].classList.contains('t')?', adversaire possible':''));
    if(o!==i)return;
    const C=V0.cells[i],k=Math.pow(C.w/near,.6),max=C.w*.84;
    const cp=Math.max(11,Math.min(C.h*.17,base*.68*k)),cat=gwrap(DATA[c.cat].label,cp,500,max,2);
    let np=Math.max(13,Math.min(C.h*.26,base*k))*Math.min(1.35,1+.08*(size[o]-1));
    const full=G.players[o].name;while(np>11&&gmeasure(full,np,700)>max)np-=.5;const nm=gfit(full,np,700,max);
    const tot=np*1.15+4+cat.length*cp*1.2;let y=V0.cells[i].cy-tot/2;
    const t=sv('text',{class:'gl','stroke-width':4,'data-i':i},V0.gl);if(gdark(i))t.style.opacity='0';
    sv('tspan',{x:f1(V0.cells[i].cx),y:f1(y+np*.9),class:'gn','font-size':f1(np)},t).textContent=nm;y+=np*1.15+4;
    cat.forEach(l=>{sv('tspan',{x:f1(V0.cells[i].cx),y:f1(y+cp*.95),class:'gc','font-size':f1(cp)},t).textContent=l;y+=cp*1.2});
  });
}
const f1=v=>Math.round(v*10)/10;
/* Capture : une vague de la couleur du gagnant part du bord où s'est joué le duel et recouvre les cases
   prises. Son front est organique (rayon modulé par plusieurs sinusoïdes qui ondulent pendant
   l'avancée), découpé aux cases capturées ; puis les frontières intérieures s'effacent.
   Sans animation si « animations réduites ». */
function gblob(ox,oy,r,t,ph){
  // Contour fermé lissé (milieux reliés par des courbes quadratiques) autour de (ox,oy).
  const N=72,pts=[];
  for(let k=0;k<N;k++){
    const a=k/N*Math.PI*2;
    const m=1+.16*Math.sin(3*a+ph[0]+t*2.2)+.09*Math.sin(5*a+ph[1]-t*3.1)+.05*Math.sin(9*a+ph[2]+t*4.7)+.03*Math.sin(14*a+ph[3]-t*6);
    pts.push([ox+Math.cos(a)*r*m,oy+Math.sin(a)*r*m]);
  }
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],f=v=>Math.round(v*10)/10;
  let d='M'+mid(pts[N-1],pts[0]).map(f);
  for(let k=0;k<N;k++)d+='Q'+pts[k].map(f)+' '+mid(pts[k],pts[(k+1)%N]).map(f);
  return d+'Z';
}
function gcapture(A){
  const V0=GV,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fin=()=>{gAnimT=null;
    if(GV===V0){V0.gan.textContent='';V0.gt.classList.remove('wait');gpaint(i=>G.cells[i].owner)}
    if(G&&G.over&&!G.sacreFait){G.sacreFait=true;gsacre(G.ch)} // dernière vague finie : sacre (story 7.3, js/transitions.js)
  };
  if(reduce||!A.cells.length)return fin();
  const sh=V0.E.find(e=>(e.a===A.from[0]&&e.b===A.from[1])||(e.a===A.from[1]&&e.b===A.from[0]));
  const ox=sh?(sh.c[0][0]+sh.c[3][0])/2:V0.cells[A.cells[0]].cx,oy=sh?(sh.c[0][1]+sh.c[3][1])/2:V0.cells[A.cells[0]].cy;
  // Mode allégé (TV) : vague case par case, sans clip-path ni flou (js/plateau-lite.js).
  if(LITE)return gcaptureLite(A,V0,ox,oy,G.players[A.to].gold?GC.gold:GC.me,fin);
  // Rayon final : assez grand pour que même le creux le plus profond du front couvre toutes les cases.
  let R=0;A.cells.forEach(i=>{const c=V0.cells[i];for(const dx of[-.5,.5])for(const dy of[-.5,.5])R=Math.max(R,Math.hypot(c.cx+dx*c.w-ox,c.cy+dy*c.h-oy))});R=R/.67+4;
  const rr=grng(G.seed^(A.cells.length*7919+A.to)),ph=[0,0,0,0].map(()=>rr()*Math.PI*2);
  const cp=sv('clipPath',{id:'gcap'},V0.svg.querySelector('defs'));
  A.cells.forEach(i=>sv('path',{d:V0.cells[i].d},cp));
  const g=sv('g',{'clip-path':'url(#gcap)'},V0.gan),col=G.players[A.to].gold?GC.gold:GC.me;
  const glowB=sv('path',{d:'',fill:'#BFD0FF','fill-opacity':.55,filter:'url(#gglow)'},g);
  const body=sv('path',{d:'',fill:col},g);
  const ring=sv('path',{d:'',fill:'none',stroke:'#EAF0FF','stroke-width':6,filter:'url(#gglow)'},g);
  V0.gt.classList.add('wait');
  const dur=Math.min(3000,2000+120*A.cells.length),t0=performance.now(); // 2 à 3 s (story 5.3 : la vague était trop rapide)
  snd('capture');
  const step=now=>{
    if(GV!==V0)return;
    const p=Math.max(0,Math.min(1,(now-t0)/dur)),e=(1-Math.cos(Math.PI*p))/2,t=(now-t0)/1000,r=R*e;
    body.setAttribute('d',gblob(ox,oy,r,t,ph));
    glowB.setAttribute('d',gblob(ox,oy,r+Math.min(22,V0.sx*.12),t,ph));
    ring.setAttribute('d',gblob(ox,oy,r,t,ph));const fade=p<.8?1:(1-p)/.2;ring.setAttribute('stroke-opacity',Math.round(fade*100)/100);
    glowB.setAttribute('fill-opacity',Math.round(.6*fade*100)/100);
    if(p<1){gAnimT=requestAnimationFrame(step);return}
    // Les cases prennent leur nouvelle couleur sous la vague, puis la vague disparaît.
    V0.zones.forEach((z,i)=>{if(A.cells.includes(i)){z.style.transition='none';z.setAttribute('fill',col);z.getBoundingClientRect();z.style.transition=''}});
    fin();
  };
  gAnimT=requestAnimationFrame(step);
}
/* ---------- Retourner sur le sol ----------
   Le joueur en cours rend la main : un autre candidat est tiré au sort, en priorité parmi ceux qui
   n'ont pas encore joué. 6 s de clignotement aléatoire (sons tic/tac), puis 2 s de mise en avant
   du candidat tiré (son d'impact), qui devient le joueur en cours. */
function gdrawPool(){
  const alive=G.players.map((_,i)=>i).filter(i=>G.players[i].alive&&i!==G.ch),fresh=alive.filter(i=>!G.played.has(i));
  return{pool:fresh.length?fresh:alive,fresh:fresh.length>0};
}
function gdraw(){
  if(G.draw||G.over||gAnimT)return;
  const{pool,fresh}=gdrawPool();if(!pool.length)return;
  G.players[G.ch].streak=0;G.note='';
  gtirage(pool,fresh,false);
}
/* Tirage du premier attaquant à l'ouverture du plateau (story 5.5) : même animation, parmi tous les candidats. */
function gdrawOpen(){
  if(!G||G.draw||G.over||G.lit!=='attente')return false; // seulement quand le plateau allumé attend l'arbitre (story 7.1)
  G.lit=true;
  gtirage(G.players.map((_,i)=>i),true,true);
  return true;
}
/* ---------- Ouverture du plateau (story 7.1, docs/ux.md §6.1) ----------
   Fondu au noir (0,8 s), plateau éteint, liseré tracé en 0,9 s (son select), puis rangs allumés de l'avant vers le fond,
   0,32 s par rang (case au bleu, éclair blanc, nom et catégorie ; sons tick/tock). Le plateau attend ensuite l'arbitre
   (G.lit = 'attente') : le tirage du premier attaquant ne part que sur « Lancer le tirage » (régie ou « Détails »).
   G.lit : false pendant l'allumage, 'attente', puis true une fois le tirage lancé. Mode allégé : ni éclair ni halo ;
   mouvement réduit : plateau entier en fondu de 0,3 s. */
const LIT={noir:800,pause:500,trace:950,rang:320,fin:500};
function gallumage(){
  const g0=G,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,n=G.size,noir=$('gnoir');
  G.lit=false;G.litRows=0;G.litTrace=false;
  const ok=()=>G===g0&&G.lit===false;
  const at=(ms,f)=>{G.litT=setTimeout(()=>{if(ok())f()},ms)};
  const pret=()=>{G.lit='attente';noir.classList.remove('on');$('gboard').classList.remove('gfade');gridRender()};
  if(reduce){
    G.litRows=n;G.litTrace=true;show('grid');$('gboard').classList.add('gfade');gridRender();
    return at(300,pret);
  }
  noir.classList.add('on');
  at(LIT.noir,()=>{
    show('grid');gridRender();noir.classList.remove('on');
    at(LIT.pause,()=>{
      G.litTrace=true;GV.svg.setAttribute('class','gtrace');snd('select');
      at(LIT.trace,()=>{
        const rang=()=>{
          const y=n-1-G.litRows,V0=GV;G.litRows++;
          for(let x=0;x<n;x++){
            const i=y*n+x,o=G.cells[i].owner;
            V0.zones[i].setAttribute('fill',gfill(o,[]));
            if(V0.fl){const f=V0.fl[i];f.classList.remove('on');f.getBoundingClientRect();f.classList.add('on')}
            const t=V0.gl.querySelector('[data-i="'+i+'"]');if(t)t.style.opacity='';
          }
          gedges(i=>G.cells[i].owner);
          snd(G.litRows%2?'tick':'tock');
          at(G.litRows<n?LIT.rang:LIT.rang+LIT.fin,G.litRows<n?rang:pret);
        };
        rang();
      });
    });
  });
}
function gallumageStop(){
  if(G)clearTimeout(G.litT);
  $('gnoir').classList.remove('on');$('gboard').classList.remove('gfade');
}
// Clignotement aléatoire puis mise en avant du candidat tiré, qui devient le joueur en cours. ouv : tirage d'ouverture.
function gtirage(pool,fresh,ouv){
  const g0=G,pick=pool[Math.floor(Math.random()*pool.length)],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  G.draw=true;G.drawOpen=ouv;G.drawFresh=fresh;G.sel=null;gridRender();
  const V0=GV,T=reduce?600:6000,H=2000,t0=performance.now();
  const cellsOf=o=>G.cells.map((c,i)=>c.owner===o?i:-1).filter(i=>i>=0);
  const paint=(o,col)=>cellsOf(o).forEach(i=>{const z=V0.zones[i];z.style.transition='none';z.setAttribute('fill',col)});
  const clear=()=>V0.zones.forEach((z,i)=>{z.style.transition='none';z.setAttribute('fill',G.players[G.cells[i].owner].gold?GC.gold:GC.base)});
  let last=-1,k=0;
  const alive=()=>G===g0&&GV===V0&&G.draw;
  const land=()=>{
    if(!alive())return;
    clear();paint(pick,GC.pick);cellsOf(pick).forEach(i=>V0.zones[i].classList.add('pick'));
    V0.E.forEach(e=>{const a=e.a>=0&&G.cells[e.a].owner===pick,b=e.b>=0&&G.cells[e.b].owner===pick;e.ol.classList.toggle('on',a!==b)});
    $('gtitle').textContent=G.players[pick].name+(ouv?' commence !':' prend la main !');
    aideBandeau([ouv?AIDE_TXT.bandeau.commence:AIDE_TXT.bandeau.main,G.players[pick].name]);
    if(typeof gsSend==='function')gsSend();
    snd('impact');
    G.drawT=setTimeout(()=>{if(!alive())return;G.draw=false;G.drawOpen=false;G.drawT=null;G.ch=pick;G.sel=null;gridRender()},H);
  };
  const step=()=>{
    if(!alive())return;
    const el=performance.now()-t0;if(el>=T)return land();
    if(reduce){G.drawT=setTimeout(step,T-el);return} // mouvement réduit : pas de clignotement, la phrase du tirage reste 0,6 s
    clear();
    const n=pool.length>3&&Math.random()<.35?2:1,lit=[];
    for(let m=0;m<n;m++){
      let o,guard=0;do{o=pool[Math.floor(Math.random()*pool.length)]}while(pool.length>n&&(o===last||lit.includes(o))&&++guard<20);
      lit.push(o);paint(o,GC.flash[Math.floor(Math.random()*GC.flash.length)]);
    }
    last=lit[0];snd(k++%2?'tock':'tick');
    const p=el/T;G.drawT=setTimeout(step,75+185*p*p);
  };
  step();
}
function gbtn(txt,cls,fn){const b=document.createElement('button');b.type='button';b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;return b}
function gridRender(){
  const alive=G.players.filter(p=>p.alive).length,tg=G.over||G.draw||G.lit!==true?[]:gtargets();
  $('gtitle').textContent=G.lit===false?'Le plateau s’allume…':G.lit==='attente'?'Le plateau est prêt':G.over?G.players[G.ch].name+' a conquis tout le sol !':G.draw?(G.drawOpen?'Tirage au sort : qui commence ?':'Retour sur le sol…'):G.players[G.ch].name+' choisit son adversaire';
  $('ghint').textContent=G.lit!==true?'Présentez les joueurs, puis lancez le tirage au sort du premier attaquant.':G.over?'Toutes les cases lui appartiennent.':G.draw?(G.drawOpen?'Tirage au sort du premier attaquant parmi tous les candidats.':'Tirage au sort parmi les candidats '+(G.drawFresh?'qui n’ont pas encore joué.':'en lice.')):'Territoire de '+G.players[G.ch].name+' : '+(G.players[G.ch].gold?'jaune (case d’or)':'violet')+'. Adversaires possibles : bleu clair.'+G.players.filter((q,i)=>q.alive&&q.gold&&i!==G.ch).map(q=>' En jaune : '+q.name+' (case d’or).').join('');
  if(G.sel==null)G.use.clear();else for(const q of G.use)if(q!==G.ch&&q!==G.sel)G.use.delete(q);
  // Sons (sons.js) : adversaire choisi, case d'or mise en jeu (+5 s), quel que soit l'endroit du choix (écran ou régie).
  if(G.sel!=null&&G.sel!==G.sndSel&&!G.draw&&!G.over)snd('select');G.sndSel=G.sel;
  if(G.use.size>(G.sndUse||0))snd('bonus');G.sndUse=G.use.size;
  $('gnote').textContent=G.over?'':G.note;
  if(gAnimT){cancelAnimationFrame(gAnimT);gAnimT=null}
  // Pendant le retour au plateau (story 7.2, G.hold), la vague attend la fin du dézoom : on garde G.anim.
  const A=G.anim;if(!G.hold)G.anim=null;
  gboardBuild(tg);
  gpaint(A?i=>A.cells.includes(i)?A.old:G.cells[i].owner:i=>G.cells[i].owner);
  if(A&&!G.hold)gcapture(A);
  const p=$('gpanel');p.textContent='';
  const sol=()=>gdrawPool().pool.length?gbtn('Retourner sur le sol','alt',gdraw):null;
  if(G.lit!==true){
    const t=document.createElement('p');t.textContent=G.lit===false?'Le plateau s’allume…':'Présentez les joueurs, puis lancez le tirage au sort du premier attaquant.';p.append(t);
    if(G.lit==='attente'){const b=gbtn('🎲 Lancer le tirage','',gdrawOpen);b.id='gtirage';p.append(b)}
  }else if(G.over){
    p.append(gbtn('Nouvelle partie','',gnouvelle)); // fondu au noir et logo, puis préparation (story 7.3)
  }else if(G.draw){
    const t=document.createElement('p');t.textContent=G.drawOpen?'Tirage au sort du premier attaquant…':'Tirage au sort d’un candidat…';p.append(t);
  }else if(G.sel!=null){
    const a=G.players[G.ch],d=G.players[G.sel],t=document.createElement('p');
    const dc=DATA[G.cells[G.sel].cat];
    t.textContent=a.name+' défie '+d.name+' en « '+dc.label+' »'+(typeName(dc.type)?' ('+typeName(dc.type).toLowerCase()+')':'')+'.';
    p.append(t);
    // Case d'or : chaque détenteur concerné décide avant le duel s'il l'utilise.
    [G.ch,G.sel].forEach(q=>{
      if(!G.players[q].gold)return;
      const on=G.use.has(q),b=gbtn((on?'★ ':'☆ ')+G.players[q].name+' utilise sa case d’or (+'+GOLD_SEC+' s)','alt',()=>{G.use.has(q)?G.use.delete(q):G.use.add(q);gridRender();const f=[...$('gpanel').querySelectorAll('button')].find(x=>x.dataset.q==q);if(f)f.focus()});
      b.dataset.q=q;b.setAttribute('aria-pressed',on?'true':'false');p.append(b);
    });
    p.append(gbtn('Lancer le duel','',startGridDuel),gbtn('Changer d’adversaire','alt',()=>{G.sel=null;gridRender()}));
  }else{
    const t=document.createElement('p');t.textContent='Choisissez l’adversaire sur le téléphone de l’arbitre (ou touchez une case bleu clair), ou retournez sur le sol pour laisser la main à un autre candidat.';
    p.append(t);
    const me=G.players[G.ch],k=me.streak||0,s=document.createElement('p');
    s.textContent=(me.gold?'★ '+me.name+' détient la case d’or (+'+GOLD_SEC+' s, à utiliser avant un duel). ':'')+
      (k&&!me.gold?'Série : '+k+' victoire'+(k>1?'s':'')+' d’affilée, encore '+(GOLD_STREAK-k)+' pour la case d’or. Retourner sur le sol remet la série à zéro.':'');
    if(s.textContent)p.append(s);
    const b=sol();if(b)p.append(b);
  }
  $('gstat').textContent=alive+' joueur'+(alive>1?'s':'')+' en lice';
  aideBandeau(aideTexteGrille()); // bandeau d'aide (js/aide.js)
  gsSend(); // la régie suit les choix en grille (story 2.8)
}
function startGridDuel(){
  // On attaque un joueur : le duel se joue dans sa catégorie d'origine (celle de sa case de départ).
  const a=G.ch,d=G.sel,cat=DATA[G.cells[d].cat];
  const use=[a,d].filter(q=>G.use.has(q)&&G.players[q].gold);
  const gold=use.map(q=>G.players[q].name).join(' et ');
  G.note='';
  startDuel({names:[G.players[a].name,G.players[d].name],pid:[a,d],src:cat.items,cat:cat.label,type:cat.type,consigne:cat.consigne,T:G.T,oral:G.oral,
    bonus:[a,d].map(q=>use.includes(q)?GOLD_SEC*1000:0),goldUse:use,
    gold:gold?'★ Case d’or : '+gold+(use.length>1?' commencent':' commence')+' avec +'+GOLD_SEC+' s':''});
}
function gridAfterDuel(){
  if(!S||!G||S.retourFait)return; // une seule fois : minuterie de 4 s ou « Retour à la grille » (story 7.2)
  S.retourFait=true;clearTimeout(S.retourT);
  const w=S.winP,l=S.loseP,a=G.ch,d=G.sel,cells=[];
  // Bord du duel : une case du défenseur voisine d'une case de l'attaquant (départ de la vague de capture).
  let from=[-1,-1];G.cells.forEach((c,i)=>{if(from[0]<0&&c.owner===d){const j=G.cells.findIndex((e,k)=>e.owner===a&&gadj(G.size,i,k));if(j>=0)from=[i,j]}});
  G.played.add(a);G.played.add(d);
  G.cells.forEach((c,i)=>{if(c.owner===l){c.owner=w;cells.push(i)}});
  G.anim={cells,old:l,to:w,from};
  const earn=goldEarns(w),W=G.players[w];
  S.goldUse.forEach(q=>{G.players[q].gold=false});
  G.players[l].alive=false;G.players[l].gold=false;G.players[l].streak=0;G.ch=w;G.sel=null;G.use.clear();
  G.over=G.players.filter(p=>p.alive).length===1;
  W.streak=(W.streak||0)+1;G.note='';
  if(W.streak>=GOLD_STREAK){W.streak=0;if(earn){W.gold=true;G.note='★ '+W.name+' gagne la case d’or : '+GOLD_STREAK+' victoires d’affilée, +'+GOLD_SEC+' s à utiliser au début d’un prochain duel.'}}
  aideVictoire(w);
  const D=gretour(); // transition vers le plateau, puis la vague de capture
  if(earn){const g0=G;setTimeout(()=>{if(G===g0)snd('gold')},D+900)}
  // Partie gagnée : le sacre (story 7.3) part à la fin de la dernière vague (gcapture), avec la musique ou le son « win ».
}
/* ---------- Retour au plateau (story 7.2, docs/ux.md §6.2) ----------
   Le grand écran du duel (#game, figé à sa place en position fixe) plonge en 0,9 s vers le bord entre les cases des
   deux duellistes ; le plateau apparaît zoomé ×2,2 sur ce point et se dézoome en 1,3 s ; puis la vague de capture part.
   Seules transform et opacity sont animées (mode allégé : mêmes mouvements, sans flou). Mouvement réduit : fondu de
   0,3 s et vague immédiate. Renvoie la durée avant la vague (ms). */
const RET={plonge:900,zoom:1300,decal:450,Z:2.2};
function gretour(){
  const g0=G,game=$('game'),board=$('gboard'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  gretourStop();
  if(reduce){
    show('grid');$('grid').classList.add('gfade');gridRender();
    G.retT=setTimeout(()=>$('grid').classList.remove('gfade'),350);
    return 0;
  }
  const duel=!game.hidden,r=game.getBoundingClientRect();
  G.hold=true;show('grid');gridRender();
  // Le duel reste affiché par-dessus, à sa place, le temps de plonger (s'il était à l'écran).
  if(duel){game.hidden=false;$('end').hidden=false;game.classList.add('dsort');Object.assign(game.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})}
  // Point visé : milieu du bord entre une case du perdant et une case du gagnant (départ de la vague).
  const A=G.anim,V0=GV,br=board.getBoundingClientRect();
  let px=br.left+br.width/2,py=br.top+br.height/2;
  const sh=A&&V0.E.find(e=>(e.a===A.from[0]&&e.b===A.from[1])||(e.a===A.from[1]&&e.b===A.from[0]));
  if(sh){const ctm=V0.svg.getScreenCTM(),q=V0.svg.createSVGPoint();q.x=(sh.c[0][0]+sh.c[3][0])/2;q.y=(sh.c[0][1]+sh.c[3][1])/2;const s=q.matrixTransform(ctm);px=s.x;py=s.y}
  board.style.transformOrigin=(px-br.left)+'px '+(py-br.top)+'px';
  board.style.transition='none';board.style.transform='scale('+RET.Z+')';board.style.opacity='0';
  if(duel){
    game.style.transformOrigin='50% 45%';void game.offsetWidth;
    game.style.transition='transform '+RET.plonge/1000+'s cubic-bezier(.5,0,.7,.4),opacity .6s .3s';
    game.style.transform='translate('+Math.round(px-(r.left+r.width/2))+'px,'+Math.round(py-(r.top+r.height*.45))+'px) scale(.12)';game.style.opacity='0';
  }
  const ok=()=>G===g0&&G.hold;
  G.retT=setTimeout(()=>{
    if(!ok())return;
    board.style.transition='transform '+RET.zoom/1000+'s cubic-bezier(.2,.7,.2,1),opacity .5s';board.style.transform='';board.style.opacity='';
    G.retT=setTimeout(()=>{
      if(!ok())return;
      gretourDuel(); // duel masqué, ses styles remis ; le plateau finit de se dézoomer
      G.retT=setTimeout(()=>{
        if(!ok())return;
        gretourStop();G.hold=false;const A2=G.anim;G.anim=null;
        if(A2&&GV)gcapture(A2);
      },RET.decal+RET.zoom-RET.plonge);
    },RET.plonge-RET.decal);
  },RET.decal);
  return RET.decal+RET.zoom;
}
// Remet le duel et le plateau dans leur état normal (fin de la transition, partie arrêtée).
function gretourDuel(){
  const game=$('game');
  if(game.classList.contains('dsort')){game.classList.remove('dsort');game.removeAttribute('style');if(!$('grid').hidden){game.hidden=true;$('end').hidden=true}}
}
function gretourStop(){
  const board=$('gboard');
  if(G)clearTimeout(G.retT);
  gretourDuel();
  board.style.transition='';board.style.transform='';board.style.opacity='';board.style.transformOrigin='';
}
$('wback').onclick=()=>{
  if(!S||!S.pid||S.started||S.counting)return;
  S.over=true;push();G.sel=null;show('grid');gridRender();
};
$('gquit').onclick=backToStart;
/* Bouton « Détails » (story 5.3) : prochain duel, légende, joueurs en lice et boutons, dans un panneau en bas de l'écran,
   fermé par défaut. Il reste ouvert ou fermé d'un duel à l'autre. */
let GDET=false;
function gdetRender(){
  $('gdetails').hidden=!GDET;$('gdet').setAttribute('aria-expanded',String(GDET));
  $('gdett').textContent=GDET?'Masquer les détails':'Détails';$('gdet').classList.toggle('on',GDET);
}
$('gdet').onclick=()=>{GDET=!GDET;gdetRender()};
gdetRender();
// Le plateau est dessiné à la largeur réelle de l'écran : on le redessine si elle change, et une fois la police chargée.
{let rt=0,lw=0;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const w=$('gboard').clientWidth;if(G&&!$('grid').hidden&&!gAnimT&&!G.draw&&G.lit!==false&&!G.hold&&w!==lw){lw=w;gridRender()}},150)})}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(G&&!$('grid').hidden&&!gAnimT&&!G.draw&&G.lit!==false&&!G.hold)gridRender()});
$('f2').onsubmit=e=>{
  e.preventDefault();
  if(!S.started||S.lock||S.over)return;
  const v=$('ans').value;$('ans').value='';
  if(isOk(v,S.cur[1].split('|')))good();
  else{if(v.trim())flash('ko','Non, réessayez');render()}
};
$('pass').onclick=skip;
$('go').onclick=launch;
$('again').onclick=()=>{if(S&&S.pid&&S.over&&G&&S.winP!=null)gridAfterDuel();else backToStart()};

