'use strict';
/* ===================== CORE DATA ===================== */
const MAXLV=350;
const STAT_KEYS=['str','agi','vit','int','dex','luk'];
const STAT_NAMES={str:'STR',agi:'AGI',vit:'VIT',int:'INT',dex:'DEX',luk:'LUK'};
const statCost=n=>Math.floor((n-1)/10)+2;          // RO formula: cost to raise stat from n -> n+1
const ptsAtLevelUp=L=>Math.floor(L/5)+3;           // RO formula: points gained when L -> L+1
const START_PTS=48;
let TOTAL_PTS=START_PTS;for(let L=1;L<MAXLV;L++)TOTAL_PTS+=ptsAtLevelUp(L);
const costTo=X=>{let c=0;for(let n=1;n<X;n++)c+=statCost(n);return c};
let STAT_CAP=1;while(6*costTo(STAT_CAP+1)<=TOTAL_PTS)STAT_CAP++;   // = 196 (uses all 13,170 pts exactly)
const TOTAL_SP=MAXLV-1;                            // 1 skill point per level (Lv2..350) = 349
const mexpOf=L=>Math.round(4+0.9*Math.pow(L,1.5));
const expNeed=L=>Math.round((8+L/4)*mexpOf(L));
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

const CLASSES={
  sword:{name:'นักดาบ',en:'Swordsman',hp:1.3,sp:0.7,rng:1.9,delay:0.8,mag:false,wpn:'sword',desc:'ใกล้ตัว แข็งแกร่ง STR/VIT สกิลฟันกวาดและบัฟตัวเอง',main:'str'},
  archer:{name:'นักธนู',en:'Archer',hp:1.0,sp:0.9,rng:9.5,delay:0.85,mag:false,wpn:'bow',desc:'ยิงไกล DEX/AGI คริติคอลสูง ฝนลูกธนูและกับดัก',main:'dex'},
  mage:{name:'นักเวท',en:'Mage',hp:0.8,sp:1.5,rng:8.5,delay:1.0,mag:true,wpn:'staff',desc:'เวทไกล INT ระเบิดวงกว้าง แช่แข็ง/ฟ้าผ่า/อุกกาบาต',main:'int'}
};

/* ===================== SKILLS (32 per class, node tree) ===================== */
const SK={sword:[],archer:[],mage:[]};
const SKI={};
function A(cl,id,name,desc,o){const s=Object.assign({id,name,desc,t:'act',cl,pre:[],cd:1,sp:5,spl:0.5,pct:100,ppl:8,hits:1,rng:2,rad:0,arc:120,k:'melee',mag:CLASSES[cl].mag},o);SK[cl].push(s);SKI[cl+':'+id]=s;return s}
function PS(cl,id,name,desc,bf,o){const s=Object.assign({id,name,desc,t:'pas',cl,pre:[],bf},o);SK[cl].push(s);SKI[cl+':'+id]=s;return s}
const fx=(k,a,b,c)=>[k,a,b,c];

/* ---- SWORDSMAN ---- */
(function(){const c='sword';
A(c,'slash','Power Slash','ฟันกวาดครึ่งวงกลมหน้าตัว',{max:10,rq:1,k:'melee',rng:1.9,arc:140,cd:0.8,sp:3,pct:150,ppl:13,fx:fx('slash','#ffffff','#9fd0ff','#3b7bff')});
PS(c,'ironbody','Iron Body','DEF +2.5% ต่อเลเวล',{defP:2.5},{max:10,rq:1});
PS(c,'swmastery','Sword Mastery','ATK +2.5% ต่อเลเวล',{atkP:2.5},{max:10,rq:1});
A(c,'bash','Bash','ฟาดหนัก มีโอกาสสตัน',{max:10,rq:10,pre:[['slash',3]],k:'melee',rng:1.9,arc:100,cd:3,sp:8,pct:260,ppl:20,eff:'stun',effd:0.6,fx:fx('slam','#fff3a0','#ffb030','#ff6a00')});
A(c,'warcry','War Cry','บัฟ ATK และความเร็วเดิน 20 วิ',{max:10,rq:15,pre:[['swmastery',3]],k:'buff',cd:30,sp:15,dur:20,bf:{atkP:4,ms:1},fx:fx('chevrons','#fff4b0','#ffc94a','#ff8a00')});
A(c,'dash','Dash Strike','พุ่งเข้าหาเป้าหมาย 6 ช่อง แล้วแทง',{max:10,rq:20,pre:[['slash',5]],k:'dash',rng:6,rad:1.8,cd:6,sp:10,pct:230,ppl:16,fx:fx('thrust','#ffffff','#9ff0ff','#40a0ff')});
PS(c,'hprec','Vitality Recovery','ฟื้น HP ต่อวินาที +0.12%/เลเวล',{regen:0.12},{max:10,rq:20,pre:[['ironbody',3]]});
A(c,'cleave','Cleave','ฟันกวาดกว้าง 220 องศา',{max:10,rq:30,pre:[['bash',5]],k:'melee',rng:2.8,arc:220,cd:3.5,sp:12,pct:210,ppl:15,fx:fx('slash','#ffffff','#ffd27a','#ff8a00')});
PS(c,'parry','Parry','โอกาสป้องกัน +1.6%/เลเวล',{block:1.6},{max:10,rq:35,pre:[['ironbody',6]]});
A(c,'whirl','Whirlwind','หมุนตัวฟันรอบตัว 2 ครั้ง',{max:10,rq:45,pre:[['cleave',5]],k:'self',rad:2.8,cd:6,sp:20,pct:190,ppl:14,hits:2,fx:fx('tornado','#ffffff','#bfe9ff','#5ab0ff')});
A(c,'magnum','Magnum Break','ระเบิดไฟรอบตัว ติดเผาไหม้ + ผลักกระเด็น',{max:12,rq:50,pre:[['bash',8]],k:'self',rad:3.2,cd:9,sp:26,pct:320,ppl:23,eff:'burn',kb:1.6,fx:fx('fireburst','#fffbc0','#ff9a2a','#e03000')});
A(c,'gstance','Guard Stance','บัฟ DEF + ลดดาเมจ 25 วิ',{max:10,rq:55,pre:[['parry',5]],k:'buff',cd:40,sp:25,dur:25,bf:{defP:6,dmgRed:1},fx:fx('shield','#e0f0ff','#6aa8ff','#2a58d0')});
A(c,'rend','Rending Strike','ฟันให้ศัตรูเลือดไหล (DoT)',{max:10,rq:60,pre:[['dash',5]],k:'melee',rng:1.9,arc:120,cd:5,sp:14,pct:230,ppl:16,eff:'bleed',effd:5,fx:fx('cross','#ffd0d0','#ff4a5a','#a00020')});
A(c,'berserk','Berserk Rage','บัฟ ATK/ASPD แต่ DEF ลด',{max:10,rq:70,pre:[['warcry',8]],k:'buff',cd:45,sp:30,dur:25,bf:{atkP:7,aspd:3,defP:-1.5},fx:fx('chevrons','#ffd0d0','#ff4a3a','#a00000')});
A(c,'stomp','Ground Stomp','กระทืบพื้น สตันรอบตัว',{max:10,rq:65,pre:[['whirl',3]],k:'self',rad:3.5,cd:14,sp:20,pct:120,ppl:9,eff:'stun',effd:1.2,fx:fx('slam','#ffffff','#e8d0a0','#a07030')});
A(c,'quake','Ground Smash','ทุบพื้นเป็นวงในระยะ 5 ช่อง',{max:10,rq:80,pre:[['whirl',6]],k:'aoe',rng:5,rad:3.5,cd:10,sp:34,pct:360,ppl:26,eff:'stun',effd:0.8,fx:fx('slam','#f0e0b0','#b08040','#604020')});
A(c,'phantom','Phantom Blades','ปล่อยคลื่นดาบ 3 ทิศ ทะลุเป้าหมาย',{max:10,rq:90,pre:[['rend',6]],k:'proj',cnt:3,spread:0.32,rng:8,spd:11,cd:7,sp:24,pct:170,ppl:12,pierce:true,pj:fx('blade','#ffffff','#b8a0ff','#6a3aff'),fx:fx('impact','#ffffff','#b8a0ff','#6a3aff')});
PS(c,'lifedrain','Life Drain','ดูดเลือด +0.5%/เลเวล',{lifesteal:0.5},{max:10,rq:90,pre:[['berserk',5]]});
PS(c,'fortitude','Fortitude','Max HP +3%/เลเวล',{hpP:3},{max:10,rq:100,pre:[['gstance',6]]});
A(c,'leap','Leap Slam','กระโดดฟาดระเบิด 8 ช่อง',{max:12,rq:110,pre:[['dash',8],['magnum',6]],k:'dash',rng:8,rad:3.2,cd:12,sp:42,pct:440,ppl:32,fx:fx('slam','#ffffff','#ffcf70','#ff7a00')});
A(c,'flameblade','Flame Blade','ดาบเพลิง: ทุกครั้งที่โจมตีมีดาเมจไฟเพิ่ม และ 40% ติดเผาไหม้',{max:10,rq:120,pre:[['magnum',8]],k:'buff',cd:45,sp:40,dur:30,bf:{atkP:5,skillP:3,fire:1.5},fx:fx('aura','#fff0b0','#ff9a2a','#e03000')});
A(c,'shockwave','Shockwave','คลื่นกระแทกพุ่งไกล 10 ช่อง',{max:10,rq:130,pre:[['quake',6]],k:'proj',cnt:1,rng:10,spd:13,cd:9,sp:38,pct:420,ppl:30,pierce:true,big:1.6,pj:fx('blade','#fff6d0','#ffb040','#ff6a00'),fx:fx('impact','#fff6d0','#ffb040','#ff6a00')});
PS(c,'undying','Undying Will','ลดดาเมจที่ได้รับ 1.2%/เลเวล',{dmgRed:1.2},{max:10,rq:140,pre:[['fortitude',7]]});
PS(c,'blademastery','Blade Mastery','Crit +0.8% / Crit DMG +2%',{crit:0.8,critD:2},{max:10,rq:150,pre:[['swmastery',6]]});
A(c,'swordaura','Sword Aura','ออร่าดาบยักษ์พุ่งไกล 9 ช่อง',{max:14,rq:160,pre:[['phantom',8]],k:'proj',cnt:1,rng:9,spd:12,cd:12,sp:58,pct:650,ppl:44,pierce:true,big:2.1,pj:fx('blade','#ffffff','#ffe27a','#ff9a00'),fx:fx('crescent','#ffffff','#ffe27a','#ff9a00')});
A(c,'bladestorm','Blade Storm','พายุดาบรอบตัว 3 วินาที',{max:14,rq:180,pre:[['whirl',10]],k:'self',rad:3.6,dur:3,tick:0.35,cd:20,sp:72,pct:150,ppl:11,fx:fx('tornado','#ffffff','#9fe0ff','#2a80ff')});
A(c,'titan','Titan Strike','ฟาดเดี่ยวสุดแรง',{max:14,rq:200,pre:[['leap',8]],k:'melee',rng:2.6,arc:90,cd:15,sp:85,pct:1300,ppl:85,shake:1,fx:fx('cross','#ffffff','#ff9a4a','#c01000')});
A(c,'bloodlust','Bloodlust','บัฟดูดเลือด + ATK',{max:10,rq:210,pre:[['lifedrain',6]],k:'buff',cd:60,sp:50,dur:30,bf:{atkP:4,lifesteal:0.8,aspd:2},fx:fx('chevrons','#ffc0c0','#e02040','#700018')});
A(c,'dragon','Dragon Slash','ลำแสงมังกรฟันยาว 11 ช่อง',{max:14,rq:250,pre:[['swordaura',8]],k:'line',rng:11,width:2,cd:30,sp:150,pct:1600,ppl:110,shake:1,fx:fx('beam','#ffffff','#ffcf4a','#ff3a00')});
A(c,'judgement','Judgement Blades','ฝนดาบสวรรค์ตกลงบนพื้นที่',{max:14,rq:280,pre:[['titan',8]],k:'rain',rng:7,rad:4,dur:4,tick:0.25,cd:40,sp:210,pct:380,ppl:27,fx:fx('pillar','#ffffff','#ffe27a','#ff9a00')});
A(c,'divine','Divine Armor','เกราะศักดิ์สิทธิ์ อมตะ 3 วิ แล้วลดดาเมจมหาศาลต่อจนครบ 12 วิ',{max:10,rq:300,pre:[['undying',7]],k:'buff',cd:90,sp:160,dur:12,invD:3,bf:{defP:20,dmgRed:2.5},fx:fx('shield','#ffffff','#fff0a0','#e8c040')});
A(c,'worldbreak','Worldbreaker','ทำลายพื้นที่ใหญ่ สตัน 1.5 วิ',{max:15,rq:320,pre:[['dragon',8],['judgement',8]],k:'aoe',rng:8,rad:6.5,cd:60,sp:330,pct:3200,ppl:215,eff:'stun',effd:1.5,shake:2,fx:fx('fireburst','#ffffff','#ff9a4a','#a01000')});
})();

/* ---- ARCHER ---- */
(function(){const c='archer';
A(c,'arrow','Power Shot','ยิงลูกธนูแรงสูง',{max:10,rq:1,k:'proj',cnt:1,rng:10,spd:17,cd:0.9,sp:3,pct:160,ppl:12,pj:fx('arrow','#ffffff','#e8d29a','#8a5a2b'),fx:fx('impact','#ffffff','#ffe9a0','#c08030')});
PS(c,'eagleeye','Eagle Eye','HIT +2.5 / Crit +0.3%',{hit:2.5,crit:0.3},{max:10,rq:1});
PS(c,'bowmastery','Bow Mastery','ATK +2.5%/เลเวล',{atkP:2.5},{max:10,rq:1});
A(c,'doubleshot','Double Shot','ยิง 2 ดอกพร้อมกัน',{max:10,rq:10,pre:[['arrow',3]],k:'proj',cnt:2,spread:0.12,rng:10,spd:17,cd:2.2,sp:8,pct:120,ppl:9,pj:fx('arrow','#ffffff','#e8d29a','#8a5a2b'),fx:fx('impact','#ffffff','#ffe9a0','#c08030')});
A(c,'swiftstep','Swift Step','บัฟความเร็วเดิน/โจมตี',{max:10,rq:15,pre:[['bowmastery',3]],k:'buff',cd:25,sp:12,dur:20,bf:{ms:3,aspd:2},fx:fx('chevrons','#e0ffe0','#6aff8a','#20a040')});
A(c,'backstep','Back Step','ดีดตัวถอยหลังพร้อมยิงสวน',{max:10,rq:20,pre:[['arrow',5]],k:'dash',back:true,rng:5,rad:0,cd:6,sp:10,pct:150,ppl:10,shotAfter:true,fx:fx('shadow','#ffffff','#bfe0ff','#5a90ff')});
PS(c,'evasion','Evasion','FLEE +3/เลเวล',{flee:3},{max:10,rq:20,pre:[['eagleeye',3]]});
A(c,'piercing','Piercing Arrow','ลูกธนูเจาะทะลุ 11 ช่อง',{max:10,rq:30,pre:[['doubleshot',5]],k:'proj',cnt:1,rng:11,spd:20,cd:4,sp:14,pct:230,ppl:16,pierce:true,pj:fx('arrowlong','#ffffff','#a0e8ff','#3a90e0'),fx:fx('impact','#ffffff','#a0e8ff','#3a90e0')});
PS(c,'focus','Focus','Crit +0.9% / Crit DMG +1.5%',{crit:0.9,critD:1.5},{max:10,rq:35,pre:[['evasion',5]]});
A(c,'arrowrain','Arrow Rain','ฝนธนูตกใส่พื้นที่ 3 วิ',{max:10,rq:45,pre:[['piercing',5]],k:'rain',rng:9,rad:3.5,dur:3,tick:0.15,cd:10,sp:28,pct:90,ppl:6.5,fx:fx('drop','#ffffff','#e8d29a','#8a5a2b')});
A(c,'firearrow','Fire Arrow','ธนูเพลิง ระเบิด + เผาไหม้',{max:10,rq:50,pre:[['doubleshot',8]],k:'proj',cnt:1,rng:10,spd:16,cd:5,sp:18,pct:270,ppl:20,eff:'burn',effd:4,expl:1.6,pj:fx('arrowfire','#fff0a0','#ff8a2a','#e03000'),fx:fx('fireburst','#fffbc0','#ff9a2a','#e03000')});
A(c,'venom','Venom Shot','ธนูพิษ ติดพิษต่อเนื่อง',{max:10,rq:60,pre:[['piercing',6]],k:'proj',cnt:1,rng:10,spd:16,cd:5,sp:16,pct:230,ppl:16,eff:'poison',effd:6,pj:fx('arrow','#e0ffa0','#7ad03a','#3a7a10'),fx:fx('bubbles','#e0ffa0','#7ad03a','#3a7a10')});
A(c,'icearrow','Ice Arrow','ธนูน้ำแข็ง ชะลอเป้าหมาย',{max:10,rq:60,pre:[['firearrow',5]],k:'proj',cnt:1,rng:10,spd:16,cd:5,sp:18,pct:250,ppl:18,eff:'slow',effd:3,expl:1.4,pj:fx('arrowice','#ffffff','#a0e8ff','#3a90e0'),fx:fx('burst','#ffffff','#a0e8ff','#3a90e0')});
A(c,'huntermark','Hunter Mark','บัฟ ATK + HIT 25 วิ',{max:10,rq:70,pre:[['swiftstep',8]],k:'buff',cd:40,sp:28,dur:25,bf:{atkP:5,hit:5},fx:fx('rune','#fff0c0','#ffd24a','#c08000')});
A(c,'multishot','Multi Shot','ยิงกระจาย 5 ดอก',{max:10,rq:80,pre:[['arrowrain',5]],k:'proj',cnt:5,spread:0.22,rng:10,spd:17,cd:8,sp:30,pct:140,ppl:10,pj:fx('arrow','#ffffff','#e8d29a','#8a5a2b'),fx:fx('impact','#ffffff','#ffe9a0','#c08030')});
A(c,'rolling','Rolling Dodge','ม้วนตัว 6 ช่อง อมตะ 0.6 วิ และ FLEE พุ่ง 3 วิ',{max:10,rq:90,pre:[['backstep',8]],k:'dash',rng:6,rad:0,cd:8,sp:12,bf:{flee:20},bfd:3,nodmg:true,fx:fx('shadow','#ffffff','#c0e0ff','#6090ff')});
A(c,'snipe','Snipe','ยิงซุ่มสไนเปอร์ ไกล 13 ช่อง',{max:10,rq:90,pre:[['piercing',8]],k:'proj',cnt:1,rng:13,spd:26,cd:12,sp:50,pct:750,ppl:52,pierce:true,forceCrit:true,pj:fx('arrowlong','#ffffff','#ff8a8a','#c00000'),fx:fx('impact','#ffffff','#ff8a8a','#c00000')});
A(c,'chainarrow','Lightning Arrow','ธนูสายฟ้า กระโดดข้าม 4 เป้า',{max:10,rq:100,pre:[['icearrow',6]],k:'chain',bounces:4,rng:10,crng:5,cd:9,sp:36,pct:330,ppl:24,fx:fx('zap','#ffffff','#fff08a','#3aa0ff')});
PS(c,'windwalk','Wind Walker','ความเร็วเดิน +2.5%/เลเวล',{ms:2.5},{max:10,rq:100,pre:[['focus',6],['swiftstep',5]]});
A(c,'falcon','Falcon Strike','เหยี่ยวพุ่งโจมตี 4 เป้าหมายติดตาม',{max:10,rq:110,pre:[['firearrow',8]],k:'proj',cnt:4,spread:0.9,homing:true,rng:11,spd:12,cd:12,sp:42,pct:200,ppl:14,pj:fx('blade','#ffffff','#ffe6a0','#c08030'),fx:fx('wings','#ffffff','#ffe6a0','#c08030')});
A(c,'explosive','Explosive Arrow','ธนูระเบิดพื้นที่กว้าง',{max:10,rq:120,pre:[['firearrow',8],['multishot',4]],k:'proj',cnt:1,rng:10,spd:15,cd:11,sp:48,pct:480,ppl:35,expl:3,pj:fx('arrowfire','#fff0a0','#ff6a2a','#c01000'),fx:fx('fireburst','#ffffff','#ff9a2a','#c01000')});
A(c,'trap','Spike Trap','กับดักหนามสตัน 1.5 วิ',{max:10,rq:130,pre:[['rolling',5]],k:'aoe',rng:7,rad:2.4,cd:14,sp:30,pct:300,ppl:22,eff:'stun',effd:1.5,fx:fx('spikes','#ffffff','#c0c0d0','#6a6a80')});
PS(c,'deadeye','Dead Eye','Crit DMG +3% / Crit +0.5%',{critD:3,crit:0.5},{max:10,rq:140,pre:[['focus',7]]});
A(c,'stormbow','Storm of Arrows','พายุธนู 7 ดอกกว้าง',{max:14,rq:160,pre:[['multishot',8]],k:'proj',cnt:7,spread:0.5,rng:10,spd:18,cd:14,sp:60,pct:160,ppl:11,pj:fx('arrowbolt','#ffffff','#a0ffd0','#20a060'),fx:fx('impact','#ffffff','#a0ffd0','#20a060')});
A(c,'phoenix','Phoenix Arrow','ธนูหงส์เพลิงทะลุ ระเบิดปลายทาง',{max:14,rq:180,pre:[['explosive',8]],k:'proj',cnt:1,rng:11,spd:14,cd:16,sp:70,pct:700,ppl:48,pierce:true,expl:2.4,big:1.8,pj:fx('blade','#fff6c0','#ff9a2a','#e03000'),fx:fx('wings','#ffffff','#ff9a2a','#c01000')});
A(c,'frostbarrage','Frozen Barrage','ฝนน้ำแข็ง ชะลอ',{max:14,rq:200,pre:[['icearrow',8],['arrowrain',8]],k:'rain',rng:9,rad:4,dur:4,tick:0.2,cd:22,sp:90,pct:150,ppl:10,eff:'slow',effd:2,fx:fx('drop','#ffffff','#a0e8ff','#3a90e0')});
A(c,'shadowpierce','Shadow Piercer','ลำแสงเงาสไนเปอร์ 13 ช่อง',{max:14,rq:210,pre:[['snipe',8]],k:'line',rng:13,width:1.2,cd:18,sp:95,pct:1100,ppl:75,fx:fx('beam','#ffffff','#c090ff','#5a1ab0')});
A(c,'hawkeye','Hawk Eye','บัฟ ASPD/Crit/ATK 20 วิ',{max:10,rq:230,pre:[['huntermark',6]],k:'buff',cd:60,sp:60,dur:20,bf:{aspd:5,crit:3,atkP:5},fx:fx('rune','#ffffff','#ffe27a','#c08000')});
A(c,'skyfall','Skyfall Volley','ฝนธนูมหึมา 5 วิ',{max:14,rq:260,pre:[['stormbow',8]],k:'rain',rng:9,rad:6,dur:5,tick:0.1,cd:40,sp:220,pct:260,ppl:18,fx:fx('drop','#ffffff','#fff0a0','#ff9a00')});
A(c,'judgearrow','Judgement Arrow','ลูกธนูพิพากษา ระเบิดมหึมา',{max:14,rq:290,pre:[['shadowpierce',8],['phoenix',8]],k:'proj',cnt:1,rng:14,spd:18,cd:30,sp:160,pct:2000,ppl:140,pierce:true,expl:3.2,big:2.2,shake:1,pj:fx('arrow','#ffffff','#ffd0ff','#a020c0'),fx:fx('starflare','#ffffff','#ffa0ff','#8010a0')});
A(c,'phantomarcher','Phantom Archer','ร่างเงา ATK/ASPD พุ่ง 15 วิ',{max:10,rq:310,pre:[['hawkeye',6]],k:'buff',cd:90,sp:180,dur:15,bf:{atkP:25,aspd:15,ms:10},fx:fx('shadow','#e0d0ff','#a070ff','#4020a0')});
A(c,'apocalypse','Apocalypse Arrow','ลำแสงธนูล้างโลก 15 ช่อง',{max:15,rq:330,pre:[['judgearrow',8],['skyfall',8]],k:'line',rng:15,width:3,cd:70,sp:360,pct:3600,ppl:240,shake:2,fx:fx('starflare','#ffffff','#ff9aa0','#e00040')});
})();

/* ---- MAGE ---- */
(function(){const c='mage';
A(c,'firebolt','Fire Bolt','ลูกไฟพุ่งใส่เป้าหมาย',{max:10,rq:1,k:'proj',cnt:1,rng:9,spd:13,cd:0.8,sp:5,pct:170,ppl:13,expl:1,pj:fx('orb','#fff6c0','#ff9a2a','#e03000'),fx:fx('fireburst','#fffbc0','#ff9a2a','#e03000')});
PS(c,'manaflow','Mana Flow','ฟื้น SP +0.2%/วินาที ต่อเลเวล',{spRegen:0.2},{max:10,rq:1});
PS(c,'arcane','Arcane Mastery','MATK +2.5%/เลเวล',{matkP:2.5},{max:10,rq:1});
A(c,'frostbolt','Frost Bolt','ลูกน้ำแข็ง ชะลอเป้าหมาย',{max:10,rq:10,pre:[['firebolt',3]],k:'proj',cnt:1,rng:9,spd:13,cd:1.5,sp:7,pct:160,ppl:12,eff:'slow',effd:3,pj:fx('shard','#ffffff','#a0e8ff','#3a90e0'),fx:fx('impact','#ffffff','#a0e8ff','#3a90e0')});
A(c,'thunder','Thunder Bolt','ฟ้าผ่าลงเป้าหมายทันที',{max:10,rq:10,pre:[['firebolt',3]],k:'strike',rng:9,cd:2,sp:9,pct:190,ppl:14,fx:fx('strike','#ffffff','#fff08a','#3aa0ff')});
A(c,'manashield','Mana Shield','เกราะเวท ลดดาเมจ 20 วิ',{max:10,rq:15,pre:[['manaflow',3]],k:'buff',cd:30,sp:20,dur:20,bf:{dmgRed:4},fx:fx('shield','#e0f0ff','#7ab0ff','#2a58d0')});
A(c,'blink','Blink','เทเลพอร์ตสั้นๆ 6 ช่อง',{max:10,rq:20,pre:[['arcane',3]],k:'dash',tele:true,rng:6,rad:0,cd:7,sp:12,fx:fx('shadow','#ffffff','#e0a0ff','#8030d0')});
A(c,'fireball','Fireball','ลูกไฟยักษ์ ระเบิดวงกว้าง',{max:10,rq:30,pre:[['firebolt',5]],k:'proj',cnt:1,rng:9,spd:11,cd:3.5,sp:20,pct:280,ppl:20,expl:2.4,big:1.4,pj:fx('orb','#fff6c0','#ff7a1a','#c01000'),fx:fx('fireburst','#fffbc0','#ff7a1a','#c01000')});
A(c,'icespear','Ice Spear','หอกน้ำแข็งทะลุ ชะลอ',{max:10,rq:35,pre:[['frostbolt',5]],k:'proj',cnt:1,rng:10,spd:17,cd:4,sp:18,pct:260,ppl:18,eff:'slow',effd:3,pierce:true,pj:fx('shard','#ffffff','#a0e8ff','#3a90e0'),fx:fx('impact','#ffffff','#a0e8ff','#3a90e0')});
A(c,'chainlight','Chain Lightning','สายฟ้าลูกโซ่ 5 เป้า',{max:10,rq:40,pre:[['thunder',5]],k:'chain',bounces:5,rng:9,crng:5,cd:6,sp:26,pct:240,ppl:17,fx:fx('zap','#ffffff','#fff08a','#3aa0ff')});
A(c,'frostnova','Frost Nova','คลื่นน้ำแข็งรอบตัว แช่แข็ง 1.2 วิ',{max:10,rq:45,pre:[['frostbolt',6]],k:'self',rad:3.6,cd:9,sp:28,pct:220,ppl:16,eff:'freeze',effd:1.2,fx:fx('crystals','#ffffff','#a0e8ff','#3a90e0')});
A(c,'firewall','Fire Wall','กำแพงเพลิงเผาต่อเนื่อง 5 วิ',{max:10,rq:50,pre:[['fireball',5]],k:'zone',rng:8,rad:2.6,dur:5,tick:0.5,cd:12,sp:34,pct:80,ppl:6,eff:'burn',effd:3,fx:fx('flame','#fff6c0','#ff9a2a','#e03000')});
A(c,'heal','Healing Light','ฟื้น HP ตัวเอง',{max:10,rq:50,pre:[['manashield',4]],k:'heal',cd:10,sp:30,pct:12,ppl:3,fx:fx('heal','#ffffff','#a0ffb0','#20c050')});
PS(c,'spellmastery','Spell Mastery','ดาเมจสกิล +2.5%/เลเวล',{skillP:2.5},{max:10,rq:55,pre:[['arcane',5]]});
A(c,'poison','Poison Cloud','ก๊าซพิษกัดกร่อน 6 วิ',{max:10,rq:60,pre:[['frostbolt',5]],k:'zone',rng:8,rad:3,dur:6,tick:0.6,cd:14,sp:36,pct:70,ppl:5,eff:'poison',effd:4,fx:fx('cloud','#e0ffa0','#7ad03a','#3a7a10')});
A(c,'missile','Arcane Missiles','ลูกศรเวทติดตาม 5 ลูก',{max:10,rq:70,pre:[['blink',5],['arcane',5]],k:'proj',cnt:5,spread:1.0,homing:true,rng:10,spd:12,cd:6,sp:32,pct:140,ppl:10,pj:fx('orb','#ffffff','#e0a0ff','#8030d0'),fx:fx('impact','#ffffff','#e0a0ff','#8030d0')});
A(c,'haste','Haste Spell','บัฟ ASPD/ความเร็ว/ลดคูลดาวน์',{max:10,rq:75,pre:[['spellmastery',4]],k:'buff',cd:40,sp:30,dur:25,bf:{aspd:3,ms:2,cdr:1.5},fx:fx('chevrons','#ffffff','#ffe0ff','#d060ff')});
A(c,'thunderstorm','Thunder Storm','พายุฟ้าผ่ากระหน่ำพื้นที่',{max:10,rq:80,pre:[['chainlight',6]],k:'rain',rng:8,rad:4,dur:4,tick:0.3,cd:16,sp:55,pct:150,ppl:11,fx:fx('strike','#ffffff','#fff08a','#3aa0ff')});
A(c,'meteor','Meteor','อุกกาบาตตกลงเป้าหมาย',{max:10,rq:100,pre:[['firewall',6],['fireball',8]],k:'meteor',rng:9,rad:3.2,cd:13,sp:62,pct:520,ppl:36,shake:1,fx:fx('meteor','#fff6c0','#ff7a1a','#c01000')});
A(c,'gravity','Gravity Field','สนามแรงโน้มถ่วงดึง+ชะลอศัตรู',{max:10,rq:110,pre:[['poison',6]],k:'aoe',rng:8,rad:4,cd:14,sp:44,pct:200,ppl:14,pull:true,eff:'slow',effd:3,fx:fx('vortex','#f0d0ff','#a050e0','#501090')});
PS(c,'elemmastery','Elemental Mastery','ดาเมจสกิล +3% / CDR +0.5%',{skillP:3,cdr:0.5},{max:10,rq:110,pre:[['spellmastery',6]]});
A(c,'icebarrier','Ice Barrier','เกราะน้ำแข็ง DEF+ ลดดาเมจ',{max:10,rq:120,pre:[['manashield',6],['frostnova',6]],k:'buff',cd:35,sp:55,dur:15,bf:{defP:25,dmgRed:6},fx:fx('shield','#ffffff','#a0e8ff','#3a90e0')});
A(c,'inferno','Inferno','ลำไฟนรกเผาเป็นแนว 8 ช่อง',{max:10,rq:140,pre:[['meteor',6]],k:'line',rng:8,width:1.8,cd:14,sp:90,pct:900,ppl:60,fx:fx('beam','#fff6c0','#ff7a1a','#c01000')});
A(c,'blizzard','Blizzard','พายุหิมะถล่มพื้นที่ 5 วิ',{max:14,rq:160,pre:[['frostnova',8],['icespear',8]],k:'rain',rng:9,rad:5,dur:5,tick:0.2,cd:25,sp:120,pct:200,ppl:14,eff:'slow',effd:2,fx:fx('drop','#ffffff','#a0e8ff','#3a90e0')});
A(c,'stormcall','Storm Call','อัญเชิญสายฟ้าสวรรค์ตัวเดียวแรงสุด',{max:15,rq:180,pre:[['thunderstorm',8]],k:'strike',rng:10,cd:18,sp:110,pct:1400,ppl:95,eff:'stun',effd:0.8,shake:1,big:1.8,fx:fx('strike','#ffffff','#ffffa0','#6a50ff')});
PS(c,'mindfocus','Mind Focus','MATK +3%/เลเวล',{matkP:3},{max:10,rq:190,pre:[['elemmastery',6]]});
A(c,'blackhole','Black Hole','หลุมดำดูดศัตรู 4 วิ',{max:15,rq:220,pre:[['gravity',8]],k:'zone',rng:9,rad:5,dur:4,tick:0.4,cd:30,sp:160,pct:160,ppl:11,pull:true,fx:fx('vortex','#e0b0ff','#7020c0','#200040')});
A(c,'timewarp','Time Warp','บัฟลดคูลดาวน์มหาศาล 20 วิ',{max:10,rq:240,pre:[['haste',6]],k:'buff',cd:90,sp:100,dur:20,bf:{cdr:20,aspd:10},fx:fx('rune','#ffffff','#a0ffff','#2080c0')});
A(c,'armageddon','Armageddon','ฝนอุกกาบาตนรก 6 วิ',{max:15,rq:270,pre:[['meteor',10],['inferno',8]],k:'rain',meteor:true,rng:9,rad:6.5,dur:6,tick:0.35,cd:45,sp:260,pct:420,ppl:29,fx:fx('meteor','#fff6c0','#ff7a1a','#c01000')});
A(c,'abszero','Absolute Zero','คลื่นแช่แข็งสุดขอบฟ้า 2.5 วิ',{max:15,rq:290,pre:[['blizzard',8]],k:'self',rad:7,cd:45,sp:250,pct:1500,ppl:100,eff:'freeze',effd:2.5,shake:1,fx:fx('crystals','#ffffff','#a0e8ff','#2060d0')});
A(c,'overload','Arcane Overload','บัฟเวทระเบิด MATK/สกิลพุ่ง 20 วิ',{max:10,rq:310,pre:[['mindfocus',6],['timewarp',5]],k:'buff',cd:80,sp:180,dur:20,bf:{matkP:30,skillP:20},fx:fx('rune','#ffffff','#ffa0ff','#a020c0')});
A(c,'cataclysm','Cataclysm','หายนะแห่งธาตุ ถล่มพื้นที่กว้างมหาศาล',{max:15,rq:330,pre:[['armageddon',8],['abszero',8],['stormcall',8]],k:'zone',rng:10,rad:8,dur:5,tick:0.4,cd:80,sp:380,pct:700,ppl:48,shake:2,fx:fx('fireburst','#ffffff','#ffa0ff','#8010a0')});
})();

(function(){for(const c in SK){const arr=SK[c];const sum=arr.reduce((a,s)=>a+s.max,0);SK[c].total=sum;}})();

/* ===================== ITEMS ===================== */
const RAR=[
 {n:'Common',th:'ธรรมดา',c:'#d8d8d8',m:1,aff:0,w:600},
 {n:'Uncommon',th:'ไม่ธรรมดา',c:'#5fe35f',m:1.15,aff:1,w:250},
 {n:'Rare',th:'หายาก',c:'#4aa8ff',m:1.35,aff:2,w:100},
 {n:'Epic',th:'มหากาพย์',c:'#b45cff',m:1.65,aff:3,w:35},
 {n:'Legendary',th:'ตำนาน',c:'#ff9a2e',m:2.05,aff:4,w:12},
 {n:'Mythic',th:'เทพนิยาย',c:'#ff3d6e',m:2.6,aff:5,w:3}
];
const SLOTS=['weapon','head','body','boots','ring','amulet'];
const SLOT_TH={weapon:'อาวุธ',head:'หมวก',body:'เกราะ',boots:'รองเท้า',ring:'แหวน',amulet:'สร้อย'};
const ITEM_NAMES={
 sword:['Short Sword','Long Sword','Falchion','Claymore','Zweihander','Dragonbane'],
 bow:['Short Bow','Hunter Bow','Composite Bow','War Bow','Elven Longbow','Windpiercer'],
 staff:['Wooden Staff','Oak Staff','Crystal Staff','Arcane Staff','Archmage Staff','Starfall Staff'],
 head:['Leather Cap','Iron Helm','Steel Helm','Knight Helm','Royal Crown','Titan Helm'],
 body:['Cloth Tunic','Chainmail','Plate Armor','Knight Armor','Dragon Mail','Titan Plate'],
 boots:['Sandals','Leather Boots','Iron Greaves','Steel Boots','Swift Boots','Titan Greaves'],
 ring:['Copper Ring','Silver Ring','Jade Ring','Ruby Ring','Sapphire Ring','Void Ring'],
 amulet:['Bone Charm','Amber Pendant','Jade Amulet','Moon Amulet','Sun Amulet','Star Amulet']
};
const RAR_PRE=[['Worn','Plain'],['Sturdy','Polished'],['Gleaming','Runed'],['Spectral','Dread'],['Glorious','Soulforged'],['Celestial','Eternal']];
const AFFIXES=[
 ['str',1],['agi',1],['vit',1],['int',1],['dex',1],['luk',1],
 ['hpP',0.5],['spP',0.5],['atkP',0.5],['matkP',0.5],['crit',0.4],['aspd',0.4],['ms',0.4],['def',2],['hit',2],['flee',2]
];
const AFF_NAME={str:'STR',agi:'AGI',vit:'VIT',int:'INT',dex:'DEX',luk:'LUK',hpP:'Max HP %',spP:'Max SP %',atkP:'ATK %',matkP:'MATK %',crit:'Crit',aspd:'ASPD %',ms:'Move Speed %',def:'DEF',hit:'HIT',flee:'FLEE'};
const REFINE_RATE=[100,100,100,100,92,84,76,68,58,48,40,32,26,20,15,10,8,6,4,3];
const MAX_REFINE=20;
let UID=1;
function pickRarity(boost=0){let w=RAR.map((r,i)=>r.w*(i===0?Math.max(0.05,1-boost*0.5):1+boost*i*0.6));const t=w.reduce((a,b)=>a+b,0);let x=Math.random()*t;for(let i=0;i<w.length;i++){x-=w[i];if(x<=0)return i}return 0}
function mkItem(slot,ilvl,rar,cls){
  ilvl=Math.max(1,Math.min(MAXLV,Math.round(ilvl)));const R=RAR[rar];const tier=Math.min(5,Math.floor(ilvl/60));
  const it={k:'eq',uid:UID++,slot,ilvl,rar,ref:0,aff:[],cls:null};
  if(slot==='weapon'){cls=cls||pick(['sword','archer','mage']);it.cls=cls;const wt=CLASSES[cls].wpn;it.nm=ITEM_NAMES[wt][tier];
    const base=Math.round((8+ilvl*1.6)*R.m);if(cls==='mage')it.matk=base;else it.atk=base}
  else{it.nm=ITEM_NAMES[slot][tier];
    if(slot==='head'||slot==='body'||slot==='boots'){const w={head:.6,body:1,boots:.5}[slot];it.def=Math.round((3+ilvl*1.1)*w*R.m*2.2);it.mdef=Math.round(it.def*0.5)}}
  it.pre=pick(RAR_PRE[rar]);
  for(let i=0;i<R.aff;i++){const [k,sc]=pick(AFFIXES);if(it.aff.some(a=>a[0]===k)){i--;if(Math.random()<0.2)break;continue}
    const mag=(1+ilvl/22)*rnd(0.6,1.4)*sc;it.aff.push([k,Math.max(1,Math.round(mag))])}
  return it}
const itemName=it=>it.k==='eq'?(it.ref?`+${it.ref} `:'')+`${it.pre} ${it.nm}`:it.nm;
function itemValue(it){
  if(it.k==='pot')return POTS[it.tier].price*(it.qty||1)*0.2;
  if(it.k==='mat')return MATS[it.id].price*(it.qty||1)*0.2;
  let v=3*Math.pow(1+it.ilvl,1.3)*[1,3,12,50,250,1500][it.rar];v*=1+it.ref*0.45+(it.ref>=10?it.ref*0.4:0);return Math.round(v)}
const marketFair=it=>it.k==='eq'?Math.round(itemValue(it)*3.5):Math.round(itemValue(it)*5);
const POTS=[
 {n:'Small',heal:150,price:40},{n:'Medium',heal:700,price:200},{n:'Large',heal:3000,price:900},{n:'Great',heal:10000,price:3500},{n:'Super',heal:35000,price:12000}
];
const MATS={stone:{n:'Refine Stone',price:500,c:'#8fd0ff'},bless:{n:'Blessed Scroll',price:25000,c:'#ffe27a'}};
const mkPot=(kind,tier,qty)=>({k:'pot',kind,tier,qty:qty||1,nm:`${POTS[tier].n} ${kind==='hp'?'HP':'SP'} Potion`,uid:UID++});
const mkMat=(id,qty)=>({k:'mat',id,qty:qty||1,nm:MATS[id].n,uid:UID++});
const refineCost=it=>({zeny:Math.round(200*Math.pow(1+it.ref,1.6)*(1+it.ilvl/20)),stone:1+Math.floor(it.ref/5)});

/* ===================== WORLD / ZONES ===================== */
const ZONES=[
 {id:0,name:'เมืองเอลเดีย (Town)',lv:[1,1],safe:true,pal:{g:['#b9b2a0','#aca594','#c2bbaa'],p:'#8f8878',liq:'#4a8ad8',obj:'pillar'},mons:[]},
 {id:1,name:'ทุ่งหญ้าเขียวขจี',lv:[1,35],pal:{g:['#5aa84a','#4f9a42','#68b556'],p:'#c9a96a',liq:'#3d7fd0',obj:'tree'},
  mons:[['Green Jelly','slime','#58d858','#2a8a2a'],['Field Bat','bat','#8a6aa8','#4a3a68'],['Pup Wolf','wolf','#a8a8a0','#605850'],['Goblin Scout','goblin','#78b848','#3a6a20'],['Moss Golem','golem','#7a9a6a','#3a5a3a'],['King Jelly','slime','#e8d848','#a08a10']]},
 {id:2,name:'ป่ากระซิบ',lv:[35,85],pal:{g:['#2f7a3a','#286a33','#388a44'],p:'#6b4f30',liq:'#2a6a90',obj:'pine'},
  mons:[['Moss Slime','slime','#3ab08a','#1a6a50'],['Dire Bat','bat','#4a4a6a','#22223a'],['Timber Wolf','wolf','#7a6a50','#3a2e20'],['Forest Goblin','goblin','#5a9a3a','#2a5a1a'],['Elder Treant','golem','#6a4a2a','#2a5a2a'],['Goblin Warlord','goblin','#c04a3a','#601a10']]},
 {id:3,name:'ทะเลทรายตะวันแผดเผา',lv:[85,140],pal:{g:['#e0c27a','#d4b468','#e8cc88'],p:'#b8925a',liq:'#3aa0b0',obj:'cactus'},
  mons:[['Sand Slime','slime','#e8c860','#a08830'],['Dune Bat','bat','#c8a060','#6a4a20'],['Jackal','wolf','#d0a060','#704a20'],['Mummy','skeleton','#e0d8c0','#807860'],['Sand Golem','golem','#d8b878','#8a6a38'],['Pharaoh Lich','skeleton','#f0d040','#8a5a10']]},
 {id:4,name:'หนองน้ำพิษ',lv:[140,195],pal:{g:['#4a5a3a','#3f4e32','#566a42'],p:'#3a3020',liq:'#6a8a2a',obj:'deadtree'},
  mons:[['Toxic Slime','slime','#9ad030','#4a7010'],['Bog Bat','bat','#6a8a4a','#2a3a1a'],['Swamp Hound','wolf','#6a7a50','#2a3220'],['Drowned Dead','skeleton','#9ab08a','#4a5a3a'],['Mud Golem','golem','#6a5a3a','#2a2010'],['Hydra Eye','eye','#7ad048','#2a5a10']]},
 {id:5,name:'ภูเขาไฟเอมเบอร์',lv:[195,250],pal:{g:['#4a3a3a','#3e3030','#544444'],p:'#6a4a3a',liq:'#ff6a1a',obj:'rock'},
  mons:[['Magma Slime','slime','#ff7a2a','#a02a00'],['Fire Bat','bat','#ff5a2a','#6a1000'],['Hellhound','wolf','#c03020','#400a00'],['Fire Imp','goblin','#ff5a3a','#801a00'],['Magma Golem','golem','#a03a1a','#2a0a00'],['Ember Dragon','dragon','#ff4a2a','#601000']]},
 {id:6,name:'ทุนดราน้ำแข็ง',lv:[250,305],pal:{g:['#e8f0f8','#d6e4f0','#f2f8fc'],p:'#a8c0d8',liq:'#7fb8e8',obj:'icecrystal'},
  mons:[['Ice Slime','slime','#a0e0ff','#4a90c0'],['Frost Bat','bat','#c0e0ff','#5a80a0'],['Dire Wolf','wolf','#e8f0f8','#8aa0b8'],['Skeleton Knight','skeleton','#c8d8e8','#4a5a70'],['Ice Golem','golem','#a0d0f0','#3a6a9a'],['Frost Eye','eye','#80d0ff','#1a4a8a']]},
  {id:7,name:'รอยแยกแห่งห้วงลึก',lv:[305,350],pal:{g:['#2a2040','#231a38','#322850'],p:'#4a3a6a',liq:'#8a2ae0',obj:'darkcrystal'},
  mons:[['Void Slime','slime','#a050e0','#401070'],['Shadow Bat','bat','#6a3aa0','#1a0a30'],['Shadow Hound','wolf','#4a3a6a','#10081a'],['Death Knight','skeleton','#6a5a90','#1a1030'],['Void Golem','golem','#5a3a8a','#10081a'],['Abyss Dragon','dragon','#8a2ae0','#200840']]}
];
const MAPN=72;

/* chat bots */
const BOT_NAMES=['KuroNeko','SomchaiZ','NongMint','DragonSlyr','AomAom','PhatBoss','FrostLady','xXHeroXx','MamaMage','BeerWarrior','TaoTao','NightOwl','LuckyLuk','CrimsonFox','ZenArcher','BigBoss99','PangPond','Mewmew','StormRider','Pookie','ChangThai','SilverWolf','KhaoPun','MoonBlade','NaNa','SenseiGM','HolyKnight','PinkyPie','Tonkla','AuraMax'];
const BOT_WORLD=['สวัสดีทุกคน','มีปาร์ตี้ฟาร์มโซนภูเขาไฟไหมครับ','ตีบวกอาวุธเมื่อกี้แตก T_T','+15 สำเร็จแล้ววว!!','ใครมี Blessed Scroll ขายบ้าง','บอสทุ่งหญ้าเกิดแล้วนะ','ออโต้ฟาร์มทั้งคืนเลย','นักเวทเลเวล 200 ตีแรงมาก','ดรอปมิธิคแล้ว ดีใจจนมือสั่น','ระวังสโลว์ในทุนดรา','ขอบคุณที่ช่วยนะครับ','คลาสไหนฟาร์มไวสุดครับ','ขายของที่ตลาดกลางนะ ราคาถูก','เปิดเซิร์ฟใหม่มันส์มาก','ใครอยู่ป่ากระซิบบ้าง','เจอ Epic แล้วตื่นเต้น','ธนูคริแรงจริงอะไรจริง','นักดาบถึกสุด ไม่ตายง่ายเลย','ฝนอุกกาบาตสวยมาก','แวะร้านเรานะ ของถูกกว่าท้องตลาด','gg','lol','555555','เลเวล 350 ไวๆ จะได้เล่นโหมดบอส'];
const BOT_TRADE=['WTS {it} {pr}z','ขาย {it} ราคา {pr}z ต่อรองได้','WTB Refine Stone เยอะๆ จ่ายดี','รับซื้อ Blessed Scroll ราคา 28,000z','ขาย {it} ถูกสุดในตลาด {pr}z','มี {it} เพียงชิ้นเดียว {pr}z','WTB {it} ราคาดี ทัก'];

function genZoneMap(zid){
  const Z=ZONES[zid];let seed=zid*7919+13;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const N=MAPN;const g=new Uint8Array(N*N);  // 0 ground,1 path,2 liquid,3 obj ;4 ground var
  const noise=(x,y,s)=>{const f=(i,j)=>{let h=(i*374761393+j*668265263+s*1274126177)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return (h&0xffff)/65535};const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return f(xi,yi)*(1-u)*(1-v)+f(xi+1,yi)*u*(1-v)+f(xi,yi+1)*(1-u)*v+f(xi+1,yi+1)*u*v};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let v=noise(x/6,y/6,zid+1)*0.7+noise(x/2.5,y/2.5,zid+5)*0.3;
    const edge=Math.min(x,y,N-1-x,N-1-y);
    let t=0;if(edge<2)t=3;else if(zid===0){t=0}else{ if(v>0.76)t=2;else if(v<0.2&&R()<0.5)t=3;else if(R()<0.035)t=3;else t=(R()<0.4?4:0)}
    g[y*N+x]=t}
  const cx=N>>1,cy=N>>1;
  // clear spawn plaza
  for(let y=cy-4;y<=cy+4;y++)for(let x=cx-4;x<=cx+4;x++)g[y*N+x]=zid===0?(Math.abs(x-cx)>3||Math.abs(y-cy)>3?1:0):((x+y)%2?1:0);
  // paths
  for(let i=4;i<N-4;i++){for(const [x,y] of [[i,cy],[cx,i]])if(g[y*N+x]!==3||true){g[y*N+x]=1;g[(y+(x===i?1:0))*N+(x+(y===i?1:0))]=1}}
  if(zid===0){// town buildings
    for(const [bx,by] of [[cx-12,cy-12],[cx+9,cy-12],[cx-12,cy+9],[cx+9,cy+9],[cx-18,cy],[cx+16,cy]])for(let y=0;y<4;y++)for(let x=0;x<4;x++)if(!((x===1||x===2)&&y===3))g[(by+y)*N+bx+x]=3}
  // reachability
  const reach=new Uint8Array(N*N);const q=[cy*N+cx];reach[cy*N+cx]=1;
  while(q.length){const c=q.pop();const x=c%N,y=(c/N)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=N||ny>=N)continue;const n=ny*N+nx;if(reach[n]||g[n]===2||g[n]===3)continue;reach[n]=1;q.push(n)}}
  for(let i=0;i<N*N;i++)if(!reach[i]&&g[i]!==3&&g[i]!==2)g[i]=3; // seal unreachable pockets
  return {g,reach,N,cx,cy};
}
