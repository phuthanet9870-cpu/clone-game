'use strict';
/* ===================== PROCEDURAL SPRITES (all generated in code) ===================== */
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function crisp(c,thr=110,levels=0){const g=c.getContext('2d');const im=g.getImageData(0,0,c.width,c.height),d=im.data;
  for(let i=0;i<d.length;i+=4){const a=d[i+3];if(levels){d[i+3]=a<thr?0:Math.min(255,Math.round(a/255*levels+0.3)/levels*255)}else d[i+3]=a<thr?0:255}
  g.putImageData(im,0,0)}
function outline(c,col){const g=c.getContext('2d'),w=c.width,h=c.height;const im=g.getImageData(0,0,w,h),d=im.data;const a=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)a[i]=d[i*4+3]>0?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(a[i])continue;
    if((x>0&&a[i-1])||(x<w-1&&a[i+1])||(y>0&&a[i-w])||(y<h-1&&a[i+w])){d[i*4]=col[0];d[i*4+1]=col[1];d[i*4+2]=col[2];d[i*4+3]=255}}
  g.putImageData(im,0,0)}
function lim(g,x1,y1,x2,y2,w,c){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function ell(g,x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function poly(g,pts,c){g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()}
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);

/* ---------- CHARACTER RIG (64x64) ---------- */
const PAL={
 sword:{rig:'sword',vamp:1,skin:'#ecdede',skinD:'#b89aa8',hair:'#eef0f8',hairL:'#ffffff',hairD:'#a4aac4',armor:'#1c1824',armorL:'#403850',armorD:'#0c0a12',trim:'#dcaa3a',cloth:'#b01a34',clothD:'#640c20',pants:'#16121c',boots:'#241a22',metal:'#e8e0f4',under:'#303858'},
 archer:{rig:'archer',rogue:1,skin:'#ead8d0',skinD:'#bc9a96',hair:'#eceff6',hairL:'#ffffff',hairD:'#a8aec4',armor:'#52202c',armorL:'#843442',armorD:'#2a0e16',trim:'#c89a3c',cloth:'#9c1e30',clothD:'#5c1020',pants:'#26181c',boots:'#1c1216',wood:'#5e3c2c',under:'#e8e0c8'},
 mage:{rig:'mage',hooded:1,glow:'255,60,70',skin:'#2a1018',skinD:'#1a0a10',hair:'#2a0c14',hairL:'#5a1a28',armor:'#7a1228',armorL:'#b02a40',armorD:'#400818',trim:'#d4a43a',cloth:'#17101c',clothD:'#0a060e',pants:'#400818',boots:'#1a0e14',wood:'#3a2218',orb:'#ff3a4c',under:'#17101c'},
 npc_smith:{rig:'sword',skin:'#e0b088',skinD:'#b88060',hair:'#3a2418',hairL:'#5a3a28',armor:'#7a5a3a',armorL:'#a07a50',armorD:'#4a3420',trim:'#c0a050',cloth:'#3a3a3a',clothD:'#222',pants:'#3a2a1a',boots:'#2a1a10',metal:'#9aa0a8',under:'#5a4a3a',smith:1},
 npc_shop:{rig:'archer',skin:'#f0c8a0',skinD:'#d29a74',hair:'#a04a20',hairL:'#d07a40',armor:'#d08a2a',armorL:'#f0b050',armorD:'#8a5a10',trim:'#f2c94c',cloth:'#6a3a1a',clothD:'#4a2a10',pants:'#5a4630',boots:'#3a2a1a',wood:'#8a5a2b',under:'#f0e8d0',shop:1},
 npc_warp:{rig:'mage',skin:'#f4d4b8',skinD:'#d8a888',hair:'#a0e0ff',hairL:'#d0f4ff',armor:'#2a9aa0',armorL:'#58d0d8',armorD:'#1a6a70',trim:'#f0f0f0',cloth:'#f0f0f0',clothD:'#a0c0c8',pants:'#1a6a70',boots:'#103a40',wood:'#c0c0d0',orb:'#ffe27a',under:'#f0f0f0'}
};
const ANIMS=[['idle',4],['walk',6],['attack',6],['cast',6],['die',6]];
function pose(rig,anim,f,n){
  const P={bob:0,ll:0,lr:0,llf:0,lrf:0,ra:0.3,la:0.2,sw:0,fall:0,glow:0,pull:0,lean:0,draw:0,lift:0};
  const p=n>1?f/(n-1):0,ph=f/n*Math.PI*2;
  if(anim==='idle'){const s=Math.sin(ph);P.bob=s*0.9;P.ra=0.3+s*0.06;P.la=0.2-s*0.06;P.glow=0.5+0.5*s}
  else if(anim==='walk'){const s=Math.sin(ph);P.bob=-Math.abs(s)*2;P.ll=s*5;P.lr=-s*5;P.llf=Math.max(0,s)*3;P.lrf=Math.max(0,-s)*3;P.ra=0.3-s*0.55;P.la=0.2+s*0.55;P.glow=0.5}
  else if(anim==='attack'){
    if(rig==='sword'){let ra;if(p<0.35)ra=lerp(0.3,3.3,ease(p/0.35));else if(p<0.6)ra=lerp(3.3,0.9,ease((p-0.35)/0.25));else ra=lerp(0.9,0.3,ease((p-0.6)/0.4));
      P.ra=ra;P.sw=p<0.35?0.3:(p<0.7?1:0.5);P.lean=p>0.35&&p<0.7?2:(p<0.35?-1.5:0);P.la=0.6;P.ll=p>0.35&&p<0.7?-3:0;P.lr=p>0.35&&p<0.7?3:0;P.bob=p>0.35&&p<0.7?1:0}
    else if(rig==='archer'){P.la=1.5;const d=p<0.55?ease(p/0.55):0;P.pull=d;P.draw=p<0.65?1:0;P.ra=lerp(1.45,2.0,d);if(p>0.55)P.ra=lerp(2.0,0.8,(p-0.55)/0.45);P.lean=-d*1.5;P.glow=p>0.55&&p<0.8?1:0}
    else{let ra;if(p<0.4)ra=lerp(0.3,2.4,ease(p/0.4));else if(p<0.65)ra=lerp(2.4,1.3,ease((p-0.4)/0.25));else ra=lerp(1.3,0.3,(p-0.65)/0.35);P.ra=ra;P.glow=p>0.4&&p<0.8?1:0.3;P.la=0.9;P.lean=p>0.4&&p<0.7?1.5:0}}
  else if(anim==='cast'){const u=ease(Math.min(1,p*1.4));
    if(rig==='sword'){P.ra=lerp(0.3,3.1,u);P.la=lerp(0.2,2.5,u);P.sw=0.1;P.lift=u*2;P.glow=0.4+0.6*Math.sin(p*Math.PI);P.bob=-u*1.5;P.ll=-2;P.lr=2}
    else if(rig==='archer'){P.la=lerp(0.2,2.9,u);P.ra=lerp(0.3,2.4,u);P.draw=0;P.glow=Math.sin(p*Math.PI);P.bob=-u*1.5}
    else{P.ra=lerp(0.3,2.9,u);P.la=lerp(0.2,2.2,u);P.lift=u*3;P.bob=-u*3;P.glow=0.5+0.5*Math.sin(p*Math.PI);P.ll=-1;P.lr=1}}
  else if(anim==='die'){P.fall=ease(p);P.ra=0.4+p*0.3;P.la=0.5+p*0.3;P.ll=p*3;P.lr=-p*2}
  return P}
function drawChar(g,cls,dir,anim,f,n){
  const C=PAL[cls],rig=C.rig,view=dir===0?'front':dir===2?'back':'side',flip=dir===1,side=view==='side',back=view==='back';
  const P=pose(rig,anim,f,n);
  g.save();g.clearRect(0,0,64,64);
  if(flip){g.translate(64,0);g.scale(-1,1)}
  if(anim==='die'){g.translate(32,60);g.rotate(-P.fall*1.5);g.translate(-32,-60+P.fall*4)}
  const cx=32,b=P.bob,ln=P.lean*0.4,hy=19.2+b+ln*0.3,sy=27+b+ln*0.2,hp=42+b*0.5,foot=60;
  const hx=cx+(side?1.2:0)+ln*0.3;const eyeC=C.vamp?'#d81c38':C.rogue?'#e03a48':'#241822';
  const sh={l:side?[cx-1,sy+1.5]:[cx-8,sy+1.5],r:side?[cx+1,sy+1.5]:[cx+8,sy+1.5]};
  const hand=(s,a)=>[s[0]+(side?15:12)*Math.sin(a)*(side?1:1)+ln*0.6,s[1]+14*Math.cos(a)];
  const lh=hand(sh.l,P.la),rh=hand(sh.r,P.ra);
  const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const arm=(s,h,col,colD)=>{const mx=(s[0]+h[0])/2+(side?0:0),my=(s[1]+h[1])/2+0.8;lim(g,s[0],s[1],mx,my,4.6,col);lim(g,mx,my,h[0],h[1],4.2,colD||col);ell(g,h[0],h[1],2.5,2.5,C.skin)};
  /* ---- legs ---- */
  const leg=(x,sw,lf,far)=>{const sx=side?x+sw*1.25:x+sw*0.3,ky=hp+9;const col=far?shade(C.pants,0.78):C.pants,bc=far?shade(C.boots,0.78):C.boots;
    lim(g,x,hp,(x+sx)/2,ky-lf*0.5,5.2,col);lim(g,(x+sx)/2,ky-lf*0.5,sx,foot-3-lf,4.8,bc);ell(g,sx+(side?1.8:0.6),foot-1.8-lf,side?4.4:3.6,2.4,bc);ell(g,sx+(side?1.8:0.6),foot-2.4-lf,side?3.2:2.6,1,shade(C.boots,1.35))};
  const legs=()=>{if(side){leg(cx-1,P.lr,P.lrf,true);leg(cx+1,P.ll,P.llf,false)}else{leg(cx-3.6,P.ll,P.llf);leg(cx+3.6,P.lr,P.lrf)}};
  /* ---- weapons ---- */
  const V=a=>[Math.sin(a),Math.cos(a)];
  const weapon=()=>{
    if(rig==='sword'){const a=lerp(2.75,P.ra+0.1,P.sw>0?Math.min(1,P.sw):0),v=V(a),px=-v[1],py=v[0];
      if(C.smith){lim(g,rh[0]-v[0]*5,rh[1]-v[1]*5,rh[0]+v[0]*11,rh[1]+v[1]*11,2.6,'#6a4a2a');poly(g,[[rh[0]+v[0]*9+px*6,rh[1]+v[1]*9+py*6],[rh[0]+v[0]*9-px*6,rh[1]+v[1]*9-py*6],[rh[0]+v[0]*16-px*6,rh[1]+v[1]*16-py*6],[rh[0]+v[0]*16+px*6,rh[1]+v[1]*16+py*6]],'#8a9098');return}
      lim(g,rh[0]-v[0]*4,rh[1]-v[1]*4,rh[0]+v[0]*2,rh[1]+v[1]*2,3,'#5a3a22');
      lim(g,rh[0]+px*4.5+v[0]*2,rh[1]+py*4.5+v[1]*2,rh[0]-px*4.5+v[0]*2,rh[1]-py*4.5+v[1]*2,2.4,C.trim);
      lim(g,rh[0]+v[0]*3,rh[1]+v[1]*3,rh[0]+v[0]*26,rh[1]+v[1]*26,4,C.vamp?'#3a3446':'#9aa8c4');if(C.vamp)lim(g,rh[0]+v[0]*5-px*1.2,rh[1]+v[1]*5-py*1.2,rh[0]+v[0]*25-px*1.2,rh[1]+v[1]*25-py*1.2,1.1,'#d82a44');lim(g,rh[0]+v[0]*3+px*.7,rh[1]+v[1]*3+py*.7,rh[0]+v[0]*25+px*.7,rh[1]+v[1]*25+py*.7,1.7,C.metal);
      if(P.glow>0.7&&anim==='cast')ell(g,rh[0]+v[0]*14,rh[1]+v[1]*14,7,7,'rgba(255,240,160,0.35)')}
    else if(rig==='archer'){
      if(C.shop){ell(g,lh[0]+1,lh[1]+5,6.5,6.5,'#a8782e');lim(g,lh[0]-3,lh[1]-1,lh[0]+4,lh[1]-1,2,'#5a3a10');return}
      const bx=lh[0]-9,by=lh[1],Rr=14;g.strokeStyle=C.wood;g.lineWidth=3;g.lineCap='round';g.beginPath();g.arc(bx,by,Rr,-1.15,1.15);g.stroke();g.strokeStyle=shade(C.wood,1.3);g.lineWidth=1;g.beginPath();g.arc(bx,by,Rr,-1.1,1.1);g.stroke();
      const e1=[bx+Rr*Math.cos(-1.15),by+Rr*Math.sin(-1.15)],e2=[bx+Rr*Math.cos(1.15),by+Rr*Math.sin(1.15)],mid=[lerp(bx+Rr-2,bx+Rr-11,P.pull),by];
      g.strokeStyle='#f4f4f4';g.lineWidth=1;g.beginPath();g.moveTo(e1[0],e1[1]);g.lineTo(mid[0],mid[1]);g.lineTo(e2[0],e2[1]);g.stroke();
      if(P.draw){lim(g,mid[0],mid[1],mid[0]+17,mid[1],1.6,'#d8c8a0');poly(g,[[mid[0]+17,mid[1]-2],[mid[0]+22,mid[1]],[mid[0]+17,mid[1]+2]],'#e8e8f0')}}
    else{const aa=anim==='cast'?P.ra+0.15:(anim==='attack'?P.ra+0.4:2.95),v=V(aa),base=[rh[0]-v[0]*10,rh[1]-v[1]*10],tip=[rh[0]+v[0]*26,rh[1]+v[1]*26];
      lim(g,base[0],base[1],tip[0],tip[1],2.9,C.wood);lim(g,base[0]+.5,base[1],tip[0]+.5,tip[1],1,shade(C.wood,1.4));
      const gl=P.glow||0.5;ell(g,tip[0],tip[1],6+gl*3,6+gl*3,`rgba(${C.glow||'110,240,255'},0.30)`);ell(g,tip[0],tip[1],3.8,3.8,C.orb);ell(g,tip[0]-1,tip[1]-1,1.4,1.4,'#fff');
      lim(g,tip[0]-3,tip[1]+3,tip[0]+3,tip[1]+3,1.4,C.trim)}};
  /* ---- torso ---- */
  const torso=()=>{
    const w=side?4.6:7.4,wb=side?4:5.6;
    if(rig==='mage'){const sway=Math.sin(f/n*Math.PI*2)*(anim==='walk'?2.2:0.6),hem=side?7:11;
      if(back||side){poly(g,[[hx-(side?5:0)-4,sy+8],[cx-(side?8:10)-3,hy+6+b],[cx-(side?11:9),hp+10],[cx-6,hp+16]],C.hair)}
      poly(g,[[cx-w,sy],[cx+w,sy],[cx+hem+sway,foot-3],[cx-hem+sway,foot-3]],C.armor);
      poly(g,[[cx+1,sy],[cx+w,sy],[cx+hem+sway,foot-3],[cx+2+sway,foot-3]],C.armorD);poly(g,[[cx-w,sy],[cx-w+2.5,sy],[cx-hem+3+sway,foot-3],[cx-hem+sway,foot-3]],C.armorL);
      R(cx-hem+sway,foot-5,hem*2,2.4,C.trim);R(cx-w,hp-2,w*2,2.4,C.trim);
      if(view==='front'){poly(g,[[cx-1.6,sy+1],[cx+1.6,sy+1],[cx+3+sway*0.5,foot-4],[cx-3+sway*0.5,foot-4]],C.cloth);R(cx-1,hp-3,2,4,C.orb||C.trim);R(cx-w+1,sy+0.5,w*2-2,2,C.trim)}
      if(back){R(cx-3,sy+3,6,10,C.armorD)}
    } else if(rig==='sword'&&C.vamp){
      const sw=Math.sin(f/n*Math.PI*2)*(anim==='walk'?2.4:0.7),tl=foot-5;
      if(back){poly(g,[[cx-8,sy],[cx+8,sy],[cx+10+sw,tl],[cx-10+sw,tl]],C.armor);poly(g,[[cx-8,sy],[cx-2,sy],[cx-3,tl],[cx-10+sw,tl]],C.armorL);lim(g,cx,sy+2,cx,tl-1,1.2,C.trim);R(cx-10+sw,tl-1.6,20,1.6,C.trim)}
      else if(side){poly(g,[[cx-4.5,sy],[cx+4.5,sy],[cx+5+sw,tl],[cx-9+sw*1.5,tl]],C.armor);poly(g,[[cx-4.5,sy],[cx-1,sy],[cx-3,tl],[cx-9+sw*1.5,tl]],C.armorL);poly(g,[[cx+3,sy+3],[cx+4.5,sy],[cx+5+sw,tl],[cx+3.4+sw,tl]],C.cloth);R(cx-9+sw*1.5,tl-1.6,14,1.6,C.trim);lim(g,cx-3,sy+3,cx+3,hp,1.2,C.trim)}
      else{poly(g,[[cx-w,sy],[cx+w,sy],[cx+9+sw,tl],[cx-9+sw,tl]],C.armor);poly(g,[[cx+2,sy],[cx+w,sy],[cx+9+sw,tl],[cx+3+sw,tl]],C.armorD);poly(g,[[cx-w,sy],[cx-w+2.5,sy],[cx-9+sw+2,tl],[cx-9+sw,tl]],C.armorL);
        poly(g,[[cx-1.8,sy+1],[cx+1.8,sy+1],[cx+2.6+sw*.6,tl],[cx-2.6+sw*.6,tl]],C.cloth);poly(g,[[cx+0.4,sy+1],[cx+1.8,sy+1],[cx+2.6+sw*.6,tl],[cx+1+sw*.6,tl]],C.clothD);
        lim(g,cx-6,sy+1.5,cx+1.5,hp-1,1.5,C.trim);lim(g,cx+6,sy+1.5,cx-1.5,hp-1,1.5,C.trim);R(cx-wb-.5,hp-2,wb*2+1,2.2,C.trim);R(cx-1,hp-2.2,2,2.6,C.cloth);R(cx-9+sw,tl-1.6,18,1.6,C.trim);lim(g,cx-5,hp+2,cx-7+sw*.7,tl-2,.8,C.armorD);lim(g,cx+5.5,hp+2,cx+7+sw*.7,tl-2,.8,C.armorL);lim(g,cx-3,hp+3,cx-3.5+sw*.4,tl-2,.7,C.armorD);for(const yy of [sy+4,sy+7.5,sy+11])R(cx-.5,yy,1,1,C.trim)}
      if(!side){ell(g,cx-w-1,sy+1.5,4,3.2,C.armorL);ell(g,cx+w+1,sy+1.5,4,3.2,C.armor);R(cx-w-4,sy+3,4,1,C.trim);R(cx+w,sy+3,4,1,C.trim)}else ell(g,cx+0.5,sy+1.5,4.2,3.4,C.armorL);
      if(!back&&!side){ell(g,cx,sy-0.5,w-1,2.2,C.armorD)}
    } else if(rig==='sword'){
      if(back){poly(g,[[cx-9,sy-1],[cx+9,sy-1],[cx+11,foot-9+Math.sin(f)*1],[cx-11,foot-9]],C.cloth);poly(g,[[cx-9,sy-1],[cx-2,sy-1],[cx-3,foot-9],[cx-11,foot-9]],C.clothD)}
      if(side&&!C.smith)poly(g,[[cx-3.5,sy],[cx-4,sy],[cx-12,foot-10+Math.sin(f*0.9)*2],[cx-6,foot-9]],C.cloth);
      poly(g,[[cx-w,sy],[cx+w,sy],[cx+wb,hp+1],[cx-wb,hp+1]],C.armor);poly(g,[[cx+1,sy],[cx+w,sy],[cx+wb,hp+1],[cx+1,hp+1]],C.armorD);poly(g,[[cx-w,sy],[cx-w+3,sy],[cx-wb+2,hp+1],[cx-wb,hp+1]],C.armorL);
      if(view==='front'){R(cx-1,sy+1,2,hp-sy-2,C.armorL);poly(g,[[cx-3.5,hp-1],[cx+3.5,hp-1],[cx+4.5,hp+7],[cx-4.5,hp+7]],C.cloth)}
      R(cx-wb-.5,hp-2.4,wb*2+1,2.6,C.trim);if(!side||!C.smith)R(cx-1,hp-2.6,2,3,C.metal);
      if(view!=='side'){ell(g,cx-w-1,sy+1.5,4.4,3.4,C.armorL);ell(g,cx+w+1,sy+1.5,4.4,3.4,C.armor)}else ell(g,cx+0.5,sy+1.5,4.4,3.6,C.armorL);
    } else {
      if(back){poly(g,[[cx-8,sy],[cx+8,sy],[cx+10,hp+10],[cx-10,hp+10]],C.armorD);lim(g,cx+4,sy-3,cx-3,hp,5,C.cloth);for(const k of [0,1,2])lim(g,cx+2-k*2.2,sy-3+k*.5,cx+1-k*2.2,sy-8+k*.5,1.3,'#f0eee0')}
      if(side){lim(g,cx-3.5,sy-1,cx-5,hp+1,5,C.cloth);for(const k of [0,1,2])lim(g,cx-4+k*1.6,sy-1,cx-5+k*1.6,sy-6,1.3,'#f0eee0')}
      poly(g,[[cx-w,sy],[cx+w,sy],[cx+wb,hp+1],[cx-wb,hp+1]],C.armor);poly(g,[[cx+1,sy],[cx+w,sy],[cx+wb,hp+1],[cx+1,hp+1]],C.armorD);poly(g,[[cx-w,sy],[cx-w+2.5,sy],[cx-wb+2,hp+1],[cx-wb,hp+1]],C.armorL);
      if(view==='front'){lim(g,cx-5,sy+1,cx+4,hp-2,2,C.cloth);R(cx-1.5,hp-3,3,4,C.trim)}
      // short skirt
      poly(g,[[cx-wb-1,hp-1],[cx+wb+1,hp-1],[cx+wb+4,hp+7],[cx-wb-4,hp+7]],C.clothD);R(cx-wb-1,hp-1,wb*2+2,2,C.trim);
      if(C.shop){poly(g,[[cx-wb,hp-3],[cx+wb,hp-3],[cx+wb,hp+9],[cx-wb,hp+9]],'#f0e8d0')}
    }};
  /* ---- head ---- */
  const head=()=>{const hrx=side?5.6:6.2,hry=6.6;
    if(!C.hooded)R(hx-2.4,hy+4,4.8,sy-hy-1.5,back?C.hair:C.skinD);
    if(C.hooded){ell(g,cx,sy+1.2,(side?6:11),3.6,C.armorL);ell(g,cx,sy+2.4,(side?5:10),2.2,C.armor);
      const hxx=hx+(side?-0.8:0);
      poly(g,[[hxx-hrx-2.4,hy+4],[hxx-hrx-1,hy-3],[hxx-0.5,hy-hry-6.5+(anim==='cast'?-1:0)],[hxx+hrx+1,hy-3],[hxx+hrx+2.4,hy+4],[hxx,hy+8]],C.armor);
      ell(g,hxx,hy-1,hrx+1.4,hry+1.4,C.armor);poly(g,[[hxx+1,hy-hry-5],[hxx+hrx+1.4,hy-2],[hxx+hrx+2.4,hy+4],[hxx+2,hy+1]],C.armorD);
      if(!back){ell(g,hxx+(side?2.4:0),hy+0.8,side?3.6:4.6,5.2,'#0c0408');const ex=side?[hxx+3.4]:[hxx-2.3,hxx+2.3];for(const e of ex){ell(g,e,hy+0.6,2.2,1.6,'rgba(255,50,70,0.45)');R(e-1,hy,2,1.4,'#ff4a5a');R(e-.4,hy,.8,.8,'#ffd0d0')}
        lim(g,hxx-hrx-1,hy-3,hxx-hrx-1.6,hy+3,1.2,C.trim);lim(g,hxx+hrx+1,hy-3,hxx+hrx+1.6,hy+3,1.2,C.trim)}
      else lim(g,hxx,hy-hry-4,hxx,hy+5,1,C.armorD);
      return}
    if(C.vamp){/* high flared collar */
      if(back){poly(g,[[hx-9,hy-5],[hx+9,hy-5],[hx+7,sy+2],[hx-7,sy+2]],C.armor)}
      else if(side){poly(g,[[hx-2,sy+1],[hx-8,hy-5],[hx-3,hy-6],[hx+1.5,sy-1]],C.armor);poly(g,[[hx-1.5,sy],[hx-6.4,hy-3.6],[hx-3.4,hy-4.6],[hx+0.4,sy-0.6]],C.cloth)}
      else{for(const s of [-1,1]){poly(g,[[hx+s*3,sy+1.5],[hx+s*9,hy-0.5],[hx+s*6.5,hy-1.5],[hx+s*1.2,sy-1.5]],C.armor);poly(g,[[hx+s*3,sy+.5],[hx+s*7.6,hy+0.8],[hx+s*6,hy],[hx+s*1.6,sy-1.2]],C.cloth)}}}
    const longHair=rig==='mage';
    if(!side&&longHair&&view==='front'){/* hair behind shoulders */poly(g,[[hx-7,hy-1],[hx-8,sy+10],[hx-4,sy+11],[hx-3,sy]],C.hair);poly(g,[[hx+7,hy-1],[hx+8,sy+10],[hx+4,sy+11],[hx+3,sy]],C.hair)}
    if(rig==='archer'&&(side||back)){ // ponytail
      const sw2=Math.sin(f/n*Math.PI*2)*(anim==='walk'?3:1);poly(g,[[hx-(side?4:0)-1,hy-3],[hx-(side?4:2),hy+1],[hx-(side?10:5)+sw2,sy+8],[hx-(side?9:3)+sw2,sy+10]],C.hair);ell(g,hx-(side?5:2),hy-2,2.5,2,C.trim)}
    if(back||side&&longHair){ell(g,hx-(side?1:0),hy,hrx+0.6,hry+0.4,C.hair);}
    ell(g,hx,hy,hrx,hry,C.skin);
    if(!back){const t=(side?hx+1.8:hx);ell(g,hx+(side?1.4:0),hy+2.2,hrx-1.4,hry-2.2,C.skin);
      if(side){R(hx+3.2,hy-0.8,1.6,2.6,eyeC);R(hx+3.8,hy-0.8,0.8,1,'#fff');R(hx+5.2,hy+1.2,1.4,1.6,C.skinD);R(hx+3.8,hy+3.4,2,.8,'#b0605a')}
      else{R(hx-3.6,hy-0.5,2,2.8,eyeC);R(hx+1.6,hy-0.5,2,2.8,eyeC);if(!C.vamp&&!C.rogue){R(hx-3.2,hy-0.5,0.9,1,'#fff');R(hx+2,hy-0.5,0.9,1,'#fff')};R(hx-1,hy+3.4,2.2,.8,'#b0605a')}}
    // hair / helm
    if(C.vamp){const hx2=hx-(side?0.6:0);
      if(side||back){poly(g,[[hx2-hrx-.6,hy-2],[hx2+hrx*0.4,hy-hry-1],[hx2+hrx,hy-2],[hx2-hrx*0.2,sy+(back?2:5)],[hx2-hrx-2.4,sy+3]],C.hair);if(back)ell(g,hx2,hy,hrx+0.8,hry+0.6,C.hair)}
      ell(g,hx2,hy-3.6,hrx+0.8,3.9,C.hair);ell(g,hx2-1.4,hy-5.4,2.6,1.1,C.hairL);
      if(!back){poly(g,[[hx2-hrx-.8,hy-2.6],[hx2+hrx+.8,hy-2.6],[hx2+hrx+0.6,hy+2.6],[hx2+hrx-1.2,hy-1],[hx2+2.8,hy-1.6],[hx2+1,hy+1.6],[hx2-0.6,hy-1.4],[hx2-2.6,hy+1.8],[hx2-3.6,hy-1.4],[hx2-hrx+.8,hy+3],[hx2-hrx-.6,hy+0.2]],C.hair);lim(g,hx2-hrx-0.2,hy-1,hx2-hrx-0.8,hy+5.4,1.2,C.hairD);lim(g,hx2+hrx+0.2,hy-1,hx2+hrx+0.6,hy+5,1.2,C.hairD)}
      for(const [a1,b1,a2,b2] of [[-4,-8,-5.5,-2],[-1,-9,-2,-3],[2,-8.5,3,-3],[5,-7,6,-2]])lim(g,hx2+a1,hy+b1,hx2+a2,hy+b2,.8,C.hairD);
      if(!back&&!side){R(hx-1.6,hy+4.4,3.2,.7,'#9a4a5a')}}
    else if(rig==='sword'&&!C.smith){ // short spiky hair + headband
      ell(g,hx-(side?0.6:0),hy-3.8,hrx+0.5,3.4,C.hair);if(back)ell(g,hx,hy,hrx+0.6,hry+0.4,C.hair);
      for(const [dx,dy] of [[-4,-6],[-1,-8],[2,-7],[5,-5]])poly(g,[[hx+dx-2,hy+dy+3],[hx+dx+0.5,hy+dy-2],[hx+dx+3,hy+dy+3]],C.hair);
      R(hx-hrx-.5,hy-4,hrx*2+1,2,C.cloth);if(side||back)lim(g,hx-hrx,hy-3,hx-hrx-5,hy+3+Math.sin(f*0.8),2,C.cloth)}
    else if(C.smith){ell(g,hx,hy-3.4,hrx+0.4,hry-2.4,C.hair);R(hx-hrx-.4,hy-4,hrx*2+.8,2,'#c04a3a')}
    else if(C.rogue){const hx2=hx-(side?0.8:0);
      if(back)ell(g,hx2,hy,hrx+0.8,hry+0.6,C.hair);
      ell(g,hx2,hy-3.4,hrx+0.9,3.8,C.hair);
      for(const [dx,dy,l] of [[-6,-3,5],[-4,-6,7],[-1,-8,8],[2,-7,7],[5,-5,6],[6.5,-1,4]])poly(g,[[hx2+dx-2.2,hy+dy+3],[hx2+dx+(dx<0?-1.6:1.6),hy+dy-l*0.5],[hx2+dx+2.2,hy+dy+3]],C.hair);
      ell(g,hx2-1.2,hy-5.6,2.4,1,C.hairL);for(const [a1,b1] of [[-4,-7],[0,-8.5],[3.5,-7]])lim(g,hx2+a1,hy+b1,hx2+a1*1.1,hy+b1+4,.8,C.hairD);
      if(!back){poly(g,[[hx2-hrx-.4,hy-2.4],[hx2+hrx+.4,hy-2.4],[hx2+hrx,hy-0.6],[hx2+2.4,hy-1.6],[hx2+0.6,hy-0.8],[hx2-1.6,hy-1.6],[hx2-3.4,hy-0.8],[hx2-hrx+.4,hy-0.6]],C.hair);
        if(side)poly(g,[[hx2+0.4,hy+3],[hx2+hrx+1,hy+3],[hx2+4.2,hy+6.8],[hx2-1.6,hy+6.8]],C.cloth);else poly(g,[[hx2-hrx+.2,hy+3],[hx2+hrx-.2,hy+3],[hx2+3.6,hy+6.8],[hx2-3.6,hy+6.8]],C.cloth);
        R(hx2-(side?0:hrx)+.4,hy+4,side?hrx+1:hrx*2-.8,.8,C.clothD)}
      const sw3=Math.sin(f/n*Math.PI*2)*(anim==='walk'?3:1.2);poly(g,[[hx2-(side?3:2),hy+4],[hx2-(side?8:6)+sw3,hy+8],[hx2-(side?12:8)+sw3,hy+11],[hx2-(side?6:3),hy+7]],C.cloth)}
    else if(rig==='archer'){ell(g,hx-(side?0.8:0),hy-3,hrx+0.6,hry-2,C.hair);if(!back)poly(g,[[hx-hrx,hy-2.4],[hx+hrx,hy-2.4],[hx+hrx-1,hy+0.4],[hx+3,hy-1.2],[hx+1,hy-0.6],[hx-2,hy-1.2],[hx-hrx+1,hy+0.4]],C.hair);R(hx-hrx-.4,hy-3.6,hrx*2+.8,1.8,C.trim);if(back)ell(g,hx,hy,hrx+0.6,hry+0.4,C.hair);lim(g,hx+hrx-1,hy-5,hx+hrx+3,hy-9,1.6,'#e04a56')}
    else{/* mage long hair + circlet */ell(g,hx-(side?1:0),hy-3.6,hrx+0.8,3.6,C.hair);if(!back){poly(g,[[hx-hrx-.6,hy-1.8],[hx+hrx+.6,hy-1.8],[hx+hrx+.2,hy+2.6],[hx+hrx-1,hy-0.8],[hx+3.2,hy-1.2],[hx+1.4,hy+0.2],[hx,hy-1.2],[hx-1.4,hy+0.2],[hx-3.2,hy-1.2],[hx-hrx+1,hy-0.8],[hx-hrx-.2,hy+2.6]],C.hair)}
      R(hx-hrx-.4,hy-4.4,hrx*2+.8,1.4,C.trim);if(!back)ell(g,hx+(side?2.4:0),hy-3.7,1.3,1.3,'#ff7ab0');ell(g,hx-1.6,hy-6,2,1,C.hairL)}
    if(!back&&!C.hooded){const bc=C.hairD||C.hair;if(side){R(hx+2.6,hy-2,3,.8,bc);R(hx+5.4,hy+0.8,1,1.4,C.skinD)}else{R(hx-4,hy-2,3,.8,bc);R(hx+1,hy-2,3,.8,bc);R(hx-.5,hy+1.8,1,1.4,C.skinD)}}
    if((C.vamp||C.rogue)&&!back){if(side){R(hx+3,hy-0.2,2,1.8,eyeC);R(hx+3.6,hy-0.2,.8,.7,'#ffd0d0')}else{R(hx-3.6,hy-0.2,2.4,1.8,eyeC);R(hx+1.4,hy-0.2,2.4,1.8,eyeC);R(hx-3.2,hy-0.2,.8,.7,'#ffd0d0');R(hx+1.8,hy-0.2,.8,.7,'#ffd0d0')}}
  };
  const shield=()=>{if(rig==='sword'&&!C.smith&&!C.vamp&&!back){ell(g,lh[0]+(side?3:1.5),lh[1]+1,5.5,7.4,'#2a4aa8');ell(g,lh[0]+(side?3:1.5),lh[1]+1,4.2,6.1,'#4a7ae0');lim(g,lh[0]+(side?3:1.5),lh[1]-3.5,lh[0]+(side?3:1.5),lh[1]+5.5,1.8,C.trim);lim(g,lh[0]-1+(side?1.5:0),lh[1]+1,lh[0]+4+(side?1.5:0),lh[1]+1,1.8,C.trim)}};
  const sleeveL=rig==='mage'?C.armorL:C.armorD,sleeveR=rig==='mage'?C.armor:C.armor;
  const skinArm=rig==='archer'||rig==='sword'&&C.smith;
  /* ---- draw order ---- */
  if(side){
    arm(sh.l,lh,sleeveL,skinArm?C.skin:sleeveL);if(rig==='archer')weapon();shield();legs();torso();head();arm(sh.r,rh,sleeveR,skinArm?C.skin:sleeveR);if(rig!=='archer')weapon()}
  else if(back){arm(sh.r,rh,sleeveR,skinArm?C.skin:sleeveR);if(rig!=='archer')weapon();legs();torso();arm(sh.l,lh,sleeveL,skinArm?C.skin:sleeveL);if(rig==='archer')weapon();head()}
  else{arm(sh.l,lh,sleeveL,skinArm?C.skin:sleeveL);if(rig==='archer')weapon();shield();legs();torso();head();arm(sh.r,rh,sleeveR,skinArm?C.skin:sleeveR);if(rig!=='archer')weapon()}
  g.restore()}
function pixelShade(c){const g=c.getContext('2d'),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data;const A=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[(y*w+x)*4+3];const o=new Uint8ClampedArray(d);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!d[i+3])continue;let k=1.04-0.16*(y/h);
    if(!A(x,y-1)||!A(x-1,y))k*=1.3;else if(!A(x,y+1)||!A(x+1,y))k*=0.68;
    else{const l=(xx,yy)=>{const j=(yy*w+xx)*4;return d[j]*.3+d[j+1]*.59+d[j+2]*.11};const me=l(x,y);if(l(x-1,y)-me>26||l(x,y-1)-me>26)k*=((x+y)&1)?0.7:0.9;else if(me-l(x-1,y)>26||me-l(x,y-1)>26)k*=((x+y)&1)?1.22:1.06}
    o[i]=Math.min(255,d[i]*k);o[i+1]=Math.min(255,d[i+1]*k);o[i+2]=Math.min(255,d[i+2]*k)}
  im.data.set(o);g.putImageData(im,0,0)}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

function buildCharSheet(cls){
  const W=6*64,H=ANIMS.length*4*64,sheet=mkc(W,H),sg=sheet.getContext('2d');const tmp=mkc(64,64),tg=tmp.getContext('2d');
  ANIMS.forEach(([an,n],ai)=>{for(let d=0;d<4;d++)for(let f=0;f<n;f++){drawChar(tg,cls,d,an,f,n);crisp(tmp,140);pixelShade(tmp);outline(tmp,[14,8,20]);sg.drawImage(tmp,f*64,(ai*4+d)*64)}});
  return sheet}

/* ---------- MONSTER SPRITES ---------- */
const MANIMS=[['idle',4],['walk',4],['attack',4],['die',4]];
function drawMon(g,arch,c1,c2,anim,f,n){
  g.save();g.clearRect(0,0,64,64);
  const p=n>1?f/(n-1):0,ph=f/n*Math.PI*2,s=Math.sin(ph),bob=anim==='walk'?-Math.abs(s)*3:s*1;
  let lunge=0;if(anim==='attack')lunge=Math.sin(p*Math.PI)*6;
  if(anim==='die'){g.translate(32,58);g.scale(1+p*0.15,1-p*0.55);g.translate(-32,-58)}
  g.translate(lunge,0);
  const dk='#1a1020',hi='rgba(255,255,255,0.35)';
  const eyes=(x,y,sz)=>{ell(g,x,y,sz+1,sz+1.4,'#fff');ell(g,x+0.8,y+0.4,sz*0.55,sz*0.8,dk)};
  if(arch==='slime'){const sq=1+(anim==='idle'?s*0.07:anim==='walk'?s*0.12:0);
    g.translate(32,57);g.scale(1/sq,sq);ell(g,0,-12,19,14,c2);ell(g,0,-13,17,13,c1);ell(g,-6,-19,5,3,hi);eyes(-5,-12,2.6);eyes(6,-12,2.6);rect(g,-3,-6,6,2,dk);g.restore();return}
  if(arch==='bat'){const fl=Math.sin(ph*(anim==='attack'?2:1))*0.9;g.translate(0,-6+bob*1.5);
    for(const sd of [-1,1]){poly(g,[[32+sd*6,32],[32+sd*28,32-12*fl-8],[32+sd*24,34],[32+sd*18,36],[32+sd*16,32+6],[32+sd*8,38]],c2);poly(g,[[32+sd*6,33],[32+sd*24,32-10*fl-5],[32+sd*20,35],[32+sd*12,36]],c1)}
    ell(g,32,36,8,9,c2);ell(g,32,35,7,8,c1);poly(g,[[26,29],[24,20],[30,27]],c2);poly(g,[[38,29],[40,20],[34,27]],c2);ell(g,29,34,2,2.4,'#fff');ell(g,35,34,2,2.4,'#fff');rect(g,28.5,34,1.6,2.4,'#c00');rect(g,34.5,34,1.6,2.4,'#c00');
    poly(g,[[29,40],[30.5,43],[32,40]],'#fff');poly(g,[[32,40],[33.5,43],[35,40]],'#fff');g.restore();return}
  if(arch==='wolf'){const lg=anim==='walk'?s*4:0;g.translate(0,bob);
    lim(g,12,36,5,30+(anim==='idle'?s*2:0),4,c2);
    for(const [x,o] of [[20,lg],[22,-lg],[42,-lg],[44,lg]])lim(g,x,44,x+o,57,4.2,x>30?c1:c2);
    ell(g,30,40,19,10,c2);ell(g,30,39,18,9,c1);ell(g,28,34,9,3,hi);
    ell(g,48,34,9,8,c1);poly(g,[[44,29],[45,20],[50,28]],c2);poly(g,[[51,29],[54,21],[56,30]],c2);poly(g,[[53,36],[62,38],[53,42]],c2);ell(g,60,38,1.6,1.6,dk);
    ell(g,51,33,2,2,'#fff');ell(g,51.6,33.2,1,1.2,'#c00');if(anim==='attack')poly(g,[[54,41],[56,45],[58,41]],'#fff');g.restore();return}
  if(arch==='goblin'||arch==='skeleton'){const sk=arch==='skeleton';const col=sk?'#e8e6d8':c1,dcol=sk?'#a8a590':c2;g.translate(0,bob);
    const lg=anim==='walk'?s*4:0;lim(g,28,47,28+lg,57,4.4,sk?col:c2);lim(g,36,47,36-lg,57,4.4,sk?col:c2);ell(g,28+lg+1,57,4,2,dk);ell(g,36-lg+1,57,4,2,dk);
    if(sk){poly(g,[[25,34],[39,34],[38,48],[26,48]],dcol);for(const y of [37,40,43])rect(g,26,y,12,1.6,col);rect(g,31,34,2,14,col)}else{poly(g,[[24,34],[40,34],[39,49],[25,49]],c2);poly(g,[[26,35],[38,35],[37,47],[27,47]],c1);rect(g,25,44,14,2.4,'#5a3a1a')}
    const aa=anim==='attack'?lerp(3.2,0.7,p):0.5;lim(g,40,37,40+10*Math.sin(aa),37+10*Math.cos(aa),4,col);
    const hx=40+10*Math.sin(aa),hy=37+10*Math.cos(aa);
    if(sk){lim(g,hx,hy,hx+Math.sin(aa)*16+0,hy+Math.cos(aa)*16,3,'#c8c8d0');}else{lim(g,hx-Math.sin(aa)*5,hy-Math.cos(aa)*5,hx+Math.sin(aa)*16,hy+Math.cos(aa)*16,4.5,'#7a5a32')}
    lim(g,24,37,18,46,4,col);ell(g,32,25,9,9,col);ell(g,32,24,8,8,sk?'#f4f2e6':c1);
    if(!sk){poly(g,[[24,24],[14,19],[25,29]],c1);poly(g,[[40,24],[50,19],[39,29]],c1);ell(g,28,24,2.2,2.6,'#ffe14a');ell(g,36,24,2.2,2.6,'#ffe14a');rect(g,27.6,24,1.2,2,dk);rect(g,35.6,24,1.2,2,dk);rect(g,29,30,6,2,dk);poly(g,[[29,30],[30,33],[31,30]],'#fff');poly(g,[[33,30],[34,33],[35,30]],'#fff')}
    else{ell(g,28,24,2.6,3,dk);ell(g,36,24,2.6,3,dk);ell(g,32,28,1.2,1.6,dk);for(let x=28;x<37;x+=2)rect(g,x,30,1,3,dk)}
    g.restore();return}
  if(arch==='golem'){g.translate(0,bob*0.6);const lg=anim==='walk'?s*3:0;
    rect(g,22+lg,46,9,11,c2);rect(g,33-lg,46,9,11,c2);rect(g,23+lg,46,7,9,c1);rect(g,34-lg,46,7,9,c1);
    const aa=anim==='attack'?lerp(2.8,0.2,p):0.3;
    poly(g,[[18,26],[46,26],[43,48],[21,48]],c2);poly(g,[[20,27],[44,27],[41,46],[23,46]],c1);poly(g,[[20,27],[28,27],[26,46],[23,46]],hi);
    for(const [x,y,w] of [[24,31,5],[34,38,6],[28,42,4]])rect(g,x,y,w,2,c2);
    ell(g,14,29,6.5,6.5,c2);ell(g,50,29,6.5,6.5,c2);ell(g,14,28,5,5,c1);ell(g,50,28,5,5,c1);
    lim(g,14,31,12,44+(anim==='attack'?-20*Math.sin(p*Math.PI):0),7,c2);lim(g,50,31,52+8*Math.sin(aa),44+10*Math.cos(aa)-6,7,c2);
    ell(g,32,19,9,8,c2);ell(g,32,18,8,7,c1);rect(g,26,17,4,2.6,'#ffe14a');rect(g,35,17,4,2.6,'#ffe14a');rect(g,28,23,8,2,dk);g.restore();return}
  if(arch==='eye'){g.translate(0,-8+bob*2);
    for(let i=0;i<6;i++){const a=i/6*Math.PI+0.2,w=Math.sin(ph+i)*3;lim(g,32+Math.cos(a)*10-8,44,32+Math.cos(a)*14-8+w,58-Math.abs(Math.sin(i))*6,3.2,c2)}
    ell(g,32,34,17,16,c2);ell(g,32,33,16,15,c1);ell(g,32,34,10,10,'#fff');const ex=anim==='attack'?4:0;ell(g,32+ex,34,6,6,c2);ell(g,32+ex,34,3.4,3.4,dk);ell(g,30+ex,32,1.4,1.4,'#fff');
    poly(g,[[20,20],[32,15],[44,20],[40,22],[32,19],[24,22]],c2);g.restore();return}
  if(arch==='dragon'){g.translate(0,bob);const fl=Math.sin(ph)*0.5;
    poly(g,[[26,32],[4,16-fl*10],[10,34],[16,40]],c2);poly(g,[[26,33],[8,19-fl*10],[13,34],[18,38]],c1);
    poly(g,[[34,32],[56,14-fl*10],[52,34],[46,40]],c2);poly(g,[[34,33],[52,17-fl*10],[49,34],[44,38]],c1);
    lim(g,14,46,4,52,5,c2);lim(g,4,52,2,44,3,c2);
    lim(g,24,48,24,58,6,c2);lim(g,38,48,38,58,6,c2);ell(g,24,58,5,2.5,dk);ell(g,38,58,5,2.5,dk);
    ell(g,32,40,15,11,c2);ell(g,32,39,14,10,c1);ell(g,32,44,8,6,'rgba(255,255,255,0.3)');
    lim(g,38,32,44,22,7,c2);ell(g,46,19,8,6.5,c2);ell(g,46,18,7,5.5,c1);poly(g,[[50,17],[62,20],[51,24]],c1);
    poly(g,[[42,14],[44,6],[47,14]],'#f0e8c0');poly(g,[[47,13],[51,6],[52,14]],'#f0e8c0');ell(g,47,17,1.8,2,'#ffe14a');
    if(anim==='attack'){ell(g,60,22,5+p*4,4+p*3,'rgba(255,200,60,0.8)');}g.restore();return}
  g.restore()}
function buildMonSheet(arch,c1,c2){
  const sheet=mkc(4*64,MANIMS.length*64),sg=sheet.getContext('2d'),tmp=mkc(64,64),tg=tmp.getContext('2d');
  MANIMS.forEach(([an,n],ai)=>{for(let f=0;f<n;f++){drawMon(tg,arch,c1,c2,an,f,n);crisp(tmp,140);outline(tmp,[22,14,32]);sg.drawImage(tmp,f*64,ai*64)}});
  return sheet}

/* ---------- ISO TILES & OBJECTS ---------- */
function shade(hex,k){const n=parseInt(hex.slice(1),16);const r=clamp(((n>>16)&255)*k,0,255),g=clamp(((n>>8)&255)*k,0,255),b=clamp((n&255)*k,0,255);return `rgb(${r|0},${g|0},${b|0})`}
const TS=44;
function mkTile(col,seed,opts={}){
  const c=mkc(TS,TS),g=c.getContext('2d');let s=seed*977+3;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  g.fillStyle=col;g.fillRect(0,0,TS,TS);
  const n=opts.n||40;for(let i=0;i<n;i++){const x=R()*TS,y=R()*TS,k=R()<0.5?0.9:1.1;g.fillStyle=shade(opts.base||col,k);g.fillRect(x|0,y|0,2,2)}
  if(opts.dots){for(let i=0;i<(opts.nd||6);i++){g.fillStyle=opts.dots;g.fillRect((R()*(TS-4)+2)|0,(R()*(TS-5)+2)|0,1,3)}}
  if(opts.crack){g.strokeStyle=opts.crack;g.lineWidth=1;g.beginPath();let x=R()*30+6,y=R()*20+4;g.moveTo(x,y);for(let i=0;i<4;i++){x+=R()*8-2;y+=R()*8-1;g.lineTo(x,y)}g.stroke()}
  return c}
function mkObj(kind,pal,seed){
  const c=mkc(64,96),g=c.getContext('2d');let s=seed*31+7;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  g.translate(32,88);
  const blob=(x,y,r,col)=>ell(g,x,y,r,r*0.9,col);
  if(kind==='tree'||kind==='pine'){const dark=kind==='pine';
    lim(g,0,0,0,-26,7,'#5a3a1e');lim(g,-1,0,-1,-26,3,'#7a5230');
    if(!dark){for(const [x,y,r,k] of [[-10,-34,13,0.8],[10,-36,13,0.85],[0,-46,15,1],[-6,-52,11,1.1],[8,-54,10,1.1]])blob(x,y,r,shade(pal.g[0],k*0.85))}
    else for(let i=0;i<4;i++)poly(g,[[-17+i*2,-14-i*14],[17-i*2,-14-i*14],[0,-34-i*14]],shade(pal.g[0],0.55+i*0.12))}
  else if(kind==='cactus'){lim(g,0,0,0,-40,12,'#3a8a3a');lim(g,0,0,0,-40,5,'#5ab05a');lim(g,0,-16,-14,-16,6,'#3a8a3a');lim(g,-14,-16,-14,-30,6,'#3a8a3a');lim(g,0,-24,14,-24,6,'#3a8a3a');lim(g,14,-24,14,-38,6,'#3a8a3a');ell(g,0,-42,4,2,'#ff7ab0')}
  else if(kind==='deadtree'){lim(g,0,0,0,-34,8,'#4a3a2a');lim(g,0,-20,-16,-40,5,'#4a3a2a');lim(g,0,-26,14,-46,5,'#4a3a2a');lim(g,-16,-40,-22,-52,3,'#4a3a2a');lim(g,14,-46,20,-58,3,'#4a3a2a');lim(g,0,-34,2,-58,4,'#4a3a2a')}
  else if(kind==='rock'){poly(g,[[-18,0],[-14,-20],[-2,-30],[12,-24],[18,0]],'#4a3a3a');poly(g,[[-14,-20],[-2,-30],[6,-14],[-8,-6]],'#6a5252');poly(g,[[6,-14],[12,-24],[18,0],[8,-2]],'#2a2020');lim(g,-2,-28,2,-12,1.6,'#ff6a1a')}
  else if(kind==='icecrystal'){for(const [x,h,w,k] of [[-9,34,7,0.9],[0,48,9,1.1],[10,28,6,0.8]]){poly(g,[[x-w,0],[x,-h],[x+w,0]],`rgba(${(150*k)|0},${(210*k)|0},255,1)`);poly(g,[[x-w,0],[x,-h],[x-1,0]],'rgba(255,255,255,0.7)')}}
  else if(kind==='darkcrystal'){for(const [x,h,w,k] of [[-8,36,7,0.8],[2,52,9,1],[12,30,6,0.7]]){poly(g,[[x-w,0],[x,-h],[x+w,0]],`rgb(${(110*k)|0},${(50*k)|0},${(190*k)|0})`);poly(g,[[x,-h],[x+w,0],[x+2,0]],`rgb(${(60*k)|0},${(20*k)|0},${(120*k)|0})`);poly(g,[[x-w,0],[x,-h],[x-2,0]],'rgba(220,160,255,0.6)')}}
  else{/* pillar/building */poly(g,[[-26,0],[-26,-40],[0,-52],[0,-12]],'#8a8272');poly(g,[[26,0],[26,-40],[0,-52],[0,-12]],'#a8a090');poly(g,[[-26,-40],[0,-52],[26,-40],[0,-28]],'#c04a3a');for(let i=0;i<3;i++)rect(g,-20+i*6,-24+i*3,3,5,'#403830')}
  crisp(c,128);outline(c,[22,14,32]);return c}

/* ---------- VFX SHEETS (8 frames x 64) ---------- */
const VFN=8;
function jag(g,x1,y1,x2,y2,n,amp,seed){let s=seed*131+11;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};g.beginPath();g.moveTo(x1,y1);for(let i=1;i<n;i++){const t=i/n;g.lineTo(lerp(x1,x2,t)+(R()-.5)*amp*(x1===x2?2:0),lerp(y1,y2,t)+(R()-.5)*amp*(y1===y2?2:0))}g.lineTo(x2,y2);g.stroke()}
const VF={
 slash(g,t,c){const head=-1.3+2.6*Math.min(1,t*1.5);for(let i=0;i<9;i++){const a1=head-i*0.2,a2=a1-0.22;g.globalAlpha=Math.max(0,1-i*0.11)*(t>0.7?(1-t)/0.3:1);g.strokeStyle=i<2?c[0]:i<5?c[1]:c[2];g.lineWidth=8-i*0.7;g.lineCap='round';g.beginPath();g.arc(16,32,23,a2,a1);g.stroke()}},
 ring(g,t,c){const r=5+t*26;g.globalAlpha=0.28*(1-t);ell(g,32,32,r,r,c[2]);g.globalAlpha=1-t*0.5;g.strokeStyle=c[1];g.lineWidth=7*(1-t)+2;g.beginPath();g.arc(32,32,r,0,7);g.stroke();g.strokeStyle=c[0];g.lineWidth=2;g.beginPath();g.arc(32,32,Math.max(1,r-3),0,7);g.stroke()},
 burst(g,t,c){const e=Math.sin(Math.min(1,t*1.3)*Math.PI*0.65);g.globalAlpha=1-t*0.6;ell(g,32,32,6+e*20,6+e*20,c[2]);ell(g,32,32,4+e*15,4+e*15,c[1]);ell(g,32,32,2+e*8*(1-t),2+e*8*(1-t),c[0]);
  g.strokeStyle=c[1];g.lineWidth=2;g.lineCap='round';for(let i=0;i<10;i++){const a=i/10*Math.PI*2+0.3,r0=10+t*18,r1=r0+8*(1-t);g.beginPath();g.moveTo(32+Math.cos(a)*r0,32+Math.sin(a)*r0);g.lineTo(32+Math.cos(a)*r1,32+Math.sin(a)*r1);g.stroke()}},
 nova(g,t,c){const r=6+t*26;const gr=g.createRadialGradient(32,32,0,32,32,r);gr.addColorStop(0,c[0]);gr.addColorStop(0.5,c[1]);gr.addColorStop(1,c[2]);g.globalAlpha=(1-t)*0.9;g.fillStyle=gr;g.beginPath();g.arc(32,32,r,0,7);g.fill();g.globalAlpha=1-t;g.strokeStyle=c[0];g.lineWidth=2;g.beginPath();g.arc(32,32,r,0,7);g.stroke()},
 beam(g,t,c){const h=8+Math.sin(Math.min(1,t*1.1)*Math.PI)*10;g.globalAlpha=t>0.75?(1-t)/0.25:1;g.fillStyle=c[2];g.fillRect(0,32-h*0.9,64,h*1.8);g.fillStyle=c[1];g.fillRect(0,32-h*0.6,64,h*1.2);g.fillStyle=c[0];g.fillRect(0,32-h*0.25,64,h*0.5);ell(g,2,32,6,h*0.7,c[1]);ell(g,62,32,6,h*0.7,c[1])},
 zap(g,t,c){g.globalAlpha=t>0.7?(1-t)/0.3:1;g.lineCap='round';g.lineJoin='round';for(const [w,col] of [[7,c[2]],[3.5,c[1]],[1.6,c[0]]]){g.strokeStyle=col;g.lineWidth=w;jag(g,0,32,64,32,9,18,Math.floor(t*8)+1)}},
 strike(g,t,c){g.globalAlpha=t>0.6?(1-t)/0.4:1;g.lineCap='round';g.lineJoin='round';const w=1+(t<0.3?1:0);for(const [ww,col] of [[8*w,c[2]],[4*w,c[1]],[2*w,c[0]]]){g.strokeStyle=col;g.lineWidth=ww;jag(g,32,0,32,52,8,16,Math.floor(t*4)+3)}ell(g,32,52,14*(1-t*0.4),5,c[2]);ell(g,32,52,8,3,c[0])},
 orb(g,t,c){const fl=Math.sin(t*Math.PI*2);for(let i=5;i>=1;i--){g.globalAlpha=0.5-i*0.07;ell(g,36-i*5.5,32+Math.sin(t*6+i)*1.5,7-i*0.8,7-i*0.8,c[2])}g.globalAlpha=0.4;ell(g,40,32,13+fl,13+fl,c[2]);g.globalAlpha=1;ell(g,40,32,8,8,c[1]);ell(g,40,32,5,5,c[0]);for(let i=0;i<4;i++){g.fillStyle=c[1];g.fillRect(20-i*3+(t*20|0)%5,29+((i*7+(t*9|0))%7),2,2)}},
 arrow(g,t,c){g.globalAlpha=0.5;g.strokeStyle=c[1];g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(2,32);g.lineTo(44,32);g.stroke();g.globalAlpha=0.8;g.strokeStyle=c[1];g.beginPath();g.moveTo(14,30);g.lineTo(46,30);g.moveTo(10,34);g.lineTo(46,34);g.stroke();g.globalAlpha=1;lim(g,20,32,56,32,2.4,c[2]);poly(g,[[54,28],[63,32],[54,36]],c[0]);poly(g,[[20,32],[14,27],[18,32],[14,37]],c[1]);ell(g,60,32,2+Math.sin(t*6.28)*0.6,2,c[0])},
 shard(g,t,c){g.globalAlpha=0.35;ell(g,30,32,20,6,c[2]);g.globalAlpha=1;poly(g,[[62,32],[34,25],[6,32],[34,39]],c[2]);poly(g,[[62,32],[34,27.5],[10,32],[34,36.5]],c[1]);poly(g,[[56,32],[34,29.5],[16,32]],c[0]);for(let i=0;i<4;i++){g.fillStyle=c[0];g.fillRect(8+((i*13+(t*30|0))%40),24+((i*5)%16),2,2)}},
 blade(g,t,c){g.globalAlpha=0.4;g.strokeStyle=c[2];g.lineWidth=14;g.lineCap='round';g.beginPath();g.arc(10,32,28,-0.95,0.95);g.stroke();g.globalAlpha=1;g.strokeStyle=c[1];g.lineWidth=8;g.beginPath();g.arc(10,32,28,-0.9,0.9);g.stroke();g.strokeStyle=c[0];g.lineWidth=3;g.beginPath();g.arc(12,32,27,-0.8,0.8);g.stroke()},
 pillar(g,t,c){const w=(5+14*Math.sin(Math.min(1,t*1.15)*Math.PI*0.8)),a=t>0.6?(1-t)/0.4:1;g.globalAlpha=a*0.6;g.fillStyle=c[2];g.fillRect(32-w,2,w*2,54);g.globalAlpha=a;g.fillStyle=c[1];g.fillRect(32-w*0.65,2,w*1.3,54);g.fillStyle=c[0];g.fillRect(32-w*0.28,2,w*0.56,54);ell(g,32,56,w+4,5,c[1]);for(let i=0;i<6;i++){g.fillStyle=c[0];g.fillRect(24+((i*9+t*40)|0)%16,50-((t*40+i*11)%46)|0,2,2)}},
 meteor(g,t,c){if(t<0.55){const u=t/0.55,x=lerp(60,32,u),y=lerp(-4,40,u);for(let i=6;i>=1;i--){g.globalAlpha=0.6-i*0.08;ell(g,x+i*4.5,y-i*5,9-i,9-i,c[2])}g.globalAlpha=1;ell(g,x,y,10,10,c[1]);ell(g,x,y,6,6,c[0])}else{const u=(t-0.55)/0.45;VF.burst(g,u,c)}},
 aura(g,t,c){for(let i=0;i<3;i++){const u=(t+i/3)%1;g.globalAlpha=(1-u)*0.9;g.strokeStyle=i===1?c[0]:c[1];g.lineWidth=3;g.beginPath();g.ellipse(32,52-u*44,15-u*3,5,0,0,7);g.stroke()}g.globalAlpha=1;for(let i=0;i<8;i++){const u=(t*1.0+i/8)%1;g.fillStyle=c[(i%3)];g.fillRect(14+((i*17)%36),54-u*46,2,3)}},
 heal(g,t,c){g.globalAlpha=1-t*0.5;for(let i=0;i<5;i++){const u=(t+i/5)%1,x=14+((i*23)%36),y=54-u*46;g.fillStyle=i%2?c[1]:c[0];g.fillRect(x-1,y-4,3,9);g.fillRect(x-4,y-1,9,3)}g.strokeStyle=c[2];g.lineWidth=2;g.beginPath();g.ellipse(32,54,16*(0.5+t*0.5),5,0,0,7);g.stroke()},
 spikes(g,t,c){const e=t<0.5?ease(t*2):1-ease((t-0.5)*2)*0.9;for(let i=0;i<9;i++){const x=6+i*6.4,h=(14+((i*37)%13))*e,w=4;poly(g,[[x-w,48],[x+1,48-h],[x+w,48]],i%2?c[1]:c[2]);poly(g,[[x-w,48],[x+1,48-h],[x-1,48]],c[0])}ell(g,32,48,28,5,'rgba(0,0,0,0.25)')},
 tornado(g,t,c){for(let i=0;i<5;i++){const y=12+i*10,rx=6+i*4.5,ph=t*Math.PI*2+i*0.9;g.globalAlpha=0.9-i*0.1;g.strokeStyle=i%2?c[1]:c[0];g.lineWidth=3.5;g.beginPath();g.ellipse(32,y,rx,3.2,0,ph,ph+Math.PI*1.2);g.stroke()}g.globalAlpha=0.35;g.strokeStyle=c[2];g.lineWidth=2;g.beginPath();g.ellipse(32,56,22,5,0,0,7);g.stroke()},
 cloud(g,t,c){for(let i=0;i<9;i++){const a=i/9*6.28+t*6.28*(i%2?1:-1)*0.5,r=8+(i%3)*5;g.globalAlpha=0.45;ell(g,32+Math.cos(a)*r,32+Math.sin(a)*r*0.8,9+(i%3)*2,8,i%2?c[1]:c[2])}g.globalAlpha=0.6;ell(g,32,32,8,7,c[0])},
 impact(g,t,c){g.globalAlpha=1-t;ell(g,32,32,3+(1-t)*7,3+(1-t)*7,c[0]);g.strokeStyle=c[1];g.lineWidth=2.5;g.lineCap='round';for(let i=0;i<8;i++){const a=i/8*6.28+0.2,r0=4+t*14,r1=r0+7*(1-t);g.beginPath();g.moveTo(32+Math.cos(a)*r0,32+Math.sin(a)*r0);g.lineTo(32+Math.cos(a)*r1,32+Math.sin(a)*r1);g.stroke()}g.globalAlpha=(1-t)*0.5;ell(g,32,32,12*t+4,12*t+4,c[2])},
 thrust(g,t,c){const a=t>0.6?(1-t)/0.4:1;g.globalAlpha=a*0.5;poly(g,[[2,32],[60,26],[60,38]],c[2]);g.globalAlpha=a;poly(g,[[10,32],[62,29],[62,35]],c[1]);poly(g,[[20,32],[63,31],[63,33]],c[0]);for(let i=0;i<4;i++){g.fillStyle=c[1];g.fillRect(4+i*5,20+((i*11)%24),12+i*2,1.6)}},
 flame(g,t,c){for(let i=0;i<6;i++){const x=8+i*9.5,h=22+((i*13)%12)+Math.sin(t*6.28*2+i*1.7)*6;g.globalAlpha=0.95;poly(g,[[x-6,54],[x,54-h],[x+6,54]],c[2]);poly(g,[[x-4,54],[x+1,54-h*0.75],[x+4,54]],c[1]);poly(g,[[x-2,54],[x+1,54-h*0.45],[x+2.5,54]],c[0])}},
 cross(g,t,c){const a=t>0.6?(1-t)/0.4:1,p=Math.min(1,t*2.2);g.lineCap='round';for(const [x1,y1,x2,y2] of [[8,8,56,56],[56,8,8,56]]){const ex=lerp(x1,x2,p),ey=lerp(y1,y2,p);for(const [w,col,al] of [[9,c[2],.5],[5,c[1],1],[2,c[0],1]]){g.globalAlpha=a*al;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(ex,ey);g.stroke()}}g.globalAlpha=a;ell(g,32,32,4+(1-t)*5,4+(1-t)*5,c[0])},
 crescent(g,t,c){const a=t>0.65?(1-t)/0.35:1,x=lerp(8,44,Math.min(1,t*1.6));g.globalAlpha=a;for(const [r,col,w] of [[20,c[2],9],[19,c[1],5],[18,c[0],2]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.arc(x,32,r,-1.1,1.1);g.stroke()}for(let i=0;i<5;i++){g.globalAlpha=a*(1-i*.18);g.fillStyle=c[1];g.fillRect(x-14-i*4,31-i*3+((i*5)%7),3,2)}},
 shield(g,t,c){const p=0.5+0.5*Math.sin(t*Math.PI*2),r=22+p*2;for(let i=0;i<6;i++){const a1=i/6*6.283+t*1.2,a2=a1+0.9;g.globalAlpha=0.9;g.strokeStyle=i%2?c[1]:c[0];g.lineWidth=3;g.lineCap='round';g.beginPath();g.ellipse(32,36,r,r*0.62,0,a1,a2);g.stroke()}g.globalAlpha=0.16+p*0.1;ell(g,32,36,r,r*.62,c[2]);g.globalAlpha=1;for(let i=0;i<6;i++){const a=i/6*6.283+t*1.2;g.fillStyle=c[0];g.fillRect(32+Math.cos(a)*r-1,36+Math.sin(a)*r*.62-1,3,3)}},
 rune(g,t,c){g.lineCap='round';for(let k=0;k<2;k++){const r=k?15:24,rot=t*6.283*(k?-1:1);g.globalAlpha=.9;g.strokeStyle=k?c[0]:c[1];g.lineWidth=2;g.beginPath();g.ellipse(32,38,r,r*.5,0,0,6.283);g.stroke();for(let i=0;i<(k?4:8);i++){const a=rot+i/(k?4:8)*6.283;const x=32+Math.cos(a)*r,y=38+Math.sin(a)*r*.5;g.fillStyle=c[k?1:0];g.fillRect(x-1.5,y-2.5,3,5)}}g.globalAlpha=.3+.2*Math.sin(t*6.283);ell(g,32,38,24,12,c[2]);g.globalAlpha=1;for(let i=0;i<4;i++){const u=(t+i/4)%1;g.fillStyle=c[0];g.fillRect(20+i*8,38-u*30,2,3)}},
 chevrons(g,t,c){for(let i=0;i<4;i++){const u=(t+i/4)%1,y=56-u*50;g.globalAlpha=(1-u)*0.95;for(const [w,col] of [[5,c[2]],[2.4,c[0]]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(18,y+6);g.lineTo(32,y-4);g.lineTo(46,y+6);g.stroke()}}g.globalAlpha=.4*(1-t);ell(g,32,56,18,5,c[1])},
 vortex(g,t,c){for(let i=0;i<4;i++){g.globalAlpha=.85-i*.12;g.strokeStyle=[c[0],c[1],c[1],c[2]][i];g.lineWidth=3-i*.4;g.beginPath();for(let k=0;k<=40;k++){const u=k/40,a=u*9+t*6.283+i*1.6,r=2+u*(26-i*3);const x=32+Math.cos(a)*r,y=32+Math.sin(a)*r*.8;k?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}g.globalAlpha=1;ell(g,32,32,6+Math.sin(t*12)*1,6,c[2]);ell(g,32,32,3,3,c[0])},
 crystals(g,t,c){const e=t<0.5?ease(t*2):1-ease((t-.5)*2)*.8;for(let i=0;i<7;i++){const x=7+i*8.4,h=(16+((i*53)%17))*e,w=3.4;poly(g,[[x-w,50],[x+((i%2)?1.5:-1.5),50-h],[x+w,50]],c[2]);poly(g,[[x-w,50],[x+((i%2)?1.5:-1.5),50-h],[x,50]],c[1]);lim(g,x-1,50-h*.2,x+((i%2)?1:-1),50-h*.85,1,c[0])}ell(g,32,50,28,5,'rgba(120,200,255,.25)');for(let i=0;i<6;i++){g.fillStyle=c[0];g.fillRect(8+((i*11+t*50)%48),14+((i*7)%22),2,2)}},
 fireburst(g,t,c){const e=Math.min(1,t*1.5);g.globalAlpha=1-t*.7;ell(g,32,34,8+e*22,7+e*18,c[2]);ell(g,32,34,5+e*16,4+e*13,c[1]);ell(g,32,34,2+e*8*(1-t),2+e*7*(1-t),c[0]);for(let i=0;i<8;i++){const a=i/8*6.283+.2,r=10+e*16,l=10+((i*7)%8);g.globalAlpha=1-t;poly(g,[[32+Math.cos(a-.25)*r,34+Math.sin(a-.25)*r],[32+Math.cos(a)*(r+l*(1-t*.5)),34+Math.sin(a)*(r+l*(1-t*.5))],[32+Math.cos(a+.25)*r,34+Math.sin(a+.25)*r]],i%2?c[1]:c[2])}},
 shadow(g,t,c){for(let i=0;i<5;i++){const u=i/5;g.globalAlpha=(1-t*.7)*(.7-u*.55);ell(g,52-u*40-t*8,34+Math.sin(u*5)*3,9-u*4,13-u*5,i%2?c[2]:c[1])}g.globalAlpha=1-t;for(let i=0;i<6;i++){g.fillStyle=c[i%3];g.fillRect(14+((i*9+t*30)%36),22+((i*13)%22),3,2)}lim(g,60,28,6,32,1.5,c[0])},
 wings(g,t,c){const a=t>0.7?(1-t)/0.3:1,sp=0.4+Math.min(1,t*1.6)*0.6;g.globalAlpha=a;for(const s of [-1,1])for(let i=0;i<5;i++){const ang=-0.2-i*0.28*sp,L=26-i*3;const x=32,y=34;const ex=x+s*Math.cos(ang)*L,ey=y+Math.sin(ang)*L*.9;g.lineCap='round';lim(g,x,y,ex,ey,6-i*.7,c[2]);lim(g,x,y,x+(ex-x)*.92,y+(ey-y)*.92,3.4-i*.4,c[1]);lim(g,x+(ex-x)*.2,y+(ey-y)*.2,x+(ex-x)*.8,y+(ey-y)*.8,1,c[0])}ell(g,32,34,5,5,c[0])},
 bubbles(g,t,c){for(let i=0;i<9;i++){const u=(t*.8+i/9)%1,x=14+((i*19)%38)+Math.sin(u*9+i)*3,y=52-u*44,r=2+(i%3)*1.6;g.globalAlpha=(1-u)*.9;g.strokeStyle=c[1];g.lineWidth=1.6;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.fillStyle=c[0];g.fillRect(x-r*.5,y-r*.5,1.5,1.5)}g.globalAlpha=.3;ell(g,32,54,20,5,c[2]);for(let i=0;i<4;i++){g.globalAlpha=.7;g.fillStyle=c[2];g.fillRect(14+i*11,50-((t*40+i*9)%14),2,5)}},
 starflare(g,t,c){const e=Math.sin(Math.min(1,t*1.2)*Math.PI*.85),a=1-t*.5;g.globalAlpha=a;for(const [L,w,col] of [[28*e+4,6,c[2]],[22*e+3,3.2,c[1]],[14*e+2,1.6,c[0]]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';for(let k=0;k<4;k++){const an=k*Math.PI/2+t*.6;g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(an)*L,32+Math.sin(an)*L);g.stroke()}}ell(g,32,32,5+e*5,5+e*5,c[1]);ell(g,32,32,3,3,c[0]);for(let i=0;i<8;i++){const an=i/8*6.283+t*2,r=14+e*14;g.fillStyle=c[0];g.fillRect(32+Math.cos(an)*r,32+Math.sin(an)*r,2,2)}},
 slam(g,t,c){const e=Math.min(1,t*1.8),a=1-Math.max(0,t-.5)*2;g.globalAlpha=a*.5;ell(g,32,40,6+e*26,3+e*12,c[2]);g.globalAlpha=a;g.strokeStyle=c[1];g.lineWidth=3;g.beginPath();g.ellipse(32,40,6+e*26,3+e*12,0,0,7);g.stroke();g.strokeStyle=c[0];g.lineWidth=2;g.lineCap='round';for(let i=0;i<9;i++){const an=i/9*6.283+.3,r0=4+e*8,r1=r0+6+e*14;g.beginPath();g.moveTo(32+Math.cos(an)*r0,40+Math.sin(an)*r0*.45);g.lineTo(32+Math.cos(an)*r1+((i*3)%4)-2,40+Math.sin(an)*r1*.45);g.stroke()}for(let i=0;i<7;i++){const u=Math.min(1,t*1.4);g.fillStyle=c[i%2];g.fillRect(32+Math.cos(i*.9)*(8+u*18),40-u*(8+((i*5)%14))+Math.sin(i)*4,3,3)}},
 arrowfire(g,t,c){g.globalAlpha=.9;for(let i=0;i<6;i++){const x=8+i*5,h=6-i*.6;poly(g,[[x,32],[x-5,32-h],[x-9,32],[x-5,32+h]],i<2?c[0]:i<4?c[1]:c[2])}lim(g,16,32,52,32,2.4,'#6a4a2a');poly(g,[[50,28],[62,32],[50,36]],c[0]);ell(g,56,32,3,3,c[1])},
 arrowice(g,t,c){g.globalAlpha=.4;poly(g,[[2,32],[24,28],[24,36]],c[2]);g.globalAlpha=1;poly(g,[[12,32],[34,28],[62,32],[34,36]],c[2]);poly(g,[[20,32],[36,29.5],[60,32],[36,34.5]],c[1]);lim(g,26,32,54,32,1,c[0]);for(let i=0;i<4;i++){g.fillStyle=c[0];g.fillRect(6+i*6+((t*20)|0)%4,26+((i*5)%12),2,2)}},
 arrowbolt(g,t,c){g.globalAlpha=.8;g.lineCap='round';g.lineJoin='round';for(const [w,col] of [[5,c[2]],[2,c[0]]]){g.strokeStyle=col;g.lineWidth=w;jag(g,4,32,46,32,6,8,Math.floor(t*8)+2)}lim(g,22,32,54,32,2.2,c[1]);poly(g,[[52,28],[63,32],[52,36]],c[0])},
 arrowlong(g,t,c){g.globalAlpha=.35;g.fillStyle=c[2];g.fillRect(0,29,64,6);g.globalAlpha=1;g.fillStyle=c[1];g.fillRect(2,31,56,2);g.fillStyle=c[0];g.fillRect(10,31.5,48,1);poly(g,[[54,28],[64,32],[54,36]],c[0]);ell(g,60,32,4,4,c[1]);for(let i=0;i<5;i++){g.fillStyle=c[0];g.fillRect(6+i*10,28+((i*3)%7),2,1)}},
 drop(g,t,c){if(t<0.6){const u=t/0.6;g.globalAlpha=0.9;lim(g,32,-30+u*80,32,-10+u*80,3,c[2]);lim(g,32,-14+u*80,32,10+u*80,3,c[1]);poly(g,[[29,10+u*80],[35,10+u*80],[32,18+u*80]],c[0])}else VF.impact(g,(t-0.6)/0.4,c)}
};
const VFX_CACHE={};
function vfxSheet(kind,c1,c2,c3){const key=kind+c1+c2+c3;if(VFX_CACHE[key])return VFX_CACHE[key];
  const sheet=mkc(VFN*64,64),sg=sheet.getContext('2d'),tmp=mkc(64,64),tg=tmp.getContext('2d');const fn=VF[kind]||VF.burst;
  for(let f=0;f<VFN;f++){tg.clearRect(0,0,64,64);tg.save();tg.globalAlpha=1;fn(tg,f/(VFN-1),[c1,c2,c3]);tg.restore();crisp(tmp,70,3);sg.drawImage(tmp,f*64,0)}
  return VFX_CACHE[key]={canvas:sheet,kind}}
function skillVfx(sk){const f=sk.fx||['burst','#fff','#ff0','#f80'];return vfxSheet(f[0],f[1],f[2],f[3])}
function skillPj(sk){const f=sk.pj;return f?vfxSheet(f[0],f[1],f[2],f[3]):null}
const ICON_CACHE={};
function skillIcon(cl,sk){const key=cl+sk.id;if(ICON_CACHE[key])return ICON_CACHE[key];
  const c=mkc(40,40),g=c.getContext('2d');g.fillStyle='#1b1626';g.fillRect(0,0,40,40);
  let f=sk.fx||['burst','#fff','#ff0','#f80'];if(sk.t==='pas'){let h=0;for(const ch of Object.keys(sk.bf)[0]+sk.id)h=(h*31+ch.charCodeAt(0))%360;f=['aura','#ffffff',`hsl(${h},85%,62%)`,`hsl(${h},70%,38%)`]}const sh=vfxSheet(sk.t==='pas'?'aura':f[0],f[1],f[2],f[3]);
  const fr=sk.k==='proj'&&sk.pj?skillPj(sk):sh;const fi=(fr.kind==='orb'||fr.kind==='arrow'||fr.kind==='shard'||fr.kind==='blade'||fr.kind==='aura'||fr.kind==='cloud'||fr.kind==='flame'||fr.kind==='heal')?3:Math.min(4,3);
  g.imageSmoothingEnabled=false;g.drawImage(fr.canvas,fi*64,0,64,64,-2,-2,44,44);
  if(sk.t==='pas'){g.strokeStyle='#ffe27a';g.lineWidth=2;g.strokeRect(1,1,38,38)}
  return ICON_CACHE[key]=c}
/* item icons */
const IC_CACHE={};
function itemIcon(it){const key=it.k==='eq'?'eq'+it.slot+(it.cls||'')+it.rar:it.k+(it.kind||it.id)+(it.tier||0);if(IC_CACHE[key])return IC_CACHE[key];
  const c=mkc(32,32),g=c.getContext('2d');const col=it.k==='eq'?RAR[it.rar].c:'#fff';
  g.translate(16,16);
  if(it.k==='eq'){const s=it.slot;
    if(s==='weapon'){if(it.cls==='sword'){lim(g,-9,9,8,-8,4,'#aab6cc');lim(g,-9,9,8,-8,1.6,'#fff');lim(g,-9,3,-3,9,3,'#f2c94c');lim(g,-12,12,-9,9,3,'#6a4a2a')}
      else if(it.cls==='archer'){g.strokeStyle='#8a5a2b';g.lineWidth=3;g.beginPath();g.arc(-4,0,13,-1.1,1.1);g.stroke();lim(g,-4+13*Math.cos(1.1),13*Math.sin(1.1),-4+13*Math.cos(1.1),-13*Math.sin(1.1),1,'#eee');lim(g,-8,0,10,0,1.6,'#d8c8a0')}
      else{lim(g,-10,11,6,-5,3,'#7a4a24');ell(g,8,-8,5,5,'#6ff3ff');ell(g,7,-9,1.6,1.6,'#fff')}}
    else if(s==='head'){ell(g,0,0,10,9,'#aab6cc');rect(g,-10,0,20,8,'#aab6cc');rect(g,-6,0,12,3,'#1a1a28');lim(g,0,-9,-8,-3,3,'#c23a45')}
    else if(s==='body'){poly(g,[[-11,-9],[11,-9],[8,11],[-8,11]],'#8fa0bd');poly(g,[[-3,-9],[3,-9],[2,11],[-2,11]],'#c23a45');ell(g,-10,-8,4,3,'#b9c6dc');ell(g,10,-8,4,3,'#b9c6dc')}
    else if(s==='boots'){poly(g,[[-9,-9],[-1,-9],[-1,4],[7,4],[7,9],[-9,9]],'#6a4a2a');poly(g,[[1,-9],[9,-9],[9,9],[1,9]],'#8a5a2b')}
    else if(s==='ring'){g.strokeStyle='#f2c94c';g.lineWidth=4;g.beginPath();g.arc(0,3,8,0,7);g.stroke();ell(g,0,-6,4,4,col)}
    else{g.strokeStyle='#caa860';g.lineWidth=2;g.beginPath();g.arc(0,-3,9,0.3,2.84);g.stroke();poly(g,[[0,2],[5,8],[0,14],[-5,8]],col)}}
  else if(it.k==='pot'){const hp=it.kind==='hp';ell(g,0,4,8,9,hp?'#d03a4a':'#3a6ad0');rect(g,-3,-10,6,6,'#cfd8e0');rect(g,-4,-11,8,2,'#8a5a2b');ell(g,-3,2,2,3,'rgba(255,255,255,.6)')}
  else if(it.k==='mat'){if(it.id==='stone'){poly(g,[[0,-11],[9,-2],[5,10],[-5,10],[-9,-2]],'#8fd0ff');poly(g,[[0,-11],[9,-2],[0,0]],'#d8f0ff')}else{rect(g,-9,-8,18,16,'#f0e4b8');rect(g,-9,-8,18,3,'#c0a060');rect(g,-9,5,18,3,'#c0a060');ell(g,0,0,4,4,'#ffe27a')}}
  g.translate(-16,-16);crisp(c,128);outline(c,[20,12,28]);return IC_CACHE[key]=c}
