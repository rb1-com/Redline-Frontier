// Linking drifts left to right the way a keyboard player does it. Prints angle@speed every quarter second; '|' marks a key change.
import {Car,CARS} from '../src/sim/car.js';
const W={grip:1,ground(x,z,w,o){o.y=0;o.nx=0;o.ny=1;o.nz=0;o.mu=1;o.rr=.012;o.k=0}},H=1/240;
const only=process.argv[2];
const cases={
 'left start':(t)=>({k:1,up:1,sp:t<.4}),
 'right start':(t)=>({k:-1,up:1,sp:t<.4}),
 'L>R gas':(t)=>({k:t<2?1:-1,up:1,sp:t<.4}),
 'R>L gas':(t)=>({k:t<2?-1:1,up:1,sp:t<.4}),
 'L>gap>R':(t)=>({k:t<2?1:t<2.35?0:-1,up:1,sp:t<.4}),
 'L>R with Space':(t)=>({k:t<2?1:-1,up:1,sp:t<.4||t>2&&t<2.4}),
 'L>R lift':(t)=>({k:t<2?1:-1,up:t<2||t>2.5,sp:t<.4}),
 'snake 1s':(t)=>({k:t%2<1?1:-1,up:1,sp:t<.4}),
 'Space held':(t)=>({k:t<2?1:-1,up:1,sp:true}),
 'no Space snake':(t)=>({k:t%2<1?1:-1,up:1,sp:false}),
 'no Space hold':(t)=>({k:t<2?1:-1,up:1,sp:false}),
};
for(const id in CARS){if(only&&id!==only)continue;for(const v of [70,130]){console.log('\n'+id,'from',v);for(const n in cases){const c=new Car(CARS[id]);c.as.drift=true;c.place(0,0,0,0);for(let i=0;i<240;i++)c.step(H,{throttle:0,brake:1,steer:0,hb:true},W);const s=v/3.6;c.v[2]=s;for(const w of c.wh)w.om=s/c.s.R;const g=c.s.gears.findIndex(g=>s/c.s.R*g*c.s.fd*9.549<c.s.red*.8);c.gear=g<0?c.s.gears.length:g+1;c.oe=s/c.s.R*c.s.gears[c.gear-1]*c.s.fd;
 let st=0,L=[],lk=null;for(let i=0;i<240*5;i++){const t=i*H,q=cases[n](t);st+=(q.k-st)*(1-Math.exp(-(q.k?7.5:13)*H));if(lk!==null&&q.k!==lk)L.push('|');lk=q.k;c.step(H,{throttle:q.up,brake:0,steer:st,hb:q.sp},W);if(i%60===59)L.push((-c.beta*57.3).toFixed(0)+(i%240===239?'@'+(c.speed*3.6).toFixed(0):''))}console.log(' '+n.padEnd(15),L.join(' '))}}}
