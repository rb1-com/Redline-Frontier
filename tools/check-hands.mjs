// A keyboard-style player: keys are fully on or off, seen 0.12 s late. Can they slide through the real corners without hitting anything?
import {Car,CARS} from '../src/sim/car.js';import {Pass} from '../src/world/pass.js';import {ROUTES,gridSlot,progress,lenOf,dirOf} from '../src/game/routes.js';import {DriftScore} from '../src/game/drift.js';import {STEP} from '../src/world/track.js';import {clamp} from '../src/core/util.js';
const P=new Pass();P.prep();const T=P.track,H=1/240,W=a=>Math.atan2(Math.sin(a),Math.cos(a));const g=+(process.argv[3]||.95);
for(const r of ROUTES)for(const id in CARS){if(process.argv[2]&&!process.argv[2].split(',').includes(id))continue;const c=new Car(CARS[id]);c.as.drift=true;const s0=gridSlot(T,r,0);c.place(s0.x,s0.y,s0.z,s0.h,s0.pitch);for(let i=0;i<200;i++)c.step(H,{throttle:0,brake:1,steer:0,hb:true},P);const d=dirOf(r),S=new DriftScore();let t=0,h=-1,st=0,key=0,th=1,hb=0,br=0,hits=0,cd=0,dt=0,ct=0,q=[],runs=[],cur=0,hs=[];
 const lat=c.s.mu[0]*9.81*.72*g,Kat=s=>{let k=0;for(let j=-3;j<=3;j++)k+=T.K[clamp(Math.round(s/STEP)+j,0,T.n-1)]*d/7;return k};
 while(t<400){const o=T.project(c.p[0],c.p[2],h);h=o.i;const pr=progress(r,o.s);if(pr>=lenOf(r))break;const sp=c.speed;
  if(q.length>28){const a=q.shift();key=a[0];th=a[1];hb=a[2];br=a[3]}
  const la=6+sp*.45,A=T.at(o.s+d*la),vh=sp>3?Math.atan2(c.v[0],c.v[2]):Math.atan2(c.fwd[0],c.fwd[2]);const inside=clamp(Kat(o.s+d*la)*30,-1.3,1.3);const pe=W(Math.atan2(A.x+Math.cos(A.h)*inside*d-c.p[0],A.z-Math.sin(A.h)*inside*d-c.p[2])-vh);const want=2*Math.sin(pe)/la*sp,e=want-c.wc;
  let v=70;for(let m=0;m<70;m+=4){const k=Math.abs(Kat(o.s+d*m));v=Math.min(v,Math.sqrt(lat/Math.max(k,1e-3)+2*5.5*m))}
  const kn=Kat(o.s+d*(4+sp*.25)),turn=Math.abs(kn)>.012;let nh=0;if(c.dr&&(turn||Math.abs(Kat(o.s+d*sp*.7))>.012))nh=2;if(turn&&!c.dr&&sp>11&&Math.sign(want)===Math.sign(kn)&&cd<=0){nh=1;cd=0}
  q.push([c.dr?(e>.13?1:e<-.13?-1:0):(nh===1?Math.sign(kn):Math.abs(e)>.1?Math.sign(e):0),sp<v?1:c.dr&&sp<v*1.12?.0+(Math.floor(t*6)%2):0,nh,sp>v*1.12+1?1:0]);
  st+=((key)-st)*(1-Math.exp(-(key?7.5:13)*H));c.hit=0;c.step(H,{throttle:th,brake:br,steer:st,hb:!!hb},P);if(c.hit>3.2){hits++;hs.push(pr|0)}S.step(H,c,true);t+=H;if(Math.abs(o.k)>.012){ct+=H;if(Math.abs(c.beta)>.2)dt+=H}if(Math.abs(c.beta)>.2)cur+=H;else if(cur){if(cur>.6)runs.push(cur);cur=0}}
 S.bank();console.log(r.id.padEnd(9),id.padEnd(8),t.toFixed(1)+'s','crashes',hits,'corner time sliding',(100*dt/ct).toFixed(0)+'%','longest',Math.max(0,...runs).toFixed(1)+'s','score',S.total,hs.slice(0,6).join())}
