'use strict';
/* ===================== GAME STATE ===================== */
let VW=960,VH=540;
const G={zone:null,map:null,tiles:null,mons:[],bots:[],npcs:[],loots:[],proj:[],vfx:[],pops:[],areas:[],sched:[],respawn:[],t:0,rate:5,
  god:false,infSp:false,noCd:false,speedX:1,dropX:1,refine100:false,auto:false,target:null,cam:{x:0,y:0},mouse:{sx:0,sy:0,wx:0,wy:0},keys:{},
  queued:null,shake:0,path:null,pathI:0,sheets:{},msheets:{},started:false,autoCfg:{hp:50,sp:25,loot:0},dead:0,msgs:[]};
let PL=null,E=null;
const sfxCtx=()=>{try{return G.ac||(G.ac=new (window.AudioContext||window.webkitAudioContext)())}catch(e){return null}};
function sfx(type){if(G.mute)return;const ac=sfxCtx();if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);const t=ac.currentTime;
  const P={hit:[180,60,0.06,'square',0.04],crit:[420,120,0.12,'sawtooth',0.05],lvl:[500,1000,0.5,'triangle',0.08],ok:[400,900,0.3,'triangle',0.07],fail:[300,60,0.4,'sawtooth',0.07],cast:[300,700,0.15,'sine',0.05],coin:[900,1300,0.1,'square',0.03],click:[600,500,0.04,'square',0.03]}[type]||[300,200,0.1,'sine',0.03];
  o.type=P[3];o.frequency.setValueAtTime(P[0],t);o.frequency.exponentialRampToValueAtTime(P[1],t+P[2]);g.gain.setValueAtTime(P[4],t);g.gain.exponentialRampToValueAtTime(0.0001,t+P[2]);o.start(t);o.stop(t+P[2])}catch(e){}}

/* ---------- player data ---------- */
function newPlayer(name,cls){
  const P={name,cls,lv:1,exp:0,stats:{str:1,agi:1,vit:1,int:1,dex:1,luk:1},statPts:START_PTS,skillPts:0,skills:{},bar:new Array(10).fill(null),
    inv:[],eq:{},zeny:2000,buffs:[],cd:{},hp:1,sp:1,kills:0,zone:0,ver:1};
  const first=SK[cls][0].id;P.skills[first]=0;
  P.inv.push(mkPot('hp',0,15),mkPot('sp',0,8),mkMat('stone',3));
  const wp=mkItem('weapon',1,0,cls);P.inv.push(wp);P.eq.weapon=wp;P.inv.splice(P.inv.indexOf(wp),1);
  P.D=null;return P}
function derive(){
  const P=PL,cl=CLASSES[P.cls];const m={};const add=(k,v)=>{m[k]=(m[k]||0)+v};
  for(const sk of SK[P.cls])if(sk.t==='pas'&&P.skills[sk.id])for(const k in sk.bf)add(k,sk.bf[k]*P.skills[sk.id]);
  for(const b of P.buffs)for(const k in b.mods)add(k,b.mods[k]);
  let wAtk=0,wMatk=0,eDef=0,eMdef=0;
  for(const s in P.eq){const it=P.eq[s];if(!it)continue;const rf=1+0.08*it.ref;
    if(it.atk)wAtk+=it.atk*rf;if(it.matk)wMatk+=it.matk*rf;if(it.def)eDef+=it.def*rf+it.ref*2;if(it.mdef)eMdef+=it.mdef*rf;
    for(const [k,v] of it.aff)add(k,v)}
  const T={};STAT_KEYS.forEach(k=>T[k]=P.stats[k]+(m[k]||0));
  const D={m,T};const lv=P.lv;
  const fl=Math.floor;
  const pAtk=P.cls==='archer'?T.dex+fl(T.dex/10)**2+fl(T.str/5)+fl(T.luk/5):T.str+fl(T.str/10)**2+fl(T.dex/5)+fl(T.luk/5);
  const atk=(pAtk+wAtk)*(1+(m.atkP||0)/100);D.atkMin=atk*0.92;D.atkMax=atk*1.08;
  const mat=(T.int+fl(T.int/7)**2+fl(T.dex/5)+wMatk)*(1+(m.matkP||0)/100);D.matkMin=mat*0.9;D.matkMax=mat*1.12;
  D.mhp=Math.round((60+lv*12)*(1+T.vit/100)*cl.hp*(1+(m.hpP||0)/100)+(m.hp||0));
  D.msp=Math.round((20+lv*3.2)*(1+T.int/100)*cl.sp*(1+(m.spP||0)/100)+(m.sp||0));
  D.def=(fl(T.vit/2)+eDef+(m.def||0))*(1+(m.defP||0)/100);D.mdef=fl(T.int/2)+eMdef;
  D.hit=lv+T.dex+(m.hit||0);D.flee=lv+T.agi+(m.flee||0);
  D.crit=1+T.luk*0.3+(m.crit||0);D.critD=1.5+(m.critD||0)/100;D.pd=T.luk/10;
  D.aspd=Math.min(3.2,1+T.agi*0.004+T.dex*0.0015+(m.aspd||0)/100);
  D.ms=4.6*(1+(m.ms||0)/100)*G.speedX;
  D.hpReg=D.mhp*(0.002+(m.regen||0)/100)+T.vit*0.05;D.spReg=1+D.msp*0.004+T.int*0.04+D.msp*(m.spRegen||0)/100;
  D.fire=m.fire||0;D.ls=m.lifesteal||0;D.block=Math.min(60,m.block||0);D.dmgRed=Math.min(75,m.dmgRed||0);D.cdr=Math.min(60,m.cdr||0);D.skillP=m.skillP||0;
  P.D=D;if(P.hp>D.mhp)P.hp=D.mhp;if(P.sp>D.msp)P.sp=D.msp;return D}
const skLv=id=>PL.skills[id]||0;
function skillCanLearn(sk){const lv=skLv(sk.id);if(lv>=sk.max||PL.skillPts<=0)return false;if(PL.lv<sk.rq)return false;for(const [pid,pl] of sk.pre)if(skLv(pid)<pl)return false;return true}
function learnSkill(id){const sk=SKI[PL.cls+':'+id];if(!sk||!skillCanLearn(sk))return false;PL.skills[id]=skLv(id)+1;PL.skillPts--;
  if(skLv(id)===1&&sk.t==='act'){const i=PL.bar.indexOf(null);if(i>=0)PL.bar[i]=id}derive();sfx('click');return true}
function addStat(k){const v=PL.stats[k];if(v>=STAT_CAP)return false;const c=statCost(v);if(PL.statPts<c)return false;PL.statPts-=c;PL.stats[k]++;derive();sfx('click');return true}
function expRate(){return G.rate}
function addExp(n){if(PL.lv>=MAXLV)return;PL.exp+=n;let up=false;
  while(PL.lv<MAXLV&&PL.exp>=expNeed(PL.lv)){PL.exp-=expNeed(PL.lv);PL.statPts+=ptsAtLevelUp(PL.lv);PL.lv++;PL.skillPts++;up=true}
  if(PL.lv>=MAXLV)PL.exp=0;
  if(up){derive();PL.hp=PL.D.mhp;PL.sp=PL.D.msp;sfx('lvl');addVfx({sh:vfxSheet('pillar','#ffffff','#ffe27a','#ff9a00'),x:E.x,y:E.y,w:96,dur:1,follow:E});addVfx({sh:vfxSheet('aura','#ffffff','#ffe27a','#ff9a00'),x:E.x,y:E.y,w:96,dur:1.6,follow:E});
    addPop(E.x,E.y,'LEVEL UP! Lv'+PL.lv,'#ffe27a',2);addChat('sys','',`🎉 เลเวลอัพเป็น ${PL.lv}!  (+${ptsAtLevelUp(PL.lv-1)} Stat, +1 Skill)`,'#ffe27a')}}
function setLevel(L){L=clamp(L|0,1,MAXLV);PL.lv=1;PL.exp=0;PL.statPts=START_PTS;PL.skillPts=0;PL.stats={str:1,agi:1,vit:1,int:1,dex:1,luk:1};PL.skills={};PL.bar.fill(null);
  for(let l=1;l<L;l++){PL.statPts+=ptsAtLevelUp(l);PL.skillPts++}PL.lv=L;derive();PL.hp=PL.D.mhp;PL.sp=PL.D.msp}

/* ---------- inventory ---------- */
const INV_MAX=60;
function giveItem(it){if(it.k==='pot'||it.k==='mat'){const s=PL.inv.find(x=>x.k===it.k&&x.kind===it.kind&&x.tier===it.tier&&x.id===it.id);if(s){s.qty+=it.qty;return true}}
  if(PL.inv.length>=INV_MAX)return false;PL.inv.push(it);return true}
function equip(uid){const i=PL.inv.findIndex(x=>x.uid===uid);if(i<0)return;const it=PL.inv[i];if(it.k!=='eq')return;
  if(it.slot==='weapon'&&it.cls!==PL.cls){addChat('sys','','อาวุธนี้ใช้ไม่ได้กับอาชีพของคุณ','#ff8a8a');return}
  PL.inv.splice(i,1);const old=PL.eq[it.slot];PL.eq[it.slot]=it;if(old)PL.inv.push(old);derive();sfx('click')}
function unequip(slot){const it=PL.eq[slot];if(!it||PL.inv.length>=INV_MAX)return;delete PL.eq[slot];PL.inv.push(it);derive()}
function findAny(uid){let it=PL.inv.find(x=>x.uid===uid);if(it)return it;for(const s in PL.eq)if(PL.eq[s]&&PL.eq[s].uid===uid)return PL.eq[s];return null}
function usePotion(kind){let best=null;const miss=kind==='hp'?PL.D.mhp-PL.hp:PL.D.msp-PL.sp;if(miss<=0||G.potCd>0)return false;
  const ps=PL.inv.filter(x=>x.k==='pot'&&x.kind===kind).sort((a,b)=>a.tier-b.tier);if(!ps.length)return false;
  best=ps.find(p=>POTS[p.tier].heal>=miss*0.5)||ps[ps.length-1];best.qty--;if(best.qty<=0)PL.inv.splice(PL.inv.indexOf(best),1);
  const h=POTS[best.tier].heal*(kind==='sp'?0.4:1);if(kind==='hp')PL.hp=Math.min(PL.D.mhp,PL.hp+h);else PL.sp=Math.min(PL.D.msp,PL.sp+h);G.potCd=0.8;
  addVfx({sh:vfxSheet('heal',...(kind==='hp'?['#fff','#ffb0b0','#e03040']:['#fff','#b0c8ff','#3050e0'])),x:E.x,y:E.y,w:70,dur:0.7,follow:E});sfx('coin');return true}
function sellItem(uid){const i=PL.inv.findIndex(x=>x.uid===uid);if(i<0)return 0;const v=Math.max(1,Math.round(itemValue(PL.inv[i])));PL.zeny+=v;PL.inv.splice(i,1);sfx('coin');return v}
function refineItem(uid,useScroll){const it=findAny(uid);if(!it||it.k!=='eq')return {err:'ไม่พบไอเทม'};if(it.ref>=MAX_REFINE)return {err:'ตีบวกสูงสุดแล้ว'};
  const c=refineCost(it);const st=PL.inv.find(x=>x.k==='mat'&&x.id==='stone');const bl=PL.inv.find(x=>x.k==='mat'&&x.id==='bless');
  if(PL.zeny<c.zeny)return {err:'Zeny ไม่พอ'};if(!st||st.qty<c.stone)return {err:'Refine Stone ไม่พอ'};if(useScroll&&(!bl||bl.qty<1))return {err:'ไม่มี Blessed Scroll'};
  PL.zeny-=c.zeny;st.qty-=c.stone;if(st.qty<=0)PL.inv.splice(PL.inv.indexOf(st),1);if(useScroll){bl.qty--;if(bl.qty<=0)PL.inv.splice(PL.inv.indexOf(bl),1)}
  const rate=G.refine100?100:REFINE_RATE[it.ref];const ok=Math.random()*100<rate;let res;
  if(ok){it.ref++;res={ok:true,msg:`ตีบวกสำเร็จ! → +${it.ref}`};if(it.ref>=10)addChat('world',PL.name,`ตีบวก ${itemName(it)} สำเร็จ!! 🔥`,RAR[it.rar].c)}
  else if(useScroll||it.ref<=7)res={ok:false,msg:useScroll?'ล้มเหลว (Blessed Scroll ปกป้องไว้)':'ล้มเหลว (ระดับไม่ลด)'};
  else if(it.ref>=15){res={ok:false,broke:true,msg:'ล้มเหลว! ไอเทมแตกสลาย'};for(const s in PL.eq)if(PL.eq[s]===it)delete PL.eq[s];const ix=PL.inv.indexOf(it);if(ix>=0)PL.inv.splice(ix,1)}
  else{it.ref--;res={ok:false,msg:`ล้มเหลว! ระดับลดเหลือ +${it.ref}`}}
  derive();sfx(ok?'ok':'fail');res.rate=rate;return res}

/* ---------- chat hook (ui.js overrides) ---------- */
let addChat=(ch,name,text,col)=>{};

/* ===================== MAP / NAV ===================== */
const walkable=(x,y)=>{const N=MAPN,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=N||j>=N)return false;const t=G.map.g[j*N+i];return t!==2&&t!==3};
function canMove(x,y,r=0.3){return walkable(x-r,y-r)&&walkable(x+r,y-r)&&walkable(x-r,y+r)&&walkable(x+r,y+r)}
function slideMove(e,dx,dy){if(canMove(e.x+dx,e.y+dy)){e.x+=dx;e.y+=dy;return true}let m=false;if(canMove(e.x+dx,e.y)){e.x+=dx;m=true}if(canMove(e.x,e.y+dy)){e.y+=dy;m=true}return m}
function los(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1);const n=Math.ceil(d/0.35);for(let i=1;i<n;i++){const t=i/n;if(!canMove(lerp(x1,x2,t),lerp(y1,y2,t),0.25))return false}return true}
function findPath(x1,y1,x2,y2){const N=MAPN;const sx=x1|0,sy=y1|0;let tx=x2|0,ty=y2|0;
  if(!walkable(tx+0.5,ty+0.5)){let best=null,bd=1e9;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(walkable(tx+dx+0.5,ty+dy+0.5)){const d=dx*dx+dy*dy;if(d<bd){bd=d;best=[tx+dx,ty+dy]}}if(!best)return null;[tx,ty]=best}
  const gs=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),closed=new Uint8Array(N*N);const h=(x,y)=>Math.max(Math.abs(x-tx),Math.abs(y-ty))+0.41*Math.min(Math.abs(x-tx),Math.abs(y-ty));
  const open=[[h(sx,sy),sy*N+sx]];gs[sy*N+sx]=0;let it=0;
  while(open.length&&it++<6000){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const [,c]=open[bi];open[bi]=open[open.length-1];open.pop();if(closed[c])continue;closed[c]=1;const cx=c%N,cy=(c/N)|0;
    if(cx===tx&&cy===ty){const pts=[];let k=c;while(k>=0){pts.push([k%N+0.5,((k/N)|0)+0.5]);k=from[k]}pts.reverse();pts.shift();return pts}
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=N||ny>=N)continue;if(!walkable(nx+0.5,ny+0.5))continue;if(dx&&dy&&(!walkable(cx+dx+0.5,cy+0.5)||!walkable(cx+0.5,cy+dy+0.5)))continue;
      const n=ny*N+nx,ng=gs[c]+(dx&&dy?1.41:1);if(ng<gs[n]){gs[n]=ng;from[n]=c;open.push([ng+h(nx,ny),n])}}}
  return null}
function navStep(e,tx,ty,dt,spd,stop){ // returns true if arrived within stop
  const d=Math.hypot(tx-e.x,ty-e.y);if(d<=stop)return true;
  let gx=tx,gy=ty;
  if(!los(e.x,e.y,tx,ty)){e.navT=(e.navT||0)-dt;if(!e.path||e.navT<=0||e.pathGoal!==((tx|0)*100+(ty|0))){e.path=findPath(e.x,e.y,tx,ty);e.pathGoal=(tx|0)*100+(ty|0);e.navT=0.7}
    if(e.path){while(e.path.length&&Math.hypot(e.path[0][0]-e.x,e.path[0][1]-e.y)<0.35)e.path.shift();if(e.path.length){gx=e.path[0][0];gy=e.path[0][1]}}}
  else e.path=null;
  const dx=gx-e.x,dy=gy-e.y,dd=Math.hypot(dx,dy)||1;const st=Math.min(spd*dt,dd);setDir(e,dx,dy);e.moving=true;
  if(!slideMove(e,dx/dd*st,dy/dd*st)){e.stuck=(e.stuck||0)+dt}else e.stuck=0;return false}
function setDir(e,dx,dy){if(Math.abs(dy)>Math.abs(dx))e.dir=dy>0?0:2;else e.dir=dx>=0?3:1;e.face=Math.atan2(dy,dx)}

/* ===================== ZONES ===================== */
function loadZone(id,keepPos){
  const Z=ZONES[id];G.zone=Z;PL.zone=id;G.map=genZoneMap(id);G.mons=[];G.bots=[];G.npcs=[];G.loots=[];G.proj=[];G.vfx=[];G.areas=[];G.sched=[];G.respawn=[];G.pops=[];G.target=null;G.path=null;G.queued=null;G.tele=[];
  G.tiles={g:Z.pal.g.map((c,i)=>mkTile(c,i+1+id*3,{dots:shade(c,1.25),nd:10})),g2:Z.pal.g.map((c,i)=>mkTile(c,i+9+id*3,{dots:shade(c,0.7),nd:8})),p:[mkTile(Z.pal.p,50+id,{n:50}),mkTile(Z.pal.p,51+id,{n:50})],
    l:[mkTile(Z.pal.liq,60+id,{n:80,dots:shade(Z.pal.liq,1.4),nd:12,crack:id===5?'#ffd060':null}),mkTile(Z.pal.liq,61+id,{n:80,dots:shade(Z.pal.liq,1.4),nd:12,crack:id===5?'#ffd060':null})],
    o:[0,1,2].map(i=>mkObj(Z.pal.obj,Z.pal,i+id*5)),isTown:id===0};
  G.msheets={};Z.mons.forEach((m,i)=>{G.msheets[i]=buildMonSheet(m[1],m[2],m[3])});
  const M=G.map;
  if(!keepPos){E.x=M.cx+0.5;E.y=M.cy+0.5}
  E.path=null;
  // npcs
  if(id===0){for(const [nm,key,dx,dy,act] of [['ช่างตีเหล็ก','npc_smith',-3,-3,'refine'],['พ่อค้า','npc_shop',3,-3,'shop'],['นักเดินทาง (Warp)','npc_warp',0,-5,'warp']])G.npcs.push({kind:'npc',name:nm,sheet:G.sheets[key],x:M.cx+dx+0.5,y:M.cy+dy+0.5,act,dir:0,t:Math.random()*5})}
  else{const n=46;const types=Z.mons.length-1;
    for(let i=0;i<n;i++)spawnMon(i<2&&false?types:i%types,null);
    spawnMon(types,null)}
  if(id!==0)for(let i=0;i<5;i++){const c=pick(['sword','archer','mage']);const [x,y]=randSpot(M.cx,M.cy,10);G.bots.push({kind:'bot',cls:c,name:pick(BOT_NAMES),lv:ri(Z.lv[0],Z.lv[1]),x,y,dir:0,t:Math.random()*5,act:0,cd:0,target:null,say:null,sayT:0})}
  else for(let i=0;i<7;i++){const c=pick(['sword','archer','mage']);const [x,y]=randSpot(M.cx,M.cy,8);G.bots.push({kind:'bot',cls:c,name:pick(BOT_NAMES),lv:ri(20,350),x,y,dir:0,t:Math.random()*5,act:0,cd:0,town:true,wx:x,wy:y,say:null,sayT:0})}
  G.camSet=true;addChat('sys','','📍 เข้าสู่ '+Z.name+(Z.safe?' (เขตปลอดภัย)':`  Lv${Z.lv[0]}-${Z.lv[1]}`),'#9fe0ff')}
function randSpot(cx,cy,r){for(let i=0;i<60;i++){const x=cx+rnd(-r,r)+0.5,y=cy+rnd(-r,r)+0.5;if(canMove(x,y,0.4)&&G.map.reach[(y|0)*MAPN+(x|0)])return [x,y]}return [cx+0.5,cy+0.5]}
function randSpotAny(){for(let i=0;i<200;i++){const x=rnd(3,MAPN-3),y=rnd(3,MAPN-3);if(canMove(x,y,0.4)&&G.map.reach[(y|0)*MAPN+(x|0)]&&Math.hypot(x-G.map.cx,y-G.map.cy)>8)return [x,y]}return [G.map.cx+6,G.map.cy+6]}
function spawnMon(ti,at){const Z=G.zone;const T=Z.mons[ti];const boss=ti===Z.mons.length-1;const n=Z.mons.length-1;
  const lv=boss?Z.lv[1]:clamp(Math.round(lerp(Z.lv[0],Z.lv[1],ti/Math.max(1,n-1))+rnd(-2,2)),1,MAXLV);
  const [x,y]=at||randSpotAny();const bm=boss?1:1;
  const hp=(30+0.25*lv*lv+8*lv)*(boss?14:1);
  const m={kind:'mon',ti,name:T[0],arch:T[1],lv,boss,hp,mhp:hp,atk:(6+2.6*lv)*(boss?1.8:1),def:2+1.2*lv,flee:20+1.25*lv,mhit:lv+60,x,y,sx:x,sy:y,dir:0,spd:(boss?2.6:2.2+(T[1]==='bat'?1.6:T[1]==='wolf'?1.2:0)),
    sc:boss?1.7:(T[1]==='golem'?1.15:T[1]==='slime'?1:1),state:'idle',t:Math.random()*5,st:{stun:0,slow:0,dots:[]},atkCd:0,act:null,dead:false,dt:0,bossT:5,wt:rnd(0,3),ranged:T[1]==='eye'||T[1]==='dragon',rng:T[1]==='eye'||T[1]==='dragon'?7:(boss?2.2:1.5),aggro:false};
  G.mons.push(m);return m}

/* ===================== VFX / POPUPS ===================== */
function addVfx(o){o.t=0;o.dur=o.dur||0.5;G.vfx.push(o);return o}
function addPop(x,y,text,col,big){G.pops.push({x,y,text,col,big:big||1,t:0,ox:rnd(-8,8)})}
function skVfxAt(sk,x,y,rad,ground){const sh=skillVfx(sk);addVfx({sh,x,y,w:Math.max(48,rad*90),ground:ground!==false,dur:0.55})}
function impactAt(sk,x,y,sc){const f=sk?(sk.fx||['impact','#fff','#ff0','#f80']):['impact','#ffffff','#ffe9a0','#c08030'];addVfx({sh:vfxSheet(f[0]==='impact'||f[0]==='burst'?f[0]:'impact',f[1],f[2],f[3]),x,y,w:(sc||1)*52,dur:0.35,z:12})}

/* ===================== COMBAT ===================== */
function hitChanceVsMon(m){return clamp(80+PL.D.hit-m.flee,25,100)}
function popDmg(x,y,v,col,big){addPop(x,y,fmt(v),col,big)}
function hitMon(m,mult,o){o=o||{};if(m.dead)return 0;const D=PL.D,cl=CLASSES[PL.cls];const mag=o.mag!==undefined?o.mag:cl.mag;
  if(!mag&&!o.sure&&Math.random()*100>hitChanceVsMon(m)){addPop(m.x,m.y,'MISS','#aaa');return 0}
  let base=mag?rnd(D.matkMin,D.matkMax):rnd(D.atkMin,D.atkMax);let d=base*mult/100;if(o.skill)d*=1+D.skillP/100;
  let crit=false;if(!mag&&(o.forceCrit||Math.random()*100<D.crit)){crit=true;d*=D.critD}if(D.fire)d*=1+D.fire/100;
  const mdef=m.def*0.5;d*=400/(400+mdef);d=Math.max(1,Math.round(d*rnd(0.95,1.05)));
  damageMon(m,d,crit,o);if(D.fire&&!m.dead&&Math.random()<0.4)m.st.dots.push({t:3,dps:Math.max(1,d*0.25),c:'#ff8a3a'});return d}
function damageMon(m,d,crit,o){m.hp-=d;m.aggro=true;m.hitP=true;m.flash=0.12;popDmg(m.x,m.y,d,crit?'#ffdd33':'#ffffff',crit?1.5:1);sfx(crit?'crit':'hit');
  if(PL.D.ls&&!(o&&o.noLs)){PL.hp=Math.min(PL.D.mhp,PL.hp+d*PL.D.ls/100)}
  if(o&&o.eff){const e=o.eff;if(e==='stun'||e==='freeze'){m.st.stun=Math.max(m.st.stun,(o.effd||1)*(m.boss?0.4:1));if(e==='freeze')m.frozen=m.st.stun}else if(e==='slow')m.st.slow=Math.max(m.st.slow,o.effd||2);
    else m.st.dots.push({t:o.effd||4,dps:Math.max(1,d*0.35),c:e==='burn'?'#ff8a3a':e==='poison'?'#8ae03a':'#ff5a6a'})}
  if(o&&o.kb&&!m.boss){const a=Math.atan2(m.y-o.ky,m.x-o.kx);m.kbx=Math.cos(a)*o.kb*6;m.kby=Math.sin(a)*o.kb*6}
  if(m.hp<=0)killMon(m)}
function killMon(m){if(m.dead)return;m.dead=true;m.dt=0;m.hp=0;if(!m.minion)G.respawn.push({t:m.boss?90:rnd(7,13),ti:m.ti});if(m.hitP)questKill(m);
  if(G.target===m)G.target=null;
  if(m.hitP){let ex=mexpOf(m.lv)*G.rate*(m.boss?10:1);if(m.lv<PL.lv-25)ex*=0.35;if(PL.lv>=MAXLV)ex=0;addExp(ex);PL.kills++;addPop(m.x,m.y-0.4,'+'+fmt(ex)+' EXP','#9fe0ff')}
  const L=m.lv;const dx=G.dropX;const spot=()=>[m.x+rnd(-0.8,0.8),m.y+rnd(-0.8,0.8)];
  const z=Math.round((3+Math.pow(L,1.25)*rnd(0.6,1.4))*(m.boss?8:1));let [x,y]=spot();G.loots.push({x,y,zeny:z,t:0});
  const nEq=m.boss?ri(3,5):(Math.random()<0.13*dx?1:0);for(let i=0;i<nEq;i++){const r=pickRarity(m.boss?2.5:0);const it=mkItem(pick(SLOTS),L+ri(-2,2),r);[x,y]=spot();G.loots.push({x,y,item:it,t:0})}
  if(Math.random()<0.06*dx*(m.boss?5:1)){[x,y]=spot();G.loots.push({x,y,item:mkMat('stone',m.boss?ri(2,5):1),t:0})}
  if(Math.random()<0.16*dx){[x,y]=spot();G.loots.push({x,y,item:mkPot('hp',potTier(L),ri(1,3)),t:0})}
  if(Math.random()<0.08*dx){[x,y]=spot();G.loots.push({x,y,item:mkPot('sp',potTier(L),ri(1,2)),t:0})}
  if(Math.random()<(m.boss?0.25:0.004)*dx){[x,y]=spot();G.loots.push({x,y,item:mkMat('bless',1),t:0})}
  if(m.boss)addChat('sys','',`⚔ ${m.name} Lv${m.lv} ถูกสังหาร!`,'#ff9a2e')}
function enemiesIn(x,y,r){const o=[];for(const m of G.mons)if(!m.dead&&Math.hypot(m.x-x,m.y-y)<=r+0.5)o.push(m);return o}
function nearestMon(x,y,r){let b=null,bd=r;for(const m of G.mons){if(m.dead)continue;const d=Math.hypot(m.x-x,m.y-y);if(d<bd){bd=d;b=m}}return b}
function dmgPlayer(m,atk,src){
  if(E.dead||G.god||PL.buffs.some(b=>b.mods.inv))return;const D=PL.D;
  const hc=clamp(80+m.mhit-D.flee,20,100);if(Math.random()*100>hc||Math.random()*100<D.pd){addPop(E.x,E.y,'MISS','#9fe0ff');return}
  if(Math.random()*100<D.block){addPop(E.x,E.y,'BLOCK','#9fe0ff');return}
  let d=atk*rnd(0.9,1.1);const df=D.def;d*=1-df/(df+50+m.lv*6);d*=1-D.dmgRed/100;d=Math.max(1,Math.round(d));
  PL.hp-=d;E.flash=0.12;popDmg(E.x,E.y,d,'#ff6a6a');G.shake=Math.max(G.shake,0.15);
  if(PL.hp<=0){PL.hp=0;E.dead=true;E.dt=0;G.dead=4;G.auto=false;G.target=null;const loss=PL.lv>=MAXLV?0:Math.floor(expNeed(PL.lv)*0.06);PL.exp=Math.max(0,PL.exp-loss);const zl=Math.floor(PL.zeny*0.02);PL.zeny-=zl;addChat('sys','',`☠ คุณตายแล้ว เสีย EXP ${fmt(loss)} และ ${fmt(zl)}z — กำลังกลับเมือง...`,'#ff6a6a')}}

/* ---- skill execution ---- */
const skPct=(sk,lv)=>sk.pct+sk.ppl*(lv-1);
const skSp=(sk,lv)=>Math.round(sk.sp+sk.spl*(lv-1)*(1+PL.lv/120));
const skCd=(sk)=>sk.cd*(1-PL.D.cdr/100);
function effOpts(sk,lv,x,y){return {skill:true,eff:sk.eff,effd:sk.effd,kb:sk.kb,kx:x,ky:y,forceCrit:sk.forceCrit}}
function faceTo(e,x,y){setDir(e,x-e.x,y-e.y)}
function startAct(e,dur,anim,fn){e.act={t:0,dur,anim,fired:false,fn};e.moving=false}
function useSkill(sk,ax,ay,tgt){
  const lv=skLv(sk.id);if(!lv)return false;const sp=skSp(sk,lv);if(!G.infSp&&PL.sp<sp)return false;if((PL.cd[sk.id]||0)>0)return false;
  if(!G.infSp)PL.sp-=sp;PL.cd[sk.id]=G.noCd?0.05:skCd(sk);
  const pct=skPct(sk,lv),o=effOpts(sk,lv,E.x,E.y);faceTo(E,ax,ay);
  const dur=0.5/Math.min(2.2,PL.D.aspd*0.9+0.2);const an=(sk.k==='melee'||(sk.k==='proj'&&!sk.mag)||sk.k==='line'||sk.k==='dash')&&!sk.mag?'attack':'cast';
  sfx('cast');
  startAct(E,dur,an,()=>{execSkill(sk,lv,pct,o,ax,ay,tgt)});return true}
function execSkill(sk,lv,pct,o,ax,ay,tgt){
  const px=E.x,py=E.y,dx=ax-px,dy=ay-py,dist=Math.hypot(dx,dy)||1,ux=dx/dist,uy=dy/dist;
  const hurt=(m,mult)=>{o.kx=px;o.ky=py;return hitMon(m,mult||pct,Object.assign({},o,{mag:sk.mag}))};
  switch(sk.k){
   case 'melee':{const fa=Math.atan2(uy,ux);const arc=sk.arc*Math.PI/180/2;
     for(const m of G.mons){if(m.dead)continue;const d=Math.hypot(m.x-px,m.y-py);if(d>sk.rng+0.5)continue;let da=Math.abs(Math.atan2(m.y-py,m.x-px)-fa);if(da>Math.PI)da=Math.PI*2-da;if(da<=arc||d<0.9){hurt(m);impactAt(sk,m.x,m.y)}}
     addVfx({sh:skillVfx(sk),x:px+ux*Math.min(1.3,sk.rng*0.55),y:py+uy*Math.min(1.3,sk.rng*0.55),w:Math.max(64,sk.rng*52),dur:0.35,rot:screenAng(ux,uy),z:20});if(sk.shake)G.shake=0.35;break}
   case 'self':{const r=sk.rad;const hits=sk.hits||1;const tickn=sk.dur?Math.round(sk.dur/sk.tick):1;
     const fire=()=>{for(const m of enemiesIn(E.x,E.y,r))for(let h=0;h<hits;h++)hurt(m);};
     skVfxAt(sk,px,py,r);fire();
     if(sk.dur){for(let i=1;i<tickn;i++)G.sched.push({t:i*sk.tick,fn:()=>{if(E.dead)return;fire();addVfx({sh:skillVfx(sk),x:E.x,y:E.y,w:r*80,ground:true,dur:0.4})}})}
     if(sk.shake)G.shake=0.4;sfx('cast');break}
   case 'aoe':{const d=Math.min(dist,sk.rng),cx=px+ux*d,cy=py+uy*d;skVfxAt(sk,cx,cy,sk.rad);G.sched.push({t:0.25,fn:()=>{for(const m of enemiesIn(cx,cy,sk.rad)){o.kx=cx;o.ky=cy;hurt(m);if(sk.pull)pullTo(m,cx,cy)}impactAt(sk,cx,cy,1.5);if(sk.shake)G.shake=0.5}});break}
   case 'zone':{const d=Math.min(dist,sk.rng),cx=px+ux*d,cy=py+uy*d;const sh=skillVfx(sk);addVfx({sh,x:cx,y:cy,w:sk.rad*90,ground:true,dur:sk.dur,loop:true});
     G.areas.push({x:cx,y:cy,r:sk.rad,left:sk.dur,tick:sk.tick,acc:0,fn:m=>{o.kx=cx;o.ky=cy;hurt(m);if(sk.pull)pullTo(m,cx,cy,0.5)}});if(sk.shake)G.shake=0.5;break}
   case 'rain':{const d=Math.min(dist,sk.rng),cx=px+ux*d,cy=py+uy*d;const n=Math.round(sk.dur/sk.tick);const sh=skillVfx(sk);
     addVfx({sh:vfxSheet('ring','#ffffff',sk.fx[2],sk.fx[3]),x:cx,y:cy,w:sk.rad*90,ground:true,dur:sk.dur,loop:true,alpha:0.4});
     for(let i=0;i<n;i++)G.sched.push({t:i*sk.tick,fn:()=>{const a=Math.random()*6.28,r=Math.sqrt(Math.random())*sk.rad;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
       const fall=sk.meteor?'meteor':null;addVfx({sh:fall?vfxSheet('meteor',...sk.fx.slice(1)):sh,x,y,w:fall?110:70,ground:false,dur:0.45,z:30});
       G.sched.push({t:0.25,fn:()=>{for(const m of enemiesIn(x,y,1.4)){o.kx=x;o.ky=y;hurt(m)}if(sk.meteor)G.shake=0.15}})}});break}
   case 'meteor':{const d=Math.min(dist,sk.rng),cx=px+ux*d,cy=py+uy*d;addVfx({sh:skillVfx(sk),x:cx,y:cy,w:sk.rad*100,ground:false,dur:0.9,z:26});addVfx({sh:vfxSheet('ring','#ffffff',sk.fx[2],sk.fx[3]),x:cx,y:cy,w:sk.rad*80,ground:true,dur:0.7,alpha:0.5});
     G.sched.push({t:0.5,fn:()=>{for(const m of enemiesIn(cx,cy,sk.rad)){o.kx=cx;o.ky=cy;hurt(m)}G.shake=0.5}});break}
   case 'strike':{const m=tgt&&!tgt.dead?tgt:nearestMon(ax,ay,2.5);const cx=m?m.x:ax,cy=m?m.y:ay;addVfx({sh:skillVfx(sk),x:cx,y:cy,w:(sk.big||1)*90,ground:false,dur:0.5,z:2,anchorBottom:true});G.sched.push({t:0.12,fn:()=>{for(const mm of enemiesIn(cx,cy,sk.big?1.6:0.8)){o.kx=cx;o.ky=cy;hurt(mm)}if(sk.shake)G.shake=0.4}});break}
   case 'chain':{let cur=tgt&&!tgt.dead&&Math.hypot(tgt.x-px,tgt.y-py)<=sk.rng+1?tgt:nearestMon(ax,ay,3);if(!cur)break;const seen=new Set();let fx=px,fy=py;
     for(let i=0;i<=sk.bounces&&cur;i++){seen.add(cur);const c2=cur;addVfx({sh:skillVfx(sk),x:fx,y:fy,len:Math.hypot(c2.x-fx,c2.y-fy),tx:c2.x,ty:c2.y,dur:0.3,beam:true,z:16});
       G.sched.push({t:0.06*i,fn:()=>{hurt(c2);impactAt(sk,c2.x,c2.y)}});fx=cur.x;fy=cur.y;let nx=null,bd=sk.crng||5;for(const m of G.mons){if(m.dead||seen.has(m))continue;const d=Math.hypot(m.x-fx,m.y-fy);if(d<bd){bd=d;nx=m}}cur=nx}break}
   case 'line':{const L=sk.rng,w=sk.width||1.5;const ex=px+ux*L,ey=py+uy*L;addVfx({sh:skillVfx(sk),x:px,y:py,len:L,tx:ex,ty:ey,dur:0.5,beam:true,z:18,thick:w});
     for(const m of G.mons){if(m.dead)continue;const rx=m.x-px,ry=m.y-py;const t=rx*ux+ry*uy;if(t<0||t>L)continue;const dd=Math.abs(rx*uy-ry*ux);if(dd<=w/2+0.6)hurt(m)}if(sk.shake)G.shake=0.5;break}
   case 'dash':{ if(sk.tele){const d=Math.min(dist,sk.rng);let tx=px+ux*d,ty=py+uy*d;while(!canMove(tx,ty)&&d>0){tx-=ux*0.3;ty-=uy*0.3;if(Math.hypot(tx-px,ty-py)<0.4){tx=px;ty=py;break}}
       addVfx({sh:skillVfx(sk),x:px,y:py,w:80,dur:0.4,follow:null});E.x=tx;E.y=ty;addVfx({sh:skillVfx(sk),x:tx,y:ty,w:80,dur:0.4});break}
     const back=sk.back;let dd=Math.min(back?sk.rng:Math.max(0,dist-0.8),sk.rng);const sx=back?-ux:ux,sy=back?-uy:uy;let tx=px,ty=py;for(let s=0;s<dd;s+=0.25){if(canMove(tx+sx*0.25,ty+sy*0.25)){tx+=sx*0.25;ty+=sy*0.25}else break}
     addVfx({sh:vfxSheet('thrust','#ffffff','#bfe0ff','#5a90ff'),x:(px+tx)/2,y:(py+ty)/2,w:70+Math.hypot(tx-px,ty-py)*20,dur:0.3,rot:screenAng(sx,sy),z:20,alpha:0.7});
     E.x=tx;E.y=ty;if(sk.bf){PL.buffs.push({id:sk.id,t:sk.bfd||3,mods:Object.fromEntries(Object.entries(sk.bf).map(([k,v])=>[k,v*lv]))});derive()}
     if(sk.rad>0){skVfxAt(sk,tx+ (back?0:ux*0.5),ty+(back?0:uy*0.5),sk.rad);for(const m of enemiesIn(tx,ty,sk.rad)){o.kx=tx;o.ky=ty;hurt(m)}if(sk.shake)G.shake=0.3}
     else if(sk.shotAfter){const m=tgt&&!tgt.dead?tgt:nearestMon(px,py,10);if(m){hurt(m);impactAt(null,m.x,m.y)}}
     if(sk.nodmg){PL.buffs.push({id:'roll_inv',t:0.6,mods:{inv:1},name:'หลบ'})}break}
   case 'buff':{const mods={};for(const k in sk.bf)mods[k]=sk.bf[k]*lv;PL.buffs=PL.buffs.filter(b=>b.id!==sk.id);PL.buffs.push({id:sk.id,t:sk.dur,mods,name:sk.name});if(sk.invD)PL.buffs.push({id:sk.id+'_inv',t:sk.invD,mods:{inv:1},name:'อมตะ'});derive();addVfx({sh:skillVfx(sk),x:px,y:py,w:84,dur:0.9,follow:E});addChat('sys','',`✨ ${sk.name} ทำงาน ${sk.dur} วิ`,'#ffe27a');break}
   case 'heal':{const h=PL.D.mhp*pct/100;PL.hp=Math.min(PL.D.mhp,PL.hp+h);addPop(px,py,'+'+fmt(h),'#7aff9a');addVfx({sh:skillVfx(sk),x:px,y:py,w:84,dur:0.8,follow:E});break}
   case 'proj':{const n=sk.cnt||1;const base=Math.atan2(uy,ux);
     for(let i=0;i<n;i++){const a=base+(n>1?(i/(n-1)-0.5)*(sk.spread||0.3)*(sk.homing?2:1):0);
       let tg=null;if(sk.homing){const cands=G.mons.filter(m=>!m.dead&&Math.hypot(m.x-px,m.y-py)<sk.rng+2);tg=cands.length?cands[i%cands.length]:null}
       G.proj.push({x:px,y:py,vx:Math.cos(a)*sk.spd,vy:Math.sin(a)*sk.spd,life:sk.rng/sk.spd+0.1,sk,lv,pct,o:Object.assign({},o,{mag:sk.mag}),hit:new Set(),sh:skillPj(sk),sc:sk.big||1,tg,from:'p'})}break}
  }}
function pullTo(m,cx,cy,k){if(m.boss)return;const a=Math.atan2(cy-m.y,cx-m.x),d=Math.hypot(cx-m.x,cy-m.y);const s=Math.min(d,(k||1.2));m.kbx=Math.cos(a)*s*6;m.kby=Math.sin(a)*s*6}
const screenAng=(wx,wy)=>Math.atan2(wy,wx);
function basicAttack(m){ // from player towards monster
  const cl=CLASSES[PL.cls];faceTo(E,m.x,m.y);const d=0.62/PL.D.aspd*(cl.delay/0.8)*0.9;
  E.atkDelay=cl.delay/PL.D.aspd;
  startAct(E,Math.max(0.16,Math.min(d,E.atkDelay)),PL.cls==='mage'?'cast':'attack',()=>{
    if(m.dead)return;
    if(PL.cls==='sword'){if(Math.hypot(m.x-E.x,m.y-E.y)<cl.rng+0.8){hitMon(m,100,{kx:E.x,ky:E.y});impactAt(null,m.x,m.y);addVfx({sh:vfxSheet('slash','#ffffff','#cfe4ff','#6a9aff'),x:E.x+Math.cos(E.face)*0.8,y:E.y+Math.sin(E.face)*0.8,w:60,dur:0.25,rot:screenAng(Math.cos(E.face),Math.sin(E.face)),z:20})}}
    else{const a=Math.atan2(m.y-E.y,m.x-E.x);const mage=PL.cls==='mage';G.proj.push({x:E.x,y:E.y,vx:Math.cos(a)*16,vy:Math.sin(a)*16,life:cl.rng/16+0.2,basic:true,o:{mag:mage},pct:100,hit:new Set(),sh:mage?vfxSheet('orb','#ffffff','#9fe8ff','#2a7aff'):vfxSheet('arrow','#ffffff','#e8d29a','#8a5a2b'),sc:mage?0.7:0.8,tg:null,from:'p'})}})}

function updateProj(dt){
  for(let i=G.proj.length-1;i>=0;i--){const p=G.proj[i];p.life-=dt;
    if(p.tg&&!p.tg.dead){const a=Math.atan2(p.tg.y-p.y,p.tg.x-p.x),sp=Math.hypot(p.vx,p.vy);const ca=Math.atan2(p.vy,p.vx);let da=a-ca;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;const na=ca+clamp(da,-6*dt,6*dt);p.vx=Math.cos(na)*sp;p.vy=Math.sin(na)*sp}
    const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;let end=false;
    if(p.from==='m'){if(!E.dead&&Math.hypot(E.x-p.x,E.y-p.y)<0.7){dmgPlayer(p.m,p.atk);addVfx({sh:vfxSheet('impact','#fff','#ff8a3a','#c02000'),x:p.x,y:p.y,w:50,dur:0.3,z:14});end=true}}
    else{for(const m of G.mons){if(m.dead||p.hit.has(m))continue;if(Math.hypot(m.x-nx,m.y-ny)<0.75){p.hit.add(m);
        if(p.basic){hitMon(m,100,Object.assign({kx:p.x,ky:p.y},p.o));impactAt(null,m.x,m.y)}
        else{hitMon(m,p.pct,Object.assign({kx:p.x,ky:p.y},p.o));impactAt(p.sk,m.x,m.y,p.sc>1?1.4:1)}
        if(p.sk&&p.sk.expl)explode(p,m.x,m.y);if(!(p.sk&&p.sk.pierce)){end=true;break}}}}
    if(!canMove(nx,ny,0.1))end=true;
    if(p.life<=0){end=true;if(p.sk&&p.sk.expl&&!p.exploded)explode(p,p.x,p.y)}
    p.x=nx;p.y=ny;if(end)G.proj.splice(i,1)}}
function explode(p,x,y){p.exploded=true;const r=p.sk.expl;skVfxAt(p.sk,x,y,r);for(const m of enemiesIn(x,y,r))if(!p.hit.has(m)){p.hit.add(m);hitMon(m,p.pct*0.7,Object.assign({kx:x,ky:y},p.o))}if(p.sk.shake)G.shake=0.4}

/* ===================== UPDATE ===================== */
function setActAnim(e){if(e.act)return e.act.anim;if(e.dead)return 'die';return e.moving?'walk':'idle'}
function update(dt){
  G.t+=dt;if(!E)return;const P=PL,D=P.D;
  if(G.potCd>0)G.potCd-=dt;
  for(const k in P.cd)if(P.cd[k]>0)P.cd[k]-=dt;
  if(P.buffs.length){let ch=false;for(const b of P.buffs)b.t-=dt;const n=P.buffs.length;P.buffs=P.buffs.filter(b=>b.t>0);if(P.buffs.length!==n)derive()}
  if(!E.dead){P.hp=Math.min(D.mhp,P.hp+D.hpReg*dt);P.sp=Math.min(D.msp,P.sp+D.spReg*dt)}
  E.t+=dt;E.moving=false;if(E.flash>0)E.flash-=dt;if(E.atkDelay>0)E.atkDelay-=dt;
  if(E.dead){E.dt+=dt;G.dead-=dt;if(G.dead<=0){E.dead=false;P.hp=D.mhp;P.sp=D.msp;loadZone(0)}}
  else playerAI(dt);
  // scheduled
  for(let i=G.sched.length-1;i>=0;i--){const s=G.sched[i];s.t-=dt;if(s.t<=0){G.sched.splice(i,1);s.fn()}}
  for(let i=G.areas.length-1;i>=0;i--){const a=G.areas[i];a.left-=dt;a.acc+=dt;if(a.acc>=a.tick){a.acc-=a.tick;for(const m of enemiesIn(a.x,a.y,a.r))a.fn(m)}if(a.left<=0)G.areas.splice(i,1)}
  for(let i=G.tele.length-1;i>=0;i--){const t=G.tele[i];t.t-=dt;if(t.t<=0){G.tele.splice(i,1);t.fn()}}
  updateProj(dt);updateMons(dt);updateBots(dt);
  for(const n of G.npcs)n.t+=dt;
  for(let i=G.vfx.length-1;i>=0;i--){const v=G.vfx[i];v.t+=dt;if(v.t>=v.dur)G.vfx.splice(i,1)}
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t+=dt;if(p.t>1.1)G.pops.splice(i,1)}
  // loot pickup
  for(let i=G.loots.length-1;i>=0;i--){const l=G.loots[i];l.t+=dt;if(l.t>180){G.loots.splice(i,1);continue}
    if(!E.dead&&Math.hypot(l.x-E.x,l.y-E.y)<1.1){
      if(l.zeny){P.zeny+=l.zeny;addPop(E.x,E.y-0.3,'+'+fmt(l.zeny)+'z','#ffe27a');sfx('coin');G.loots.splice(i,1)}
      else if(giveItem(l.item)){const it=l.item;addChat('sys','',`📦 ได้รับ ${it.k==='eq'?'['+RAR[it.rar].n+'] '+itemName(it):it.nm+(it.qty>1?' x'+it.qty:'')}`,it.k==='eq'?RAR[it.rar].c:'#ddd');G.loots.splice(i,1);sfx('coin')}
      else if(!l.warn){l.warn=1;addChat('sys','','กระเป๋าเต็ม!','#ff8a8a')}}}
  // respawn
  for(let i=G.respawn.length-1;i>=0;i--){const r=G.respawn[i];r.t-=dt;if(r.t<=0){G.respawn.splice(i,1);spawnMon(r.ti,null)}}
  G.mons=G.mons.filter(m=>!(m.dead&&m.dt>6));
  if(G.shake>0)G.shake-=dt;
  // camera
  const tx=E.x,ty=E.y;if(G.camSet){G.cam.x=tx;G.cam.y=ty;G.camSet=false}else{G.cam.x+=(tx-G.cam.x)*Math.min(1,dt*8);G.cam.y+=(ty-G.cam.y)*Math.min(1,dt*8)}
}
function playerAI(dt){
  const P=PL,D=P.D,K=G.keys;
  if(E.act){E.act.t+=dt;if(!E.act.fired&&E.act.t>=E.act.dur*0.5){E.act.fired=true;E.act.fn()}if(E.act.t>=E.act.dur)E.act=null;return}
  // auto potions
  if(G.auto||true){if(P.hp<D.mhp*G.autoCfg.hp/100)usePotion('hp');if(P.sp<D.msp*G.autoCfg.sp/100&&CLASSES[P.cls].mag)usePotion('sp')}
  if(E.kiteCd>0)E.kiteCd-=dt;
  if(G.auto){G.buyT=(G.buyT||0)-dt;if(G.buyT<=0){G.buyT=5;autoBuy()}}
  if(E.kiteT>0){E.kiteT-=dt;const kt=G.target;if(kt&&!kt.dead){const a=Math.atan2(E.y-kt.y,E.x-kt.x);setDir(E,Math.cos(a),Math.sin(a));slideMove(E,Math.cos(a)*D.ms*dt,Math.sin(a)*D.ms*dt);E.moving=true;return}E.kiteT=0}
  let mx=0,my=0;if(K.w||K.arrowup){mx-=1;my-=1}if(K.s||K.arrowdown){mx+=1;my+=1}if(K.a||K.arrowleft){mx-=1;my+=1}if(K.d||K.arrowright){mx+=1;my-=1}
  if(mx||my){G.auto=false;G.target=null;G.path=null;G.queued=null;const l=Math.hypot(mx,my);setDir(E,mx,my);slideMove(E,mx/l*D.ms*dt,my/l*D.ms*dt);E.moving=true;return}
  if(G.zone.safe){if(G.path)followPath(dt);return}
  let tgt=G.target;if(tgt&&tgt.dead)tgt=G.target=null;
  if(!tgt&&G.auto){ // find loot first if no monster adjacent
    let lootT=null,bd=9;for(const l of G.loots){if(l.item&&(l.item.k==='eq'?l.item.rar:2)<G.autoCfg.loot)continue;const d=Math.hypot(l.x-E.x,l.y-E.y);if(d<bd){bd=d;lootT=l}}
    const m=nearestMon(E.x,E.y,16);
    if(m&&(!lootT||bd>2.5)){tgt=G.target=m}
    else if(lootT){navStep(E,lootT.x,lootT.y,dt,D.ms,0.5);return}
    else{G.wander=G.wander||{t:0};G.wander.t-=dt;if(G.wander.t<=0||!G.wander.p){G.wander.p=randSpot(E.x,E.y,8);G.wander.t=3}navStep(E,G.wander.p[0],G.wander.p[1],dt,D.ms,0.6);return}}
  if(tgt){
    const dist=Math.hypot(tgt.x-E.x,tgt.y-E.y);const cl=CLASSES[P.cls];
    if(G.auto&&P.cls!=='sword'&&dist<2.1&&!(E.kiteCd>0)&&!(tgt.st.stun>0)){E.kiteT=0.5;E.kiteCd=3.5}
    // pick skill
    let use=null;
    if(G.queued!=null){const sk=SKI[P.cls+':'+G.queued];if(sk&&skLv(sk.id)){use=sk}G.queued=null}
    if(!use&&(G.auto||true)){ // auto picks from bar when auto on
      if(G.auto){for(const id of P.bar){if(!id)continue;const sk=SKI[P.cls+':'+id];if(!sk||sk.t!=='act'||!skLv(sk.id))continue;if((P.cd[id]||0)>0)continue;if(!G.infSp&&P.sp<skSp(sk,skLv(id)))continue;
          if(sk.k==='buff'&&P.buffs.some(b=>b.id===id))continue;if(sk.k==='heal'&&P.hp>D.mhp*0.6)continue;if(sk.k==='dash'&&sk.back&&dist>4)continue;if(sk.k==='dash'&&sk.tele)continue;if(sk.k==='dash'&&sk.nodmg&&sk.bf)continue;
          if((sk.k==='self')&&dist>sk.rad+1.2)continue;use=sk;break}}}
    if(use){const rng=useRange(use);
      if(dist<=rng){if(use.k==='buff'||use.k==='heal'||use.k==='self'){useSkill(use,tgt.x,tgt.y,tgt);return}useSkill(use,tgt.x,tgt.y,tgt);return}
      else{G.queued=use.id;navStep(E,tgt.x,tgt.y,dt,D.ms,rng*0.85);G.queued=use.id;return}}
    // basic attack
    const rng=cl.rng;if(dist<=rng){faceTo(E,tgt.x,tgt.y);if(!(E.atkDelay>0))basicAttack(tgt);}else navStep(E,tgt.x,tgt.y,dt,D.ms,rng*0.9);
    return}
  if(G.path)followPath(dt)}
function useRange(sk){if(sk.k==='buff'||sk.k==='heal')return 999;if(sk.k==='self')return sk.rad+1;if(sk.k==='melee')return sk.rng;if(sk.k==='dash')return sk.back?9:sk.rng;return sk.rng}
function followPath(dt){const p=G.path;if(!p||!p.length){G.path=null;return}const t=p[0];if(Math.hypot(t[0]-E.x,t[1]-E.y)<0.3){p.shift();if(!p.length)G.path=null;return}
  const dx=t[0]-E.x,dy=t[1]-E.y,d=Math.hypot(dx,dy);setDir(E,dx,dy);const st=Math.min(PL.D.ms*dt,d);if(!slideMove(E,dx/d*st,dy/d*st)){G.path=null}E.moving=true}
function manualCast(slot){
  const id=PL.bar[slot];if(!id||E.dead||E.act)return;const sk=SKI[PL.cls+':'+id];if(!sk||sk.t!=='act'||!skLv(id))return;
  if((PL.cd[id]||0)>0){return}if(!G.infSp&&PL.sp<skSp(sk,skLv(id))){addPop(E.x,E.y,'SP ไม่พอ','#8ab0ff');return}
  const m=G.mouse;let tgt=G.target&&!G.target.dead?G.target:nearestMon(m.wx,m.wy,2.5);
  if(sk.k==='buff'||sk.k==='heal'||sk.k==='self'){useSkill(sk,m.wx,m.wy,tgt);return}
  if(G.zone.safe){useSkill(sk,m.wx,m.wy,null);return}
  const ground=['aoe','zone','rain','meteor'].includes(sk.k);
  let ax=m.wx,ay=m.wy;if(tgt&&!ground){ax=tgt.x;ay=tgt.y;const d=Math.hypot(ax-E.x,ay-E.y);if(d>useRange(sk)+0.3&&sk.k!=='proj'&&sk.k!=='line'){G.target=tgt;G.queued=id;return}}
  if(ground&&tgt){ax=tgt.x;ay=tgt.y}
  if(tgt)G.target=tgt;useSkill(sk,ax,ay,tgt)}

/* ---------- monsters ---------- */
function updateMons(dt){
  for(const m of G.mons){m.t+=dt;if(m.flash>0)m.flash-=dt;
    if(m.dead){m.dt+=dt;continue}
    // dots
    if(m.st.dots.length){let tot=0;for(const d of m.st.dots){d.t-=dt;tot+=d.dps*dt}m.st.dots=m.st.dots.filter(d=>d.t>0);m.dotAcc=(m.dotAcc||0)+tot;if(m.dotAcc>=1&&Math.floor(G.t*2)!==m.dotTick){m.dotTick=Math.floor(G.t*2);damageMon(m,Math.round(m.dotAcc),false,{noLs:true});m.dotAcc=0}}
    if(m.dead)continue;
    if(m.kbx||m.kby){slideMove(m,m.kbx*dt,m.kby*dt);m.kbx*=Math.pow(0.02,dt);m.kby*=Math.pow(0.02,dt);if(Math.abs(m.kbx)+Math.abs(m.kby)<0.2)m.kbx=m.kby=0}
    if(m.st.stun>0){m.st.stun-=dt;m.moving=false;continue}
    if(m.st.slow>0)m.st.slow-=dt;
    const spd=m.spd*(m.st.slow>0?0.45:1);m.moving=false;
    if(m.act){m.act.t+=dt;if(!m.act.fired&&m.act.t>=m.act.dur*0.6){m.act.fired=true;m.act.fn()}if(m.act.t>=m.act.dur)m.act=null;continue}
    if(m.atkCd>0)m.atkCd-=dt;
    const dP=E.dead?99:Math.hypot(E.x-m.x,E.y-m.y);
    if(!E.dead&&dP<(m.boss?9:6.5)&&!G.zone.safe||m.aggro&&dP<18&&!E.dead){m.state='chase'}
    else if(m.state==='chase'&&(dP>20||E.dead||Math.hypot(m.sx-m.x,m.sy-m.y)>22)){m.state='return';m.aggro=false}
    if(m.state==='chase'){
      if(m.boss&&!E.dead){m.bossT-=dt;if(m.bossT<=0)bossSkill(m)}
      if(m.act)continue;
      if(dP<=m.rng){faceTo(m,E.x,E.y);if(m.atkCd<=0){m.atkCd=m.boss?1.3:1.5;const atk=m.atk;m.act={t:0,dur:0.5,fired:false,fn:()=>{if(m.dead)return;
          if(m.ranged){const a=Math.atan2(E.y-m.y,E.x-m.x);G.proj.push({x:m.x,y:m.y,vx:Math.cos(a)*9,vy:Math.sin(a)*9,life:1.2,from:'m',m,atk,hit:new Set(),sh:vfxSheet('orb','#ffffff','#ff9a9a',m.arch==='dragon'?'#ff4a1a':'#a050ff'),sc:m.boss?1.2:0.8})}
          else if(Math.hypot(E.x-m.x,E.y-m.y)<m.rng+0.7)dmgPlayer(m,atk)}}}}
      else navStep(m,E.x,E.y,dt,spd,m.rng*0.8)}
    else if(m.state==='return'){if(navStep(m,m.sx,m.sy,dt,spd*1.5,0.5)){m.state='idle';m.hp=Math.min(m.mhp,m.hp+m.mhp*0.5)}}
    else{m.wt-=dt;if(m.wt<=0){m.wt=rnd(2,5);const a=Math.random()*6.28;m.wp=[m.x+Math.cos(a)*3,m.y+Math.sin(a)*3]}
      if(m.wp){if(navStep(m,m.wp[0],m.wp[1],dt,spd*0.5,0.4)||m.stuck>0.5){m.wp=null;m.stuck=0}}}
    // fix: navStep takes dt then spd, called with args (e,tx,ty,dt,spd,stop)
  }}
/* ---------- bots (simulated other players) ---------- */
function updateBots(dt){
  for(const b of G.bots){b.t+=dt;b.moving=false;if(b.sayT>0)b.sayT-=dt;
    if(b.act){b.act.t+=dt;if(!b.act.fired&&b.act.t>=b.act.dur*0.5){b.act.fired=true;b.act.fn()}if(b.act.t>=b.act.dur)b.act=null;continue}
    if(b.cd>0)b.cd-=dt;
    if(b.town){b.wt=(b.wt||0)-dt;if(b.wt<=0){b.wt=rnd(2,6);[b.wx,b.wy]=randSpot(G.map.cx,G.map.cy,9)}navStep(b,b.wx,b.wy,dt,2.4,0.5);continue}
    if(!b.target||b.target.dead||Math.hypot(b.target.x-b.x,b.target.y-b.y)>15)b.target=nearestMon(b.x,b.y,14);
    const t=b.target;if(!t){b.wt=(b.wt||0)-dt;if(b.wt<=0){b.wt=rnd(2,5);[b.wx,b.wy]=randSpot(b.x,b.y,6)}navStep(b,b.wx||b.x,b.wy||b.y,dt,2.5,0.5);continue}
    const rng=b.cls==='sword'?1.6:7;const d=Math.hypot(t.x-b.x,t.y-b.y);
    if(d>rng)navStep(b,t.x,t.y,dt,3.2,rng*0.85);
    else if(b.cd<=0){b.cd=1.1;faceTo(b,t.x,t.y);const fl=Math.random()<0.2;b.act={t:0,dur:0.4,anim:b.cls==='sword'?'attack':(fl?'cast':'attack'),fired:false,fn:()=>{if(t.dead)return;const dm=Math.round((10+b.lv*b.lv*0.35)*rnd(0.8,1.2));t.hp-=dm;t.aggro=false;addPop(t.x,t.y,fmt(dm),'#b8c8ff');
        const f=b.cls==='mage'?['burst','#fff','#9fe0ff','#3a80ff']:b.cls==='archer'?['impact','#fff','#e8d29a','#c08030']:['slash','#fff','#cfe4ff','#6a9aff'];
        addVfx({sh:vfxSheet(f[0],f[1],f[2],f[3]),x:t.x,y:t.y,w:56,dur:0.4,z:14});if(t.hp<=0)killMonNoReward(t)}}}}}
function killMonNoReward(m){if(m.dead)return;m.dead=true;m.dt=0;m.hp=0;if(!m.minion)G.respawn.push({t:m.boss?90:rnd(7,13),ti:m.ti});if(G.target===m)G.target=null;
  if(Math.random()<0.5){G.loots.push({x:m.x,y:m.y,zeny:Math.round(3+Math.pow(m.lv,1.25)),t:0})}}

/* ===================== RENDER ===================== */
const cv=document.getElementById('cv'),cx=cv.getContext('2d');cx.imageSmoothingEnabled=false;
const proj=(x,y)=>[(x-G.cam.x)*TS+VW/2,(y-G.cam.y)*TS+VH/2];
function unproj(sx,sy){return [(sx-VW/2)/TS+G.cam.x,(sy-VH/2)/TS+G.cam.y]}
function frameOf(e,anim,table){let fps,n;const row=table.findIndex(a=>a[0]===anim);n=table[row][1];
  if(anim==='idle')return Math.floor(e.t*5)%n;if(anim==='walk')return Math.floor(e.t*(anim==='walk'?10:6))%n;
  if(anim==='die'){return Math.min(n-1,Math.floor((e.dt||0)*9))}
  if(e.act)return Math.min(n-1,Math.floor(e.act.t/e.act.dur*n));return 0}
function drawShadow(sx,sy,w){cx.fillStyle='rgba(0,0,0,0.3)';cx.beginPath();cx.ellipse(sx,sy,w,w*0.45,0,0,7);cx.fill()}
function nameTag(sx,sy,text,col,sz){cx.lineJoin='round';cx.font=(sz||10)+'px sans-serif';cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='rgba(0,0,0,.85)';cx.strokeText(text,sx,sy);cx.fillStyle=col;cx.fillText(text,sx,sy)}
function drawChar2(e,sheet,anim,sx,sy,tint){const ai=ANIMS.findIndex(a=>a[0]===anim);const f=frameOf(e,anim,ANIMS);
  if(e.flash>0){cx.globalAlpha=0.7}
  cx.drawImage(sheet,f*64,(ai*4+(e.dir||0))*64,64,64,Math.round(sx-32),Math.round(sy-58),64,64);cx.globalAlpha=1}
function render(){
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0c0914';cx.fillRect(0,0,VW,VH);if(!G.map)return;
  let shx=0,shy=0;if(G.shake>0){shx=(Math.random()-0.5)*G.shake*14;shy=(Math.random()-0.5)*G.shake*14}cx.translate(shx|0,shy|0);
  const N=MAPN,g=G.map.g,T=G.tiles;
  // visible tile range
  const corners=[unproj(-10,-10),unproj(VW+10,VH+10)];
  const x0=Math.max(0,Math.floor(Math.min(...corners.map(c=>c[0]))-2)),x1=Math.min(N-1,Math.ceil(Math.max(...corners.map(c=>c[0]))+2));
  const y0=Math.max(0,Math.floor(Math.min(...corners.map(c=>c[1]))-2)),y1=Math.min(N-1,Math.ceil(Math.max(...corners.map(c=>c[1]))+2));
  const lq=Math.floor(G.t*1.5)%2;const objs=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=g[y*N+x];const [sx,sy]=proj(x,y);if(sx<-TS||sx>VW+TS||sy<-TS||sy>VH+TS)continue;
    let img;if(t===2)img=T.l[(lq+x+y)%2];else if(t===1)img=T.p[(x+y)&1];else{const h=(((x*73856093)^(y*19349663))>>>0)%7;img=h<3?T.g[h%T.g.length]:T.g2[h%T.g2.length]}
    if(t===3){img=T.g[0]}
    cx.drawImage(img,Math.round(sx),Math.round(sy));
    if(t===3){objs.push({d:y+1,fn:()=>{const o=T.o[(x*3+y*5)%3];const [ox,oy]=proj(x+0.5,y+1);cx.drawImage(o,Math.round(ox-32),Math.round(oy-88+6))}})}}
  for(const t of G.tele){const [sx,sy]=proj(t.x,t.y);const u=1-t.t/t.tot,R=t.r*TS;cx.fillStyle=`rgba(255,40,30,${0.12+0.18*u})`;cx.beginPath();cx.arc(sx,sy,R,0,7);cx.fill();cx.strokeStyle='#ff4a3a';cx.lineWidth=2;cx.beginPath();cx.arc(sx,sy,R,0,7);cx.stroke();cx.fillStyle=`rgba(255,80,40,${0.3+0.3*u})`;cx.beginPath();cx.arc(sx,sy,R*u,0,7);cx.fill()}
  // loot
  for(const l of G.loots){objs.push({d:l.y,fn:()=>{const [sx,sy]=proj(l.x,l.y);const bob=Math.sin(G.t*4+l.x)*2;
    if(l.zeny){cx.fillStyle='#ffd24a';cx.beginPath();cx.ellipse(sx,sy-6+bob,5,4,0,0,7);cx.fill();cx.strokeStyle='#8a5a10';cx.stroke()}
    else{const it=l.item;const col=it.k==='eq'?RAR[it.rar].c:'#fff';if(it.k==='eq'&&it.rar>=2){cx.fillStyle=col;cx.globalAlpha=0.25+0.15*Math.sin(G.t*5);cx.beginPath();cx.ellipse(sx,sy-6,14,7,0,0,7);cx.fill();cx.globalAlpha=1;
        cx.globalAlpha=0.5;cx.fillRect(sx-1,sy-40-bob,2,34);cx.globalAlpha=1}
      cx.drawImage(itemIcon(it),sx-12,sy-22+bob,24,24);if(it.k==='eq'&&it.rar>=1)nameTag(sx,sy-26,itemName(it),col,9)}}})}
  // entities
  for(const n of G.npcs)objs.push({d:n.y,fn:()=>{const [sx,sy]=proj(n.x,n.y);drawShadow(sx,sy,14);const ai=0,f=Math.floor(n.t*4)%4;cx.drawImage(n.sheet,f*64,0,64,64,sx-32|0,sy-58|0,64,64);nameTag(sx,sy-64,n.name,'#7aff9a',10)}});
  for(const b of G.bots)objs.push({d:b.y,fn:()=>{const [sx,sy]=proj(b.x,b.y);drawShadow(sx,sy,13);const an=b.act?b.act.anim:(b.moving?'walk':'idle');drawChar2(b,G.sheets[b.cls],an,sx,sy);nameTag(sx,sy-64,b.name+' Lv'+b.lv,'#bfe0ff',9);
    if(b.sayT>0&&b.say){const w=cx.measureText(b.say).width+10;cx.fillStyle='rgba(255,255,255,.92)';cx.fillRect(sx-w/2,sy-92,w,14);cx.fillStyle='#222';cx.font='10px sans-serif';cx.textAlign='center';cx.fillText(b.say,sx,sy-82)}}});
  for(const m of G.mons)objs.push({d:m.y,fn:()=>{const [sx,sy]=proj(m.x,m.y);const sc=m.sc;if(m.dead&&m.dt>4){cx.globalAlpha=Math.max(0,(6-m.dt)/2)}
    drawShadow(sx,sy,13*sc);const sh=G.msheets[m.ti];const an=m.dead?'die':m.act?'attack':m.moving?'walk':'idle';const ai=MANIMS.findIndex(a=>a[0]===an);const n=MANIMS[ai][1];
    const f=an==='idle'?Math.floor(m.t*4)%n:an==='walk'?Math.floor(m.t*8)%n:an==='die'?Math.min(n-1,Math.floor(m.dt*7)):Math.min(n-1,Math.floor(m.act.t/m.act.dur*n));
    cx.save();cx.translate(sx,sy);const fl=Math.cos(m.face||0)<0;if(fl)cx.scale(-1,1);cx.scale(sc,sc);if(m.flash>0)cx.globalAlpha*=0.65;if(m.frozen>0&&m.st.stun>0){cx.filter='hue-rotate(160deg) brightness(1.4)'}
    cx.drawImage(sh,f*64,ai*64,64,64,-32,-58,64,64);cx.restore();cx.filter='none';cx.globalAlpha=1;
    if(!m.dead){const w=m.boss?60:34;const top=sy-58*sc-6;if(m.hp<m.mhp||G.target===m){cx.fillStyle='#000';cx.fillRect(sx-w/2-1,top-1,w+2,6);cx.fillStyle='#2a0a0a';cx.fillRect(sx-w/2,top,w,4);cx.fillStyle=m.boss?'#ff9a2e':'#ff4a4a';cx.fillRect(sx-w/2,top,w*Math.max(0,m.hp/m.mhp),4)}
      nameTag(sx,top-3,(m.boss?'★ ':'')+m.name+' Lv'+m.lv,m.lv>PL.lv+10?'#ff8a8a':m.boss?'#ffb050':'#fff',9);if(G.target===m){cx.strokeStyle='#ff4a4a';cx.lineWidth=2;cx.beginPath();cx.ellipse(sx,sy,20*sc,9*sc,0,0,7);cx.stroke()}}}});
  objs.push({d:E.y,fn:()=>{const [sx,sy]=proj(E.x,E.y);drawShadow(sx,sy,13);const an=setActAnim(E);if(PL.buffs.length){cx.globalAlpha=0.25+0.1*Math.sin(G.t*6);cx.fillStyle='#ffe27a';cx.beginPath();cx.ellipse(sx,sy-24,18,28,0,0,7);cx.fill();cx.globalAlpha=1}
    if(E.dead){cx.globalAlpha=Math.max(0.4,1-E.dt*0.2)}drawChar2(E,G.sheets[PL.cls],an,sx,sy);cx.globalAlpha=1;nameTag(sx,sy-66,PL.name+' Lv'+PL.lv,'#ffe27a',10);if(!E.dead){const bw=34,bx=sx-bw/2|0,by=sy+5;cx.fillStyle='#000';cx.fillRect(bx-1,by-1,bw+2,9);cx.fillStyle='#401014';cx.fillRect(bx,by,bw,3);cx.fillStyle='#3adf5a';cx.fillRect(bx,by,bw*clamp(PL.hp/PL.D.mhp,0,1),3);cx.fillStyle='#10204a';cx.fillRect(bx,by+4,bw,3);cx.fillStyle='#3a8aff';cx.fillRect(bx,by+4,bw*clamp(PL.sp/PL.D.msp,0,1),3)}}});
  // projectiles & vfx as objects
  for(const p of G.proj)objs.push({d:p.y+0.5,fn:()=>{const [sx,sy]=proj(p.x,p.y);if(!p.sh)return;const f=Math.floor(G.t*14)%VFN;const a=screenAng(p.vx,p.vy);const w=48*(p.sc||1);cx.save();cx.translate(sx,sy-18);cx.rotate(a);cx.drawImage(p.sh.canvas,f*64,0,64,64,-w/2,-w/2,w,w);cx.restore()}});
  for(const v of G.vfx)objs.push({d:(v.follow?v.follow.y:v.y)+(v.ground?-0.5:0.6),fn:()=>drawVfx(v)});
  objs.sort((a,b)=>a.d-b.d);for(const o of objs)o.fn();
  // click marker / dest
  if(G.path&&G.path.length){const p=G.path[G.path.length-1];const [sx,sy]=proj(p[0],p[1]);cx.strokeStyle='#9fe0ff';cx.lineWidth=1.5;cx.beginPath();cx.ellipse(sx,sy,10+Math.sin(G.t*8)*2,5,0,0,7);cx.stroke()}
  // popups
  for(const p of G.pops){const [sx,sy]=proj(p.x,p.y);const u=p.t/1.1;cx.globalAlpha=1-u*u;cx.font=`bold ${Math.round(12*p.big)}px sans-serif`;cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#000';cx.lineJoin='round';cx.strokeText(p.text,sx+p.ox,sy-50-u*34);cx.fillStyle=p.col;cx.fillText(p.text,sx+p.ox,sy-50-u*34);cx.globalAlpha=1}
  cx.setTransform(1,0,0,1,0,0)}
function drawVfx(v){let wx=v.x,wy=v.y;if(v.follow){wx=v.follow.x;wy=v.follow.y}const [sx,sy]=proj(wx,wy);
  let f=v.loop?Math.floor(v.t*12)%VFN:Math.min(VFN-1,Math.floor(v.t/v.dur*VFN));
  cx.save();if(v.alpha)cx.globalAlpha=v.alpha;
  if(v.beam){const [ex,ey]=proj(v.tx,v.ty);const len=Math.hypot(ex-sx,ey-sy);const a=Math.atan2(ey-sy,ex-sx);cx.translate(sx,sy-(v.z||0));cx.rotate(a);const h=(v.thick||1)*34;cx.drawImage(v.sh.canvas,f*64,0,64,64,0,-h/2,len,h)}
  else if(v.ground){const w=v.w;cx.drawImage(v.sh.canvas,f*64,0,64,64,Math.round(sx-w/2),Math.round(sy-w/2),w,w)}
  else{const w=v.w;cx.translate(sx,sy-(v.z||0));if(v.rot)cx.rotate(v.rot);if(v.anchorBottom)cx.drawImage(v.sh.canvas,f*64,0,64,64,-w/2,-w*0.82,w,w);else cx.drawImage(v.sh.canvas,f*64,0,64,64,-w/2,-w/2-(v.follow?w*0.15:0),w,w)}
  cx.restore()}

/* ---------- boss patterns ---------- */
function bossSkill(m){
  if(!m.enr&&m.hp<m.mhp*0.5){m.enr=true;m.spd*=1.3;addChat('sys','',`🔥 ${m.name} เข้าสู่โหมดคลั่ง!`,'#ff6a4a')}
  m.bossT=m.enr?4:6.5;const r=Math.random();
  const minions=G.mons.filter(x=>x.minion&&!x.dead).length;
  let kind=m.enr&&minions<4&&r<0.3?'summon':(m.ranged||m.enr)&&r<0.65?'fan':'slam';
  faceTo(m,E.x,E.y);
  if(kind==='slam'){const tx=E.x,ty=E.y,R=3.2;addPop(m.x,m.y-0.5,'⚠ SLAM','#ff6a4a',1.4);
    G.tele.push({x:tx,y:ty,r:R,t:1.3,tot:1.3,fn:()=>{addVfx({sh:vfxSheet('burst','#ffffff','#ff9a4a','#c01000'),x:tx,y:ty,w:R*88,ground:true,dur:0.5});G.shake=0.4;if(!E.dead&&Math.hypot(E.x-tx,E.y-ty)<R)dmgPlayer(m,m.atk*1.8)}});
    m.act={t:0,dur:0.9,fired:false,fn:()=>{}}}
  else if(kind==='fan'){addPop(m.x,m.y-0.5,'⚠ FAN','#ffb04a',1.4);
    m.act={t:0,dur:0.8,fired:false,fn:()=>{const base=Math.atan2(E.y-m.y,E.x-m.x);for(let i=0;i<7;i++){const a=base+(i-3)*0.22;G.proj.push({x:m.x,y:m.y,vx:Math.cos(a)*8,vy:Math.sin(a)*8,life:1.6,from:'m',m,atk:m.atk*0.7,hit:new Set(),sh:vfxSheet('orb','#ffffff','#ffb09a','#e03010'),sc:1})}}}}
  else{addPop(m.x,m.y-0.5,'⚠ SUMMON','#c08aff',1.4);
    m.act={t:0,dur:0.9,fired:false,fn:()=>{for(let i=0;i<2;i++){const mm=spawnMon(0,[m.x+(i?2:-2),m.y+1.5]);mm.minion=true;mm.aggro=true;mm.state='chase'}}}}}
/* ---------- quests ---------- */
function questCur(zid){PL.q=PL.q||{};return PL.q[zid]||(PL.q[zid]={i:0,p:0,claim:false})}
function questInfo(zid,i){const Z=ZONES[zid],n=Z.mons.length,boss=i===n-1;const need=boss?1:10+i*5;const lv=Math.round(lerp(Z.lv[0],Z.lv[1],i/Math.max(1,n-1)));
  return {name:Z.mons[i][0],need,lv,boss,exp:Math.round(mexpOf(lv)*need*2*G.rate),zeny:Math.round(need*Math.pow(lv,1.3)*3),stone:1+i}}
function questKill(m){if(G.zone.id===0)return;const q=questCur(G.zone.id);const n=G.zone.mons.length;if(q.i>=n||q.claim||m.minion)return;if(m.ti!==q.i)return;const info=questInfo(G.zone.id,q.i);q.p++;
  if(q.p>=info.need){q.claim=true;addChat('sys','',`📜 ภารกิจ "ล่า ${info.name}" สำเร็จ — กด J รับรางวัล`,'#ffe27a')}}
function claimQuest(zid){const q=questCur(zid);const n=ZONES[zid].mons.length;if(!q.claim||q.i>=n)return false;const info=questInfo(zid,q.i);
  addExp(info.exp);PL.zeny+=info.zeny;giveItem(mkMat('stone',info.stone));let extra='';
  if(info.boss){const it=mkItem(pick(SLOTS),info.lv,ri(3,4),PL.cls);giveItem(it);giveItem(mkMat('bless',2));extra=` + [${RAR[it.rar].n}] ${itemName(it)} + Blessed Scroll ×2`}
  addChat('sys','',`🎁 รับรางวัลภารกิจ: ${fmt(info.exp)} EXP, ${fmt(info.zeny)}z, Refine Stone ×${info.stone}${extra}`,'#7aff9a');q.i++;q.p=0;q.claim=false;sfx('ok');return true}
function autoBuy(){const P=PL;const cnt=k=>P.inv.filter(x=>x.k==='pot'&&x.kind===k).reduce((a,b)=>a+b.qty,0);
  const tier=potTier(P.lv);
  for(const k of (CLASSES[P.cls].mag?['hp','sp']:['hp'])){if(cnt(k)<(k==='hp'?10:5)){const pr=Math.round(POTS[tier].price*(k==='sp'?1.2:1));const n=Math.min(30,Math.floor(P.zeny*0.5/pr));
      if(n>=5&&giveItem(mkPot(k,tier,n))){P.zeny-=pr*n;addChat('sys','',`🛒 ออโต้ซื้อ ${POTS[tier].n} ${k.toUpperCase()} Potion ×${n} (-${fmt(pr*n)}z)`,'#9fe0ff')}}}}

function potTier(lv){return lv>=300?4:lv>=220?3:lv>=130?2:lv>=45?1:0}
