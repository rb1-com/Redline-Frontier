// Flat-ground handling numbers, then drifts driven the way a keyboard player does: full key or nothing.
import {Car,CARS} from '../src/sim/car.js';
const W={grip:1,ground(x,z,w,o){o.y=0;o.nx=0;o.ny=1;o.nz=0;o.mu=1;o.rr=.012;o.k=0}};const H=1/240,Z={throttle:0,brake:0,steer:0,hb:false};
const mk=(id,sp=0)=>{const c=new Car(CARS[id]);c.as.drift=true;c.place(0,0,0,0);for(let i=0;i<240;i++)c.step(H,{...Z,brake:1,hb:true},W);if(sp){c.v[2]=sp;for(const w of c.wh)w.om=sp/c.s.R;const g=c.s.gears.findIndex(g=>sp/c.s.R*g*c.s.fd*9.549<c.s.red*.8);c.gear=g<0?c.s.gears.length:g+1;c.oe=sp/c.s.R*c.s.gears[c.gear-1]*c.s.fd}c.nitro=1;return c};
const key=(()=>{let s=0;return{r(){s=0},f(t,dt){const k=t?7.5:13;s+=(t-s)*(1-Math.exp(-k*dt));return s}}})();
const run=(c,T,f)=>{for(let t=0;t<T;t+=H){const i={...Z,...f(t,c)};if(i.s!==undefined)i.steer=key.f(i.s,H);c.step(H,i,W);if(!Number.isFinite(c.p[0]))throw Error('NaN')}return c};
const only=process.argv[2];
for(const id in CARS){if(only&&id!==only)continue;const to=(v,n)=>{const c=mk(id);let t=0;while(c.speed*3.6<v&&t<60){c.step(H,{...Z,throttle:1,nitro:n},W);t+=H}return t<60?t.toFixed(2):'-'};
 const top=run(mk(id),70,()=>({throttle:1})).speed*3.6;const b=mk(id,100/3.6);const z=b.p[2];while(b.speed>.3)b.step(H,{...Z,brake:1},W);
 key.r();const g=mk(id,20);let mg=0;run(g,6,(t,c)=>{if(t>2)mg=Math.max(mg,Math.abs(c.w[1])*c.speed/9.81);return{s:1,throttle:c.speed<20?.6:0}});
 console.log(`\n${CARS[id].name}: 0-100 ${to(100)}s (nitro ${to(100,true)}) 0-200 ${to(200)}s (nitro ${to(200,true)}) top ${top.toFixed(0)} brake100 ${(b.p[2]-z).toFixed(1)}m lat ${mg.toFixed(2)}g`);
 const trace=(name,v,T,f)=>{key.r();const c=mk(id,v/3.6);const L=[];let k=0;run(c,T,(t,c)=>{if(++k%120===0)L.push((-c.beta*57.3).toFixed(0)+'@'+(c.speed*3.6).toFixed(0));return f(t,c)});console.log(name.padEnd(26),L.join(' '))};
 trace('hb tap, hold steer+gas',90,6,t=>({s:1,throttle:t>.45?1:.2,hb:t<.45}));
 trace('hb tap, gas, tap steer',90,6,t=>({s:t<.8?1:(t*2%1<.5?1:0),throttle:t>.45?1:.2,hb:t<.45}));
 for(const s of[0,.35,.7,1])for(const v of[80,130]){key.r();const c=mk(id,v/3.6);let k=0,a=0,sp=0,n=0;run(c,3.2,(t,c)=>{if(t>1.6){k+=c.wc;a+=-c.beta;sp+=c.speed;n++}return{s:t<.7?1:s,throttle:t>.4?1:.2,hb:t<.4}});console.log(' steer',s,'from',v,'angle',(a/n*57.3).toFixed(0),'speed',(sp/n*3.6).toFixed(0),'radius',(sp/k).toFixed(0),'lat g',(sp/n*k/n/9.81).toFixed(2))}
 trace('gas only into corner',70,6,t=>({s:1,throttle:1}));
 trace('exit: let go at 2.5s',90,5,t=>({s:t<2.5?1:0,throttle:t<.45?.2:t<2.5?1:.6,hb:t<.45}));
 trace('switch left to right',90,7,t=>({s:t<2.5?1:-1,throttle:t>.45?1:.2,hb:t<.45}));
 trace('no gas, steer 120',120,4,t=>({s:1}))}
