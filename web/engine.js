/* 取自自己的「捏捏」项目：手绘笔触 + 脆响合成 */
const TAU=Math.PI*2,R=Math.random,rr=(a,b)=>a+R()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const INK='#4b3b45';
const SR=48000;
function crackInto(b,at,amp,p){
  const n=3+(R()*3|0),i0=at*SR|0;
  for(let m=0;m<n;m++){
    const f=p.f[0]*Math.pow(p.f[1]/p.f[0],R()),tau=rr(...p.tau)/1000*SR,w=TAU*f/SR,ph=R()*TAU,a=amp*rr(.3,1)/n*1.5,L=Math.min(tau*6|0,b.length-i0);
    for(let i=0;i<L;i++)b[i0+i]+=a*Math.exp(-i/tau)*Math.sin(w*i+ph)*(i<3?(i+1)/4:1);
  }
  const tn=rr(.5,2.6)/1000*SR,L=Math.min(tn*6|0,b.length-i0);let lp=0;
  for(let i=0;i<L;i++){const x=R()*2-1;lp+=(x-lp)*p.hp;b[i0+i]+=amp*p.noise*Math.exp(-i/tn)*(x*.4+lp*.75)}
}
function norm(b,pk){let m=0;for(const x of b)m=Math.max(m,Math.abs(x));for(let i=0;i<b.length;i++)b[i]*=pk/(m||1);const f=Math.min(200,b.length);for(let i=0;i<f;i++)b[b.length-1-i]*=i/f;return b}
function makeTick(p){const b=new Float32Array(SR*.02);crackInto(b,0,1,{...p,f:[p.f[0]*2.2,p.f[1]*2.2],tau:[.4,1.6],hp:.7});return norm(b,.7)}
function makeCrack(p){
  const b=new Float32Array(SR*.09),n=p.sub[0]+(R()*(p.sub[1]-p.sub[0])|0);let t=0;
  for(let k=0;k<n;k++){crackInto(b,t,(k?Math.min(1,.16*Math.pow(R()+.02,-.55)):1),p);t+=-Math.log(R()+1e-4)*.0045;if(t>.05)break}
  if(p.pop&&R()<.6){const f0=rr(700,1100);let ph=0;for(let i=0;i<SR*.04;i++){ph+=TAU*(f0*Math.exp(-i/700)+240)/SR;b[i]+=.7*Math.exp(-i/420)*Math.sin(ph)}}
  return norm(b,.9);
}
function makeCrunch(p){
  const D=rr(.12,.2),b=new Float32Array(SR*(D+.06)),n=p.sub[1]*4;
  for(let k=0;k<n;k++){const t=D*Math.pow(R(),1.5);crackInto(b,t,Math.min(1,.10*Math.pow(R()+.004,-.62))*(1-.5*t/D),p)}
  let y=0,z=0;const f=rr(260,520),g=2*Math.sin(Math.PI*f/SR);            // 牙齿咬下去的“闷脆”低频
  for(let i=0;i<b.length;i++){const x=(R()*2-1)*(Math.exp(-i/900)+.4*Math.exp(-Math.pow((i-3000)/900,2)));z+=g*(x-y-.5*z);y+=g*z;b[i]+=y*p.body*1.5}
  return norm(b,.95);
}
function makeWet(){const D=.3,b=new Float32Array(SR*D);let y=0,z=0;for(let i=0;i<b.length;i++){const u=i/b.length,f=240+520*u+160*Math.sin(u*31),g=2*Math.sin(Math.PI*f/SR);const x=(R()*2-1)*Math.pow(Math.sin(Math.PI*u),1.5)*(.5+.5*Math.sin(u*70+3*Math.sin(u*17)));z+=g*(x-y-.28*z);y+=g*z;b[i]=y}return norm(b,.5)}
const bub=(b,at,f,a,tau)=>{let ph=0;const i0=at*SR|0,L=Math.min(tau*6*SR|0,b.length-i0);for(let i=0;i<L;i++){const u=i/SR;ph+=TAU*f*(1+u*16)/SR;b[i0+i]+=a*Math.sin(ph)*Math.exp(-u/tau)*Math.min(1,i/60)}};   // 气泡：音高上扬的短正弦
function makePlop(){const b=new Float32Array(SR*.12);bub(b,0,rr(330,620),1,.018);return norm(b,.7)}
function makeGush(){const b=makeWet(),o=new Float32Array(SR*.5);let y=0;for(let i=0;i<o.length;i++){const u=i/o.length,x=(R()*2-1)*Math.min(1,i/900)*Math.exp(-u*4);y+=(x-y)*(.05+.07*Math.exp(-u*5));o[i]=y*1.5+(b[i]||0)*.7}for(let k=0;k<13;k++)bub(o,.02+.36*Math.pow(R(),1.3),rr(210,620),rr(.1,.34),rr(.012,.03));return norm(o,.8)}
function makeDing(){const b=new Float32Array(SR*.9);[[0,1046.5],[.09,1568]].forEach(([t,f])=>{for(let i=t*SR|0;i<b.length;i++){const u=i/SR-t;b[i]+=Math.min(1,u*400)*(Math.sin(TAU*f*u)*Math.exp(-u/.2)+.3*Math.sin(TAU*f*2.76*u)*Math.exp(-u/.06))}});return norm(b,.6)}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
const ell=(cx,cy,rx,ry,o={})=>{const{n=40,w=.012,rot=0,r=R,bump=0,k=0}=o,a=[],c=Math.cos(rot),s=Math.sin(rot),p1=r()*9,p2=r()*9;
  for(let i=0;i<n;i++){const t=i/n*TAU,q=1+w*(Math.sin(t*3+p1)+Math.sin(t*5+p2))+(bump?bump*Math.abs(Math.sin(t*k)):0),x=Math.cos(t)*rx*q,y=Math.sin(t)*ry*q;a.push([cx+x*c-y*s,cy+x*s+y*c])}return a};
const box=(cx,cy,hw,hh,rad,rot=0)=>{const a=[],c=Math.cos(rot),s=Math.sin(rot);[[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([sx,sy],q)=>{for(let i=0;i<=8;i++){const t=(q+i/8)*Math.PI/2,x=sx*(hw-rad)+Math.cos(t)*rad,y=sy*(hh-rad)+Math.sin(t)*rad;a.push([cx+x*c-y*s,cy+x*s+y*c])}});
  const o=[];a.forEach((p,i)=>{const q=a[(i+1)%a.length],n=Math.max(1,Math.hypot(q[0]-p[0],q[1]-p[1])/14|0);for(let k=0;k<n;k++)o.push([lerp(p[0],q[0],k/n),lerp(p[1],q[1],k/n)])});return o};
function smooth(g,p,close=true,fresh=true){if(fresh)g.beginPath();const n=p.length;if(close){g.moveTo((p[n-1][0]+p[0][0])/2,(p[n-1][1]+p[0][1])/2);for(let i=0;i<n;i++){const q=p[(i+1)%n];g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2)}g.closePath()}else{g.moveTo(...p[0]);for(let i=1;i<n-1;i++)g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);g.lineTo(...p[n-1])}}
function ink(g,p,col,w,close=true,seed=1){            // 粗细不匀、偶尔叠笔的铅笔线
  const r=rng(seed*977+1);g.strokeStyle=col;g.lineCap=g.lineJoin='round';
  for(let pass=0;pass<2;pass++){g.globalAlpha=pass?.4:.95;g.lineWidth=w*(pass?.55:1);const j=pass?w*.55:w*.14;smooth(g,p.map(q=>[q[0]+(r()-.5)*j*2,q[1]+(r()-.5)*j*2]),close);g.stroke()}
  g.globalAlpha=1;
}
function scrib(g,cols,n,[x0,y0,x1,y1],o={}){          // 蜡笔排线
  const{len=22,w=5,a=.16,ang=-.7,r=R}=o;g.lineCap='round';
  for(let i=0;i<n;i++){const x=lerp(x0,x1,r()),y=lerp(y0,y1,r()),t=ang+(r()-.5)*.6,l=len*(.4+r());g.globalAlpha=a*(.4+r()*.8);g.strokeStyle=cols[r()*cols.length|0];g.lineWidth=w*(.4+r());g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(t)*l*.5+r()*4,y+Math.sin(t)*l*.5,x+Math.cos(t)*l,y+Math.sin(t)*l);g.stroke()}
  g.globalAlpha=1;
}
const bounds=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]};
function part(g,p,o){                                  // 一个上好色的手绘块
  const b=bounds(p);g.save();smooth(g,p);
  if(o.hole)smooth(g,o.hole,true,false);
  const gr=g.createLinearGradient(b[0],b[1],lerp(b[0],b[2],.55),b[3]);o.fill.forEach((c,i)=>gr.addColorStop(i/Math.max(1,o.fill.length-1),c));
  g.fillStyle=gr;g.fill('evenodd');g.clip('evenodd');
  scrib(g,o.sc||o.fill,o.n??90,b,{a:o.a??.3,w:o.w??7,len:o.len??26});
  if(o.deco)o.deco(g,b);
  g.restore();ink(g,p,o.line||INK,o.lw||3,true,o.seed||3);if(o.hole)ink(g,o.hole,o.line||INK,o.lw||3,true,8);
}
const el=(a,b,c,d,o)=>ell(a,b,c,d,{r:()=>.4,...o});
const shine=(g,x,y,rx,ry,rot,a=.75)=>{g.save();g.globalAlpha*=a;g.fillStyle='#fff';smooth(g,el(x,y,rx,ry,{rot,w:.05,n:14}));g.fill();g.restore()};
const add=(b,at,f,a,tau,atk=20)=>{const i0=at*SR|0,L=Math.min(tau*7*SR|0,b.length-i0),w=TAU*f/SR,ph=R()*TAU;for(let i=0;i<L;i++)b[i0+i]+=a*Math.sin(w*i+ph)*Math.exp(-i/(tau*SR))*Math.min(1,i/atk)};
function clinkInto(b,at,a,f){[[1,.055],[1.58,.036],[2.41,.022],[3.3,.012]].forEach(([k,t],j)=>add(b,at,f*k,a/(1+j*.7),t,4));const i0=at*SR|0;for(let i=0;i<70&&i0+i<b.length;i++)b[i0+i]+=(R()*2-1)*.5*a*(1-i/70)}
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
function splitPoly(poly,n,seed){
  const r=rng(seed*131+7),b=bounds(poly),w=b[2]-b[0],h=b[3]-b[1],pts=[];
  while(pts.length<n){let best,bd=-1;for(let k=0;k<9;k++){let x,y,g=0;do{x=lerp(b[0],b[2],r());y=lerp(b[1],b[3],r())}while(!inside(poly,x,y)&&g++<40);let d=1e9;for(const q of pts)d=Math.min(d,Math.hypot(q[0]-x,q[1]-y));if(d>bd){bd=d;best=[x,y]}}pts.push(best)}
  const m=30,J=Math.min(w,h)*.035;
  const edge=(p,q)=>{const sw=p[0]>q[0]||(p[0]===q[0]&&p[1]>q[1]),[a,c]=sw?[q,p]:[p,q],L=Math.hypot(c[0]-a[0],c[1]-a[1]),k=Math.max(1,Math.round(L/17)),e=rng((Math.round(a[0]*3)*7919+Math.round(a[1]*3)*104729+Math.round(c[0]*3)*31+Math.round(c[1]*3))|0),o=[];
    const nx=-(c[1]-a[1])/(L||1),ny=(c[0]-a[0])/(L||1);for(let i=0;i<=k;i++){const t=i/k,j=i&&i<k?(e()-.5)*2*J:0;o.push([lerp(a[0],c[0],t)+nx*j,lerp(a[1],c[1],t)+ny*j])}return sw?o.reverse():o};
  return pts.map(([cx,cy],i)=>{let P=[[b[0]-m,b[1]-m],[b[2]+m,b[1]-m],[b[2]+m,b[3]+m],[b[0]-m,b[3]+m]];
    pts.forEach(([x,y],j)=>{if(j===i)return;const mx=(x+cx)/2,my=(y+cy)/2,dx=x-cx,dy=y-cy,f=q=>(q[0]-mx)*dx+(q[1]-my)*dy,o=[];P.forEach((p,k)=>{const q=P[(k+1)%P.length],u=f(p),v=f(q);if(u<=0)o.push(p);if(u*v<0){const t=u/(u-v);o.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}});P=o});
    const p=[];P.forEach((a,k)=>p.push(...edge(a,P[(k+1)%P.length]).slice(0,-1)));return{cx,cy,p}});
}
const lineTo=(q,p)=>{p.forEach(([x,y],i)=>q[i?'lineTo':'moveTo'](x,y));q.closePath()};

let volume=.7,IW=innerWidth;const Q=new URLSearchParams(''),Z=2;
const CRISP={f:[1800,7200],tau:[.7,2.8],noise:.9,hp:.5,sub:[5,9],pop:1,body:.42};
function makeShatter(p){const D=.36,b=new Float32Array(SR*(D+.14)),n=p.sub[1]*6;crackInto(b,0,1,p);crackInto(b,.005,.9,p);for(let k=0;k<n;k++){const t=D*Math.pow(R(),1.9);crackInto(b,t,Math.min(1,.12*Math.pow(R()+.004,-.6))*(1-.75*t/D),p)}add(b,0,150,p.body,.03,60);add(b,0,98,p.body*.7,.045,90);for(let k=0;k<6;k++)clinkInto(b,.03+D*R()*.9,rr(.04,.12),rr(2400,4400));return norm(b,.95)}
function makeGlow(){const b=new Float32Array(SR*1.6);[[1,.6,1],[2.005,.32,.35],[3.01,.18,.14],[.5,.5,.3]].forEach(([k,t,a])=>add(b,0,523.25*k,a,t/2.1,420));return norm(b,.5)}
function makeWave(){const D=5.2,b=new Float32Array(SR*D);let l=0,h=0,m=0;for(let i=0;i<b.length;i++){const u=i/b.length,x=R()*2-1,e=Math.pow(Math.sin(Math.PI*Math.pow(u,.62)),1.7),k=.03+.20*e;l+=(x-l)*k;m+=(l-m)*.5;h+=(m-h)*.006;b[i]=(m-h)*e*(1+.25*Math.sin(u*40+2*Math.sin(u*17)))}return norm(b,.55)}
function makeStir(){const D=.34,b=new Float32Array(SR*D);let l=0,h=0;for(let i=0;i<b.length;i++){const u=i/b.length,x=(R()*2-1)*(R()<.5?1:.3);l+=(x-l)*.3;h+=(l-h)*.08;b[i]=(l-h)*Math.sin(Math.PI*u)**1.3}return norm(b,.4)}   // 手指划过湿沙
const SND={tick:[makeTick,12],crack:[makeCrack,12],crunch:[makeCrunch,8],shatter:[makeShatter,5],wet:[makeWet,5],plop:[makePlop,6],gush:[makeGush,3],glow:[makeGlow,1],ding:[makeDing,1],sand:[makeStir,5],wave:[makeWave,1]},bank={};
{const todo=Object.keys(SND).flatMap(k=>Array(SND[k][1]).fill(k));const go=()=>{for(let i=0;i<3&&todo.length;i++){const k=todo.shift(),d=SND[k][0](CRISP),b=new AudioBuffer({length:d.length,sampleRate:SR});b.getChannelData(0).set(d);(bank[k]=bank[k]||[]).push(b)}if(todo.length)setTimeout(go,8)};setTimeout(go,250)}
let AC,GM,GS,voices=0;const played=[];
function audio(){if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}AC=new AudioContext({latencyHint:'interactive'});GM=AC.createGain();const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=11500;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;const c=AC.createDynamicsCompressor();c.threshold.value=-7;c.ratio.value=5;c.attack.value=.004;c.release.value=.07;GM.connect(lp);lp.connect(hp);hp.connect(c);c.connect(AC.destination);
  GS=AC.createGain();GS.gain.value=.15;const rv=AC.createConvolver(),ir=AC.createBuffer(2,SR*.6|0,SR);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.exp(-i/4600)*.5}rv.buffer=ir;GS.connect(rv);rv.connect(GM)}if(AC.state!=='running')AC.resume()}
const NOTE=[1,1.1225,1.2599,1.4983,1.6818,2,2.2449,2.5198];
function sfx(k,g=1,x=IW/2,d=0,rate){played.push(k);if(played.length>200)played.shift();if(!AC||AC.state!=='running'&&d>1||!volume||!bank[k]||voices>40)return;const s=AC.createBufferSource(),v=AC.createGain(),p=AC.createStereoPanner();s.buffer=bank[k][R()*bank[k].length|0];s.playbackRate.value=rate||rr(.9,1.12);v.gain.value=g*volume;p.pan.value=clamp((x-IW/2)/480,-.6,.6);s.connect(v);v.connect(p);p.connect(GM);p.connect(GS);voices++;s.onended=()=>voices--;s.start(AC.currentTime+d)}

const FIL='filter'in CanvasRenderingContext2D.prototype&&!Q.has('nofilter');
function soften(g,b,draw){
  if(FIL){g.save();g.filter='blur('+b+'px)';draw(g);g.restore();return}
  const k=Math.max(1,Math.min(8,Math.floor(b/.75))),W=Math.ceil(g.canvas.width/k),H=Math.ceil(g.canvas.height/k),c=mk(W,H),q=c.getContext('2d',{willReadFrequently:true}),m=g.getTransform();b/=k;   // 模糊越大，用越小的图来算
  q.setTransform(m.a/k,m.b/k,m.c/k,m.d/k,m.e/k,m.f/k);for(const n of['fillStyle','strokeStyle','lineWidth','lineJoin','lineCap','globalAlpha'])q[n]=g[n];draw(q);
  const im=q.getImageData(0,0,W,H),d=im.data;let a=new Float32Array(W*H*4),t=new Float32Array(W*H*4);for(let i=0;i<d.length;i+=4){const m=d[i+3]/255;a[i]=d[i]*m;a[i+1]=d[i+1]*m;a[i+2]=d[i+2]*m;a[i+3]=d[i+3]}
  const R0=(Math.sqrt(4*b*b+1)-1)/2,r=Math.floor(R0),fr=R0-r,w=1/(2*r+1+2*fr);
  const pass=(s,o,L,sl,n,st)=>{for(let l=0;l<L;l++)for(let ch=0;ch<4;ch++){const p=l*sl+ch;let sum=0;for(let i=0;i<=r&&i<n;i++)sum+=s[p+i*st];for(let i=0;i<n;i++){const u=i-r-1<0?0:s[p+(i-r-1)*st],v=i+r+1>=n?0:s[p+(i+r+1)*st];o[p+i*st]=(sum+fr*(u+v))*w;sum+=v-(i-r<0?0:s[p+(i-r)*st])}}};
  for(let z=0;z<3;z++){pass(a,t,H,W*4,W,4);pass(t,a,W,4,H,W*4)}
  for(let i=0;i<d.length;i+=4){const m=a[i+3]/255||1;d[i]=a[i]/m;d[i+1]=a[i+1]/m;d[i+2]=a[i+2]/m;d[i+3]=a[i+3]}q.putImageData(im,0,0);
  g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingQuality='high';g.drawImage(c,0,0,W*k,H*k);g.restore()}

function whale(g){                                      // 星尘画成的小鲸鱼
  const body=(p=g)=>{const g=p;g.beginPath();g.moveTo(168,506);g.bezierCurveTo(166,452,206,420,272,414);g.bezierCurveTo(352,406,430,428,494,484);g.bezierCurveTo(536,494,568,474,588,444);g.bezierCurveTo(566,412,562,386,570,362);g.bezierCurveTo(592,372,606,388,612,406);g.bezierCurveTo(624,386,644,370,672,364);g.bezierCurveTo(674,398,656,430,620,446);g.bezierCurveTo(594,506,540,546,470,552);g.bezierCurveTo(410,572,350,578,300,568);g.bezierCurveTo(224,560,176,546,168,506);g.closePath()};
  g.save();body();const a=g.createLinearGradient(0,400,0,580);a.addColorStop(0,'rgba(120,190,255,.30)');a.addColorStop(1,'rgba(190,150,255,.10)');g.fillStyle=a;g.fill();g.clip();
  for(const[x,y,r,c]of[[260,440,110,'rgba(130,230,255,.30)'],[420,470,120,'rgba(170,150,255,.26)'],[600,410,80,'rgba(255,170,220,.28)']]){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(150,160,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  const r=rng(8);for(let i=0;i<360;i++){g.globalAlpha=.15+r()*.75;g.fillStyle=r()<.3?'#bdf3ff':r()<.5?'#ffd9f0':'#fff';g.beginPath();g.arc(160+r()*520,355+r()*225,.4+Math.pow(r(),4)*2.1,0,TAU);g.fill()}g.globalAlpha=1;
  g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.moveTo(182+i*5,520+i*9);g.quadraticCurveTo(290,548+i*7,400-i*14,540+i*7);g.stroke()}g.restore();
  const soft=(w,o,b)=>soften(g,b*Z,g=>{body(g);g.lineWidth=w;g.strokeStyle=`rgba(190,235,255,${o})`;g.stroke()});soft(16,.26,9);soft(5,.42,2.6);soft(1.8,.62,.5);
  soften(g,1*Z,g=>{g.beginPath();g.moveTo(330,540);g.bezierCurveTo(334,584,372,612,410,612);g.bezierCurveTo(412,580,396,552,374,538);g.closePath();const f=g.createLinearGradient(330,540,410,612);f.addColorStop(0,'rgba(150,190,255,.10)');f.addColorStop(1,'rgba(190,235,255,.62)');g.fillStyle=f;g.fill()});
  g.beginPath();g.moveTo(218,500);g.quadraticCurveTo(228,490,238,500);g.lineWidth=3.2;g.strokeStyle='rgba(255,255,255,.95)';g.stroke();
  const d=rng(5);for(const m of[-1,1])for(let i=0;i<34;i++){const u=i/33,x=270+m*Math.pow(u,1.5)*38,y=402-Math.sin(u*Math.PI*.72)*56;g.globalAlpha=(1-u*.7)*.9;g.fillStyle=d()<.4?'#bdf3ff':'#fff';g.beginPath();g.arc(x+(d()-.5)*7,y+(d()-.5)*7,.6+d()*1.7,0,TAU);g.fill()}g.globalAlpha=1;
}
