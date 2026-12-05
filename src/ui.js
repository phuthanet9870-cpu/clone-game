'use strict';
/* ===================== UI / CHAT / MARKET / GM / MAIN ===================== */
const $=s=>document.querySelector(s);
const UI=$('#ui');
let SLOT=1;const keyOf=n=>n===1?'eldia_save_v1':'eldia_save_v1_s'+n;
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

/* ---------- chat ---------- */
const CHAT={msgs:[],tab:'all',ch:null};
try{CHAT.ch=new BroadcastChannel('eldia-chat')}catch(e){}
addChat=function(ch,name,text,col){CHAT.msgs.push({ch,name,text,col:col||'#e8e8f0',t:new Date()});if(CHAT.msgs.length>200)CHAT.msgs.shift();renderChat()};
function renderChat(){const box=$('#chatlog');if(!box)return;const f=CHAT.tab;const arr=CHAT.msgs.filter(m=>f==='all'||m.ch===f||m.ch==='sys'&&f==='sys');
  box.innerHTML=arr.slice(-60).map(m=>{const tag=m.ch==='world'?'<b style="color:#6ac8ff">[โลก]</b>':m.ch==='trade'?'<b style="color:#ffb84a">[ตลาด]</b>':m.ch==='sys'?'':'';
    return `<div>${tag}${m.name?` <span class="cn">${esc(m.name)}</span>:`:''} <span style="color:${m.col}">${esc(m.text)}</span></div>`}).join('');box.scrollTop=box.scrollHeight}
if(CHAT.ch)CHAT.ch.onmessage=e=>{const d=e.data;if(d&&d.text)addChat(d.ch,d.name+' (แท็บอื่น)',d.text,d.ch==='trade'?'#ffd9a0':'#e8e8f0')};
function sendChat(txt){txt=txt.trim();if(!txt)return;
  if(txt[0]==='/'){const c=txt.split(/\s+/)[0].toLowerCase();
    if(c==='/gmsf'){toggleWin('gm',true);addChat('sys','','🔧 เปิดเมนู GM','#ffb84a');return}
    if(c==='/help'){addChat('sys','','คำสั่ง: /t ข้อความ (แชทตลาด) · /auto · /gmsf','#9fe0ff');return}
    if(c==='/auto'){toggleAuto();return}
    if(c==='/t'||c==='/trade'){const m=txt.replace(/^\S+\s*/,'');if(m){addChat('trade',PL.name,m,'#ffd9a0');CHAT.ch&&CHAT.ch.postMessage({ch:'trade',name:PL.name,text:m})}return}
    addChat('sys','','ไม่รู้จักคำสั่ง (ลอง /help)','#ff8a8a');return}
  addChat('world',PL.name,txt);CHAT.ch&&CHAT.ch.postMessage({ch:'world',name:PL.name,text:txt})}
let botChatT=3,botMktT=20;
function botChatTick(dt){botChatT-=dt;if(botChatT<=0){botChatT=rnd(4,11);const nm=pick(BOT_NAMES);const tr=Math.random()<0.4&&MK.list.length;
    if(tr){const l=pick(MK.list);addChat('trade',nm,pick(BOT_TRADE).replace('{it}',itemName(l.item)+(l.item.qty>1?' x'+l.item.qty:'')).replace('{pr}',fmt(l.price)),'#ffd9a0')}
    else{const t=pick(BOT_WORLD);addChat('world',nm,t);const b=G.bots.find(x=>x.name===nm)||pick(G.bots.concat([null]));if(b){b.say=t.slice(0,28);b.sayT=4}}}}

/* ---------- market ---------- */
const MK={list:[],id:1,filter:'all',q:''};
function botItem(){const r=Math.random()<0.8;let it;if(r){const lv=ri(5,350);it=mkItem(pick(SLOTS),lv,pickRarity(0.3))}else it=Math.random()<0.5?mkMat('stone',ri(1,20)):mkPot(pick(['hp','sp']),ri(0,4),ri(5,50));
  const fair=marketFair(it);return {id:MK.id++,item:it,price:Math.max(10,Math.round(fair*rnd(0.7,1.5))),seller:pick(BOT_NAMES),mine:false,t:0}}
function marketInit(){for(let i=0;i<48;i++)MK.list.push(botItem())}
function marketTick(dt){botMktT-=dt;if(botMktT<=0){botMktT=rnd(10,25);const bots=MK.list.filter(l=>!l.mine);if(bots.length>90)MK.list.splice(MK.list.indexOf(bots[0]),1);
    const l=botItem();MK.list.push(l);if(Math.random()<0.5)addChat('trade',l.seller,`ลงขาย ${itemName(l.item)} ${fmt(l.price)}z ที่ตลาดกลาง`,'#ffd9a0');refreshWin('market')}
  for(const l of MK.list){if(!l.mine)continue;l.t+=dt;if(l.t>rnd(25,70)){const fair=marketFair(l.item);const p=l.price<=fair*1.3?0.8:l.price<=fair*2?0.2:0.02;l.t=0;
      if(Math.random()<p){const net=Math.round(l.price*0.95);PL.zeny+=net;MK.list.splice(MK.list.indexOf(l),1);addChat('sys','',`💰 ${pick(BOT_NAMES)} ซื้อ ${itemName(l.item)} ของคุณ +${fmt(net)}z (หักภาษี 5%)`,'#7aff9a');sfx('coin');refreshWin('market')}}}}
function marketBuy(id){const l=MK.list.find(x=>x.id===id);if(!l)return;if(l.mine){return}if(PL.zeny<l.price)return flash('Zeny ไม่พอ');if(!giveItem(l.item))return flash('กระเป๋าเต็ม');
  PL.zeny-=l.price;MK.list.splice(MK.list.indexOf(l),1);sfx('coin');flash('ซื้อ '+itemName(l.item)+' สำเร็จ');refreshWin('market');refreshWin('inv')}
function marketSell(uid,price){const i=PL.inv.findIndex(x=>x.uid===uid);if(i<0)return;price=Math.max(1,price|0);const it=PL.inv.splice(i,1)[0];MK.list.push({id:MK.id++,item:it,price,seller:PL.name,mine:true,t:0});flash('ลงขายแล้ว');refreshWin('market');refreshWin('inv')}
function marketCancel(id){const l=MK.list.find(x=>x.id===id&&x.mine);if(!l)return;if(!giveItem(l.item))return flash('กระเป๋าเต็ม');MK.list.splice(MK.list.indexOf(l),1);refreshWin('market');refreshWin('inv')}
function flash(t){const f=$('#flash');f.textContent=t;f.style.opacity=1;clearTimeout(flash.t);flash.t=setTimeout(()=>f.style.opacity=0,2200)}

/* ---------- tooltips ---------- */
function itemTip(it){if(it.k==='pot')return `<b style="color:#fff">${esc(it.nm)}</b><br>ฟื้น ${it.kind==='hp'?'HP':'SP'} ${fmt(POTS[it.tier].heal*(it.kind==='sp'?0.4:1))}<br>จำนวน ${it.qty}`;
  if(it.k==='mat')return `<b style="color:${MATS[it.id].c}">${esc(it.nm)}</b><br>${it.id==='stone'?'วัตถุดิบตีบวก':'กันของลดระดับ/แตก ตอนตีบวก'}<br>จำนวน ${it.qty}`;
  const R=RAR[it.rar];let h=`<b style="color:${R.c}">${esc(itemName(it))}</b><br><span style="color:${R.c}">${R.n} (${R.th})</span> · ${SLOT_TH[it.slot]} · iLv ${it.ilvl}`;
  if(it.cls)h+=`<br>อาชีพ: ${CLASSES[it.cls].name}`;const rf=1+0.08*it.ref;
  if(it.atk)h+=`<br>ATK <b>${Math.round(it.atk*rf)}</b>${it.ref?` <span style="color:#9fe0ff">(${it.atk} +${it.ref})</span>`:''}`;if(it.matk)h+=`<br>MATK <b>${Math.round(it.matk*rf)}</b>${it.ref?` <span style="color:#9fe0ff">(${it.matk} +${it.ref})</span>`:''}`;
  if(it.def)h+=`<br>DEF <b>${Math.round(it.def*rf+it.ref*2)}</b> · MDEF ${Math.round(it.mdef*rf)}`;
  for(const [k,v] of it.aff)h+=`<br><span style="color:#8affb0">+${v} ${AFF_NAME[k]}</span>`;
  const cur=PL.eq[it.slot];if(cur&&cur!==it){const d=eqPow(it)-eqPow(cur);const lab=it.slot==='weapon'?(it.matk?'MATK':'ATK'):it.def?'DEF':'โบนัสรวม';h+=`<br>เทียบกับที่สวมอยู่: <b style="color:${d>=0?'#7aff9a':'#ff6a6a'}">${d>=0?'▲ +':'▼ '}${Math.round(d)} ${lab}</b>`}
  if(it.slot==='weapon'&&it.cls!==PL.cls)h+='<br><span style="color:#ff6a6a">ใช้ไม่ได้กับอาชีพนี้</span>';
  h+=`<br><span style="color:#aaa">มูลค่า ~${fmt(itemValue(it))}z</span>`;return h}
function eqPow(it){const rf=1+0.08*it.ref;if(it.slot==='weapon')return (it.atk||it.matk)*rf;if(it.def)return it.def*rf+it.ref*2;return it.aff.reduce((a,[k,v])=>a+v,0)}
function skillTip(sk){const lv=skLv(sk.id);let h=`<b style="color:#ffe27a">${sk.name}</b> ${sk.t==='pas'?'<i>(Passive)</i>':''}<br>Lv ${lv}/${sk.max} · ต้อง Lv${sk.rq}<br>${sk.desc}`;
  if(sk.t==='act'){const l=Math.max(1,lv);h+=`<br>ดาเมจ: <b>${Math.round(skPct(sk,l))}%</b>${sk.hits>1?' ×'+sk.hits:''}${sk.cnt>1?' ×'+sk.cnt+' ดอก':''}<br>SP ${skSp(sk,l)} · CD ${sk.cd}s · ระยะ ${sk.k==='buff'||sk.k==='heal'?'ตัวเอง':sk.k==='self'?'รอบตัว '+sk.rad:sk.rng} ช่อง${sk.rad&&sk.k!=='self'?' · รัศมี '+sk.rad:''}`;
    if(sk.bf)h+='<br>'+Object.entries(sk.bf).map(([k,v])=>`${k} ${v>0?'+':''}${+(v*l).toFixed(1)}`).join(', ')}
  else h+='<br>'+Object.entries(sk.bf).map(([k,v])=>`${k} +${+(v*Math.max(1,lv)).toFixed(1)}`).join(', ');
  if(sk.pre.length)h+='<br><span style="color:#aaa">ต้องมี: '+sk.pre.map(([i,l])=>SKI[PL.cls+':'+i].name+' Lv'+l).join(', ')+'</span>';return h}
const tip=$('#tip');
UI.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(!t){tip.style.display='none';return}const [k,v]=t.dataset.tip.split('|');let h='';
  if(k==='inv'){const it=PL.inv.find(x=>x.uid==+v);if(it)h=itemTip(it)}else if(k==='eq'){const it=PL.eq[v];if(it)h=itemTip(it)}else if(k==='sk'){h=skillTip(SKI[PL.cls+':'+v])}else if(k==='sto'){const it=PL.store.find(x=>x.uid==+v);if(it)h=itemTip(it)}else if(k==='mk'){const l=MK.list.find(x=>x.id==+v);if(l)h=itemTip(l.item)}else if(k==='txt')h=v;
  if(!h){tip.style.display='none';return}tip.innerHTML=h;tip.style.display='block';posTip(e)});
UI.addEventListener('mousemove',e=>{if(tip.style.display==='block')posTip(e)});
function posTip(e){const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.min(innerWidth-w-8,e.clientX+14)+'px';tip.style.top=Math.min(innerHeight-h-8,e.clientY+14)+'px'}

/* ---------- windows ---------- */
const WINS={};let dollAnim=0,dollT=0,dollAnimT=0,charTab='stat',invTab='all',invPage=0,shopTab='hp',selInv=null,selSk=null,selRef=null,refMsg='',mkSel=null;
const WDEF={char:['ตัวละคร & สเตตัส (C)',20,70,360],skill:['สกิลทรี (K)',20,50,1130],inv:['กระเป๋า (I)',400,70,430],refine:['ตีบวก (R)',300,90,420],market:['ตลาดกลาง (M)',180,60,640],warp:['วาร์ป (W)',300,90,340],shop:['ร้านค้า (B)',300,90,380],opt:['ตั้งค่า / ออโต้ (O)',300,90,320],quest:['ภารกิจ (J)',300,80,420],store:['คลังเก็บของ (T)',300,80,430],gm:['GM Panel /gmsf',560,50,380],lab:['Sprite Lab',60,40,860]};
function toggleWin(id,force){let w=WINS[id];if(!w){const d=WDEF[id];const el=document.createElement('div');el.className='win';el.style.left=d[1]+'px';el.style.top=d[2]+'px';el.style.width=d[3]+'px';
    el.innerHTML=`<div class="wh"><span>${d[0]}</span><button data-a="close:${id}">✕</button></div><div class="wb"></div>`;UI.appendChild(el);w=WINS[id]={el,body:el.querySelector('.wb'),open:false};
    const h=el.querySelector('.wh');let dr=null;h.onmousedown=e=>{if(e.target.tagName==='BUTTON')return;dr=[e.clientX-el.offsetLeft,e.clientY-el.offsetTop];UI.appendChild(el)};addEventListener('mousemove',e=>{if(dr){el.style.left=Math.max(0,e.clientX-dr[0])+'px';el.style.top=Math.max(0,e.clientY-dr[1])+'px'}});addEventListener('mouseup',()=>dr=null)}
  tip.style.display='none';const open=force!==undefined?force:!w.open;w.open=open;w.el.style.display=open?'block':'none';if(open){UI.appendChild(w.el);refreshWin(id)}}
function refreshWin(id){const w=WINS[id];if(!w||!w.open)return;const f=RENDER[id];if(!f)return;tip.style.display='none';const sc=w.body.scrollTop;w.body.innerHTML=f();w.body.scrollTop=sc;if(id==='skill')drawSkillLines();if(id==='lab')labInit()}
const icoHtml=(c,sz)=>{return `<canvas class="ic" width="${c.width}" height="${c.height}" style="width:${sz||32}px;height:${sz||32}px" data-src="1"></canvas>`};
/* canvas icons are painted after render via mutation: use data URLs cached */
const URLC=new WeakMap();function urlOf(c){let u=URLC.get(c);if(!u){u=c.toDataURL();URLC.set(c,u)}return u}
const img=(c,sz,cls)=>`<img src="${urlOf(c)}" style="width:${sz}px;height:${sz}px;image-rendering:pixelated" class="${cls||''}">`;

function invList(){const out=[];if(invTab==='all'||invTab==='eq')for(const s of SLOTS)if(PL.eq[s])out.push({it:PL.eq[s],worn:s});
  for(const it of PL.inv){if(invTab==='all'||(invTab==='eq'&&it.k==='eq')||(invTab==='pot'&&it.k==='pot')||(invTab==='mat'&&it.k!=='eq'&&it.k!=='pot'))out.push({it})}return out}
function shopRows(){return [...POTS.map((p,i)=>({tab:'hp',it:mkPot('hp',i,1),pr:p.price})),...POTS.map((p,i)=>({tab:'sp',it:mkPot('sp',i,1),pr:Math.round(p.price*1.2)})),{tab:'mat',it:mkMat('stone',1),pr:MATS.stone.price},{tab:'mat',it:mkMat('bless',1),pr:MATS.bless.price}]}
const PORT={};function portraitUrl(cls){if(PORT[cls])return PORT[cls];const sh=G.sheets[cls];const c=mkc(64,64);c.getContext('2d').drawImage(sh,0,0,64,64,0,0,64,64);return PORT[cls]=c.toDataURL()}
const RENDER={
 char(){const P=PL,D=P.D,T=D.T,f=fmt;
  const sc=STAT_KEYS.map(k=>{const v=P.stats[k],c=statCost(v);const bonus=T[k]-v;return `<tr><td><b>${STAT_NAMES[k]}</b></td><td>${v}${bonus?`<span style="color:#8affb0">+${bonus}</span>`:''}</td><td style="color:#aaa">${v>=STAT_CAP?'MAX':'ใช้ '+c}</td><td><button data-a="stat:${k}" ${v>=STAT_CAP||P.statPts<c?'disabled':''}>+</button></td></tr>`}).join('');
  const pos={head:[142,4],weapon:[40,52],body:[244,52],ring:[40,112],amulet:[244,112],boots:[142,178]};
  const eq=SLOTS.map(s=>{const it=P.eq[s];const[x,y]=pos[s];return `<div class="slot" data-a="unequip:${s}" ${it?`data-tip="eq|${s}"`:''} style="left:${x}px;top:${y}px;border-color:${it?RAR[it.rar].c:'#6a5a3a'}">${it?img(itemIcon(it),36)+(it.ref?`<i class="rf">+${it.ref}</i>`:''):`<span class="sl">${SLOT_TH[s]}</span>`}</div>`}).join('');
  const wt=P.cls==='mage'?`MATK ${f(D.matkMin)}-${f(D.matkMax)}`:`ATK ${f(D.atkMin)}-${f(D.atkMax)}`;
  const body=charTab==='stat'?`<div style="margin:2px 0 6px">แต้มสเตตัสคงเหลือ: <b style="color:#ffe27a">${f(P.statPts)}</b> · ตันที่ <b>${STAT_CAP}</b></div><table class="st">${sc}</table><div class="note">ต้นทุน = ⌊(n−1)/10⌋+2 · แต้ม/เลเวล = ⌊Lv/5⌋+3 · รวมถึง Lv350 = ${f(TOTAL_PTS)} → ตัน ${STAT_CAP} ทั้ง 6 ตัวพอดี</div>`
   :`<div class="grid2"><span>${wt}</span><span>HP ${f(P.hp)}/${f(D.mhp)}</span><span>SP ${f(P.sp)}/${f(D.msp)}</span><span>DEF ${f(D.def)} · MDEF ${f(D.mdef)}</span><span>HIT ${f(D.hit)} · FLEE ${f(D.flee)}</span><span>CRIT ${D.crit.toFixed(1)}% ×${D.critD.toFixed(2)}</span><span>ASPD ×${D.aspd.toFixed(2)}</span><span>Move ${D.ms.toFixed(1)}</span><span>Perfect Dodge ${D.pd.toFixed(1)}%</span><span>Block ${D.block.toFixed(1)}%</span><span>ลดดาเมจ ${D.dmgRed.toFixed(1)}%</span><span>CDR ${D.cdr.toFixed(1)}%</span></div><div class="note">EXP: ${f(P.exp)} / ${f(expNeed(P.lv))} · ฆ่าสะสม ${f(P.kills)}</div>`;
  return `<div class="doll"><canvas class="pc" id="dollc" width="64" height="64"></canvas>${eq}</div>
  <div style="text-align:center"><b style="font:700 15px Cinzel,serif;color:#ffe27a">${esc(P.name)}</b> · ${CLASSES[P.cls].name} · Lv <b>${P.lv}</b></div>
  <div style="text-align:center;margin-top:4px">${[[0,'ยืน'],[1,'เดิน'],[2,'โจมตี'],[3,'ร่ายเวท'],[4,'ตาย']].map(([i,n])=>`<button class="dab ${dollAnim===i?'on':''}" data-a="danim:${i}">${n}</button>`).join('')}</div><div class="banner">${charTab==='stat'?'STATS':'DETAILS'}</div>
  <div class="tabs"><button class="${charTab==='stat'?'on':''}" data-a="ctab:stat">สเตตัส</button><button class="${charTab==='det'?'on':''}" data-a="ctab:det">รายละเอียด</button></div>${body}`},
 skill(){const arr=SK[PL.cls];const rowOf=s=>s.rq<10?0:s.rq<30?1:s.rq<80?2:s.rq<160?3:s.rq<250?4:5;const rows=[[],[],[],[],[],[]];arr.forEach(s=>rows[rowOf(s)].push(s));
  const W=780,RH=96;let h=`<div class="skw"><div class="skl"><button class="autosk ${PL.autoSk?'on':''}" data-a="autosk">ออโต้อัพสกิล ${PL.autoSk?'ON':'OFF'}</button><div style="margin-bottom:4px">แต้มสกิล: <b style="color:#ffe27a">${PL.skillPts}</b> · ใช้ไปแล้ว ${arr.reduce((a,s)=>a+skLv(s.id),0)}/${arr.total} (Lv350 ได้ ${TOTAL_SP} แต้ม = ตันทุกสกิลพอดี)</div><div id="sktree" style="position:relative;width:${W}px;height:${6*RH+10}px"><svg id="sklines" width="${W}" height="${6*RH+10}" style="position:absolute;left:0;top:0"></svg>`;
  const pos={};rows.forEach((r,ri)=>{if(ri>0)r.sort((a,b)=>{const bc=s=>{const ps=s.pre.map(([p])=>pos[p]).filter(v=>v!==undefined);return ps.length?ps.reduce((x,y)=>x+y,0)/ps.length:W/2};return bc(a)-bc(b)});r.forEach((s,i)=>{const x=(i+0.5)/r.length*W-27,y=ri*RH+14;pos[s.id]=x+27;const lv=skLv(s.id),can=skillCanLearn(s),locked=PL.lv<s.rq||s.pre.some(([p,l])=>skLv(p)<l);
    h+=`<div class="node ${lv>=s.max?'maxed':''} ${locked&&!lv?'locked':''} ${selSk===s.id?'sel':''} ${can?'can':''}" id="n_${s.id}" data-a="sk:${s.id}" data-tip="sk|${s.id}" style="left:${x}px;top:${y}px">${img(skillIcon(PL.cls,s),44)}<span class="lvt">${lv}/${s.max}</span><span class="rq">Lv${s.rq}</span></div>`})});
  h+='</div></div>';const s=selSk&&SKI[PL.cls+':'+selSk];
  h+=`<div class="skr"><div class="skd">${s?`<div style="display:flex;gap:8px;align-items:center">${img(skillIcon(PL.cls,s),48)}<b style="color:#ffe27a;font-size:14px">${s.name}</b></div>`:'<div class="note">เลือกสกิลจากทรี</div>'}</div>
  <div class="skd" style="flex:1;overflow:auto"><b>ความสามารถ / รายละเอียด</b><br>${s?skillTip(s)+`<br><button data-a="learn:${s.id}" ${skillCanLearn(s)?'':'disabled'}>＋ อัพ</button> <button data-a="learn5:${s.id}" ${skillCanLearn(s)?'':'disabled'}>＋5</button>`:''}</div>
  <div class="skd"><b>Hotbar</b>${s&&s.t==='act'?' <small>(กดช่องเพื่อใส่สกิลที่เลือก)</small>':''}<div class="hb">${PL.bar.map((id,i)=>{const k=id&&SKI[PL.cls+':'+id];return `<div class="slot" ${s&&s.t==='act'?`data-a="bar:${i}:${s.id}"`:''} ${k?`data-tip="sk|${id}"`:''}>${k?img(skillIcon(PL.cls,k),34):''}<i class="q">${(i+1)%10}</i></div>`}).join('')}</div></div></div></div>`;
  return h},
 inv(){const P=PL;const list=invList();const PER=30,pages=Math.max(1,Math.ceil(list.length/PER));invPage=Math.min(invPage,pages-1);const view=list.slice(invPage*PER,invPage*PER+PER);
  let h=`<div class="tabs">${[['all','ทั้งหมด'],['eq','อุปกรณ์'],['pot','ใช้'],['mat','อื่นๆ']].map(([k,n])=>`<button class="${invTab===k?'on':''}" data-a="itab:${k}">${n}</button>`).join('')}</div><div class="igrid">`;
  for(let i=0;i<PER;i++){const e=view[i];if(!e){h+='<div class="slot"></div>';continue}const it=e.it;
    h+=`<div class="slot ${selInv===it.uid?'sel':''}" data-a="${e.worn?'unequip:'+e.worn:'inv:'+it.uid}" data-tip="${e.worn?'eq|'+e.worn:'inv|'+it.uid}" style="border-color:${it.k==='eq'?RAR[it.rar].c:'#4a3a5a'}">${img(itemIcon(it),36)}${it.qty>1?`<i class="q">${it.qty}</i>`:''}${it.ref?`<i class="rf">+${it.ref}</i>`:''}${e.worn?'<i class="ck">✔</i>':''}</div>`}
  h+=`</div><div style="display:flex;justify-content:center;gap:6px;margin:6px 0;align-items:center"><button data-a="ipg:-1">◀</button>${Array.from({length:pages},(_,i)=>`<span style="color:${i===invPage?'#ffe27a':'#5a4a6a'}">●</span>`).join('')}<button data-a="ipg:1">▶</button></div>`;
  const it=P.inv.find(x=>x.uid===selInv);
  if(it){h+=`<div class="skd">${itemTip(it)}<br>${it.k==='eq'?`<button data-a="equip:${it.uid}">สวมใส่</button> <button data-a="goref:${it.uid}">ตีบวก</button> `:it.k==='pot'?`<button data-a="usepot:${it.uid}">ใช้</button> `:''}<button data-a="sell:${it.uid}">ขาย NPC (${fmt(itemValue(it))}z)</button> <button data-a="mkl:${it.uid}">ลงตลาด</button> <button data-a="stor:${it.uid}">ฝากคลัง</button></div>`}
  h+=`<div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center"><span><button data-a="sortinv">⇅ เรียง</button> <button data-a="sellbelow:0" title="ขาย Common ทั้งหมด">🗑 Common</button> <button data-a="sellbelow:1">🗑 ≤Uncommon</button></span><span class="gold"><span class="coin"></span>${fmt(P.zeny)}</span></div><div class="note">${P.inv.length}/${INV_MAX}</div>`;return h},
 refine(){const cands=[...SLOTS.map(s=>PL.eq[s]).filter(Boolean),...PL.inv.filter(x=>x.k==='eq')];const it=cands.find(x=>x.uid===selRef);const st=PL.inv.find(x=>x.id==='stone'),bl=PL.inv.find(x=>x.id==='bless');
  const col=cands.map(c=>`<div class="slot ${selRef===c.uid?'sel':''}" data-a="refsel:${c.uid}" data-tip="${PL.inv.includes(c)?'inv':'eq'}|${PL.inv.includes(c)?c.uid:c.slot}" style="border-color:${RAR[c.rar].c}">${img(itemIcon(c),34)}${c.ref?`<i class="rf">+${c.ref}</i>`:''}</div>`).join('')||'<div class="note">ไม่มีอุปกรณ์</div>';
  const svg=`<svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="104" fill="none" stroke="#6a4a2a" stroke-width="3"/><g class="r1"><circle cx="110" cy="110" r="94" fill="none" stroke="#d8aa55" stroke-width="2" stroke-dasharray="3 7"/>${Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return `<text x="${110+84*Math.sin(a)}" y="${114-84*Math.cos(a)}" fill="#e8c274" font-size="11" text-anchor="middle">${'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'[i]}</text>`}).join('')}</g><g class="r2"><circle cx="110" cy="110" r="70" fill="none" stroke="#a060e8" stroke-width="2" stroke-dasharray="10 5"/></g><circle cx="110" cy="110" r="52" fill="#1a1024" stroke="#b8883e" stroke-width="2"/></svg>`;
  let info='<div class="note" style="text-align:center">เลือกอุปกรณ์จากคอลัมน์ขวา</div>',btn='';
  if(it){const c=refineCost(it),rate=G.refine100?100:(it.ref>=MAX_REFINE?0:REFINE_RATE[it.ref]);const brk=!G.refine100&&it.ref>=15?100-rate:0;const down=(!G.refine100&&it.ref>7&&it.ref<15)?100-rate:0;
    info=`<div class="rfinfo"><div>โอกาสสำเร็จ: <b class="${rate>=70?'g':rate>=40?'y':'r'}">${rate}%</b></div><div>โอกาสแตก: <b class="${brk?'r':'g'}">${brk}%</b> <small>(Blessed Scroll ป้องกัน)</small></div><div>โอกาสระดับลด: <b class="${down?'y':'g'}">${down?down+'% (−1)':'0%'}</b></div></div>
    <div class="rfinfo"><div>ต้องใช้ Refine Stone: <b>${c.stone}</b> (มี ${st?st.qty:0})</div><div>ค่าธรรมเนียม: <span class="coin"></span> <b style="color:#ffe27a">${fmt(c.zeny)}</b></div></div>`;
    btn=`<button class="big" data-a="refine:0" ${it.ref>=MAX_REFINE?'disabled':''}>UPGRADE</button><button class="big" data-a="refine:1" ${it.ref>=MAX_REFINE||!bl?'disabled':''}>UPGRADE + Scroll</button><button class="big" data-a="close:refine">CANCEL</button>`}
  return `<div class="rf"><div class="rfmain"><div class="ring">${svg}<div class="core ai" id="anvilI">${it?img(itemIcon(it),52)+`<span class="lv">+${it.ref}</span>`:'<span class="sl">ITEM</span>'}</div></div>
   ${it?`<div style="color:${RAR[it.rar].c}"><b>${esc(itemName(it))}</b> → +${Math.min(MAX_REFINE,it.ref+1)}</div>`:''}
   <div class="matrow"><div class="mat"><div class="slot">${img(itemIcon(mkMat('stone',1)),34)}<i class="q">${st?st.qty:0}</i></div>Refine Stone<br><button data-a="buy:${POTS.length*2}:1">Purchase</button></div><div class="mat"><div class="slot">${img(itemIcon(mkMat('bless',1)),34)}<i class="q">${bl?bl.qty:0}</i></div>Blessed Scroll<br><button data-a="buy:${POTS.length*2+1}:1">Purchase</button></div></div></div>
   <div class="rfside">${col}</div></div>${info}<div id="refmsg" class="refmsg" style="text-align:center">${refMsg}</div><div style="text-align:center">${btn}</div><div class="note">ตาราง: ${REFINE_RATE.map((r,i)=>`+${i+1}:${r}%`).join(' ')}</div>`},
 market(){let L=MK.list.filter(l=>(MK.filter==='all'||(MK.filter==='mine'?l.mine:l.item.k==='eq'&&String(l.item.rar)===MK.filter))&&(!MK.q||itemName(l.item).toLowerCase().includes(MK.q.toLowerCase())));L=L.sort((a,b)=>a.price-b.price).slice(0,60);
  return `<div>Zeny: <b style="color:#ffe27a">${fmt(PL.zeny)}</b> · รายการ ${MK.list.length} · ภาษีขาย 5%</div>
  <div class="mkbar">${[['all','ทั้งหมด'],['mine','ของฉัน'],...RAR.map((r,i)=>[String(i),r.n])].map(([k,n])=>`<button class="${MK.filter===k?'on':''}" data-a="mkf:${k}">${n}</button>`).join('')}<input id="mkq" placeholder="ค้นหา" value="${esc(MK.q)}"></div>
  <div class="mklist">${L.map(l=>`<div class="mkrow" data-tip="mk|${l.id}">${img(itemIcon(l.item),28)}<span style="color:${l.item.k==='eq'?RAR[l.item.rar].c:'#fff'};flex:1">${esc(itemName(l.item))}${l.item.qty>1?' ×'+l.item.qty:''} <small>${l.item.ilvl?'iLv'+l.item.ilvl:''}</small></span><small>${esc(l.seller)}</small><b style="color:#ffe27a;width:90px;text-align:right">${fmt(l.price)}z</b>${l.mine?`<button data-a="mkc:${l.id}">ยกเลิก</button>`:`<button data-a="mkb:${l.id}" ${PL.zeny<l.price?'disabled':''}>ซื้อ</button>`}</div>`).join('')||'<div class="note">ไม่พบรายการ</div>'}</div>
  <div class="note">ลงขาย: เปิดกระเป๋า (I) → เลือกไอเทม → "ลงตลาดกลาง". บอทผู้เล่นจะซื้อของคุณถ้าราคาไม่แพงเกินจริง (ราคาตลาดอ้างอิง ≈ มูลค่า×3.5)</div>`},
 warp(){return `<div class="note">ค่าวาร์ป ${fmt(PL.lv*5)}z (กลับเมืองฟรี)</div>`+ZONES.map(z=>`<button class="wz" data-a="warp:${z.id}" ${PL.zone===z.id?'disabled':''}>${z.name}<small>${z.safe?'เขตปลอดภัย':`Lv ${z.lv[0]}–${z.lv[1]}`}</small></button>`).join('')},
 shop(){const rows=shopRows();const tabs=[['hp','HP'],['sp','SP'],['mat','วัสดุ'],['svc','บริการ']];const sel=rows.map((r,i)=>[r,i]).filter(([r])=>r.tab===shopTab);const rc=PL.lv*PL.lv*20;
  const cards=shopTab==='svc'?`<div class="pcard" style="grid-column:1/4"><b>รีเซ็ตสเตตัส</b><div class="pr"><span class="coin"></span>${fmt(rc)}</div><button data-a="resetst">ซื้อ</button></div><div class="pcard" style="grid-column:1/4"><b>รีเซ็ตสกิล</b><div class="pr"><span class="coin"></span>${fmt(rc)}</div><button data-a="resetsk">ซื้อ</button></div>`
   :sel.map(([r,i])=>`<div class="pcard">${img(itemIcon(r.it),40)}<b>${r.it.nm}</b><div class="pr"><span class="coin"></span>${fmt(r.pr)}</div><button data-a="buy:${i}:1" ${PL.zeny<r.pr?'disabled':''}>×1</button><button data-a="buy:${i}:10" ${PL.zeny<r.pr*10?'disabled':''}>×10</button></div>`).join('');
  return `<div class="shopw"><div class="stabs">${tabs.map(([k,n])=>`<button class="${shopTab===k?'on':''}" data-a="stab:${k}">${n}</button>`).join('')}</div><div class="cards">${cards}</div></div><div style="margin-top:8px;text-align:right"><span class="gold"><span class="coin"></span>${fmt(PL.zeny)}</span></div>`},

 quest(){const zid=PL.zone;const rec=ZONES.find(z=>z.id>0&&PL.lv<=z.lv[1])||ZONES[7];let h=`<div class="note">โซนแนะนำสำหรับ Lv${PL.lv}: <b style="color:#9fe0ff">${rec.name}</b> (Lv${rec.lv[0]}–${rec.lv[1]}) <button data-a="warp:${rec.id}">วาร์ป</button></div>`;
  if(zid===0)return h+'<div class="note">เข้าโซนล่ามอนเพื่อรับภารกิจของโซนนั้น (ล่าตามลำดับ ตัวสุดท้ายคือบอส ได้ของหายาก)</div>';
  const Z=ZONES[zid],q=questCur(zid),n=Z.mons.length;h+=`<h4 style="margin:6px 0;color:#ffe27a">${Z.name}</h4>`;
  for(let i=0;i<n;i++){const f=questInfo(zid,i);const st=i<q.i?'done':i===q.i?'cur':'lock';
    h+=`<div class="mkrow" style="opacity:${st==='lock'?.45:1}"><span style="width:20px">${st==='done'?'✔':st==='cur'?'▶':'🔒'}</span><span style="flex:1">ล่า ${f.boss?'★ ':''}${f.name} ×${f.need} <small>Lv${f.lv}</small>${st==='cur'?` — <b>${q.p}/${f.need}</b>`:''}<br><small style="color:#9a90b8">รางวัล ${fmt(f.exp)} EXP · ${fmt(f.zeny)}z · Stone ×${f.stone}${f.boss?' · ของหายาก + Blessed ×2':''}</small></span>${st==='cur'&&q.claim?`<button data-a="claim:${zid}">รับรางวัล</button>`:''}</div>`}
  return h},
 store(){let h=`<div>${PL.store.length}/60 · คลิกไอเทมเพื่อนำกลับกระเป๋า (ฝากจากหน้ากระเป๋า)</div><div class="igrid">`;
  for(let i=0;i<60;i++){const it=PL.store[i];h+=it?`<div class="slot" data-a="sto:${it.uid}" data-tip="sto|${it.uid}" style="border-color:${it.k==='eq'?RAR[it.rar].c:'#443c58'}">${img(itemIcon(it),32)}${it.qty>1?`<i class="q">${it.qty}</i>`:''}${it.ref?`<i class="rf">+${it.ref}</i>`:''}</div>`:'<div class="slot"></div>'}return h+'</div>'},
 opt(){return `<div>Auto-Farm: <b>${G.auto?'ON':'OFF'}</b> <button data-a="auto">สลับ (F)</button></div>
  <div class="note">ออโต้: หาเป้าหมายใกล้สุด → ใช้สกิลตามลำดับช่องสกิลบาร์ (1→0) → ตีธรรมดา → เก็บของ</div>
  <label>ใช้ HP Potion เมื่อ HP < <b id="ohp">${G.autoCfg.hp}</b>%<input type="range" min="0" max="95" value="${G.autoCfg.hp}" data-r="hp"></label>
  <label>ใช้ SP Potion เมื่อ SP < <b id="osp">${G.autoCfg.sp}</b>% (เฉพาะนักเวท)<input type="range" min="0" max="95" value="${G.autoCfg.sp}" data-r="sp"></label>
  <label>เก็บของอัตโนมัติขั้นต่ำ: <select data-r="loot">${RAR.map((r,i)=>`<option value="${i}" ${G.autoCfg.loot===i?'selected':''}>${r.n}</option>`).join('')}</select></label>
  <div style="margin-top:8px"><button data-a="mute">${G.mute?'🔇 เสียงปิด':'🔊 เสียงเปิด'}</button> <button data-a="savenow">💾 เซฟ</button> <button data-a="lab">🎨 Sprite Lab</button></div>
  <div class="note">โหมดจำลองเซิร์ฟเวอร์: ผู้เล่นอื่นเป็นบอทในเบราว์เซอร์ (ไม่มีเซิร์ฟเวอร์จริง) แต่แชทข้ามแท็บของเบราว์เซอร์เดียวกันใช้งานได้จริง</div>`},
 gm(){return `<div class="gm">
  <h4>เลเวล / EXP</h4><div><input id="gmlv" type="number" value="${PL.lv}" min="1" max="350" style="width:70px"><button data-a="gm:setlv">ตั้งเลเวล</button> <button data-a="gm:max">⭐ MAX ทั้งหมด (Lv350+สกิลตัน+สเตตัสตัน)</button></div>
  <div>EXP Rate ×<input id="gmrate" type="number" value="${G.rate}" style="width:60px"><button data-a="gm:rate">ตั้ง</button> Drop ×<input id="gmdrop" type="number" value="${G.dropX}" style="width:50px"><button data-a="gm:drop">ตั้ง</button></div>
  <div><button data-a="gm:sp">+50 Skill Pt</button><button data-a="gm:st">+500 Stat Pt</button><button data-a="gm:resetsk">รีเซ็ตสกิล</button><button data-a="gm:resetst">รีเซ็ตสเตตัส</button></div>
  <h4>เงิน / ไอเทม</h4><div><button data-a="gm:z1">+1M z</button><button data-a="gm:z2">+100M z</button><button data-a="gm:mats">+50 Stone +10 Scroll</button><button data-a="gm:pots">+Potion ทุกระดับ</button></div>
  <div><select id="gmslot">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select><select id="gmrar">${RAR.map((r,i)=>`<option value="${i}" ${i===5?'selected':''}>${r.n}</option>`).join('')}</select>iLv<input id="gmilv" type="number" value="${Math.max(1,PL.lv)}" style="width:55px">+<input id="gmref" type="number" value="0" style="width:40px"><button data-a="gm:item">สร้างไอเทม</button></div>
  <h4>โหมดทดสอบ</h4><div>${[['god','อมตะ'],['infSp','SP ไม่จำกัด'],['noCd','ไม่มีคูลดาวน์'],['refine100','ตีบวก 100%']].map(([k,n])=>`<button class="${G[k]?'on':''}" data-a="gm:t:${k}">${n}</button>`).join('')}<button data-a="gm:speed">Speed ×${G.speedX}</button></div>
  <h4>โลก</h4><div><button data-a="gm:heal">ฟื้นเต็ม</button><button data-a="gm:killall">ฆ่าทุกมอน</button><button data-a="gm:boss">เรียกบอส</button><button data-a="gm:mkt">เติมตลาด</button><button data-a="gm:lab">Sprite Lab</button></div>
  <div>${ZONES.map(z=>`<button data-a="warp:${z.id}">${z.id}</button>`).join('')} <small>วาร์ปโซน</small></div>
  <div><button data-a="gm:wipe" style="color:#ff8a8a">ลบเซฟ & รีเซ็ต</button></div></div>`},
 lab(){return `<div>ทุก sprite ในเกมสร้างจากโค้ดตอนเปิดเกม: ตัวละคร 64×64 · 4 ทิศ × (idle 4 / walk 6 / attack 6 / cast 6 / die 6 เฟรม) · VFX 8 เฟรม/สกิล</div>
  <div class="labtabs"><button data-a="labt:char">ตัวละคร</button><button data-a="labt:vfx">VFX ${SK[PL.cls].filter(s=>s.t==='act').length+''} สกิล (อาชีพปัจจุบัน)</button><button data-a="labt:mon">มอนสเตอร์</button></div><div id="labbody"></div>`}
};
let labTab='char';
function labInit(){const b=$('#labbody');if(!b)return;b.innerHTML='';
  if(labTab==='char'){for(const c of ['sword','archer','mage']){const d=document.createElement('div');d.className='labc';d.innerHTML=`<b>${CLASSES[c].name}</b> sheet ${384}×${1280}px`;const p=document.createElement('canvas');p.width=64*3;p.height=64*3;p.className='pv';d.appendChild(p);
      const row=document.createElement('div');row.className='labrow';for(let i=0;i<5;i++)row.innerHTML+=`<button data-a="labanim:${c}:${i}">${ANIMS[i][0]}</button>`;d.appendChild(row);const s=G.sheets[c].cloneNode();s.getContext('2d').drawImage(G.sheets[c],0,0);s.style.cssText='width:384px;border:1px solid #443c58;background:#2a2538;image-rendering:pixelated;max-height:260px;overflow:auto';d.appendChild(s);b.appendChild(d);LAB[c]={cv:p,anim:0}}}
  else if(labTab==='vfx'){for(const s of SK[PL.cls])if(s.t==='act'){const d=document.createElement('div');d.className='vfxc';const c=document.createElement('canvas');c.width=64;c.height=64;c.dataset.v=s.id;d.appendChild(c);d.innerHTML+=`<small>${s.name}</small>`;b.appendChild(d)}
    LABV=[...b.querySelectorAll('canvas')].map(c=>({c,sk:SKI[PL.cls+':'+c.dataset.v]}))}
  else{Object.keys(G.msheets).forEach(k=>{const c=G.msheets[k];const s=document.createElement('canvas');s.width=c.width;s.height=c.height;s.getContext('2d').drawImage(c,0,0);s.style.cssText='margin:3px;background:#2a2538;image-rendering:pixelated';b.appendChild(s)});if(!Object.keys(G.msheets).length)b.innerHTML='เข้าโซนล่ามอนก่อน'}}
const LAB={};let LABV=[];
function dollTick(dt){const cv=document.getElementById('dollc');if(!cv||!PL)return;dollAnimT+=dt;const n=ANIMS[dollAnim][1];const fps=dollAnim===0?5:9;let f=Math.floor(dollAnimT*fps);if(dollAnim===4){if(f>=n){f=n-1;if(dollAnimT>(n+6)/fps)dollAnimT=0}}else f%=n;const dir=Math.floor(dollAnimT/3.5)%1?0:0;const g=cv.getContext('2d');g.clearRect(0,0,64,64);g.drawImage(G.sheets[PL.cls],f*64,(dollAnim*4)*64,64,64,0,0,64,64)}
function labTick(){const w=WINS.lab;if(!w||!w.open)return;const t=performance.now()/1000;
  for(const c in LAB){const o=LAB[c];if(!o.cv.isConnected)continue;const g=o.cv.getContext('2d');g.clearRect(0,0,192,192);g.imageSmoothingEnabled=false;const n=ANIMS[o.anim][1];const f=Math.floor(t*8)%n;g.drawImage(G.sheets[c],f*64,(o.anim*4+0)*64,64,64,0,0,192,192)}
  if(labTab==='vfx')for(const {c,sk} of LABV){if(!c.isConnected)continue;const g=c.getContext('2d');g.clearRect(0,0,64,64);g.fillStyle='#1b1626';g.fillRect(0,0,64,64);const f=Math.floor(t*8)%VFN;g.drawImage((sk.k==='proj'&&sk.pj?skillPj(sk):skillVfx(sk)).canvas,f*64,0,64,64,0,0,64,64)}}

/* ---------- click handling ---------- */
UI.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;const [a,...r]=t.dataset.a.split(':');sfx('click');
  const rf=(...ids)=>ids.forEach(refreshWin);
  switch(a){
   case 'close':toggleWin(r[0],false);break;
   case 'stat':addStat(r[0]);rf('char');break;
   case 'unequip':unequip(r[0]);rf('char','inv','refine');break;
   case 'sk':selSk=r[0];rf('skill');break;
   case 'learn':learnSkill(r[0]);rf('skill','char');break;
   case 'learn5':for(let i=0;i<5;i++)learnSkill(r[0]);rf('skill');break;
   case 'bar':{const i=+r[0],id=r[1];const j=PL.bar.indexOf(id);if(j>=0)PL.bar[j]=null;PL.bar[i]=id;rf('skill')}break;
   case 'inv':selInv=+r[0];rf('inv');break;
   case 'itab':invTab=r[0];invPage=0;rf('inv');break;
   case 'ipg':invPage=Math.max(0,invPage+(+r[0]));rf('inv');break;
   case 'danim':dollAnim=+r[0];dollAnimT=0;document.querySelectorAll('.dab').forEach(b=>b.classList.toggle('on',b.dataset.a==='danim:'+dollAnim));break;
   case 'autosk':PL.autoSk=!PL.autoSk;if(PL.autoSk)autoSkillUp();rf('skill','char');break;
   case 'ctab':charTab=r[0];rf('char');break;
   case 'stab':shopTab=r[0];rf('shop');break;
   case 'equip':equip(+r[0]);rf('inv','char','refine');break;
   case 'goref':selRef=+r[0];toggleWin('refine',true);break;
   case 'usepot':{const it=PL.inv.find(x=>x.uid===+r[0]);if(it)usePotion(it.kind)}rf('inv');break;
   case 'sell':{const v=sellItem(+r[0]);flash('ขายได้ '+fmt(v)+'z');selInv=null;rf('inv')}break;
   case 'sellbelow':{let tot=0;for(const it of PL.inv.slice())if(it.k==='eq'&&it.rar<=+r[0])tot+=sellItem(it.uid);flash('ขายได้ '+fmt(tot)+'z');rf('inv')}break;
   case 'mkl':{const it=PL.inv.find(x=>x.uid===+r[0]);if(!it)break;selInv=it.uid;priceDialog('ราคาขาย (z) — '+itemName(it),marketFair(it))}break;
   case 'refsel':selRef=+r[0];refMsg='';rf('refine');break;
   case 'refine':{const res=refineItem(selRef,r[0]==='1');refMsg=res.err?`<span style="color:#ff8a8a">${res.err}</span>`:`<span style="color:${res.ok?'#7aff9a':'#ff6a6a'}">${res.msg}</span>`;const f=findAny(selRef);if(!f)selRef=null;
     rf('refine','inv','char');const ai=$('#anvilI');if(ai){ai.classList.remove('hit');void ai.offsetWidth;ai.classList.add(res.ok?'okf':'hit')}}break;
   case 'mkf':MK.filter=r[0];rf('market');break;
   case 'mkb':marketBuy(+r[0]);break;
   case 'mkc':marketCancel(+r[0]);break;
   case 'warp':{const id=+r[0],fee=id===0||G.god?0:PL.lv*5;if(PL.zeny<fee){flash('Zeny ไม่พอค่าวาร์ป');break}PL.zeny-=fee;loadZone(id);rf('warp')}break;
   case 'claim':claimQuest(+r[0]);rf('quest','char','inv');break;
   case 'stor':{const i=PL.inv.findIndex(x=>x.uid===+r[0]);if(i>=0&&PL.store.length<60){PL.store.push(PL.inv.splice(i,1)[0]);selInv=null}else flash('คลังเต็ม');rf('inv','store')}break;
   case 'sto':{const i=PL.store.findIndex(x=>x.uid===+r[0]);if(i>=0){if(giveItem(PL.store[i]))PL.store.splice(i,1);else flash('กระเป๋าเต็ม')}rf('inv','store')}break;
   case 'sortinv':PL.inv.sort((a,b)=>(a.k==='eq'?0:1)-(b.k==='eq'?0:1)||(b.rar||0)-(a.rar||0)||(b.ilvl||0)-(a.ilvl||0));rf('inv');break;
   case 'resetst':{const c=PL.lv*PL.lv*20;if(PL.zeny<c){flash('Zeny ไม่พอ');break}PL.zeny-=c;gmAct(['resetst']);flash('รีเซ็ตสเตตัสแล้ว')}break;
   case 'resetsk':{const c=PL.lv*PL.lv*20;if(PL.zeny<c){flash('Zeny ไม่พอ');break}PL.zeny-=c;gmAct(['resetsk']);flash('รีเซ็ตสกิลแล้ว')}break;
   case 'buy':{const R=shopRows()[+r[0]],n=+r[1],pr=R.pr;if(PL.zeny>=pr*n){const it=R.it.k==='pot'?mkPot(R.it.kind,R.it.tier,n):mkMat(R.it.id,n);if(giveItem(it)){PL.zeny-=pr*n;sfx('coin')}else flash('กระเป๋าเต็ม')}rf('shop','inv','refine')}break;
   case 'auto':toggleAuto();rf('opt');break;
   case 'mute':G.mute=!G.mute;rf('opt');break;
   case 'savenow':save();flash('เซฟแล้ว');break;
   case 'lab':toggleWin('lab',true);break;
   case 'labt':labTab=r[0];labInit();break;
   case 'labanim':LAB[r[0]].anim=+r[1];break;
   case 'gm':gmAct(r);break;
   case 'slot':manualCast(+r[0]);break;
   case 'hp':usePotion('hp');break;case 'sp':usePotion('sp');break;
   case 'menu':toggleWin(r[0]);break;
   case 'tab':CHAT.tab=r[0];document.querySelectorAll('#chattabs button').forEach(b=>b.classList.toggle('on',b.dataset.a==='tab:'+r[0]));renderChat();break;
   case 'autoBtn':toggleAuto();break;
  }});
UI.addEventListener('input',e=>{const t=e.target;if(t.dataset.r){const v=t.dataset.r==='loot'?+t.value:+t.value;G.autoCfg[t.dataset.r]=v;const o=$('#o'+t.dataset.r);if(o)o.textContent=v}if(t.id==='mkq'){MK.q=t.value;const sel=t.selectionStart;refreshWin('market');const n=$('#mkq');if(n){n.focus();n.setSelectionRange(sel,sel)}}});
function priceDialog(msg,def){const d=$('#dlg');d.style.display='flex';d.querySelector('b').textContent=msg;const inp=d.querySelector('input');inp.value=def;inp.focus();inp.select()}
function autoSkillUp(){let g=0;while(PL.skillPts>0&&g++<400){const c=SK[PL.cls].filter(skillCanLearn);if(!c.length)break;c.sort((a,b)=>skLv(a.id)/a.max-skLv(b.id)/b.max||a.rq-b.rq);learnSkill(c[0].id)}derive()}
function drawSkillLines(){const svg=$('#sklines'),tr=$('#sktree');if(!svg||!tr)return;const T=tr.getBoundingClientRect();let h='';
  for(const s of SK[PL.cls])for(const [p,pl] of s.pre){const a=$('#n_'+p),b=$('#n_'+s.id);if(!a||!b)continue;const A=a.getBoundingClientRect(),B=b.getBoundingClientRect();const ok=skLv(p)>=pl;
    h+=`<line x1="${A.left+A.width/2-T.left}" y1="${A.top+A.height/2-T.top}" x2="${B.left+B.width/2-T.left}" y2="${B.top+B.height/2-T.top}" stroke="${ok?'#ffe27a':'#4a4060'}" stroke-width="${ok?2.5:1.5}"/>`}
  svg.innerHTML=h}
$('#dlg').addEventListener('click',e=>{if(e.target.dataset.d==='ok'){const v=+$('#dlg input').value;$('#dlg').style.display='none';if(v>0&&selInv!=null)marketSell(selInv,v)}else if(e.target.dataset.d==='no')$('#dlg').style.display='none'});
function toggleAuto(){G.auto=!G.auto;if(G.auto){G.target=null;G.path=null}$('#autob').classList.toggle('on',G.auto);addChat('sys','',G.auto?'⚙ เริ่มออโต้ฟาร์ม':'⚙ หยุดออโต้ฟาร์ม','#9fe0ff')}

function gmAct(r){const k=r[0];const rf=refreshWin;
  if(k==='setlv'){setLevel(+$('#gmlv').value)}
  else if(k==='max'){setLevel(MAXLV);for(const s of SK[PL.cls]){PL.skills[s.id]=s.max}PL.skillPts=0;PL.statPts=0;PL.stats={str:STAT_CAP,agi:STAT_CAP,vit:STAT_CAP,int:STAT_CAP,dex:STAT_CAP,luk:STAT_CAP};
    PL.bar.fill(null);SK[PL.cls].filter(s=>s.t==='act').slice(0,10).forEach((s,i)=>PL.bar[i]=s.id);derive();PL.hp=PL.D.mhp;PL.sp=PL.D.msp;flash('Lv350 / สกิลตัน / สเตตัสตัน '+STAT_CAP)}
  else if(k==='rate')G.rate=+$('#gmrate').value||1;else if(k==='drop')G.dropX=+$('#gmdrop').value||1;
  else if(k==='sp')PL.skillPts+=50;else if(k==='st')PL.statPts+=500;
  else if(k==='resetsk'){let n=0;for(const id in PL.skills)n+=PL.skills[id];PL.skills={};PL.skillPts+=n;PL.bar.fill(null);derive()}
  else if(k==='resetst'){let n=0;for(const s of STAT_KEYS){for(let v=1;v<PL.stats[s];v++)n+=statCost(v);PL.stats[s]=1}PL.statPts+=n;derive()}
  else if(k==='z1')PL.zeny+=1e6;else if(k==='z2')PL.zeny+=1e8;
  else if(k==='mats'){giveItem(mkMat('stone',50));giveItem(mkMat('bless',10))}
  else if(k==='pots'){for(let i=0;i<5;i++){giveItem(mkPot('hp',i,20));giveItem(mkPot('sp',i,20))}}
  else if(k==='item'){const it=mkItem($('#gmslot').value,+$('#gmilv').value||1,+$('#gmrar').value,PL.cls);it.ref=clamp(+$('#gmref').value|0,0,MAX_REFINE);if(!giveItem(it))flash('กระเป๋าเต็ม');else flash('สร้าง '+itemName(it))}
  else if(k==='t'){const q=r[1];G[q]=!G[q];derive()}
  else if(k==='speed'){G.speedX=G.speedX>=3?1:G.speedX+1;derive()}
  else if(k==='heal'){PL.hp=PL.D.mhp;PL.sp=PL.D.msp}
  else if(k==='killall'){for(const m of G.mons)if(!m.dead){m.hitP=true;killMon(m)}}
  else if(k==='boss'&&!G.zone.safe){const m=spawnMon(G.zone.mons.length-1,[E.x+3,E.y+3])}
  else if(k==='mkt'){for(let i=0;i<20;i++)MK.list.push(botItem())}
  else if(k==='lab')toggleWin('lab',true);
  else if(k==='wipe'){try{localStorage.removeItem(keyOf(SLOT))}catch(e){}location.reload()}
  derive();['gm','char','skill','inv','market'].forEach(rf)}

/* ---------- HUD ---------- */
function hudInit(){
  const keys='1234567890';
  $('#bar').innerHTML=Array.from({length:10},(_,i)=>`<div class="bs" data-a="slot:${i}" id="bs${i}"><span class="kn">${keys[i]}</span><span class="cdm"></span></div>`).join('')+`<div class="bs pot" data-a="hp"><span class="kn">Q</span><img src="${urlOf(itemIcon(mkPot('hp',0,1)))}"><i id="qhp"></i></div><div class="bs pot" data-a="sp"><span class="kn">E</span><img src="${urlOf(itemIcon(mkPot('sp',0,1)))}"><i id="qsp"></i></div>`;
  $('#menu').innerHTML=[['shop','🛒','Shop'],['inv','🎒','Bag'],['char','🧍','Char'],['skill','✨','Skill'],['quest','📜','Quest'],['store','📦','Store'],['refine','🔨','Upgrade'],['market','💰','Market'],['warp','🌀','Map'],['opt','⚙','Option']].map(([i,ic,n])=>`<button data-a="menu:${i}"><b>${ic}</b>${n}</button>`).join('');
}
let hudT=0;
function hudUpdate(dt){hudT-=dt;if(hudT>0)return;hudT=0.12;const P=PL,D=P.D;
  $('#hp').style.height=100*P.hp/D.mhp+'%';$('#sp').style.height=100*P.sp/D.msp+'%';$('#lvb').textContent='LV '+P.lv;$('#xp').style.width=(P.lv>=MAXLV?100:100*P.exp/expNeed(P.lv))+'%';
  $('#hptx').textContent=`${fmt(P.hp)}`;$('#sptx').textContent=`${fmt(P.sp)}`;$('#xptx').textContent=P.lv>=MAXLV?'MAX':`EXP ${(100*P.exp/expNeed(P.lv)).toFixed(2)}%`;
  $('#who').textContent=`${P.name} · ${CLASSES[P.cls].name} Lv ${P.lv}`;$('#zn').textContent=G.zone.name;$('#zy').textContent=fmt(P.zeny)+' z';
  if(P.autoSk&&P.skillPts>0){autoSkillUp();refreshWin('skill')}
  $('#pts').innerHTML=(P.statPts>0?`<span data-a="menu:char">⬆ Stat ${fmt(P.statPts)}</span>`:'')+(P.skillPts>0?`<span data-a="menu:skill">⬆ Skill ${P.skillPts}</span>`:'');
  for(let i=0;i<10;i++){const el=$('#bs'+i);const id=P.bar[i];const sk=id&&SKI[P.cls+':'+id];const key=id||'';if(el.dataset.k!==key){el.dataset.k=key;el.querySelectorAll('img').forEach(x=>x.remove());if(sk)el.insertAdjacentHTML('afterbegin',img(skillIcon(P.cls,sk),44));el.dataset.tip=sk?'sk|'+id:''}
    const cd=sk?(P.cd[id]||0):0;const tot=sk?skCd(sk):1;el.querySelector('.cdm').style.height=sk&&cd>0?Math.min(100,cd/Math.max(0.3,tot)*100)+'%':'0';el.classList.toggle('nosp',!!sk&&!G.infSp&&P.sp<skSp(sk,skLv(id)))}
  const cnt=k=>P.inv.filter(x=>x.k==='pot'&&x.kind===k).reduce((a,b)=>a+b.qty,0);$('#qhp').textContent=cnt('hp');$('#qsp').textContent=cnt('sp');
  $('#buffs').innerHTML=P.buffs.map(b=>`<span>${esc(b.name||b.id)} ${Math.ceil(b.t)}s</span>`).join('');
{const z=G.zone.id;let t='';if(z>0){const q=questCur(z);if(q.i<G.zone.mons.length){const f=questInfo(z,q.i);t=q.claim?'📜 ภารกิจสำเร็จ! กด J รับรางวัล':`📜 ล่า ${f.name} ${q.p}/${f.need}`}else t='📜 ภารกิจโซนนี้ครบแล้ว'}$('#qtrack').textContent=t}
  $('#autob').textContent=G.auto?'AUTO ON (F)':'AUTO OFF (F)';
  drawMini();
  ['char','inv','market','refine','shop'].forEach(i=>{if(WINS[i]&&WINS[i].open&&(i==='char'||i==='shop')&&!WINS[i].el.matches(':hover'))refreshWin(i)});
}
const mini=$('#mini'),mg=mini.getContext('2d');let miniBg=null,miniZone=-1;
function drawMini(){if(!G.map)return;if(miniZone!==G.zone.id){miniZone=G.zone.id;miniBg=mkc(MAPN*2,MAPN*2);const g=miniBg.getContext('2d');for(let y=0;y<MAPN;y++)for(let x=0;x<MAPN;x++){const t=G.map.g[y*MAPN+x];g.fillStyle=t===2?G.zone.pal.liq:t===3?'#111':t===1?G.zone.pal.p:G.zone.pal.g[0];g.fillRect(x*2,y*2,2,2)}}
  mg.fillStyle='#000';mg.fillRect(0,0,144,144);const ox=E.x*2-72,oy=E.y*2-72;mg.drawImage(miniBg,-ox,-oy);
  const dot=(x,y,c,s)=>{mg.fillStyle=c;mg.fillRect(x*2-ox-s/2,y*2-oy-s/2,s,s)};for(const m of G.mons)if(!m.dead)dot(m.x,m.y,m.boss?'#ffa000':'#ff4a4a',m.boss?5:3);for(const b of G.bots)dot(b.x,b.y,'#6ac8ff',3);for(const n of G.npcs)dot(n.x,n.y,'#7aff9a',4);dot(E.x,E.y,'#fff',5)}

/* ---------- input ---------- */
const stage=$('#stage');
function resize(){const s=innerHeight/540;VW=Math.max(480,Math.ceil(innerWidth/s));VH=540;cv.width=VW;cv.height=VH;cx.imageSmoothingEnabled=false;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';cv.style.left='0px';cv.style.top='0px'}
addEventListener('resize',resize);
function mouseWorld(e){const r=cv.getBoundingClientRect();const sx=(e.clientX-r.left)/r.width*VW,sy=(e.clientY-r.top)/r.height*VH;const [wx,wy]=unproj(sx,sy);G.mouse={sx,sy,wx,wy}}
cv.addEventListener('mousemove',mouseWorld);
cv.addEventListener('mousedown',e=>{if(!G.started||E.dead)return;mouseWorld(e);const {sx,sy,wx,wy}=G.mouse;
  // npc
  for(const n of G.npcs){const [px,py]=proj(n.x,n.y);if(Math.abs(sx-px)<22&&sy>py-64&&sy<py+8){const d=Math.hypot(n.x-E.x,n.y-E.y);if(d<4){toggleWin(n.act,true)}else{G.path=findPath(E.x,E.y,n.x,n.y+1)}return}}
  // monster
  let best=null,bd=26;for(const m of G.mons){if(m.dead)continue;const [px,py]=proj(m.x,m.y);const d=Math.hypot(sx-px,sy-(py-22*m.sc));if(d<bd*Math.max(1,m.sc*0.8)){bd=d;best=m}}
  if(best){G.target=best;G.auto=false;$('#autob').classList.remove('on');G.path=null;return}
  G.target=null;G.queued=null;G.auto=false;$('#autob').classList.remove('on');
  G.path=findPath(E.x,E.y,wx,wy)});
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA'){if(e.key==='Enter'&&e.target.id==='chatin'){sendChat(e.target.value);e.target.value='';e.target.blur()}if(e.key==='Escape')e.target.blur();return}
  if(!G.started)return;const k=e.key.toLowerCase();
  if(e.key==='Enter'){$('#chatin').focus();e.preventDefault();return}
  if(e.key==='Escape'){for(const id in WINS)toggleWin(id,false);return}
  if(/^[0-9]$/.test(k)){manualCast((+k+9)%10);return}
  const mp={j:'quest',t:'store',c:'char',k:'skill',i:'inv',r:'refine',m:'market',w:'warp',b:'shop',o:'opt'};
  if(k==='f'){toggleAuto();return}if(k==='q'){usePotion('hp');return}if(k==='e'){usePotion('sp');return}
  if(k===' '){e.preventDefault();if(!G.zone.safe){const m=nearestMon(E.x,E.y,14);if(m){G.target=m;G.auto=false}}return}
  if(mp[k]){toggleWin(mp[k]);return}G.keys[k]=true});
addEventListener('keyup',e=>{G.keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>G.keys={});

/* ---------- save / load ---------- */
function save(){if(!PL)return;try{const o=Object.assign({},PL);delete o.D;localStorage.setItem(keyOf(SLOT),JSON.stringify({PL:o,rate:G.rate,mk:MK.list.filter(l=>l.mine)}))}catch(e){}}
function loadSave(n){try{const s=localStorage.getItem(keyOf(n||SLOT));if(!s)return null;return JSON.parse(s)}catch(e){return null}}

/* ---------- title / boot ---------- */
let selCls='sword';
function buildSheets(){for(const c of ['sword','archer','mage','npc_smith','npc_shop','npc_warp'])if(!G.sheets[c])G.sheets[c]=buildCharSheet(c)}
function titleInit(){buildSheets();
  let sv=null;const cards=$('#cards');
  try{localStorage.setItem('eldia_t','1');localStorage.removeItem('eldia_t')}catch(e){$('#lsnote').textContent='⚠ เบราว์เซอร์นี้ไม่อนุญาตให้เซฟ — ความคืบหน้าจะหายเมื่อปิดหน้า'}
  const slotsEl=$('#slots');
  function pick(n){SLOT=n;sv=loadSave(n);slotsEl.innerHTML=[1,2,3].map(i=>{const x=loadSave(i);return `<button data-s="${i}" class="${i===n?'on':''}">ช่อง ${i}: ${x?esc(x.PL.name)+' '+CLASSES[x.PL.cls].name+' Lv'+x.PL.lv:'ว่าง'}</button>`}).join('');
    $('#cont').style.display=sv?'inline-block':'none';if(sv)$('#cont').textContent=`▶ เล่นต่อช่อง ${n}`;$('#start').textContent=sv?'▶ เริ่มใหม่ (ทับเซฟช่องนี้)':'▶ เริ่มเกมใหม่'}
  slotsEl.onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.s)};pick(1);
  cards.innerHTML=['sword','archer','mage'].map(c=>`<div class="card ${c===selCls?'sel':''}" data-c="${c}"><canvas width="128" height="128" id="pv_${c}"></canvas><b>${CLASSES[c].name}</b><small>${CLASSES[c].en}</small><p>${CLASSES[c].desc}</p></div>`).join('');
  cards.onclick=e=>{const c=e.target.closest('.card');if(c){selCls=c.dataset.c;cards.querySelectorAll('.card').forEach(x=>x.classList.toggle('sel',x===c))}};
  $('#start').onclick=()=>startGame(null);$('#cont').onclick=()=>startGame(sv);
  (function anim(){if(G.started)return;const t=performance.now()/1000;for(const c of ['sword','archer','mage']){const cvp=$('#pv_'+c);if(!cvp)continue;const g=cvp.getContext('2d');g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;const an=c===selCls?2:0;const n=ANIMS[an][1];g.drawImage(G.sheets[c],(Math.floor(t*(an?7:5))%n)*64,(an*4)*64,64,64,0,0,128,128)}requestAnimationFrame(anim)})()}
function startGame(sv){
  if(sv){PL=sv.PL;G.rate=sv.rate||5;UID=1e6;PL.buffs=[];PL.cd={};PL.store=PL.store||[];PL.q=PL.q||{};if(PL.bar.length!==10)PL.bar=new Array(10).fill(null)}
  else{const nm=($('#pname').value||'Hero').trim().slice(0,14)||'Hero';PL=newPlayer(nm,selCls);setLevel(1);PL.statPts=START_PTS;PL.hp=1;
    // starter: learn nothing; give 1 skill point so tutorial can learn first skill
    PL.skillPts=1;PL.store=[];PL.q={}}
  E={kind:'player',x:0,y:0,dir:0,t:0,act:null,dead:false,dt:0};derive();if(!sv){PL.hp=PL.D.mhp;PL.sp=PL.D.msp}
  marketInit();if(sv&&sv.mk)MK.list.push(...sv.mk);
  $('#title').style.display='none';$('#game').style.display='block';resize();hudInit();loadZone(sv?(PL.zone||0):0);G.started=true;
  addChat('sys','','ยินดีต้อนรับสู่ Rune of Eldia — คลิกพื้น=เดิน · คลิกมอน=โจมตี · 1-0 สกิล · F ออโต้ · Enter แชท · พิมพ์ /gmsf เปิดเมนู GM','#9fe0ff');
  if(!sv)addChat('sys','','เคล็ดลับ: กด K เรียนรู้สกิลแรก แล้ววาร์ป (W) ไปทุ่งหญ้า แล้วกด F เพื่อออโต้ฟาร์ม','#ffe27a');
  setInterval(save,10000);addEventListener('beforeunload',save);lastT=performance.now();requestAnimationFrame(loop)}
let lastT=0,fps=0;
function loop(now){const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(dt>0){update(dt);botChatTick(dt);marketTick(dt);hudUpdate(dt);dollTick(dt);labTick()}render();requestAnimationFrame(loop)}
/* test hook */
window.__G=()=>({G,PL,E});
titleInit();
