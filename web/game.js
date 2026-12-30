/* ================= 桌面小海滩：画面和玩法 ================= */
const HOST=window.chrome&&chrome.webview,MAC=!!window.MACHOST,cv=document.getElementById('c'),g=cv.getContext('2d');let DPR=devicePixelRatio||1,VW=innerWidth,VH=innerHeight;
const say=s=>HOST&&chrome.webview.postMessage(s);
const cfg={vol:.7,sand:2,crab:3,shell:4,lang:0};                         // 声音、星沙量、小蟹数、贝壳数
const GLOWS=['255,128,196','70,214,255','164,130,255','255,190,104','86,255,206','255,224,96'];
let ground=VH-48,wins=[],icons=new Map(),crabs=[],shells=[],bits=[],flies=[],lamps=[],castles=[],cracks=[],grains=[],falls=[],whaleT=-1,time=0,tool='hand',shown=true,busy=0;
let mx=-99,my=-99,pmx=-99,pmy=-99,spd=0,hot='',drag=null,focus=null,open=false;
const im={};const soft=(r,c)=>{const k=mk(r*2,r*2),q=k.getContext('2d'),a=q.createRadialGradient(r,r,0,r,r,r);for(let i=0;i<=10;i++)a.addColorStop(i/10,`rgba(${c},${Math.pow(1-i/10,2.3)})`);q.fillStyle=a;q.fillRect(0,0,r*2,r*2);return k};
const glow=GLOWS.map(c=>soft(64,c)),white=soft(32,'255,255,255');
const clampB=(b,o)=>[Math.max(b[0],o[0]),Math.max(b[1],o[1]),Math.min(b[2],o[2]),Math.min(b[3],o[3])];   // 碎块多边形会伸到外面，按原物裁掉
const pieces=ART.shells.map((s,i)=>splitPoly(s.poly,10,i*23+9));let pieceImg=[];
const bump=(t=1.2)=>{busy=Math.max(busy,t)};

/* ---- 地面和窗口顶：能站、能积沙的地方 ---- */
const C=6;function field(w){return new Float32Array(Math.ceil(w/C)+1)}
let gf=field(VW);const wf=new Map();
const covered=(x,y,upto=wins.length)=>{for(let i=0;i<upto;i++){const w=wins[i];if(x>w.x0&&x<w.x1&&y>w.y0&&y<w.y1)return true}return false};
const stand=(w,x)=>x>w.x0+10&&x<w.x1-10&&w.y0>70&&w.y0<ground-60&&!covered(x,w.y0-2,w.i);
function floorAt(x,y){let b={y:ground,w:null};for(const w of wins)if(w.y0>=y-3&&w.y0<b.y&&stand(w,x))b={y:w.y0,w};return b}
const hAt=(f,x)=>{const i=x/C,a=clamp(i|0,0,f.length-1),b=Math.min(f.length-1,a+1);return lerp(f[a],f[b],i-a||0)};
const sandY=(w,x)=>w?w.y0-hAt(w.f,x-w.x0):ground-hAt(gf,x);
function pile(f,x,v,max){const i=clamp(Math.round(x/C),0,f.length-1);if(f[i]<max)f[i]+=v}
function relax(f){for(let i=1;i<f.length-1;i++)f[i]+=((f[i-1]+f[i+1])/2-f[i])*.035;for(let i=1;i<f.length;i++){const d=f[i]-f[i-1];if(d>2.6){const m=(d-2.6)*.4;f[i]-=m;f[i-1]+=m}else if(d<-2.6){const m=(-d-2.6)*.4;f[i]+=m;f[i-1]-=m}}}
function kick(f,ox,oy,x,r,vx){let t=0;for(let i=Math.max(0,(x-ox-r)/C|0);i<=Math.min(f.length-1,(x-ox+r)/C|0);i++){const h=f[i];if(h>.8){const q=h*.55;f[i]-=q;t+=q;if(R()<.6)grain(ox+i*C,oy-h,vx*.25+rr(-60,60),rr(-220,-60),q)}}return t}
const grain=(x,y,vx,vy,q=1)=>{if(grains.length<420)grains.push({x,y,vx,vy,q,s:rr(.8,2.1),c:R()<.25?1:0,t:0})};
function setWins(l,gy){const old=new Map(wins.map(w=>[w.id,w]));ground=gy;wins=l.map((r,i)=>{const o=old.get(r[0]),w={id:r[0],x0:r[1],y0:r[2],x1:r[3],y1:r[4],i};w.f=o&&o.f.length===Math.ceil((w.x1-w.x0)/C)+1?o.f:field(w.x1-w.x0);
    if(o&&(Math.abs(o.x0-w.x0)>3||Math.abs(o.y0-w.y0)>3)){const dx=w.x0-o.x0,dy=w.y0-o.y0;for(const c of crabs)if(c.w&&c.w.id===w.id){c.x+=dx;c.y+=dy}
      for(let i=0;i<w.f.length;i+=2)if(w.f[i]>1.5&&R()<.35){grain(o.x0+i*C,o.y0-w.f[i],-dx*2+rr(-40,40),rr(-90,0),w.f[i]*.6);w.f[i]*=.4}}return w});
  for(const c of crabs)if(c.w){c.w=wins.find(w=>w.id===c.w.id)||null;if(!c.w&&c.st!=='drag'&&c.st!=='bubble')c.st='fall'}}

/* ---- 贝壳和星星 ---- */
const SK=[.62,.62,.6,.62,.6,.62];
function drawShell(q,k,x,y,s,a=0,fl=1){const e=ART.shells[k];q.save();q.translate(x,y);q.rotate(a);q.scale(s*fl,s);q.drawImage(im.sh[k],-e.w/2,-e.h/2,e.w,e.h);q.restore()}
function addShell(){const k=R()*6|0;for(let i=0;i<20;i++){const x=rr(60,VW-220);if(shells.every(s=>Math.abs(s.x-x)>86)&&castles.every(c=>Math.abs(c.x-x)>80)){shells.push({k,x,y:ground+30,a:rr(-.3,.3),st:0,in:0,q:0,t:0,fl:R()<.5?-1:1,s:SK[k]*rr(.86,1.05)});return}}}
const shellY=s=>ground-hAt(gf,s.x)*.45-19*s.s/.62+(1-s.in)*40;
function hitShell(s){bump(3);const y=shellY(s);s.q=1;if(s.st===0){s.st=1;s.t=0;s.cut=pieces[s.k].filter(()=>R()<.75);sfx('crack',.9,s.x);chips(s.x,y,s.k,5)}else if(s.st===1){s.st=2;s.t=0;sfx('shatter',1,s.x);sfx('glow',.4,s.x,.05);shatter(s,y)}else if(s.st===2&&s.t>.25)launch(s)}
function shatter(s,y){const c=Math.cos(s.a),n=Math.sin(s.a);pieces[s.k].forEach((p,i)=>{const o=pieceImg[s.k][i],px=(c*o.x*s.fl-n*o.y)*s.s,py=(n*o.x*s.fl+c*o.y)*s.s,a=Math.atan2(py,px);bits.push({im:o.c,w:o.w,h:o.h,s:s.s,x:s.x+px,y:y+py,vx:Math.cos(a)*rr(90,230),vy:Math.sin(a)*150-rr(120,300),r:s.a,vr:rr(-9,9),t:0,l:rr(3,5),fl:s.fl})});burst(s.x,y,s.k,16);kick(gf,0,ground,s.x,34,0)}
const chips=(x,y,k,n)=>{for(let i=0;i<n;i++)burst1(x,y,k,rr(60,170))},burst=(x,y,k,n)=>{for(let i=0;i<n;i++)burst1(x,y,k,rr(80,340))};
function burst1(x,y,k,v){const a=rr(0,TAU);falls.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,k:k%6,t:0,l:rr(.5,1.2),s:rr(2,5)})}
function launch(s){s.st=3;s.t=0;const i=flies.length+lamps.length,n=7,tx=VW*(.14+.72*(i%n)/(n-1)),ty=lampY(tx);flies.push({x0:s.x,y0:shellY(s),x1:tx,y1:ty,t:0,d:1.5,k:s.k,cx:lerp(s.x,tx,.3)+rr(-90,90)});sfx('ding',.5,s.x,0,NOTE[i%8]);sfx('plop',.5,s.x)}
let TOP=0;const lampY=x=>TOP+26+34*Math.sin(Math.PI*x/VW)+4*Math.sin(x*.02);

/* ---- 小蟹：背着手绘贝壳的寄居蟹 ---- */
function addCrab(){const i=crabs.length;crabs.push({k:[1,2,0,4,3][i%5],x:rr(80,VW-260),y:-30-i*70,vx:0,vy:0,d:R()<.5?-1:1,w:null,st:'fall',t:0,n:rr(2,5),ph:R()*9,hide:0,blink:rr(1,4),s:rr(.86,1.05),load:0,sq:0})}
function crabStep(c,dt){c.t+=dt;c.blink-=dt;if(c.blink<-.13)c.blink=rr(2,6);c.sq*=Math.exp(-dt*7);const hid=c.st==='hide'||c.st==='sleep'?1:0;c.hide+=(hid-c.hide)*Math.min(1,dt*9);
  if(c.st==='drag')return;
  if(c.st==='fall'){c.vy=Math.min(900,c.vy+1500*dt);c.vx*=Math.exp(-dt*.8);const f=floorAt(c.x,c.y);c.x=clamp(c.x+c.vx*dt,30,VW-30);if(c.x<=30||c.x>=VW-30)c.vx*=-.5;c.y+=c.vy*dt;const s=sandY(f.w,c.x);if(c.y>=s&&c.vy>=0){c.y=s;c.w=f.w;if(c.vy>420){kick(f.w?f.w.f:gf,f.w?f.w.x0:0,f.y,c.x,30,0);sfx('sand',.35,c.x)}c.sq=Math.min(1,c.vy/700);if(c.vy>330){c.vy*=-.28}else{c.vy=0;go(c,c.vx>200||c.sq>.6?'hide':'walk')}}return}
  if(c.st==='bubble'){c.y-=70*dt;c.x+=Math.sin(c.t*2.4+c.ph)*18*dt+(c.tx-c.x)*dt*.8;if(c.t>14||c.y<60||(c.goal&&c.y<c.goal.y0-34)){sfx('plop',.6,c.x);burst(c.x,c.y-20,1,7);c.vx=0;c.vy=0;c.st='fall'}return}
  c.y=sandY(c.w,c.x);
  if(c.st==='walk'){c.x+=c.d*26*c.s*dt;const L=c.w?c.w.x0+16:34,Rr=c.w?c.w.x1-16:VW-34;if(c.w&&!stand(c.w,c.x+c.d*8)&&c.x>L+20&&c.x<Rr-20)c.d*=-1;if(c.x<L||c.x>Rr){if(c.w&&R()<.45){c.x=c.x<L?c.w.x0-14:c.w.x1+14;c.w=null;c.vx=c.d*40;c.vy=-120;c.st='fall';return}c.x=clamp(c.x,L,Rr);c.d*=-1}
    if(R()<dt*2)pile(c.w?c.w.f:gf,c.x-(c.w?c.w.x0:0),.25,9);if(c.t>c.n)think(c)}
  else if(c.st==='idle'||c.st==='hide'||c.st==='sleep'){if(c.t>c.n)go(c,'walk')}
  else if(c.st==='carry'){const o=c.job;if(!castles.includes(o)){c.load=0;go(c,'walk');return}const tx=o.x+(c.x<o.x?-1:1)*(44+c.i0*8);c.d=Math.sign(tx-c.x)||c.d;if(Math.abs(tx-c.x)>4)c.x+=c.d*34*dt;else{c.d=Math.sign(o.x-c.x);c.load=0;o.n++;o.sq=1;sfx('wet',.3,c.x);for(let i=0;i<5;i++)grain(o.x+rr(-14,14),ground-castleH(o),rr(-50,50),rr(-90,-20),0);if(o.n>=o.max){o.done=1;sfx('ding',.45,o.x);burst(o.x,ground-castleH(o),3,14)}go(c,'idle')}}}
function go(c,st){c.st=st;c.t=0;c.n=st==='walk'?rr(3,9):st==='hide'?rr(1.4,2.6):st==='sleep'?rr(8,16):rr(1.2,3);if(st==='walk'&&R()<.4)c.d*=-1}
function think(c){const u=R();if(!c.w){let o=castles.find(o=>!o.done&&!o.dead);if(!o&&castles.length<(focus?1:2)&&(focus||u<.5)){for(let i=0;i<12&&!o;i++){const x=rr(140,VW-320);if(shells.every(s=>Math.abs(s.x-x)>95)&&castles.every(k=>Math.abs(k.x-x)>220))castles.push(o={x,n:0,max:7,sq:0,k:R()*6|0,seed:R()*99|0})}}
    if(o&&(u<.62||focus)&&(!focus||o.n<Math.ceil(focusP()*o.max))){c.job=o;c.load=1;c.i0=crabs.indexOf(c);sfx('sand',.25,c.x);c.st='carry';c.t=0;return}
    const w=wins.filter(w=>w.y0>110&&w.y0<ground-120&&stand(w,(w.x0+w.x1)/2));if(w.length&&u>.80){const q=w[R()*w.length|0];c.goal=q;c.tx=clamp(rr(q.x0+40,q.x1-40),40,VW-40);c.st='bubble';c.t=0;sfx('plop',.35,c.x);return}}
  go(c,u<.3?'idle':u<.36&&!focus?'sleep':'walk')}
function drawCrab(c){const s=c.s*.62,st=c.st,mv=st==='walk'||st==='carry',f=c.ph+time*(mv?13:st==='drag'||st==='fall'?22:0),h=c.hide,e=ART.shells[c.k],br=Math.sin(time*2+c.ph)*.012;g.save();g.translate(c.x,c.y);
  if(st==='bubble'){g.save();g.translate(0,-24);const r=42+Math.sin(time*3+c.ph);const a=g.createRadialGradient(-12,-14,4,0,0,r);a.addColorStop(0,'rgba(255,255,255,.34)');a.addColorStop(.55,'rgba(130,220,255,.10)');a.addColorStop(1,'rgba(170,235,255,.55)');g.fillStyle=a;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(-16,-22,9,4,-.6,0,TAU);g.fill();g.restore()}
  g.fillStyle='rgba(16,14,50,.28)';if(st!=='bubble'&&st!=='drag'&&st!=='fall'){g.beginPath();g.ellipse(0,1,30*s/.62,5,0,0,TAU);g.fill()}
  g.scale(c.d*s*(1+c.sq*.18),s*(1-c.sq*.22+br));const bob=mv?Math.abs(Math.sin(f*.5))*3:0,B='#ff8f74',D='#d95f55',Lt='#ffc3a6';g.lineCap=g.lineJoin='round';
  const leg=(x,p,l)=>{const k=Math.sin(f+p)*7*(1-h),y=-13-bob;g.strokeStyle=D;g.lineWidth=6.5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*13*(1-h),y-3,x+l*(16+k*.6)*(1-h)+k*.4,-1.5-Math.max(0,Math.cos(f+p))*4*(mv?1:0));g.stroke();g.strokeStyle=B;g.lineWidth=3.6;g.stroke()};
  leg(-4,0,-.7);leg(6,2.1,-.2);leg(16,4.2,.5);leg(24,1,.9);
  // 身体、眼睛、钳子
  g.save();g.translate(-30*h,6*h);const q=g.createRadialGradient(28,-28-bob,2,24,-20-bob,24);q.addColorStop(0,Lt);q.addColorStop(.5,B);q.addColorStop(1,D);g.fillStyle=q;g.beginPath();g.ellipse(24,-19-bob,19,14.5,-.12,0,TAU);g.fill();
  const lk=clamp((mx-c.x)*c.d/160,-1,1),ly=clamp((my-c.y)/160,-1,1);for(const[x,z]of[[25,0],[36,1]]){const ex=x+2+Math.sin(time*2.2+z)*.8,ey=-47-bob+z*2;g.strokeStyle=D;g.lineWidth=4.6;g.beginPath();g.moveTo(x,-28-bob);g.lineTo(ex,ey);g.stroke();g.strokeStyle=B;g.lineWidth=2.4;g.stroke();
    if(st==='sleep'||c.blink<0){g.strokeStyle='#4a2440';g.lineWidth=2.4;g.beginPath();g.arc(ex,ey-1,5,.25,Math.PI-.25);g.stroke()}else{g.fillStyle='#fffaf4';g.beginPath();g.arc(ex,ey,7.2,0,TAU);g.fill();g.fillStyle='#38204a';g.beginPath();g.arc(ex+lk*2,ey+ly*1.8,4.9,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+lk*2+1.7,ey+ly*1.8-2,1.8,0,TAU);g.arc(ex+lk*2-1.6,ey+ly*1.8+1.8,.9,0,TAU);g.fill()}}
  g.fillStyle='rgba(255,90,120,.34)';g.beginPath();g.ellipse(33,-17-bob,4.5,2.8,0,0,TAU);g.fill();g.strokeStyle='#8a3048';g.lineWidth=1.9;g.beginPath();g.arc(38,-20-bob,3.4,.3,2.3);g.stroke();
  const cl=c.load?6:st==='drag'?-30+Math.sin(time*18)*7:Math.sin(time*2.6+c.ph)*2.5;g.save();g.translate(41,-13-bob);g.rotate(cl*.021);g.strokeStyle=D;g.lineWidth=6;g.beginPath();g.moveTo(-6,2);g.lineTo(5,-3);g.stroke();const w=g.createRadialGradient(9,-10,1,11,-6,13);w.addColorStop(0,Lt);w.addColorStop(.6,B);w.addColorStop(1,D);g.fillStyle=w;g.beginPath();g.ellipse(12,-7,10.5,8,-.55,0,TAU);g.fill();g.strokeStyle='#a8404a';g.lineWidth=1.8;g.beginPath();g.moveTo(12,-8);g.lineTo(21,-13);g.stroke();
  if(c.load){g.fillStyle='#e9d8ff';g.beginPath();g.arc(24,-13,10,0,TAU);g.fill();g.fillStyle='rgba(120,230,255,.6)';g.beginPath();g.arc(21,-16,3.6,0,TAU);g.fill()}g.restore();g.restore();
  g.save();g.translate(-9,-30-bob+h*6);g.rotate([-.1,-.35,.1,-.1,-.05][c.k]+Math.sin(f*.5)*.03);g.drawImage(im.sh[c.k],-e.w*.37,-e.h*.37,e.w*.74,e.h*.74);g.restore();g.restore();
  if(st==='sleep'){g.fillStyle='rgba(255,255,255,.9)';g.font='600 13px "Microsoft YaHei UI"';for(let i=0;i<2;i++){const u=(time*.4+i*.5)%1;g.globalAlpha=Math.sin(u*Math.PI);g.fillText('z',c.x+18+u*14,c.y-44-u*22)}g.globalAlpha=1}}
const crabAt=(x,y)=>[...crabs].reverse().find(c=>Math.abs(x-c.x)<30&&y>c.y-(c.st==='bubble'?66:48)&&y<c.y+8);

/* ---- 沙堡 ---- */
const castleH=o=>8+Math.min(o.n,o.max)*13;
const ballP=(o,i)=>{const r=[[-24,0],[0,0],[24,0],[-12,1],[12,1],[0,2],[0,3]][i]||[0,0];return[r[0],-13-r[1]*20,14.5-r[1]*1.2]};
function drawCastle(o){g.save();g.translate(o.x,ground-hAt(gf,o.x)*.5+2);g.scale(1+o.sq*.05,1-o.sq*.07);for(let i=0;i<o.n;i++){const[x,y,r]=ballP(o,i),a=g.createRadialGradient(x-5,y-6,1,x,y,r);a.addColorStop(0,'#fff6ff');a.addColorStop(.55,'#cfc0f2');a.addColorStop(1,'#8b7cc8');g.fillStyle=a;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  if(o.n>=3){g.globalCompositeOperation='lighter';g.globalAlpha=.32+.1*Math.sin(time*2+o.seed);g.drawImage(glow[o.k],-52,-86,104,104);g.globalAlpha=1;g.globalCompositeOperation='source-over';drawShell(g,o.k,0,-15,.24)}if(o.done){const p=1+.05*Math.sin(time*4);g.drawImage(im.star,-15*p,-101-15*p,30*p,30*p)}g.restore()}
function smash(o){bump(3);sfx('crunch',1,o.x);sfx('sand',.8,o.x);const gy=ground;for(let i=0;i<o.n;i++){const[x,y]=ballP(o,i);for(let j=0;j<12;j++)grain(o.x+x+rr(-9,9),gy+y+rr(-9,9),rr(-230,230),rr(-330,-40),.5)}burst(o.x,gy-castleH(o)/2,o.k,14);if(o.done){const s={x:o.x,k:o.k,st:2,in:1,s:.6};flies.length+lamps.length<7&&launch(s)}o.dead=1;castles=castles.filter(k=>k!==o)}

/* ---- 桌面图标：捏碎的只是画面，文件不动 ---- */
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=s});
async function setIcons(l){const seen=new Set();for(const o of l){seen.add(o.id);const e=icons.get(o.id);if(e){if(!e.st)Object.assign(e,{x:o.x,y:o.y});continue}try{const[a,b]=await Promise.all([load(o.img),o.patch?load(o.patch):null]);icons.set(o.id,{id:o.id,x:o.x,y:o.y,s:o.s,c:o.c,img:a,patch:b,st:0,t:0,q:0,seed:icons.size*31+7})}catch{}}for(const[k,e]of icons)if(!seen.has(k)&&!e.st)icons.delete(k);if(boom){const b=boom;boom=null;blast(b)}if(MAC&&tool==='icon'&&icons.size&&!iconsSeen())toast(L('need'))}
const iconAt=(x,y)=>{for(const e of icons.values())if(e.st<2&&x>e.x-4&&x<e.x+e.s+4&&y>e.y-4&&y<e.y+e.s+6&&!covered(x,y))return e};
function cells(e){if(e.cells)return e.cells;const s=e.s,h=s/2,p=[];const k=s*.2;for(const[cx,cy,a]of[[h-k,h-k,0],[k-h,h-k,1],[k-h,k-h,2],[h-k,k-h,3]])for(let i=0;i<=4;i++){const t=(a+i/4)*Math.PI/2;p.push([cx+Math.cos(t)*k,cy+Math.sin(t)*k])}
  return e.cells=splitPoly(p,11,e.seed).map(c=>{const b=clampB(bounds(c.p),[-h,-h,h,h]),w=b[2]-b[0]+2,H=b[3]-b[1]+2,k=mk(w*DPR,H*DPR),q=k.getContext('2d');q.scale(DPR,DPR);q.translate(1-b[0],1-b[1]);q.beginPath();lineTo(q,c.p);q.save();q.clip();const r=Math.min(s/e.img.width,s/e.img.height);q.drawImage(e.img,-e.img.width*r/2,-e.img.height*r/2,e.img.width*r,e.img.height*r);q.globalCompositeOperation='source-atop';q.strokeStyle='rgba(255,255,255,.75)';q.lineWidth=1.4;q.stroke();q.restore();return{c:k,w,h:H,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,p:c.p}})}
function hitIcon(e){bump(3);const x=e.x+e.s/2,y=e.y+e.s/2,k=e.seed%6;e.q=1;if(e.st===0){e.st=1;e.t=0;cells(e);sfx('crack',.9,x);chips(x,y,k,5)}else if(e.st===1){e.st=2;e.t=0;sfx('shatter',1,x);sfx('crunch',.5,x,.03);burst(x,y,k,16);e.fr=cells(e).map(c=>{const a=Math.atan2(c.y,c.x);return{x:x+c.x,y:y+c.y,vx:Math.cos(a)*rr(80,260),vy:Math.sin(a)*160-rr(100,280),r:0,vr:rr(-8,8),rest:0}})}}
const HEAL=9;function iconStep(e,dt){e.q*=Math.exp(-dt*9);e.t+=dt;if(e.st===1&&e.t>6)e.st=0;if(e.st===2){bump(.2);for(const f of e.fr)if(!f.rest){f.vy+=1500*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=f.vr*dt;const y=ground-hAt(gf,clamp(f.x,0,VW))-4;if(f.y>y){f.y=y;if(f.vy>240){f.vy*=-.32;f.vx*=.6;f.vr*=.5;if(R()<.4)sfx('tick',.35,f.x)}else f.rest=1}}if(e.t>HEAL){e.st=3;e.t=0;for(const f of e.fr){f.sx=f.x;f.sy=f.y;f.sr=f.r%TAU}sfx('sand',.3,e.x)}}
  else if(e.st===3){bump(.2);if(e.t>.75){e.st=0;e.t=0;e.q=.8;sfx('plop',.6,e.x);burst(e.x+e.s/2,e.y+e.s/2,e.seed%6,6)}}}
function drawIcon(e){const x=e.x+e.s/2,y=e.y+e.s/2;if(e.st===1){g.save();g.translate(x,y);g.beginPath();g.roundRect(-e.s*.48,-e.s*.48,e.s*.96,e.s*.96,e.s*.2);g.save();g.clip();g.strokeStyle='rgba(20,16,50,.75)';g.lineWidth=2.2;g.lineJoin='round';g.beginPath();for(const c of e.cells)lineTo(g,c.p);g.stroke();g.strokeStyle=`rgba(${GLOWS[e.seed%6]},.95)`;g.lineWidth=1;g.stroke();g.restore();g.globalCompositeOperation='lighter';g.globalAlpha=.35+.4*e.q;g.drawImage(glow[e.seed%6],-e.s,-e.s,e.s*2,e.s*2);g.restore()}
  else if(e.st>=2){const u=e.st===3?1-Math.pow(1-clamp(e.t/.7,0,1),3):0;if(!covered(x,y))if(e.patch)g.drawImage(e.patch,e.c[0],e.c[1],e.c[2],e.c[3]);else{/* 拿不到壁纸时，碎掉的地方露出银河 */g.save();g.beginPath();g.roundRect(e.c[0],e.c[1],e.c[2],e.c[3],16);g.clip();const z=Math.max(e.c[2],e.c[3])*1.1;g.drawImage(sky,x-z/2,y-z/2,z,z);g.restore()}e.cells.forEach((c,i)=>{const f=e.fr[i],X=u?lerp(f.sx,x+c.x,u):f.x,Y=u?lerp(f.sy,y+c.y,u)-Math.sin(u*Math.PI)*70:f.y,r=u?lerp(f.sr,0,u):f.r;g.save();g.translate(X,Y);g.rotate(r);g.drawImage(c.c,-c.w/2,-c.h/2,c.w,c.h);g.restore()})}}
let boom=null;function blast(x){let n=0;for(const e of icons.values()){const X=e.x+e.s/2,Y=e.y+e.s/2;if(e.st<2&&!covered(X,Y)){n++;const d=Math.hypot(X-x[0],Y-x[1])/1500;setTimeout(()=>{if(e.st<2){if(!e.st)hitIcon(e);hitIcon(e)}},d*1000+40)}}waves.push({x:x[0],y:x[1],t:0});sfx('gush',.8,x[0]);for(const s of shells)if(s.st<2)setTimeout(()=>{while(s.st<2)hitShell(s)},Math.hypot(s.x-x[0],ground-x[1])/1.5);return n}
const waves=[],iconsSeen=()=>[...icons.values()].some(e=>!covered(e.x+e.s/2,e.y+e.s/2));

/* ---- 敲玻璃：裂开后露出银河 ---- */
function hitGlass(x,y){bump(4);const o=cracks.find(c=>c.st<2&&Math.hypot(c.x-x,c.y-y)<70);if(o){o.n++;o.q=1;sfx('crack',1,x);if(o.n>=3){o.st=2;o.t=0;sfx('shatter',1,x);sfx('glow',.5,x);burst(o.x,o.y,1,26);o.fr=o.sh.map(s=>{const a=Math.atan2(s.y,s.x);return{x:s.x,y:s.y,vx:Math.cos(a)*rr(30,190),vy:Math.sin(a)*90-rr(20,190),r:0,vr:rr(-6,6)}})}else grow(o)}else{if(cracks.length>5)cracks.shift();const c={x,y,n:1,st:0,t:0,q:1,seed:R()*999|0,l:[]};grow(c);cracks.push(c);sfx('crack',1,x)}}
function grow(c){const r=rng(c.seed+c.n),S=60+c.n*34,m=6+c.n*2;for(let i=0;i<m;i++){let a=i/m*TAU+r()*.5,x=0,y=0;const p=[[0,0]];for(let k=0;k<6;k++){a+=(r()-.5)*.7;const l=S/6*(.6+r()*.9);x+=Math.cos(a)*l;y+=Math.sin(a)*l;p.push([x,y])}c.l.push(p);if(r()<.6){const q=p[2+(r()*2|0)],b=a+(r()<.5?1:-1)*.9;c.l.push([q,[q[0]+Math.cos(b)*S*.3,q[1]+Math.sin(b)*S*.3]])}}
  if(!c.sh){const p=[];for(let i=0;i<13;i++){const a=i/13*TAU,z=86*(.72+r()*.5);p.push([Math.cos(a)*z,Math.sin(a)*z])}c.po=p;c.sh=splitPoly(p,17,c.seed).map(s=>{const b=clampB(bounds(s.p),bounds(p)),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;return{x,y,p:s.p.map(q=>[q[0]-x,q[1]-y])}})}}
let sky;function drawCrack(c){g.save();g.translate(c.x,c.y);const fade=c.st===2?1:clamp((9-c.t)/1.2,0,1);if(c.st===2){const z=c.t>7?1-clamp((c.t-7)/.8,0,1):1;g.save();g.scale(z,z);g.beginPath();lineTo(g,c.po);g.clip();g.drawImage(sky,-120,-120+Math.sin(time*.4)*6,240,240);g.restore();if(z>0){g.save();g.scale(z,z);g.beginPath();lineTo(g,c.po);g.strokeStyle='rgba(20,16,60,.55)';g.lineWidth=5;g.stroke();g.strokeStyle='rgba(190,240,255,.95)';g.lineWidth=1.8;g.stroke();g.restore()}
    c.sh.forEach((s,i)=>{const f=c.fr[i];if(c.y+f.y>VH+80)return;g.save();g.translate(f.x,f.y);g.rotate(f.r);g.beginPath();lineTo(g,c.po.map(q=>[q[0]-s.x,q[1]-s.y]));g.clip();g.beginPath();lineTo(g,s.p);const a=g.createLinearGradient(-20,-20,20,20);a.addColorStop(0,'rgba(255,255,255,.62)');a.addColorStop(.5,'rgba(160,215,255,.22)');a.addColorStop(1,'rgba(215,190,255,.45)');g.fillStyle=a;g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.2;g.stroke();g.restore()})}
  else{g.globalAlpha=fade;g.lineJoin='round';for(const[w,o,c2]of[[3.4,.38,'20,20,60'],[1.3,.95,'235,250,255']]){g.strokeStyle=`rgba(${c2},${o})`;g.lineWidth=w;g.beginPath();for(const p of c.l)p.forEach((q,i)=>g[i?'lineTo':'moveTo'](q[0],q[1]));g.stroke()}g.globalCompositeOperation='lighter';g.globalAlpha=fade*(.25+.6*c.q);g.drawImage(white,-34,-34,68,68)}g.restore()}

/* ---- 鲸鱼、星星灯 ---- */
function drawLamps(){if(!lamps.length&&!flies.length)return;const n=lamps.length;g.strokeStyle='rgba(190,215,255,.45)';g.lineWidth=1.4;if(n>1){const xs=lamps.map(l=>l.x),a=Math.min(...xs),b=Math.max(...xs);g.beginPath();for(let x=a;x<=b;x+=14)g[x===a?'moveTo':'lineTo'](x,lampY(x)-13+(whaleT>=0?-whaleT*9:0));g.stroke()}
  for(const l of lamps){const y=l.y+Math.sin(time*1.6+l.x)*2.5+(whaleT>=0?-whaleT*9:0),p=1+.06*Math.sin(time*3+l.x)+l.p*.5;g.globalCompositeOperation='lighter';g.globalAlpha=.7;g.drawImage(glow[l.k],l.x-44*p,y-44*p,88*p,88*p);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(im.star,l.x-15*p,y-15*p,30*p,30*p)}}
function drawWhale(){const u=whaleT/13,x=lerp(VW+380,-420,u),y=VH*.30+Math.sin(whaleT*1.1)*26;g.save();g.translate(x,y);g.rotate(Math.sin(whaleT*1.1+.8)*.05);g.scale(1.15,1.15);g.globalAlpha=Math.min(1,whaleT/1.5,(13-whaleT)/1.5);g.drawImage(im.whaleB,-300,-165,600,330);g.drawImage(im.whale,-300,-165,600,330);g.restore();if(R()<.5)falls.push({x:x+rr(-120,240),y:y+rr(-30,60),vx:rr(20,70),vy:rr(-10,30),k:R()*6|0,t:0,l:rr(1,2.4),s:rr(2,5),f:1});if(R()<.25)grain(x+rr(-100,200),y+60,rr(-20,20),rr(0,40),1.4)}
function startWhale(){whaleT=0;bump(14);sfx('wave',.8);sfx('ding',.6);[0,2,4,7].forEach((n,i)=>sfx('glow',.4,VW/2,.12*i,NOTE[n]))}

/* ---- 专注计时：小蟹陪你把沙堡一点点堆高 ---- */
const focusP=()=>focus?clamp((Date.now()-focus.t0)/focus.ms,0,1):0;
function setFocus(m){if(!m){focus=null;ui();return}focus={t0:Date.now(),ms:m*6e4,m};castles=[];focusTick();ui();sfx('ding',.4)}
function focusTick(){if(!focus)return;const p=focusP(),r=Math.ceil((focus.ms-(Date.now()-focus.t0))/1000);document.getElementById('clock').textContent=r>0?`${L('focusing')}${String(r/60|0).padStart(2,'0')}:${String(r%60).padStart(2,'0')}`:'';if(p>=1){const m=focus.m;focus=null;let o=castles[0];if(!o)castles.push(o={x:VW/2,n:0,max:7,sq:1,k:1,seed:3});o.n=o.max;o.done=1;startWhale();toast(L('done').replace('#',m));ui()}}

/* ---- 每一步 ---- */
function step(dt){time+=dt;busy=Math.max(0,busy-dt);const v=Math.hypot(mx-pmx,my-pmy);spd=v/Math.max(dt,.004);
  if(v>7&&!drag&&mx>=0){for(const[f,ox,oy]of[[gf,0,ground],...wins.filter(w=>stand(w,mx)).map(w=>[w.f,w.x0,w.y0])]){const h=hAt(f,mx-ox);if(my>oy-h-9&&my<oy+7&&h>1){if(kick(f,ox,oy,mx,16,(mx-pmx)/dt*.5)>3&&R()<.35)sfx('sand',.35,mx);bump(1.5)}}}pmx=mx;pmy=my;
  const rate=[0,3,8,20][cfg.sand]*(focus?.4:1);if(R()<rate*dt)grains.push({x:rr(0,VW),y:-6,vx:0,vy:rr(26,52),q:1.5,s:rr(.9,2.2),c:R()<.22?1:0,t:0,f:1});
  if(tool==='rain'&&mx>=0&&grains.length<420){bump(.3);for(let i=0;i<3;i++)grains.push({x:mx+rr(-10,10),y:my+8,vx:rr(-24,24),vy:rr(40,140),q:.75,s:rr(1,2.3),c:R()<.25?1:0,t:0})}
  grains=grains.filter(p=>{p.t+=dt;if(p.f){p.x+=Math.sin(time*.9+p.y*.013)*10*dt}else{p.vy+=900*dt;p.vx*=Math.exp(-dt)}const f=floorAt(p.x,p.y);p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<-20||p.x>VW+20)return false;const y=sandY(f.w,p.x);if(p.y>=y){pile(f.w?f.w.f:gf,p.x-(f.w?f.w.x0:0),p.q,f.w?15:30);return false}return true});
  relax(gf);for(const w of wins)relax(w.f);
  while(crabs.length<cfg.crab)addCrab();if(crabs.length>cfg.crab)crabs.length=cfg.crab;for(const c of crabs)crabStep(c,dt);
  if(shells.length<cfg.shell&&!focus&&R()<dt*.6)addShell();for(const s of shells){s.in=Math.min(1,s.in+dt*1.4);s.q*=Math.exp(-dt*9);s.t+=dt;if(s.st===1&&s.t>40)s.st=0;if(s.st===2&&s.t>3.5)launch(s)}shells=shells.filter(s=>s.st<3);for(const o of castles)o.sq*=Math.exp(-dt*6);
  bits=bits.filter(b=>{b.t+=dt;if(!b.rest){b.vy+=1500*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.vr*dt;const y=ground-hAt(gf,clamp(b.x,0,VW))-3;if(b.y>y&&b.vy>0){b.y=y;if(b.vy>220){b.vy*=-.3;b.vx*=.6;b.vr*=.5;if(R()<.3)sfx('tick',.3,b.x)}else b.rest=1}}return b.t<b.l});
  falls=falls.filter(p=>{p.t+=dt;p.vx*=Math.exp(-dt*(p.f?.3:3));p.vy=p.f?p.vy+12*dt:p.vy*Math.exp(-dt*3)+60*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<p.l});
  flies=flies.filter(f=>{f.t+=dt/f.d;bump(.3);const u=Math.min(1,f.t);if(R()<.7){const[x,y]=fp(f,u);falls.push({x,y,vx:rr(-15,15),vy:rr(-5,25),k:f.k,t:0,l:rr(.5,1),s:rr(2,4),f:1})}if(u<1)return true;lamps.push({x:f.x1,y:f.y1,k:f.k,p:1});sfx('ding',.35,f.x1,0,NOTE[lamps.length%8]);if(lamps.length>=7&&whaleT<0)setTimeout(startWhale,700);return false});
  for(const l of lamps)l.p*=Math.exp(-dt*4);if(whaleT>=0){whaleT+=dt;bump(.2);if(whaleT>13){whaleT=-1;lamps=[]}}
  for(const e of icons.values())if(e.st||e.q>.01)iconStep(e,dt);for(const c of cracks){c.t+=dt;c.q*=Math.exp(-dt*6);if(c.st===2)for(const f of c.fr){f.vy+=1100*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=f.vr*dt}}cracks=cracks.filter(c=>c.t<(c.st===2?7.8:9));
  for(let i=waves.length-1;i>=0;i--)if((waves[i].t+=dt)>1.1)waves.splice(i,1)}
const fp=(f,u)=>{const e=u*u*(3-2*u),k=1-e,cy=f.y1+(f.y0-f.y1)*.45;return[k*k*f.x0+2*k*e*f.cx+e*e*f.x1,k*k*f.y0+2*k*e*cy+e*e*f.y1]};

function drawField(f,x0,y,w){let any=0;for(const h of f)if(h>any)any=h;if(any<.5)return;const cut=w?i=>!stand(w,x0+i*C):()=>false;const a=g.createLinearGradient(0,y-any,0,y+2);a.addColorStop(0,'#f6ecff');a.addColorStop(.5,'#cdbdf0');a.addColorStop(1,'#9686d2');
  let i=0;while(i<f.length){while(i<f.length&&(f[i]<.35||cut(i)))i++;const s=i;while(i<f.length&&f[i]>=.35&&!cut(i))i++;if(i-s<2)continue;const line=()=>{g.moveTo(x0+s*C,y);for(let k=s;k<i;k++)g.lineTo(x0+k*C,y-f[k])};g.beginPath();line();g.lineTo(x0+(i-1)*C,y+(w?1:2));g.lineTo(x0+s*C,y+(w?1:2));g.fillStyle=a;g.fill();g.beginPath();line();g.strokeStyle='rgba(110,225,255,.30)';g.lineWidth=5;g.stroke();g.strokeStyle='rgba(225,250,255,.95)';g.lineWidth=1.3;g.stroke()}}
function draw(){g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,VW,VH);
  for(const e of icons.values())if(e.st)drawIcon(e);for(const c of cracks)drawCrack(c);
  for(const w of wins)drawField(w.f,w.x0,w.y0,w);for(const o of castles)drawCastle(o);
  for(const s of shells){const y=shellY(s),k=s.s*(1+.10*s.q),b=.16+.09*Math.sin(time*1.6+s.x);g.globalCompositeOperation='lighter';g.globalAlpha=b;g.drawImage(glow[s.k],s.x-56,y-50,112,112);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    if(s.st<2){drawShell(g,s.k,s.x,y,k,s.a,s.fl);if(s.st===1){g.save();g.translate(s.x,y);g.rotate(s.a);g.scale(k*s.fl,k);g.lineJoin='round';g.beginPath();lineTo(g,ART.shells[s.k].poly);g.clip();g.beginPath();for(const c of pieces[s.k])lineTo(g,c.p);g.strokeStyle='rgba(70,40,70,.6)';g.lineWidth=2.6;g.stroke();g.strokeStyle=`rgba(${GLOWS[s.k]},.95)`;g.lineWidth=1.3;g.stroke();g.restore()}}
    else{const p=Math.min(1,s.t*5)*(1+.06*Math.sin(time*6)),v=y-10-Math.sin(time*3)*3;g.globalCompositeOperation='lighter';g.drawImage(glow[s.k],s.x-60*p,v-60*p,120*p,120*p);g.globalCompositeOperation='source-over';g.drawImage(im.star,s.x-24*p,v-24*p,48*p,48*p)}}
  drawField(gf,0,ground,null);
  for(const b of bits){g.save();g.globalAlpha=Math.min(1,(b.l-b.t)*2);g.translate(b.x,b.y);g.rotate(b.r);g.scale(b.s*b.fl,b.s);g.drawImage(b.im,-b.w/2,-b.h/2,b.w,b.h);g.restore()}
  for(const c of crabs)drawCrab(c);drawLamps();
  for(const f of flies){const[x,y]=fp(f,Math.min(1,f.t));g.globalCompositeOperation='lighter';g.drawImage(glow[f.k],x-50,y-50,100,100);g.globalCompositeOperation='source-over';g.save();g.translate(x,y);g.rotate(f.t*6);g.drawImage(im.star,-17,-17,34,34);g.restore()}
  if(whaleT>=0)drawWhale();
  for(const p of grains){g.fillStyle=p.c?'rgba(125,232,255,.95)':'rgba(250,240,255,.92)';g.beginPath();g.arc(p.x,p.y,p.s,0,TAU);g.fill()}
  g.globalCompositeOperation='lighter';for(const p of falls){const a=Math.sin(Math.PI*Math.min(1,p.t/p.l*.9+.1)),z=p.s*3.4;g.globalAlpha=a;g.drawImage(glow[p.k],p.x-z,p.y-z,z*2,z*2);g.drawImage(white,p.x-z*.4,p.y-z*.4,z*.8,z*.8)}g.globalAlpha=1;g.globalCompositeOperation='source-over';
  for(const w of waves){g.strokeStyle=`rgba(140,232,255,${.8*(1-w.t/1.1)})`;g.lineWidth=10*(1-w.t/1.1)+1;g.beginPath();g.arc(w.x,w.y,w.t*1500,0,TAU);g.stroke()}
  if(tool==='icon'||tool==='glass'){const e=tool==='icon'&&iconAt(mx,my);if(e){g.strokeStyle='rgba(140,232,255,.95)';g.lineWidth=2;g.beginPath();g.roundRect(e.x-5,e.y-5,e.s+10,e.s+10,12);g.stroke()}}}

/* ---- 鼠标 ---- */
const uiAt=(x,y)=>{const e=document.elementFromPoint(x,y);return e&&e.closest('#box')?e.closest('button')||e:null};
function hover(x,y){const u=uiAt(x,y);document.querySelectorAll('.h').forEach(e=>e!==u&&e.classList.remove('h'));if(u&&u.tagName==='BUTTON')u.classList.add('h');if(u)return'hand';if(tool==='glass'||tool==='rain')return'cross';if(tool==='icon'&&iconAt(x,y))return'hand';
  if(crabAt(x,y)||shells.some(s=>Math.hypot(s.x-x,shellY(s)-y)<27)||castles.some(o=>Math.abs(o.x-x)<34&&y>ground-castleH(o)-24&&y<ground))return'hand';return''}
function setHot(v){if(v===hot)return;hot=v;say(v?'hot|'+v:'cold');if(!HOST)document.body.style.cursor=v==='hand'?'pointer':v==='cross'?'crosshair':''}
function mouse(k,x,y){mx=x;my=y;if(k==='move'){if(drag){const c=drag.c;drag.vx=lerp(drag.vx,(x-drag.x)*60,.4);drag.vy=lerp(drag.vy,(y-drag.y)*60,.4);drag.m+=Math.hypot(x-drag.x,y-drag.y);drag.x=x;drag.y=y;if(drag.m>5&&c.st!=='drag'){c.st='drag';c.w=null;sfx('plop',.5,x)}if(c.st==='drag'){c.x=x;c.y=y+22}bump(.5)}else setHot(hover(x,y));return}
  audio();
  if(k==='right'){if(tool!=='hand')pick('hand');return}
  if(k==='up'){if(drag){const c=drag.c;if(c.st==='drag'){c.vx=clamp(drag.vx,-900,900);c.vy=clamp(drag.vy,-900,600);c.st='fall'}else{sfx('tick',.7,c.x);sfx('plop',.4,c.x);c.sq=1;go(c,'hide');burst(c.x,c.y-30,c.k,6)}drag=null}setHot(hover(x,y));return}
  bump(2);const u=uiAt(x,y);if(u){if(u.tagName==='BUTTON')act(u.dataset.a);return}if(open){open=false;ui()}
  if(tool==='glass')return hitGlass(x,y);if(tool==='rain')return;const c=crabAt(x,y);if(c){drag={c,x,y,vx:0,vy:0,m:0};return}
  if(tool==='icon'){const e=iconAt(x,y);if(e)return hitIcon(e)}
  const s=shells.find(s=>Math.hypot(s.x-x,shellY(s)-y)<27);if(s)return hitShell(s);const o=castles.find(o=>Math.abs(o.x-x)<34&&y>ground-castleH(o)-24&&y<ground);if(o)smash(o)}

/* ---- 工具盒 ---- */
const TIP={hand:'tHand',icon:'tIcon',glass:'tGlass',rain:'tRain'};
function lang(){document.documentElement.lang=isEn()?'en':'zh-CN';document.title=L('title');document.getElementById('fab').setAttribute('aria-label',L('fab'));say('lang|'+(isEn()?'en':'zh'));ui()}
function pick(t){tool=tool===t&&t!=='hand'?'hand':t;if(tool==='icon')say('icons');toast(tool==='icon'&&icons.size&&!iconsSeen()?L('need'):L(TIP[tool]));if(tool==='rain'||tool==='glass')open=false;ui();setHot(hover(mx,my))}
function act(a){const[k,v]=a.split(':');sfx('tick',.4,mx);if(k==='open'){open=!open;ui()}else if(k==='tool')pick(v);else if(k==='boom'){if(icons.size&&!iconsSeen())toast(L('need'));boom=[mx-160,my-160];open=false;ui();if(HOST)say('icons');if(icons.size||!HOST){const b=boom;boom=null;blast(b)}}else if(k==='focus'){setFocus(focus?0:+v)}else if(k==='set'){const m={vol:[0,.35,.7,1],sand:[0,1,2,3],crab:[0,1,3,5],shell:[0,2,4,7]}[v],i=m.indexOf(cfg[v]);cfg[v]=m[(i+1)%m.length];volume=cfg.vol;if(v==='shell'&&shells.length>cfg.shell)shells.length=cfg.shell;say('save|'+JSON.stringify(cfg));ui()}else if(k==='clean'){gf.fill(0);wins.forEach(w=>w.f.fill(0));sfx('sand',.6);toast(L('swept'))}else if(k==='lang'){cfg.lang=isEn()?1:2;document.getElementById('toast').className='';say('save|'+JSON.stringify(cfg));lang();focusTick()}else if(k==='desk'){say('desk');open=false;ui()}else if(k==='hide')say('hide');else if(k==='quit')say('quit')}
const LV=(k,m,n)=>L(n[m.indexOf(cfg[k])]);
function ui(){const b=document.getElementById('box'),T=(a,t,s,on)=>`<button data-a="${a}" class="${on?'on':''}"><b>${t}</b><i>${s}</i></button>`;b.className=open?'open':'';document.body.dataset.f=focus?1:'';
  document.getElementById('panel').innerHTML=open?`<h4>${L('how')}</h4>`+['hand','icon','glass','rain'].map(k=>T('tool:'+k,L(k),L(k+'2'),tool===k)).join('')+T('boom',L('boom'),L('boom2'))+(MAC?T('desk',L('desk'),L('desk2')):'')+T('clean',L('clean'),L('clean2'))+`<h4>${L('focus')}</h4><div class="r">`+(focus?T('focus:0',L('stop'),''):T('focus:25',L('m25'),'')+T('focus:45',L('m45'),''))+`</div><h4>${L('tune')}</h4><div class="r">`+T('set:vol',L('vol'),LV('vol',[0,.35,.7,1],['lv0','lv1','lv2','lv3']))+T('set:sand',L('sand'),LV('sand',[0,1,2,3],['lv0','few','lv2','many']))+T('set:crab',L('crab'),cfg.crab+L('nc'))+T('set:shell',L('shell'),cfg.shell+L('ns'))+'</div><div class="r">'+T('hide',L('hide'),MAC?'⌃⌥B':'Ctrl+Alt+B')+T('quit',L('quit'),'')+'</div>'+T('lang','语言 Language',isEn()?'English':'中文'):''}
const tooWide=()=>[...document.querySelectorAll('#panel button')].filter(b=>{const r=b.getBoundingClientRect(),i=b.lastChild.getBoundingClientRect(),t=b.firstChild.getBoundingClientRect(),p=document.getElementById('panel').getBoundingClientRect();return i.right>r.right-6||t.right>i.left&&i.width>0||r.right>p.right||r.top<0}).map(b=>b.dataset.a);   // 文字放不下的按钮，测试用
let tt;function toast(s){const e=document.getElementById('toast');e.textContent=s;e.className='s';clearTimeout(tt);tt=setTimeout(()=>e.className='',3200)}

/* ---- 启动 ---- */
function size(){DPR=devicePixelRatio||1;VW=innerWidth;VH=innerHeight;IW=VW;cv.width=Math.round(VW*DPR);cv.height=Math.round(VH*DPR);if(gf.length!==Math.ceil(VW/C)+1)gf=field(VW)}
let last=0,acc=0,auto=true,frames=0;function frame(t){requestAnimationFrame(frame);if(!shown||!auto)return;const dt=(t-last)/1000;if(busy<=0&&!grains.some(p=>!p.f)&&dt<.030)return;if(dt<.012)return;last=t;frames++;const d=Math.min(.05,dt);if(d>.024){step(d/2);step(d/2)}else step(d);draw();if((acc+=d)>.5){acc=0;focusTick();if(!drag&&mx>=0&&!hot)setHot(hover(mx,my));else if(hot&&!drag)setHot(hover(mx,my))}}
function got(m){const s=1/DPR;if(m.t==='init'){if(m.sys)sysZh=m.sys==='zh';if(m.cfg)for(const k in cfg)if(typeof m.cfg[k]==='number')cfg[k]=m.cfg[k];volume=cfg.vol;lang();audio();say('icons|init');if(m.test)setInterval(()=>{const a=document.timeline.currentTime;say('log|'+JSON.stringify({hot,tool,fps:frames,ac:AC&&AC.state,vis:document.visibilityState,wins:wins.length,ground,icons:[...icons.values()].map(e=>e.st),lamps:lamps.length,shells:shells.map(s=>[s.x*DPR|0,shellY(s)*DPR|0,s.st]),crabs:crabs.map(c=>[c.x*DPR|0,(c.y-15)*DPR|0,c.st]),fab:(r=>[(r.x+27)*DPR|0,(r.y+27)*DPR|0])(document.getElementById('fab').getBoundingClientRect()),vw:[VW,VH,DPR],cfg,en:isEn(),over:tooWide(),btn:Object.fromEntries([...document.querySelectorAll('#panel button')].map(b=>{const r=b.getBoundingClientRect();return[b.dataset.a,[(r.x+r.width/2)*DPR|0,(r.y+r.height/2)*DPR|0]]})),free:[...icons.values()].map((e,i)=>[i,(e.x+e.s/2)*DPR|0,(e.y+e.s/2)*DPR|0]).filter(q=>!covered(q[1]/DPR,q[2]/DPR))}));frames=0},1000)}else if(m.t==='cur'){mx=m.x*s;my=m.y*s;if(!drag)setHot(hover(mx,my))}else if(m.t==='toast')toast(m.k?L(m.k):m.s);else if(m.t==='wins'){TOP=(m.top||0)*s;setWins(m.l.map(w=>[w[0],w[1]*s,w[2]*s,w[3]*s,w[4]*s]),m.g*s)}
  else if(m.t==='icons')setIcons(m.l.map(o=>({...o,x:o.x*s,y:o.y*s,s:o.s*s,c:o.c.map(v=>v*s)})));else if(m.t==='m')mouse(m.k,m.x*s,m.y*s);else if(m.t==='show'){shown=m.v;hot='';if(m.v)last=performance.now();else AC&&AC.suspend();if(m.v&&AC)AC.resume()}else if(m.t==='heal'){for(const e of icons.values())if(e.st===2)e.t=99;cracks=[]}}
(async()=>{im.sh=await Promise.all(ART.shells.map(s=>load(s.src)));im.star=await load(ART.star);{const c=mk(600*Z,330*Z),q=c.getContext('2d');q.scale(Z,Z);q.translate(300-400,165-460);whale(q);im.whale=c;const o=mk(c.width,c.height),p=o.getContext('2d');p.scale(Z,Z);p.translate(-100,-295);const B=new Path2D('M168 506C166 452 206 420 272 414C352 406 430 428 494 484C536 494 568 474 588 444C566 412 562 386 570 362C592 372 606 388 612 406C624 386 644 370 672 364C674 398 656 430 620 446C594 506 540 546 470 552C410 572 350 578 300 568C224 560 176 546 168 506Z'),a=p.createLinearGradient(0,400,0,580);a.addColorStop(0,'rgba(64,120,236,.80)');a.addColorStop(.6,'rgba(116,112,236,.76)');a.addColorStop(1,'rgba(206,170,255,.80)');p.fillStyle=a;p.fill(B);im.whaleB=o}
  sky=mk(480,480);{const q=sky.getContext('2d'),r=rng(4),a=q.createLinearGradient(0,0,480,480);a.addColorStop(0,'#0a1346');a.addColorStop(.5,'#3a2f92');a.addColorStop(1,'#c65f93');q.fillStyle=a;q.fillRect(0,0,480,480);q.globalCompositeOperation='lighter';for(let i=0;i<60;i++){const u=r(),x=60+u*360+(r()-.5)*90,y=430-u*380+(r()-.5)*90,z=40+r()*70;q.globalAlpha=.10+r()*.13;q.drawImage(glow[[1,2,0,2][i%4]],x-z,y-z,z*2,z*2)}q.fillStyle='#fff';for(let i=0;i<420;i++){q.globalAlpha=.3+r()*.7;q.beginPath();q.arc(r()*480,r()*480,.5+Math.pow(r(),5)*2.6,0,TAU);q.fill()}}
  pieceImg=ART.shells.map((s,k)=>pieces[k].map(c=>{const b=clampB(bounds(c.p),bounds(s.poly)),w=b[2]-b[0]+4,h=b[3]-b[1]+4,o=mk(w*2,h*2),q=o.getContext('2d');q.scale(2,2);q.translate(2-b[0],2-b[1]);q.beginPath();lineTo(q,c.p);q.save();q.clip();q.drawImage(im.sh[k],-s.w/2,-s.h/2,s.w,s.h);q.globalCompositeOperation='source-atop';q.strokeStyle='rgba(255,248,240,.9)';q.lineWidth=3;q.stroke();q.restore();return{c:o,w,h,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2}}));
  size();addEventListener('resize',size);lang();if(HOST){chrome.webview.addEventListener('message',e=>got(e.data));say('ready')}else mock();requestAnimationFrame(frame);window.NN={ready:1,step,draw,mouse,got,act,tooWide,cfg,pause:v=>auto=!v,get s(){return{crabs,shells,lamps,flies,icons,cracks,castles,grains,wins,gf,ground,tool,hot,whaleT,focus,voices,AC}},focusFake:p=>{focus.t0=Date.now()-focus.ms*p},hitShell,shellY,castleH}})();
