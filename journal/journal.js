"use strict";
{
const $=i=>document.getElementById(i);
/* ---------- constantes : une page fait toujours 2000 x 2800 unités ---------- */
const W=2000,H=2800;
const PAL=['#6C2E7B','#E75480','#FF8A5B','#FFC857','#1FA7A6','#0D3B66','#8B7FD6','#FFD8C7'];
const NAMES=['Orchid Dream','Coral Kiss','Tangerine Tide','Sunlit Amber','Lagoon Depths','Ocean Abyss','Moonlit Lilac','Shell Glow'];
const INK=[5,0,1,2,4,6],HIL=[3,2,1,4,6,7],WID=[4,7,12],MAXB=600000;
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('jc:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('jc:'+k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem('jc:'+k)}catch{}}};
const set=Object.assign({tool:'pen',pen:5,hi:3,w:1,zoom:false,finger:false,paper:'l'},LS.get('set',{}));
const keep=()=>LS.set('set',set);

/* ---------- dates (toujours locales) ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const dat=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const fmt=(s,o)=>dat(s).toLocaleDateString('fr-FR',o);
const mk=(s,d,n)=>s+'_'+d+'_'+n;
const parse=id=>{const[s,d,n]=id.split('_');return{s,d,n:+n}};

/* ---------- encre : points compressés en texte ---------- */
const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',BI=Object.fromEntries([...B].map((c,i)=>[c,i]));
const vlq=v=>{let z=v<0?-v*2-1:v*2,o='';do{let g=z&31;z>>=5;if(z)g|=32;o+=B[g]}while(z);return o};
function enc(pts){let x=0,y=0,o='';for(const p of pts){o+=vlq(p[0]-x)+vlq(p[1]-y)+B[p[2]];x=p[0];y=p[1]}return o}
function dec(s){const out=[];let i=0,x=0,y=0;const rd=()=>{let z=0,k=0,g;do{g=BI[s[i++]]??0;z|=(g&31)<<k;k+=5}while(g&32&&i<s.length);return z&1?-(z+1)/2:z/2};while(i<s.length){x+=rd();y+=rd();out.push([x,y,BI[s[i++]]??16])}return out}
const cache=new WeakMap();
function pts(k){let c=cache.get(k);if(!c){const p=dec(String(k.d||''));let a=1e9,b=1e9,e=-1e9,f=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.min(b,q[1]);e=Math.max(e,q[0]);f=Math.max(f,q[1])}cache.set(k,c={p,b:[a,b,e,f]})}return c}

/* ---------- dessin ---------- */
const lw=(w,p)=>w*(.4+p/31*1.25);
function seg(x,p,i,w){ // segment lissé autour du point i, quand i+1 est connu
  const a=p[i-1],b=p[i],c=p[i+1];x.lineWidth=lw(w,b[2]);x.beginPath();
  if(!a){x.moveTo(b[0],b[1]);x.lineTo((b[0]+c[0])/2,(b[1]+c[1])/2)}
  else{x.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);if(c)x.quadraticCurveTo(b[0],b[1],(b[0]+c[0])/2,(b[1]+c[1])/2);else x.lineTo(b[0],b[1])}
  x.stroke()}
function ink(x,p,col,w,hi){
  x.save();x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle=PAL[col]||PAL[5];
  if(hi){x.globalAlpha=.42;x.globalCompositeOperation='multiply';x.lineWidth=w*6.5;x.beginPath();x.moveTo(p[0][0],p[0][1]);if(p.length<2)x.lineTo(p[0][0]+1,p[0][1]);for(let i=1;i<p.length;i++){const c=p[i+1]||p[i];x.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+c[0])/2,(p[i][1]+c[1])/2)}x.stroke()}
  else if(p.length<2){x.beginPath();x.arc(p[0][0],p[0][1],lw(w,p[0][2])*.65,0,7);x.fill()}
  else for(let i=0;i<p.length;i++)seg(x,p,i,w);
  x.restore()}
function star(x,cx,cy,r,col){x.fillStyle=col;x.beginPath();x.moveTo(cx,cy-r);for(let i=1;i<=4;i++){const a=-Math.PI/2+i*Math.PI/2;x.quadraticCurveTo(cx,cy,cx+Math.cos(a)*r,cy+Math.sin(a)*r)}x.fill()}
const BOX=['#FFE3D6','#FFEBBF','#CFEDEA','#E0DCF7','#FBD6E1'],BST=['#FF8A5B','#E9A51B','#1FA7A6','#8B7FD6','#E75480'];
function paper(x,p){
  const{s,d,n}=parse(p.id);x.fillStyle='#FFFBF8';x.fillRect(0,0,W,H);
  const day=fmt(d,{weekday:'long',day:'numeric',month:'long'}),t=day[0].toUpperCase()+day.slice(1);
  x.textBaseline='alphabetic';x.textAlign='left';
  if(s==='g'){
    x.fillStyle='#0D3B66';x.font='900 112px Elsie,Georgia,serif';x.fillText("Aujourd’hui, merci pour…",150,250);
    x.font='700 52px Outfit,sans-serif';x.fillStyle='#187f7e';x.fillText(t+' '+d.slice(0,4),154,340);
    for(let i=0;i<5;i++){const y=420+i*450;x.fillStyle=BOX[i];x.beginPath();x.roundRect?x.roundRect(110,y,1780,410,90):x.rect(110,y,1780,410);x.fill();star(x,225,y+115,62,BST[i])}
  }else{
    x.fillStyle='#6C2E7B';x.font='900 112px Elsie,Georgia,serif';x.fillText(t,150,280);
    x.font='700 52px Outfit,sans-serif';x.fillStyle='#8a5a96';x.fillText(d.slice(0,4)+(n>1?' · suite':''),154,365);
    if(p.paper==='d'){x.fillStyle='#b9aee0';for(let y=530;y<2660;y+=100)for(let a=150;a<1900;a+=100){x.beginPath();x.arc(a,y,5,0,7);x.fill()}}
    else if(p.paper!=='b'){x.strokeStyle='#d9d2f2';x.lineWidth=3;x.beginPath();for(let y=560;y<2660;y+=112){x.moveTo(150,y);x.lineTo(1860,y)}x.stroke()}
  }
  x.fillStyle='#8a5a96';x.font='700 46px Outfit,sans-serif';x.textAlign='center';x.fillText(n,W/2,2745);
  const g=x.createLinearGradient(0,0,120,0);g.addColorStop(0,'rgba(66,24,77,.18)');g.addColorStop(1,'rgba(66,24,77,0)');x.fillStyle=g;x.fillRect(0,0,120,H)}
function paint(cv,p){const x=cv.getContext('2d');x.setTransform(cv.width/W,0,0,cv.height/H,0,0);paper(x,p);for(const k of p.k){const q=pts(k).p;if(q.length)ink(x,q,k.c,k.w,k.h)}}

/* ---------- pages, gardées sur cette tablette (IndexedDB), jamais envoyées ---------- */
const pages=new Map(),written=new Set();
let cur=null,sec=LS.get('sec','j')==='g'?'g':'j',live=null,ko=false,base=null;
const BON=/^[jg]_\d{4}-\d\d-\d\d_\d{1,4}$/;
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ouvrir=()=>base??=new Promise((ok,no)=>{const q=indexedDB.open('mon-journal',1);q.onupgradeneeded=()=>q.result.createObjectStore('pages');
  q.onsuccess=()=>{q.result.onclose=()=>{base=null};q.result.onversionchange=()=>{q.result.close();base=null};ok(q.result)};q.onerror=()=>no(q.error)});
async function store(mode,f,encore=true){ // iOS coupe parfois la base en arrière-plan : on la rouvre une fois
  try{const d=await ouvrir();return await new Promise((ok,no)=>{const t=d.transaction('pages',mode),q=f(t.objectStore('pages'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
  catch(e){base=null;if(encore)return store(mode,f,false);throw e}}
function page(id){let p=pages.get(id);if(p)return p;
  p={id,k:[],paper:set.paper,undo:[],redo:[],ready:false,q:Promise.resolve()};pages.set(id,p);
  p.load=store('readonly',s=>s.get(id)).then(d=>{if(d){p.k=d.k;p.paper=d.paper||'l'}p.ready=true;if(cur===p){redraw();status();ui()}},()=>{ko=true;pages.delete(id);status()});
  return p}
function change(p,k,hist=true){if(hist){p.undo.push(p.k);if(p.undo.length>80)p.undo.shift();p.redo=[]}p.k=k;touch(p)}
function touch(p){p.dirty=true;p.k.length?written.add(p.id):written.delete(p.id);clearTimeout(p.t);p.t=setTimeout(()=>save(p),250);status();ui()}
const body=p=>({paper:p.paper,k:p.k.map(({i,c,w,h,d})=>({i,c,w,h:h?1:0,d}))});
function save(p){clearTimeout(p.t);if(!p.dirty)return p.q;p.dirty=false;const b=body(p);
  return p.q=p.q.then(()=>store('readwrite',s=>b.k.length?s.put(b,p.id):s.delete(p.id))).then(()=>{ko=false;status()},()=>{ko=true;p.dirty=true;p.t=setTimeout(()=>save(p),4000);status()})}
const toutSauver=()=>Promise.all([...pages.values()].map(save));
function status(){const e=$('stat');if(!cur)return;e.textContent=ko?"Pas enregistré, garde le carnet ouvert":cur.dirty?'J\u2019enregistre…':cur.k.length?'Enregistré':'';e.className=ko?'bad':''}

/* ---------- navigation ---------- */
function list(){const a=new Set([...written].filter(i=>i[0]===sec));a.add(mk(sec,today(),1));if(cur&&cur.id[0]===sec)a.add(cur.id);
  return[...a].sort((x,y)=>{const a=parse(x),b=parse(y);return a.d<b.d?-1:a.d>b.d?1:a.n-b.n})}
function open(id,dir=0){
  if(live)endStroke();const o=cur;
  if(o&&o.id===id)return;
  if(o&&dir)flip(dir,()=>show(id));else show(id);
  if(o)save(o)}
function show(id){cur=page(id);sec=id[0];LS.set('sec',sec);document.body.classList.toggle('g',sec==='g');$('stage').scrollTop=0;redraw();reef();status();ui()}
let anim=null;
function flip(dir,go){const g=$('ghost'),m=$('main');anim?.finish();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!g.animate)return go();
  const copy=()=>{g.width=m.width;g.height=m.height;g.getContext('2d').drawImage(m,0,0)};
  const A='rotateY(0deg)',Z='rotateY(-165deg)';
  if(dir>0){copy();g.hidden=false;go();anim=g.animate([{transform:A,opacity:1},{opacity:1,offset:.7},{transform:Z,opacity:0}],{duration:620,easing:'cubic-bezier(.45,.05,.35,1)'});anim.onfinish=()=>{g.hidden=true}}
  else{const old=document.createElement('canvas');old.width=m.width;old.height=m.height;old.getContext('2d').drawImage(m,0,0);go();copy();const x=m.getContext('2d');x.setTransform(1,0,0,1,0,0);x.drawImage(old,0,0);turning=true;g.hidden=false;
    anim=g.animate([{transform:Z,opacity:0},{opacity:1,offset:.3},{transform:A,opacity:1}],{duration:620,easing:'cubic-bezier(.45,.05,.35,1)'});anim.onfinish=()=>{turning=false;redraw();g.hidden=true}}}
let turning=false;
function step(d){const l=list(),i=l.indexOf(cur.id),t=l[i+d];
  if(t)return open(t,d);
  if(d<0)return toast("C'est ta toute première page.");
  if(cur.k.length)addPage();else toast('Cette page est encore vide, elle t\u2019attend.')}
function addPage(){const o=parse(cur.id);let n=o.n;const all=list();while(all.includes(mk(o.s,o.d,n)))n++;const id=mk(o.s,o.d,n);open(id,1)}
function ui(){if(!cur)return;const o=parse(cur.id),l=list(),i=l.indexOf(cur.id),same=l.filter(x=>parse(x).d===o.d);
  $('wd').textContent=o.d===today()?"Aujourd’hui":fmt(o.d,{weekday:'short',day:'numeric',month:'short'});
  $('wp').textContent='page '+(same.indexOf(cur.id)+1)+' sur '+same.length;
  $('tj').setAttribute('aria-pressed',sec==='j');$('tg').setAttribute('aria-pressed',sec==='g');
  $('prev').disabled=i<=0;const last=i===l.length-1;$('nexti').setAttribute('d',last?'M12 5v14M5 12h14':'M9 5l7 7-7 7');$('next').setAttribute('aria-label',last?'Nouvelle page':'Page suivante');$('next').disabled=last&&!cur.k.length;
  $('undo').disabled=!cur.undo.length;$('redo').disabled=!cur.redo.length;
  $('beau').hidden=sec!=='g';
  $('hint').hidden=!cur.ready||!!cur.k.length||!!live||sec==='g'||o.n>1;
  $('main').setAttribute('aria-label',(sec==='g'?'Gratitude, ':'Journal, ')+fmt(o.d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(cur.k.length?', page manuscrite':', page vide'))}

/* ---------- écran ---------- */
const main=$('main'),lv=$('live');let mctx=main.getContext('2d'),pend=0;
function layout(){const s=$('stage'),aw=s.clientWidth-24,ah=s.clientHeight-22;if(aw<50||ah<50)return;let w=set.zoom?Math.min(aw,1000):Math.min(aw,ah*W/H);w=Math.floor(w);const h=Math.round(w*H/W),r=Math.min(devicePixelRatio||1,2.5);
  $('sheet').style.width=w+'px';$('sheet').style.height=h+'px';
  const cw=Math.round(w*r),ch=Math.round(h*r);if(main.width!==cw||main.height!==ch){for(const c of[main,lv]){c.width=cw;c.height=ch}}
  if(cur)redraw();reef()}
function redraw(){if(turning)return;paint(main,cur);if(live&&live.p&&!live.hi)drawLive(0)}
const later=()=>{if(!pend)pend=requestAnimationFrame(()=>{pend=0;redraw()})};
function setup(x,cv){x.setTransform(cv.width/W,0,0,cv.height/H,0,0);x.lineCap=x.lineJoin='round'}
function drawLive(from){const p=live.p;setup(mctx,main);mctx.strokeStyle=PAL[live.c];for(let i=from;i<p.length-1;i++)seg(mctx,p,i,live.w)}
function drawHi(){const x=lv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,lv.width,lv.height);if(live?.p.length){setup(x,lv);ink(x,live.p,live.c,live.w,1)}}
lv.style.mixBlendMode='multiply';

/* ---------- stylet ---------- */
let rect=null,penAt=0,sw=null;
const pos=e=>[Math.round((e.clientX-rect.left)/rect.width*W),Math.round((e.clientY-rect.top)/rect.height*H)];
function start(e){if(!cur.ready){if(ko)toast('La tablette bloque l\u2019enregistrement : ferme le carnet et rouvre-le.');return}
  if(anim&&anim.playState==='running')anim.finish();rect=main.getBoundingClientRect();
  const er=set.tool==='er'||(e.buttons&32);
  if(!er&&size(cur)>MAXB){toast('Cette page est bien remplie : continue sur une nouvelle page.');return}
  live={id:e.pointerId,er,hi:set.tool==='hi',c:set.tool==='hi'?set.hi:set.pen,w:WID[set.w],p:[],pr:null,from:cur.k,last:null};
  try{main.setPointerCapture(e.pointerId)}catch{}
  $('hint').hidden=true;$('menu').hidden=true;add(e)}
const size=p=>p.k.reduce((a,k)=>a+k.d.length+50,0);
function add(e){const ev=e.getCoalescedEvents?.()||[];const evs=ev.length?ev:[e];
  if(live.er){for(const q of evs)erase(pos(q));return}
  const n0=live.p.length;
  for(const q of evs){const[x,y]=pos(q),l=live.p[live.p.length-1];if(l&&Math.hypot(x-l[0],y-l[1])<3.5)continue;
    let r=q.pointerType==='pen'&&q.pressure>0?q.pressure:.45;live.pr=live.pr==null?r:live.pr*.6+r*.4;live.p.push([x,y,Math.max(0,Math.min(31,Math.round(live.pr*31)))])}
  if(live.p.length===n0)return;
  if(live.hi)drawHi();else drawLive(Math.max(0,n0-1))}
function near(a,b,x,y){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;return Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y)}
function erase(q){const l=live.last||q,n=Math.max(1,Math.ceil(Math.hypot(q[0]-l[0],q[1]-l[1])/16));live.last=q;let k=cur.k;
  for(let s=1;s<=n;s++){const x=l[0]+(q[0]-l[0])*s/n,y=l[1]+(q[1]-l[1])*s/n;
    k=k.filter(o=>{const{p,b}=pts(o),R=22+(o.h?o.w*3:o.w/2);if(x<b[0]-R||y<b[1]-R||x>b[2]+R||y>b[3]+R)return true;if(p.length===1)return Math.hypot(p[0][0]-x,p[0][1]-y)>R;for(let i=1;i<p.length;i++)if(near(p[i-1],p[i],x,y)<R)return false;return true})}
  if(k.length!==cur.k.length){change(cur,k,false);later()}}
function endStroke(){const l=live;if(!l)return;live=null;
  if(l.er){if(cur.k!==l.from){cur.undo.push(l.from);cur.redo=[]}ui();return}
  if(l.hi)drawHi();
  if(l.p.length){const k={i:nid(),c:l.c,w:l.w,h:l.hi?1:0,d:enc(l.p)};
    setup(mctx,main);if(l.hi||l.p.length<2)ink(mctx,l.p,l.c,l.w,l.hi);else{mctx.strokeStyle=PAL[l.c];seg(mctx,l.p,l.p.length-1,l.w)}
    change(cur,[...cur.k,k])}else ui()}
const st=$('stage');
st.addEventListener('pointerdown',e=>{$('menu').hidden=true;
  if(e.pointerType==='pen')penAt=Date.now();
  const on=e.target===main;
  if(on&&!live&&(e.pointerType!=='touch'||(set.finger&&e.isPrimary))&&e.button<=0||on&&!live&&e.pointerType==='pen'&&(e.buttons&32)){sw=null;e.preventDefault();return start(e)}
  if(e.pointerType==='touch'&&!live&&e.isPrimary&&Date.now()-penAt>600)sw={id:e.pointerId,x:e.clientX,y:e.clientY,ly:e.clientY,t:Date.now()};else if(e.pointerType==='touch')sw=null});
st.addEventListener('pointermove',e=>{if(live&&e.pointerId===live.id){if(e.pointerType==='pen')penAt=Date.now();add(e)}else if(sw&&e.pointerId===sw.id){st.scrollTop-=e.clientY-sw.ly;sw.ly=e.clientY}});
const up=e=>{if(live&&e.pointerId===live.id){if(e.pointerType==='pen')penAt=Date.now();endStroke();return}
  if(sw&&e.pointerId===sw.id){const dx=e.clientX-sw.x,dy=e.clientY-sw.y,dt=Date.now()-sw.t;sw=null;if(e.type==='pointercancel')return;
    if(Math.abs(dx)>60&&Math.abs(dx)>1.7*Math.abs(dy)&&dt<900)step(dx<0?1:-1);
    else if(!penAt&&Math.hypot(dx,dy)<60&&!set.zoom)toast('Le doigt tourne les pages. Pour écrire au doigt : bouton Options.')}};
st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
// iPad : sans ça, Safari avale les petits traits rapides et ouvre la loupe
for(const t of['touchstart','touchmove','touchend'])main.addEventListener(t,e=>e.preventDefault(),{passive:false});
for(const t of['contextmenu','selectstart','gesturestart'])document.addEventListener(t,e=>e.preventDefault());

/* ---------- outils ---------- */
function tools(){for(const t of['pen','hi','er'])$('t-'+t).setAttribute('aria-pressed',set.tool===t);
  const hi=set.tool==='hi';$('cols').innerHTML=(hi?HIL:INK).map(c=>`<button data-c="${c}" aria-label="${NAMES[c]}" aria-pressed="${set.tool!=='er'&&(hi?set.hi:set.pen)===c}"><i style="background:${PAL[c]}"></i></button>`).join('');
  $('wid').innerHTML=['Trait fin','Trait moyen','Trait épais'].map((n,i)=>`<button data-w="${i}" aria-label="${n}" aria-pressed="${set.w===i}"><i style="height:${[2,5,9][i]}px"></i></button>`).join('');
  $('o-zoom').setAttribute('aria-pressed',set.zoom);$('o-fin').setAttribute('aria-pressed',set.finger);
  main.style.cursor=set.tool==='er'?'cell':'crosshair'}
for(const t of['pen','hi','er'])$('t-'+t).onclick=()=>{set.tool=t;keep();tools()};
$('cols').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(set.tool==='er')set.tool='pen';set[set.tool==='hi'?'hi':'pen']=+b.dataset.c;keep();tools()};
$('wid').onclick=e=>{const b=e.target.closest('button');if(!b)return;set.w=+b.dataset.w;keep();tools()};
function hist(a,b){if(live||!cur[a].length)return;const k=cur[a].pop();cur[b].push(cur.k);change(cur,k,false);redraw()}
$('undo').onclick=()=>hist('undo','redo');$('redo').onclick=()=>hist('redo','undo');
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('tj').onclick=()=>swap('j');$('tg').onclick=()=>swap('g');
function swap(s){if(s!==sec)open(mk(s,parse(cur.id).d,1),s==='g'?1:-1)}
$('more').onclick=()=>{const m=$('menu');m.hidden=!m.hidden;$('more').setAttribute('aria-expanded',!m.hidden);if(m.hidden)return;
  $('papers').hidden=sec==='g';for(const b of $('papers').children)b.setAttribute('aria-pressed',(cur.paper||'l')===b.dataset.p);
  const r=$('more').getBoundingClientRect();m.style.left=Math.max(12,Math.min(innerWidth-m.offsetWidth-12,r.left-20))+'px';m.style.top=Math.max(12,Math.min(innerHeight-m.offsetHeight-12,r.top-m.offsetHeight-10))+'px'};
$('papers').onclick=e=>{const b=e.target.closest('button');if(!b)return;cur.paper=set.paper=b.dataset.p;keep();if(cur.k.length)touch(cur);redraw();$('menu').hidden=true};
$('o-zoom').onclick=()=>{set.zoom=!set.zoom;keep();tools();layout();$('menu').hidden=true};
$('o-fin').onclick=()=>{set.finger=!set.finger;keep();tools();$('menu').hidden=true;toast(set.finger?'Tu écris au doigt. Les flèches tournent les pages.':'Le doigt tourne à nouveau les pages.')};
$('o-add').onclick=()=>{$('menu').hidden=true;cur.k.length?addPage():toast('Cette page est encore vide.')};
$('o-clr').onclick=()=>{$('menu').hidden=true;if(cur.k.length){change(cur,[]);redraw();toast('Page effacée. La flèche Annuler la ramène.')}};
addEventListener('keydown',e=>{if($('lib').open)return;if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?hist('redo','undo'):hist('undo','redo')}else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);else if(e.key==='Escape')$('menu').hidden=true});
let tt;function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3200)}

/* ---------- calendrier et miniatures ---------- */
let mo=null,run=0;
async function month(){const y=mo.getFullYear(),m=mo.getMonth(),key=y+'-'+pad(m+1),l=list(),t=today();
  const T=mo.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});$('mt').textContent=T[0].toUpperCase()+T.slice(1);
  $('mn').disabled=key>=t.slice(0,7);
  const has=new Set([...written].filter(i=>i[0]===sec).map(i=>parse(i).d)),lead=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
  $('days').innerHTML=['lun','mar','mer','jeu','ven','sam','dim'].map(d=>`<span>${d}</span>`).join('')+'<span></span>'.repeat(lead)+Array.from({length:n},(_,i)=>{const d=key+'-'+pad(i+1);return`<button data-d="${d}" ${d>t?'disabled':''} class="${has.has(d)?'has ':''}${d===t?'now ':''}${d===parse(cur.id).d?'cur':''}" aria-label="${fmt(d,{day:'numeric',month:'long'})}${has.has(d)?', page écrite':''}">${i+1}</button>`}).join('');
  const box=$('thumbs');box.textContent='';const me=++run;
  for(const id of l.filter(i=>written.has(i)&&parse(i).d.startsWith(key)).reverse()){
    const b=document.createElement('button'),c=document.createElement('canvas'),o=parse(id);c.width=300;c.height=420;b.append(c,fmt(o.d,{weekday:'short',day:'numeric',month:'short'})+(o.n>1?' · p. '+o.n:''));
    b.onclick=()=>{$('lib').close();go(id)};box.append(b);
    const p=page(id);await p.load;
    if(me!==run)return;paint(c,p)}}
function go(id){open(id,id.slice(2)<cur.id.slice(2)?-1:1)}
function lib(){mo=dat(parse(cur.id).d);mo.setDate(1);$('menu').hidden=true;$('lib').showModal();month()}
$('cal').onclick=$('when').onclick=lib;$('mx').onclick=()=>$('lib').close();
$('lib').onclick=e=>{if(e.target===$('lib'))$('lib').close()};$('lib').onclose=()=>{run++};
$('mp').onclick=()=>{mo.setMonth(mo.getMonth()-1);month()};$('mn').onclick=()=>{mo.setMonth(mo.getMonth()+1);month()};
$('mtoday').onclick=()=>{$('lib').close();go(mk(sec,today(),1))};
$('days').onclick=e=>{const b=e.target.closest('button');if(b){$('lib').close();go(mk(sec,b.dataset.d,1))}};

/* ---------- récif : coraux froncés en anneaux ---------- */
let reefKey='';
function reef(){const w=innerWidth,h=innerHeight,key=w+'x'+h+sec;if(key===reefKey)return;reefKey=key;
  const R=Math.min(Math.max(w,h)*.27,Math.max(w,h*.6)*.42),G=sec==='g';
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const one=(cx,cy,r,a,b,s)=>{let o='';for(let k=0;k<7;k++){const q=r*(1-k*.135),n=11+(s+k)%4;let d='';for(let i=0;i<360;i++){const t=i/360*Math.PI*2,f=q*(1+.075*Math.sin(n*t+s+k*1.3)+.022*Math.sin(n*2*t+s*2+k)+.05*Math.sin(3*t+s));d+=(i?'L':'M')+(cx+f*Math.cos(t)).toFixed(1)+' '+(cy+f*Math.sin(t)).toFixed(1)}const c=mix(a,b,k/6);o+=`<path d="${d}Z" fill="${c}" stroke="${mix(c,'#ffffff',.42)}" stroke-width="2.500"/>`}return o};
  const S=G?[[0,.2,1,'#0D3B66','#1FA7A6'],[.02,.98,1.15,'#1FA7A6','#FFC857'],[1,.05,.9,'#8B7FD6','#FFD8C7'],[1,.72,1,'#0D3B66','#8B7FD6'],[.98,1.02,.7,'#1FA7A6','#BDE5E0']]
    :[[0,.16,1,'#6C2E7B','#8B7FD6'],[.02,.98,1.15,'#E75480','#FF8A5B'],[1,.05,.9,'#FF8A5B','#FFC857'],[1,.74,1,'#1FA7A6','#BDE5E0'],[.98,1.02,.7,'#8B7FD6','#FFD8C7']];
  $('reef').setAttribute('viewBox',`0 0 ${w} ${h}`);$('reef').innerHTML=S.map((s,i)=>one(s[0]*w,s[1]*h,s[2]*R,s[3],s[4],i+2)).join('')}

/* ---------- « Rappelle-moi le beau » : une ancienne page de gratitude au hasard ---------- */
$('beau').onclick=()=>{const l=[...written].filter(i=>i[0]==='g'&&i!==cur.id);
  if(!l.length)return toast(written.has(cur.id)?'Pour l\u2019instant, ta seule page est celle-ci. Relis-la !':'Écris ta première page, je te la ressortirai un jour.');
  go(l[Math.floor(Math.random()*l.length)])};

/* ---------- copie de secours ---------- */
let copie=null;
async function partager(){const f=copie;copie=null;$('o-sav').textContent='Enregistrer une copie du journal';
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError'){copie=f;$('o-sav').textContent='Ta copie est prête, touche ici';}}}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}
$('o-sav').onclick=async()=>{if(copie)return partager();
  try{await toutSauver();const[k,v]=[await store('readonly',s=>s.getAllKeys()),await store('readonly',s=>s.getAll())];
    if(!k.length)return toast('Ton journal est encore vide.');
    copie=new File([JSON.stringify({type:'mon-journal',v:1,pages:k.map((id,i)=>[id,v[i]])})],'mon-journal-'+today()+'.json',{type:'application/json'});await partager()}
  catch{toast('La copie n\u2019a pas marché, réessaie.')}};
const trait=k=>k&&typeof k.i==='string'&&k.i.length<40&&Number.isInteger(k.c)&&k.c>=0&&k.c<8&&k.w>0&&k.w<=40&&typeof k.d==='string'&&/^[\w-]+$/.test(k.d);
$('o-res').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const o=JSON.parse(await f.text());if(o.type!=='mon-journal'||o.v!==1||!Array.isArray(o.pages))throw 0;let n=0;
    for(const[id,b]of o.pages){if(!BON.test(id)||!Array.isArray(b?.k))continue;const p=page(id);await p.load;if(!p.ready)throw 0;
      const deja=new Set(p.k.map(k=>k.i)),plus=b.k.filter(k=>trait(k)&&!deja.has(k.i));if(plus.length){if(!p.k.length&&'ldb'.includes(b.paper))p.paper=b.paper;change(p,[...p.k,...plus]);await save(p);n++}}
    $('menu').hidden=true;redraw();toast(n?n+(n>1?' pages remises':' page remise')+', rien d\u2019autre n\u2019a bougé.':'Tout était déjà là.')}
  catch{toast('Ce fichier n\u2019est pas une copie du journal.')}};

/* ---------- démarrage ---------- */
$('retour').onclick=async()=>{if(live)endStroke();await toutSauver();parent!==window?parent.postMessage({journal:'retour'},location.origin):location.href='../'};
tools();show(mk(sec,today(),1));layout();
const ro=new ResizeObserver(layout);ro.observe($('stage'));
document.fonts?.load('900 40px Elsie').then(()=>document.fonts.load('700 40px Outfit')).then(()=>{if(!live)redraw()}).catch(()=>{});
let seen=today();
function reprise(){if(seen===today())return;const was=mk(sec,seen,1);seen=today();if(cur.id===was&&!cur.k.length)open(mk(sec,seen,1));ui()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live)endStroke();toutSauver()}else reprise()});
addEventListener('pagehide',()=>{if(live)endStroke();toutSauver()});
addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.journal==='ouvert')reprise()});
navigator.storage?.persist?.().catch(()=>{});
store('readonly',s=>s.getAllKeys()).then(k=>{for(const i of k)if(BON.test(i)&&!pages.get(i)?.dirty)written.add(i);ui()},()=>{ko=true;status()});
}
