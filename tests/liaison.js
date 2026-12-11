/* Test de la liaison quand le serveur PeerJS est lent ou garde un code (story 2.11).
   Lancer depuis la racine du dépôt :   node tests/liaison.js
   (Playwright vient de l'environnement ; rien à installer dans le dépôt. Voir tests/README.md.)

   Un faux PeerJS (window.Peer, injecté avant le chargement de la page) remplace le vrai : on règle combien de fois
   l'ouverture échoue. Vérifie :
   - régie : le serveur PeerJS refuse les 2 premières ouvertures : la liaison ne bascule pas en « local », elle
     affiche « interrompue, nouvelle tentative… » puis réessaie seule et finit par chercher l'écran (3 pairs créés) ;
   - une liaison fermée (close) ne réessaie plus ;
   - écran du jeu rechargé : le serveur garde l'ancien code réservé 2 fois : l'écran le redemande et le garde
     (le téléphone, qui l'a retenu, le retrouve) au lieu d'en tirer un nouveau.
   Le test échoue à la moindre erreur JavaScript ou console.error. */
const {lancer,pause,etape}=require('./serveur.js');
const attendu=(ok,msg)=>{if(!ok)throw new Error(msg)};

// Faux PeerJS : window.__ECHECS ouvertures refusées (« server-error »), window.__PRIS refus « unavailable-id » pour
// l'identifiant window.__PRIS_ID ; window.__NEW compte les pairs créés.
const fauxPeer=()=>{
  window.__NEW=0;
  window.Peer=class{
    constructor(id){
      this.id=id;this.h={};this.destroyed=false;this.disconnected=false;window.__NEW++;
      setTimeout(()=>{
        if(this.destroyed)return;
        if(id&&id===window.__PRIS_ID&&window.__PRIS>0){window.__PRIS--;return this.emit('error',{type:'unavailable-id'})}
        if(window.__ECHECS>0){window.__ECHECS--;return this.emit('error',{type:'server-error'})}
        this.emit('open');
      },30);
    }
    on(e,f){(this.h[e]=this.h[e]||[]).push(f)}
    emit(e,a){(this.h[e]||[]).slice().forEach(f=>f(a))}
    destroy(){if(this.destroyed)return;this.destroyed=true;this.emit('close')}
    reconnect(){}
    connect(){return{open:false,on(){},close(){}}}
  };
};

lancer('liaison',async env=>{
  etape('régie : serveur PeerJS qui refuse 2 fois');
  const regie=await env.page('régie');
  await regie.addInitScript(fauxPeer);
  await regie.addInitScript(()=>{window.__ECHECS=2;try{localStorage.setItem('slc-guide-vu','1')}catch(e){}});
  await regie.setViewportSize({width:390,height:844});
  await regie.goto(env.url+'index.html#arbitre=ABCD');
  await regie.waitForFunction(()=>/interrompue/.test(document.getElementById('alk').textContent),null,{timeout:3000});
  attendu(!/indisponible/.test(await regie.textContent('#alk')),'La régie a basculé en « local »');
  await regie.waitForFunction(()=>window.__NEW===3&&/recherche de l’écran/.test(document.getElementById('alk').textContent),null,{timeout:10000});
  const n=await regie.evaluate(()=>window.__NEW);
  attendu(n===3,'Pairs créés : '+n+' (3 attendus)');

  etape('liaison fermée : plus de nouvelle tentative');
  const k=await regie.evaluate(async()=>{
    window.__ECHECS=99;const avant=window.__NEW;
    const l=await link('QQQQ','arb',()=>{},()=>{});l.close();
    await new Promise(r=>setTimeout(r,3000));return window.__NEW-avant;
  });
  attendu(k===1,'Liaison fermée qui réessaie encore : '+k+' pairs créés');

  etape('écran rechargé : ancien code encore réservé 2 fois');
  const jeu=await env.page('jeu');
  await jeu.addInitScript(fauxPeer);
  await jeu.addInitScript(()=>{window.__ECHECS=0;window.__PRIS=2;window.__PRIS_ID='slc-wxyz';try{sessionStorage.setItem('slc-code','WXYZ')}catch(e){}});
  await jeu.goto(env.url+'index.html?mode=serieux');
  await jeu.waitForFunction(()=>typeof LCODE==='string'&&LCODE.length===4,null,{timeout:12000});
  const c=await jeu.evaluate(()=>({code:LCODE,aff:document.getElementById('hcode').textContent,pris:window.__PRIS}));
  attendu(c.code==='WXYZ'&&c.aff==='WXYZ'&&c.pris===0,'Code de l’écran après rechargement : '+JSON.stringify(c));
  await pause(50);
  console.log('Liaison : serveur PeerJS lent, nouvelles tentatives sans bascule en local ; code gardé après un rechargement');
},{largeur:1440,hauteur:900});
