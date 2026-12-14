// Each backdrop is an independent sheet of cut paper. Distances are in CSS pixels.
(() => {
'use strict';
const get = s => document.querySelector(s);
const stage = get('.theater'), canvas = get('#landscape'), output = canvas.getContext('2d', {alpha:false});
const stops = [...document.querySelectorAll('#stops button')];
const clusters = [...document.querySelectorAll('.constellation')];
const projects = [...document.querySelectorAll('[data-star]')];
const play = get('#play'), next = get('#next'), prev = get('#prev');
const portrait = matchMedia('(max-width:760px), (max-aspect-ratio:9/10)');
const quiet = matchMedia('(prefers-reduced-motion:reduce)');
const {sin,cos,min,max,PI,pow,abs,exp,sqrt,floor} = Math;
const tau=2*PI, clamp=x=>min(1,max(0,x)), mix=(a,b,x)=>a+(b-a)*x;
const ease=t=>t*t*(3-2*t);
let seed=7;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const range=(a,b)=>mix(a,b,rand());
const field=Float32Array.from({length:65536},()=>rand()*2-1);
function noise(x,y=0) {
  const i=floor(x),j=floor(y),n=(i+j*193)&65535,a=ease(x-i),b=ease(y-j);
  return mix(mix(field[n],field[n+1&65535],a),mix(field[n+193&65535],field[n+194&65535],a),b);
}
function fbm(x,y,oct=6) {
  let out=0,a=.62;
  for(let i=0;i<oct;i++){
    out+=a*noise(x,y);
    const xx=x*1.68-y*1.15+4;
    y=y*1.68+x*1.15+15; x=xx; a*=.55;
  }
  return out;
}
let c=output,W,H,S,dpr,mobile,horizon,ground,sceneX;
let sky,ranges,woods,coast,front,fudan,shade,grain,stars,lights,points,route,curtain;
function sheet(w,h,paint,ratio=dpr) {
  const el=document.createElement('canvas'), old=c;
  el.width=Math.ceil(w*ratio);el.height=Math.ceil(h*ratio);
  c=el.getContext('2d'); c.scale(ratio,ratio);c.lineJoin='round';c.lineCap='round';
  paint(); c=old;
  return {el,w,h};
}
function stamp(layer,x=0,y=0){c.drawImage(layer.el,x,y,layer.w,layer.h)}
function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function wash(y1,y2,...colors){
  const g=c.createLinearGradient(0,y1,0,y2);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function halo(x,y,r,col,ry=r) {
  if(r<=0||ry<=0)return;
  c.save();c.translate(x,y);c.scale(r,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  rect(-1,-1,2,2,g);c.restore();
}
function circle(x,y,r,col,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(col){c.fillStyle=col;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function path(p,fill,stroke,width=1) {
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function stroke(p,color,w){path(p,null,color,w)}
function shape(d,fill,line,w=1) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
}
function sparkle(x,y,size,color) {
  c.save(); c.translate(x,y);c.scale(size,size);
  shape('M0 -1.18 Q.035 -.10 .13 -.085 L.82 0 Q.06 .055 .055 .16 L0 1.18 Q-.045 .12 -.13 .085 L-.82 0 Q-.055 -.055 -.054 -.16 Z',color);
  c.restore();
}

// A band of irregular dust, fine pinholes and backlit haze.
function paintSky(){
  rect(0,0,W,H,wash(0,horizon,'#050c1e','#0e1c39','#203965','#55719a','#b9cbdd'));
  const sw=Math.round(min(W*1.2,1680)), sh=Math.round(sw*horizon/W);
  const clouds=document.createElement('canvas'); clouds.width=sw;clouds.height=sh;
  const ctx=clouds.getContext('2d'), img=ctx.createImageData(sw,sh), data=img.data;
  for(let j=0,k=0;j<sh;j++){
    const v=j/sh;
    for(let i=0;i<sw;i++,k+=4){
      const u=i/sw, x=u*W/H, y=v*horizon/H;
      const a=fbm(5*x,6*y), b=fbm(13*x+a,12*y-a+15,5);
      const spine=mobile?.11+u*.63:.94-.84*u;
      const d=(v-spine+a*.15+b*.052);
      const density=exp(-d*d*62)*(.68+.8*a+.46*b)*(.52+rand()*.7);
      const m=clamp((mobile?.7:clamp(.53+u*.9))*(density*.78+.38*a+.12*b+.13));
      data[k]=142+93*m;data[k+1]=180+57*m;data[k+2]=230+20*m;data[k+3]=m*148;
    }
  }
  ctx.putImageData(img,0,0);c.drawImage(clouds,0,0,W,horizon);
  halo(.70*W,horizon-.04*H,W*.45,'#e4e5fbac',H*.42);
  halo(.96*W,H*.22,W*.3,'#6576b43a',H*.45);
  for(let i=0;i<W*H*.0034;i++){
    const x=rand()*W,u=x/W;
    let v=rand();
    const dust=i%3!==0;
    if(dust) v=(mobile?.11+u*.63:.94-.84*u)+range(-.22,.22)*rand()+.09*noise(u*11);
    const y=v*horizon;
    if(v<0||v>.92)continue;
    const r=(dust?range(.13,.68):.25+pow(rand(),6)*1.16)*S;
    c.globalAlpha=range(.23,.94)*(mobile?.8:clamp(.27+u*1.5));
    if(r>1.03)halo(x,y,r*3.9,'#99ccff78');
    circle(x,y,r,i%8?'#edeeee':'#ffd49a');
  }
  c.globalAlpha=1;
  for(let i=0;i<48;i++)sparkle(rand()*W,range(.04,.54)*H,range(.9,3.3)*S,'#d5ebffbf');
}

// Three jagged silhouettes. Folded light faces belong to the same physical sheet.
function mountains(depth){
  const size=H*(mobile?.73:1), reach=W*(.065+depth*.054);
  const width=W+reach*3+90, height=size*(.42-depth*.061);
  const layer=sheet(width,height+5,()=>{
    const start=-.12*W;
    const peaks=[];
    const positions=depth===0?[.01,.22,.38,.57,.76,.94,1.13,1.37,1.59,1.79]:
       depth===1?[.07,.32,.52,.64,.87,1.05,1.23,1.45,1.68,1.96]:
       [.1,.28,.43,.7,.81,.985,1.15,1.34,1.5,1.63,1.83,2.04];
    const levels=depth===0?[.58,.64,.43,.69,.55,.9,.67,.59,.86,.7]:
       depth===1?[.38,.48,.58,.8,.52,.91,.63,.71,.84,.52]:
       [.46,.35,.69,.33,.37,.97,.44,.62,.88,.5,.8,.56];
    positions.forEach((u,i)=>peaks.push([u*W+39,levels[i]]));
    peaks.unshift([start,.2]);
    const p=[],seams=[];
    for(let j=1;j<peaks.length;j++){
      const [a,ha]=peaks[j-1],[b,hb]=peaks[j],m=mix(a,b,range(.33,.67));
      const valley=min(ha,hb)*range(.37,.74);
      for(let x=a;x<b;x+=1.3){
        const u=x<m?(x-a)/(m-a):(b-x)/(b-m);
        const h=mix(x<m?ha:hb,valley,pow(u,.9));
        const n=fbm(x/46,depth*17+3)*.086+fbm(x/10,33+depth,4)*.028;
        p.push(x,height*(1-h+n)+range(-.65,.65));
      }
      seams.push(p.length-2);
    }
    const colors=[['#526994','#809bbc','#beccdf'],['#263866','#506b97','#9aafce'],['#142549','#253c65','#7186a9']][depth];
    const bg=wash(0,height,...colors);
    path([...p,width,height+9,start,height+9],bg);
    c.save();c.clip();
    for(const i of seams){
      const x=p[i],y=p[i+1],dir=x>W*.76?-1:1,sz=(height-y)*dir;
      const edge=[x,y-3,x+.07*sz,y+(height-y)*.25,x+.18*sz,y+(height-y)*.49,
        x+.17*sz,y+(height-y)*.55,x+.57*sz,height+4];
      path([...edge,x+1.4*sz,height+10,x+1.12*sz,y-24],wash(y-3,height,'#e0edff8c','#b5ceff33','#b6d7ff00'));
      for(let n=0;n<10;n++){
        const v=range(.24,1.24);
        path([x,y,x+sz*v,height,x+sz*(v+range(.02,.16)),height],wash(y,height,n%2?'#09152923':'#f2faff25','#7691ac00'));
      }
    }
    c.restore();
    stroke(p,['#e5f3ff8a','#dceeffb0','#b7cfe6a3'][depth],1.4*S);
    for(let k=0;k<35;k++){
      const x=rand()*width,y=height*range(.52,1.14);
      halo(x,y,range(80,360)*S,'#e6f0ff30',range(6,26)*S);
    }
  });
  return {layer,reach,y:horizon-height};
}
function fir(x,y,h,color,tilt=0){
  const w=h*range(.13,.24);
  c.save();c.translate(x,y);c.rotate(tilt);
  const p=[0,-h];
  for(const side of [1,-1]){
    let outline=[];
    for(let i=1;i<=8;i++){
      const t=i/8,a=w*side*t*range(.77,1.25),b=-h+h*t*.91;
      outline.push([a*.55,b-h*.066],[a,b],[a*.55,b-h*.013]);
    }
    if(side<0)outline.reverse();
    for(const pair of outline)p.push(...pair);
    if(side>0)p.push(h*.02,-h*.18,h*.022,0,-h*.022,0,-h*.02,-h*.18);
  }
  path(p,color);c.restore();
}
function shore(){
  const w=W*1.92+80,h=H*.15;
  return sheet(w,h,()=>{
    for(let k=0;k<3;k++){
      const col=['#506789','#31486a','#192b4b'][k];
      const yAt=x=>h*(.69+.124*k+.078*noise(x/82,13*k)+.15*noise(x/237,4+k));
      const p=[];
      for(let x=0;x<w;x+=2){
        const y=yAt(x);
        if(rand()<.56)fir(x,y+3,range(5,24)*S,col);
        p.push(x,y);
      }
      path([...p,w,h,0,h],col);
      if(k===1)rect(0,0,w,h,wash(h*.38,h,'#8cacc900','#c2d5ee88'));
    }
  });
}
function lake(){
  const h=ground-horizon+H*.14;
  return sheet(W,h,()=>{
    rect(0,0,W,h,wash(0,h,'#889dc0','#4c628d','#273f68','#1f3256','#101d38'));
    for(let j=0;j<2300;j++){
      const x=rand()*W,y=pow(rand(),1.7)*h;
      rect(x,y,range(1,53)*S,range(.2,1.6)*S,j%3?'#e6efff1c':'#12274930');
    }
  });
}

// The lights of Fudan University on the far shore.
function tower(x,y,w,h){
  const side='#142342',face='#33496b',reflect='#8298ae';
  rect(x,y-h,w,h,face);rect(x+w*.75,y-h,w*.25,h,side);
  rect(x+2,y-h-6,w-4,6,side);rect(x+7,y-h-11,w-15,6,face);
  for(let j=0;j<19;j++){
    const top=y-h+4+j*(h-3)/19;
    rect(x,top-1,w,.85,'#192842');
    for(let i=0;i<8;i++){
      const left=x+1.7+i*(w-2)/8;
      rect(left,top,(w-4)/8-1.6,h/19*.57,rand()<.26?(rand()<.4?'#ffc579':'#ffe7a9'):(i<6?'#1b2b47':'#0f1c36'));
    }
  }
  for(let j=0;j<5;j++)rect(x+j*w*.185,y-h,1.6,h,reflect);
  for(let j=0;j<3;j++)rect(x-1.5,y-h+j*4,w+3,1.7,'#8396ae');
  rect(x-2,y-h-1,w+4,1.6,'#e2e5de');
  rect(x+w*.43,y-h-18,.9,9,side);
  circle(x+w*.43,y-h-18,1.2,'#ffb75f');
}
function campus() {
  halo(0,-62,228,'#ffda9a77',104);
  for(let j=0;j<38;j++){
    const x=range(-297,270),w=range(5,27),h=range(12,62);
    rect(x,-h,w,h,'#4e6280');
    for(let k=0;k<12;k++)rect(x+rand()*w,-rand()*h,1.5,1.8,'#ffdeb28a');
  }
  rect(-46,-97,92,70,'#243954');
  for(let j=0;j<9;j++)rect(-38,-93+j*6,76,1.9,j%2?'#697f95':'#f4ce8b');
  for(const h of [94,105,116]) {
    rect(-44,-h,88,3.6,'#203753');rect(-44,-h,88,1,'#deceaa');
  }
  for(let i=-40;i<=40;i+=8)rect(i,-114,1.4,19,'#243753');
  tower(-79,-24,48,127);tower(31,-24,48,127);
  rect(-101,-39,202,34,'#233752');
  for(let k=-97;k<99;k+=6)rect(k,-36,3,25,rand()<.5?'#d3a874':'#8394a2');
  for(const y of [-43,-28,-21])rect(-104,y,208,3.2,'#12223d');
  for(const x of [-160,160]){
    rect(x-37,-30,74,25,'#1b2f4a');
    for(let i=-32;i<35;i+=6)rect(x+i,-27,3,12,'#efb66b');
    path([x-47,-29,x-28,-38,x+33,-38,x+46,-29],'#13253f');
  }
  for(let x=-286;x<286;x+=4) {
    const h=abs(x)>110?range(17,55):range(7,23);
    if(rand()<.55)fir(x,0,h,'#14253f');
    else circle(x,-h*.34,h*.4,'#182944');
  }
  path([-315,0,-220,-7,-70,-11,97,-11,270,-5,320,0, 285,3,-290,2],'#0b1c35');
  for(let j=-226;j<=240;j+=29){halo(j,-9,10,'#ffbd6fab');circle(j,-9,1.3,'#fff5c7')}
}
// Backlit ridge on which the traveller walks.
function edgeAt(x){
  return (mobile? .835 : .813)*H + S*(5*sin(x*.009)+10*sin(x*.004+2)+2.2*noise(x*.033));
}
function hill(){
  const w=W*1.58+130, top=ground-H*.15;
  return sheet(w,H-top+8,()=>{
    const p=[];
    for(let x=0;x<w+3;x+=2) p.push(x,edgeAt(x)-top+range(-1.5,1.5));
    path([...p,w,H,0,H],wash(H*.12,H*.31,'#142443','#081226','#080e1c'));
    stroke(p,'#bbcbdf',1.32*S);
    for(let x=0;x<w;x+=range(9,38)*S){
      const y=edgeAt(x)-top+2;
      const d=range(7,66)*S;
      path([x,y,x+d,y+range(-2,3),x+d*.34,y+range(5,37)*S,x-22,y+50*S],'#41597942');
    }
    for(let i=0;i<w*.65;i++){
      const x=range(0,w), y=edgeAt(x)-top;
      const h=(.15+pow(noise(x*.028),2))*range(10,54)*S;
      for(let j=0;j<5;j++){
        const d=range(-5,4)*S;
        path([x+d,y+3,x+d+range(-8,4)*S,y-h*rand(),x+d+range(1,4),y+2],j===0?'#8ca5bd':'#12233e');
      }
    }
  });
}
function forest(){
  return sheet(450,520,()=>{
    for(let j=0;j<12;j++){
      const x=rand()*440;
      fir(x,484,range(165,475),'#060e1d',range(-.07,.07));
    }
    path([0,500,0,378,128,373,290,406,450,331,450,519,0,519],'#060e1d');
  });
}
function foreground(){
  return sheet(W+110,H,()=>{
    const base=H*.87;
    for(const dir of [-1,1]){
      c.save(); if(dir===-1){c.translate(W+110,0);c.scale(-1,1)}
      const wid=W*(mobile?.24:.22);
      for(let i=0;i<52;i++){
        const x=rand()*wid+38;
        const h=(1-(x-38)/wid)**2*H*range(.11,.33)+24;
        fir(x,base-(1-(x-38)/wid)*H*.04,h,'#0b1731',range(-.1,.1));
      }
      for(let i=0;i<14;i++){
        const x=rand()*wid*.69+43;
        const h=(1-(x-43)/wid)*H*range(.17,mobile?.32:.43);
        fir(x,base+8,h,'#050d20',range(-.08,.08));
      }
      path([0,base-76*S,wid*.6,base-26*S,wid+32,base-12*S,W*.43,base+58*S,W*.5+80,H,0,H],'#060e1e');
      for(let j=0;j<170;j++){
        const x=rand()*.43*W,y=base+S*range(-9,70);
        path([x,y,x+range(4,18),y-45*S*rand(),x+8,y+14],'#070f20');
      }
      c.restore();
    }
    rect(0,H*.80,W+110,H*.205,wash(.80*H,H,'#070e1e00','#070e1eb8','#0a101e'));
  });
}

// Paper puppet in profile. The shin and thigh are two rigid links, solved from
// the planted foot. The loose end of the scarf moves independently in the wind.
function traveller(x,y,height,time,phase,walk,dir){
  const ink='#070f1e',edge='#93adc9',rim='#eee7ce';
  c.save();c.translate(x,y);c.scale(height/180*dir,height/180);
  halo(0,0,56,'#0e1526cf',5);
  const bob=walk*2.2*cos(phase*2),breath=sin(time*1.8);
  function leg(front){
    const angle=phase+(front?0:PI),a=((angle/tau)%1+1)%1;
    const fx=mix(front?11:-14,a<.5?24-a*96:mix(-24,24,ease((a-.5)*2)),walk);
    const fy=-6-(a<.5?0:12*sin((a-.5)*tau))*walk;
    const hip=-86+bob,dx=fx,dy=fy-hip,L=Math.hypot(dx,dy);
    const bend=mix(front?2:3,sqrt(max(0,42.3**2-L*L*.25)),walk);
    const kx=dx*.5+bend*dy/L,ky=(hip+fy)*.5-bend*dx/L;
    const legColor=front?'#142037':'#080f1c';
    function bone(ax,ay,bx,by,w1,w2){
      c.save();c.translate(ax,ay);c.rotate(-Math.atan2(bx-ax,by-ay));
      const h=Math.hypot(bx-ax,by-ay);
      path([-w1,-3,w1,-3,w2,h+3,-w2,h+3],legColor);
      stroke([w1,0,w2,h+2],front?edge:'#5f7084',1.05);
      c.restore();
    }
    bone(0,hip,kx,ky,10,7);bone(kx,ky,fx,fy,7.5,5);
    c.save();c.translate(fx,fy);c.rotate(walk*.32*sin(a*tau));
    shape('M-6 -4 L5 -4 L8 0 L15 3 L16 6 L-7 6 Z',ink,edge,.9);c.restore();
  }
  leg(false);leg(true);
  c.translate(0,bob+breath*.9);
  // Head tilted towards the path
  c.save();c.translate(3,-160);c.rotate(-.33+.035*breath+walk*.31);
  shape('M-11 22 L-9 5 Q-16 -9 -6 -13 Q7 -21 14 -8 L14 -2 L17 3 L14 4 L13 10 L10 12 L6 11 L5 22Z','#ca9b7f',rim,1.35);
  shape('M-13 11 L-17 4 L-17 -4 L-20 -2 Q-16 -17 -7 -17 L-10 -19 Q2 -22 7 -18 L12 -19 L11 -17 Q20 -14 17 -5 L12 -8 L11 -4 L8 -9 L4 -4 L1 4 L-2 0 Q-6 -2 -5 4 L-8 8 L-9 12 Z',ink);
  shape('M-19 -3 Q-16 -17 -7 -17 L-10 -19 Q2 -22 7 -18 L12 -19 L11 -17 Q20 -14 17 -5',null,rim,1.3);
  shape('M7 -2 L12 -3 M10 -2 V0',null,'#332133',1.2);
  c.restore();
  // Far arm and coat
  shape('M4 -135 L18 -99 L13 -76 L3 -81Z',ink,edge,.85);
  shape('M-8 -144 Q7 -150 12 -135 L17 -117 L13 -96 L20 -70 L7 -68 L3 -73 L-1 -68 L-31 -71 Q-15 -100 -18 -122 Q-18 -136 -8 -144Z','#111e36',edge,1);
  shape('M3 -139 L13 -122 L9 -116 L14 -98 L2 -91 L-4 -115Z','#253956');
  shape('M12 -135 L17 -117 L13 -96 L20 -70',null,rim,1.4);
  shape('M-13 -137 Q2 -142 4 -120 L-12 -103 L-16 -111 L-3 -122 Q-3 -133 -14 -130Z','#524c50','#b69372',.6);
  // Satchel
  shape('M-16 -134 Q-28 -137 -32 -126 L-38 -100 L-34 -95 L-21 -92 L-15 -102 L-11 -126 Z','#0b1629','#8b9bb2',.95);
  shape('M-32 -127 Q-21 -127 -16 -122 L-19 -111 L-35 -114Z','#273348','#886f5e',.7);
  shape('M-24 -116 L-25 -109',null,'#e6b47b',1.8);
  c.save();c.translate(-4,-127);c.rotate(-.06+walk*.39*sin(phase));
  shape('M-5 3 L-9 27 L-3 45 L5 43 L2 25 L7 5 Q3 -11 -5 3Z','#1d2d48','#52647d',.85);
  shape('M-3 44 L-2 50 L2 53 L6 50 L5 43Z','#bd9376','#e7ceab',.65);
  c.restore();
  const tail=[];
  const curve=t=>-139-5*sin(t*7-time*3)*t+6*t-10*walk*t;
  for(let i=0;i<=30;i++){const t=i/30;tail.push(-7-t*62,curve(t))}
  for(let i=30;i>=0;i--){const t=i/30;tail.push(-7-t*62,curve(t)+6-2*t)}
  path(tail,'#cc5138','#ffad71',.56);
  shape('M-12 -148 Q-7 -144 11 -145 L13 -138 L-5 -135 L-15 -140Z','#e46640','#ffae76',.9);
  shape('M-12 -144 L-21 -134 L-9 -136 L-6 -141Z','#b73925');
  c.restore();
}

// Only the three milestones share a path. Each research area has a separate sky.
let center, radius, constellations, nearby=null, selected=null;
function placeStar(button,x,y){
  button.style.left=x+'px';button.style.top=y+'px';
  return [x,y];
}
function layOutStars(){
  const poses=mobile?[[.165,.297],[.488,.169],[.833,.236]]:
    [[.192,.342],[.468,.184],[.784,.231]];
  points=poses.map(([x,y],i)=>placeStar(stops[i],x*W,y*H));
  route=[];
  for(let i=0;i<points.length-1;i++){
    const [x,y]=points[i],[xx,yy]=points[i+1];
    for(let j=0;j<100;j++){
      const t=j/100;
      const lift=(mobile?.020:.028)*sin(PI*2*t)*H;
      route.push([mix(x,xx,t),mix(y,yy,ease(t))+lift]);
    }
  }
  route.push(points.at(-1));
  center=[sceneX,H*(mobile?.443:.494)];
  radius=mobile?min(.299*W,.146*H):min(.184*W,.207*H);
  const add=(id,dx,dy,weight)=>{
    const node=get('[data-star="'+id+'"]');
    const [x,y]=placeStar(node,center[0]+radius*dx,center[1]+radius*dy);
    return {id,node,x,y,weight};
  };
  constellations=[[],
    [add('cwa',0,0,1),add('com',-.82,-.32,.34),add('plan',.81,.3,.37)],
    [add('rsi',0,0,.72),add('generic',-.79,-.25,.32)]
  ];
}
function projectSky(i,t,alpha){
  const [cx,cy]=center, r=radius, gold=i===1;
  const tint=gold?'#ffdfa4':'#bdeaff', dust=gold?'#ffdd99':'#c9f2ff';
  c.save();
  c.translate(cx,cy);
  c.globalAlpha=alpha;
  halo(0,0,r*1.58,'#041131ed',r*1.24);
  halo(0,0,r*1.35,'#0a193e9c',r*.97);
  halo(0,0,r*.85,gold?'#dcc08e65':'#4eace27a',r*.53);
  // Thin orbital trails, independent of the route and of each other.
  const bands=gold?[[1.12,.31,-.41],[.93,.42,.46],[.77,.63,-.81],[1.05,.31,.16]]:
                   [[1.09,.32,-.53],[.87,.57,.37],[.95,.22,.31],[.79,.65,-1.13]];
  for(const [n,[a,b,rot]] of bands.entries()){
    c.save();c.rotate(rot+sin(t*.22+n)*.062);c.scale(a*r,b*r);
    const phase=t*(n%2?-.27:.22)+n*1.98;
    const grad=c.createLinearGradient(-.8,-.6,.8,.6);
    grad.addColorStop(0,tint+'50');grad.addColorStop(.42,tint+'e0');grad.addColorStop(1,tint+'5a');
    circle(0,0,1,null,grad,1.31/max(r,1));
    c.restore();
    c.save();c.rotate(rot+sin(t*.22+n)*.062);
    for(let j=0;j<16;j++){
      const f=phase-j*.016,x=a*r*cos(f),y=b*r*sin(f);
      c.globalAlpha=alpha*(1-j/16);
      circle(x,y,j===0?1.75:1.18,dust);
      if(!j){halo(x,y,10,dust+'9b');sparkle(x,y,5,'#ffffff')}
    }
    c.restore();
  }
  for(let j=0;j<570;j++){
    const a=j*2.39996+.05*t, d=r*(.11+.94*((j*213)%571)/571);
    const x=d*cos(a),y=d*sin(a)*.47+.063*r*noise(j*33);
    c.globalAlpha=alpha*(.45+.37*sin(j*75+t*1.27));
    circle(x,y-x*.29,(j%14?.64:1.3)*S,j%4?dust:'#ffffff');
  }
  c.restore();
  // Size represents the author's role. Selection only changes the ring.
  for(const {x,y,id,weight} of constellations[i]){
    const emphasis=id===nearby||id===selected;
    const rad=min(mobile?26:39,r*.25)*weight*(1+.07*sin(2.4*t+weight*8));
    c.save();c.globalAlpha=alpha;
    halo(x,y,rad*3.05,gold?'#edb2538a':'#68caff86');
    halo(x,y,rad*1.44,gold?'#ffc555c4':'#a6e8ffc4');
    if(emphasis||id==='rsi'){
      const f=(t*.46)%1;
      c.globalAlpha=alpha*(1-f);
      circle(x,y,rad*.72+f*25,null,tint,.9);c.globalAlpha=alpha;
      if(emphasis)circle(x,y,rad*.85+5,null,tint,1);
    }
    c.save();c.translate(x,y);c.rotate(PI*.25);
    sparkle(0,0,rad*.63,tint);c.restore();
    sparkle(x,y,rad*1.02,tint);sparkle(x,y,rad*.78,'#fffef1');
    circle(x,y,rad*.155,'#fffef9');
    c.restore();
  }
}
function compose(){
  W=stage.clientWidth; H=stage.clientHeight;mobile=portrait.matches;
  dpr=min(devicePixelRatio||1,2,2350/W,2050/H);
  S=min(1.6,max(.72,min(W/1220,H/755)));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  output.setTransform(dpr,0,0,dpr,0,0);output.lineCap='round';output.lineJoin='round';
  seed=149212;
  horizon=H*(mobile?.733:.68);ground=H*(mobile?.835:.813);
  sceneX=W*(mobile?.599:.739);
  layOutStars();
  sky=sheet(W,horizon+2,paintSky,min(1.55,dpr));
  ranges=[0,1,2].map(mountains);woods=shore();coast=lake();
  fudan=sheet(650,290,()=>{c.translate(325,288);campus()},min(2.5,dpr*1.5));
  front=hill();curtain=forest();
  shade=foreground();
  stars=Array.from({length:85},()=>[rand()*W,rand()*horizon*.83,range(.65,2.4)*S,rand()*6]);
  lights=Array.from({length:72},()=>[rand(),rand(),rand(),rand()]);
  const g=document.createElement('canvas');g.width=g.height=280;
  const gc=g.getContext('2d'), img=gc.createImageData(280,280);
  for(let i=0;i<img.data.length;i+=4){
    const v=rand()<.5?255:0;
    img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=rand()*20;
  }
  gc.putImageData(img,0,0);grain=output.createPattern(g,'repeat');
  drawPaperSky();
}
// Reuse the same cutouts on the second page, without running another animation.
function drawPaperSky(){
  const wall=get('#paper-sky');
  const scale=min(1.25,dpr);
  wall.width=Math.round(W*scale);wall.height=Math.round(H*scale);
  const ctx=wall.getContext('2d');
  ctx.scale(scale,scale);
  ctx.fillStyle='#081021';ctx.fillRect(0,0,W,H);
  ctx.globalAlpha=.68;
  ctx.drawImage(sky.el,0,0,W,H*1.13);
  for(const [i,m] of ranges.entries()){
    ctx.globalAlpha=.18+i*.09;
    ctx.drawImage(m.layer.el,-39-m.reach,H-m.layer.h*.74,m.layer.w,m.layer.h*.74+2);
  }
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#070d1b3a');
  shade.addColorStop(.22,'#080f20af');
  shade.addColorStop(.5,'#080e1edd');
  shade.addColorStop(1,'#070c19d7');
  ctx.globalAlpha=1;ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
}
function ripple(t,center,opacity) {
  c.save();c.globalAlpha=opacity;
  for(let j=0;j<55;j++){
    const u=j/55,y=horizon+4+u*(ground-horizon);
    const x=center+S*(sin(j*47+t*.8)*10+cos(j*76-t*.3)*(10+u*32));
    const w=S*(4+10*(1+cos(t*1.4+j*.7)));
    rect(x-w/2,y,w,.55+S*.53,'#ffe3a68a');
  }
  c.restore();
}
function stageIsland(i,p,t,opening){
  const diff=i-p,alpha=ease(clamp(1-abs(diff)*1.85));
  // Skipping past RAG on the way to Agent never opens the RAG projects.
  if(i>0){
    const visible=destination===i && alpha>0;
    const el=clusters[i-1];
    if(el.hidden===visible)el.hidden=!visible;
    if(visible){
      el.style.setProperty('--reveal',alpha.toFixed(3));
      projectSky(i,t,alpha);
      ripple(t,sceneX,alpha*.87);
      ripple(t+1,sceneX-radius*.22,alpha*.47);
    }
    return;
  }
  if(alpha===0)return;
  const x=sceneX+diff*W*.86;
  const scale=mobile?min(H/980,W/536):min(H/720,W/1300)*1.04;
  const lift=(1-alpha)*.11*H+(1-opening)*H*.09;
  c.save();c.translate(x,horizon+lift);c.scale(scale,scale);c.globalAlpha=alpha;
  halo(0,-94,330,'#eef2ff85',145);
  c.save();c.beginPath();c.rect(-330,-300,660,300-lift/scale);c.clip();
  stamp(fudan,-325,-288);
  for(let k=0;k<22;k++){
    const col=k%2?0:1;
    const lx=(col?31:-79)+3+(k*5%7)*5.75,ly=-145+(k*7%18)*6.52;
    c.globalAlpha=alpha*pow(.5+.5*sin(t*.75+k*7),3);
    halo(lx,ly,7,'#ffc7829a');rect(lx-1.5,ly-2,3,4,'#fff3be');
  }
  c.restore();
  c.save();c.translate(0,-2*lift/scale);c.scale(1,-.59);c.globalAlpha=alpha*.22;
  stamp(fudan,-325,-289);c.restore();c.restore();
  ripple(t,x,alpha*.8);ripple(t+1,x-53*scale,alpha*.61);ripple(t+3,x+53*scale,alpha*.62);
}
function constellation(t,p,drawn,hover){
  c.save();c.globalAlpha=drawn;
  const ink=c.createLinearGradient(points[0][0],0,points.at(-1)[0],0);
  ink.addColorStop(0,'#ffdfa6');ink.addColorStop(clamp(p/2),'#ffe3a7');
  ink.addColorStop(min(1,p/2+.14),'#e8f1ff99');ink.addColorStop(1,'#ffeacd80');
  c.setLineDash([2,4]);stroke(route.flat(),ink,1.18*S);c.setLineDash([]);
  const trace=route.map(([x,y],j)=>[x,y+sin(j*PI/100)*sin(j*.035+t*.68)*4*S]);
  stroke(trace.flat(),'#f2deb854',.7);
  for(let k=0;k<3;k++){
    const [a,b]=route[floor((t*13+k*67)%(route.length-1))];
    halo(a,b,7*S,'#ffffd96a');circle(a,b,1.15*S,'#fff2c8');
  }
  const line=route.slice(0,Math.round(p*100)+1);
  if(line.length>1)stroke(line.flat(),'#fff0bdba',S);
  for(let i=0;i<180;i++){
    const j=floor((i*47+t*4)%(route.length-1)),[x,y]=route[j];
    const a=sin(i*4.17+t*.63);
    c.globalAlpha=drawn*(.43+.29*a);circle(x+cos(i*56)*3,y+a*7*noise(i*13,2),i%10?.62:1.1,'#ffedbc');
  }
  const [x,y]=route[Math.round(p*100)];
  const r=mobile?14:21*S;
  c.globalAlpha=drawn;halo(x,y,r*2.6,'#ffbd565c');halo(x,y,r*1.36,'#ffc458b0');
  circle(x,y,r,null,'#ffe5b5a6',.8);circle(x,y,r+3.8,null,'#fee1a850',.6);
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],strength=max(clamp(1-abs(i-p)*2),hover===i?.65:0);
    const q=(mobile?10:16*S)*(.68+strength*.84+sin(t*2.6+i*4)*.072);
    const col=i<=p+.06||strength>0?'#ffe6a7':'#edfbff';
    halo(a,b,q*2.3,strength>0?'#ffc87566':'#b7dcff58');
    c.save();c.translate(a,b);c.rotate(PI*.25);sparkle(0,0,q*.5,col);c.restore();
    sparkle(a,b,q,col);circle(a,b,1.9*S,'#fff');
  }
  c.restore();
}

let position=0,from=0,destination=0,started=-10,duration=2.4,hover=-1;
let time=0,autoplay=false,hold=0,last=0,active=true,frameID=0,stopped=false;
let mouse=0,lean=0;
const openingLength=2.8;
function render(){
  const t=time,still=quiet.matches;
  const intro=still?1:ease(clamp(.08+t/openingLength));
  const u=still?1:clamp((t-started)/duration);
  const p=position=mix(from,destination,ease(u));
  const drift=still?0:sin(t*.22)*3;
  const parallax=lean*S;
  c=output;stamp(sky);
  for(const [x,y,r,f] of stars){
    c.globalAlpha=.42+.37*sin(t*1.52+f);
    if(r>1.4) sparkle(x+drift,y,r*2,'#e6edff');
    else circle(x+drift,y,r*.68,'white');
  }
  c.globalAlpha=1;
  const meteor=(t+2.3)%9;
  if(!still&&meteor<1.6){
    const x=W*(.96-.23*meteor),y=H*(.016+.16*meteor);
    const g=c.createLinearGradient(x,y,x+78*S,y-33*S);
    g.addColorStop(0,'#ffedd6');g.addColorStop(1,'#ffffff00');c.globalAlpha=sin(meteor/1.6*PI);
    stroke([x,y,x+78*S,y-33*S],g,1.3);c.globalAlpha=1;
  }
  for(const [i,m] of ranges.entries()){
    const move=-39-p*m.reach+parallax*(i+1)*2;
    stamp(m.layer,move,m.y+(1-intro)*(i+1)*.029*H);
    halo(W*.65+drift*4,horizon-(.10-.023*i)*H,W*.46,'#dae6ff39',H*.065);
  }
  stamp(woods,-34-p*.30*W+parallax*8,horizon-H*.15+3);
  stamp(coast,0,horizon);
  for(let i=0;i<3;i++)stageIsland(i,p,t,intro);
  for(let k=0;k<58;k++){
    const x=((k*.738+1+.00055*t)%1)*W,y=horizon+(ground-horizon)*((k*.67)%1);
    rect(x,y,S*(15+12*sin(k*4+t)),.78,'#d9e3ff65');
  }
  // A soft shadow joins the foreground wings to the lake.
  rect(0,0,W,H*.77,wash(0,H*.77,'#050d2226','#06133000','#0b1a3130'));
  const motion=min(.19*W,H*.238),pan=38+motion*p-parallax*9;
  const x=(mobile?.235:.268)*W+(mobile?.039:.042)*W*p-(1-intro)*W*.134;
  const y=edgeAt(x+pan),size=min(H*(mobile?.137:.205),W*(mobile?.273:.179));
  halo(x,y-size*.77,size*1.08,'#e2edff7a',size*.93);
  stamp(front,-pan,ground-H*.15);
  // The stride length follows the speed of the ground underneath the feet.
  const moving=abs(destination-from)>.001 && u<1;
  const speed=still?0:max(moving?clamp(7*sin(PI*u)):0,intro<1?clamp(sin(PI*intro)*3):0);
  const distance=W*.134*intro+(motion+W*(mobile?.039:.042))*p;
  const dir=moving&&destination<from?-1:1;
  traveller(x,y+1.1,size,t,dir*distance/(size*.535)*tau,speed,dir);
  positionThought(x,y,size,t,dir);
  stamp(shade,-55+21*parallax);
  if(moving&&!still){
    const center=mix(W+H*.30,-H*.30,ease(u));
    const scale=H*(mobile?.00093:.00126);
    c.save();c.translate(dir===1?center:W-center,H*1.018);
    c.scale(scale*dir,scale);stamp(curtain,-225,-515);c.restore();
  }
  const fade=still?1:ease(clamp(.1+t/1.12));
  constellation(t,p,fade,hover);
  for(const [nx,ny,f,z] of lights){
    const lx=W*((nx+t*(.001+f*.002)+1-p*.18)%1),ly=H*(.93-.45*ny)+12*sin(z*t*.64+nx*13);
    if(ly<H*.44)continue;
    c.globalAlpha=(.26+.23*sin(t*1.54+f*60));
    if(f>.72)halo(lx,ly,6*S,'#ffcf79df');
    circle(lx,ly,(.33+f*1.16)*S,f>.5?'#ffdb87':'#eef8ff');
  }
  c.globalAlpha=.74;rect(0,0,W,H,grain);c.globalAlpha=1;
}
// Each thought appears beside the traveller for a few seconds.
const dialogue={
  fdu:[[5.7,'In September 2026, I became a first-year PhD student at Fudan.']],
  rag:[
    [4.0,'What does it really mean to search?'],
    [3.1,'Why does it matter?'],
    [3.4,'What should I work on?'],
    [4.0,'What does it mean to do research?'],
    [4.4,'How do I make peace with myself?']
  ],
  agent:[[4.6,'How do I stay true to why I started?'],[3.8,'What lies ahead?']],
  cwa:[[4.1,'I led the work on CWAGraph.']],
  com:[[3.9,'I helped build ComLQ.']],
  plan:[[4.2,'I worked with the team on PlanRAG.']],
  rsi:[[4.1,'I’m working on RSI right now.']],
  generic:[[4.2,'I contributed to GenericAgent.']]
};
const words=get('#thought'), trackKeys=['fdu','rag','agent'];
let sequence=null, line='';
function showThought(key,delay=0){
  sequence={key,start:time+delay};
  hold=sequence.start+dialogue[key].reduce((sum,[seconds])=>sum+seconds,0)+.9;
  line='';words.textContent='';words.style.opacity=0;
  refreshControls();request();
}
function cue(key,elapsed){
  for(const [duration,phrase] of dialogue[key]){
    if(elapsed<0)break;
    if(elapsed<duration){
      const alpha=ease(clamp(min(elapsed/.48,(duration-elapsed)/.58)));
      return {phrase,alpha};
    }
    elapsed-=duration;
  }
  return {phrase:'',alpha:0};
}
function advanceThought(){
  if(!sequence||time<sequence.start)return;
  const {phrase,alpha}=cue(sequence.key,time-sequence.start);
  if(phrase!==line){line=phrase;words.textContent=line}
  words.style.opacity=quiet.matches?+!!phrase:alpha;
  if(!phrase){sequence=null;refreshControls()}
}
// A short wisp of light carries the line from the traveller’s mouth into the sky.
function positionThought(x,y,size,t,dir){
  if(!line)return;
  const mx=x+dir*size*.102,my=y-size*.88;
  const width=mobile?min(W*.79,400):min(W*.365,450*S);
  const cx=mobile?W*.445:max(width*.5+12,x+W*.053);
  const cy=mobile?min(my-H*.058,H*.65):my-min(.091*H,79*S);
  words.style.left=cx+'px';words.style.top=cy+'px';words.style.width=width+'px';
  if(quiet.matches)return;
  c.save();
  const opacity=Number(words.style.opacity);
  for(let j=0;j<23;j++){
    const u=(j/23+t*.46)%1;
    const dx=mix(mx+dir*3,cx,u)+sin(u*PI)*size*.081*dir;
    const dy=mix(my,cy+3,u)+3*sin(j*24+t*.8);
    c.globalAlpha=opacity*(1-u)*(.45+.53*abs(sin(j*13+t)));
    if(j%4===0)halo(dx,dy,5*S,'#ffd99a92');
    circle(dx,dy,(j%3===0?1.48:.75)*S,'#fff3cd');
  }
  c.restore();
}
function request(){
  if(!frameID&&!stopped&&active&&!stage.inert&&!document.hidden)frameID=requestAnimationFrame(update);
}
function update(now){
  frameID=0;
  if(stage.inert||!active||document.hidden||stopped)return;
  if(last&&now-last<1000/42){request();return}
  const dt=last?min(.1,(now-last)/1000):0;
  time+=dt;last=now;
  lean=mix(lean,quiet.matches?0:mouse,1-exp(-dt*4));
  advanceThought();
  if(autoplay&&!sequence&&time>=hold){
    if(destination===stops.length-1){autoplay=false;refreshControls()}
    else go(destination+1,true);
  }
  render();
  if(!quiet.matches||autoplay||sequence)request();
}
function refreshControls(){
  const running=(autoplay||!!sequence)&&!stopped;
  play.classList.toggle('playing',running);
  play.title=play.ariaLabel=running?'Pause':stopped?'Resume':'Play journey';
}
function go(index,playing=false){
  const i=max(0,min(stops.length-1,index));
  stopped=false;last=0;autoplay=playing;
  from=position;destination=i;started=time;
  duration=quiet.matches?.01:2.56*max(.1,pow(abs(destination-from),.71));
  selected=nearby=null;
  stops.forEach((s,k)=>s.setAttribute('aria-pressed',i===k));
  projects.forEach(s=>s.setAttribute('aria-pressed',false));
  clusters.forEach((el,k)=>{if(k+1!==i)el.hidden=true});
  prev.disabled=i===0;next.disabled=i===stops.length-1;
  showThought(trackKeys[i],quiet.matches?0:duration*.76);
}
stops.forEach((el,k)=>{
  el.onclick=()=>go(k);
  el.onpointerenter=()=>{hover=k;request()};
  el.onpointerleave=()=>{hover=-1;request()};
});
projects.forEach(el=>{
  el.onpointerenter=()=>{nearby=el.dataset.star;request()};
  el.onpointerleave=()=>{nearby=null;request()};
  el.onclick=()=>{
    selected=el.dataset.star;stopped=false;last=0;autoplay=false;
    projects.forEach(s=>s.setAttribute('aria-pressed',s===el));
    showThought(selected);
  };
});
prev.onclick=()=>go(destination-1);
next.onclick=()=>go(destination+1);
play.onclick=()=>{
  if(stopped){
    stopped=false;last=0;request();
  }else if(autoplay||sequence){
    stopped=true;
  }else{
    if(destination===stops.length-1){position=0;time=0}
    go(0,true);
  }
  refreshControls();
};
stage.addEventListener('pointermove',event=>mouse=event.pointerType==='mouse'?event.clientX/W*2-1:0);
stage.onpointerleave=()=>mouse=0;
let touch;
stage.addEventListener('touchstart',e=>touch=e.touches[0],{passive:true});
stage.addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(abs(dx)>55&&abs(dx)>1.6*abs(dy))go(destination-Math.sign(dx));
  touch=null;
},{passive:true});
document.addEventListener('keydown',e=>{
  if(stage.inert||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const focus=stops.includes(document.activeElement)||projects.includes(document.activeElement);
    e.preventDefault();go(destination+(e.key==='ArrowRight'?1:-1));
    if(focus)stops[destination].focus({preventScroll:true});
  }
});
function resume(){last=0;request()}
new IntersectionObserver(([entry])=>{active=entry.isIntersecting;resume()}).observe(stage);
document.addEventListener('visibilitychange',resume);
document.addEventListener('scenechange',resume);
quiet.addEventListener('change',resume);
let resize;
new ResizeObserver(()=>{
  if(stage.clientWidth===W&&stage.clientHeight===H)return;
  clearTimeout(resize);
  resize=setTimeout(()=>{compose();render();resume()},100);
}).observe(stage);
refreshControls();compose();render();request();
})();
