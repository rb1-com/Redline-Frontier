// Headless handling checks on a flat road.
import {Car,CARS} from '../src/sim/car.js';
const flat={grip:1,ground(x,z,w,o){o.y=0;o.nx=0;o.ny=1;o.nz=0;o.mu=1;o.rr=.012;o.k=0}};const dt=1/240;
for(const id in CARS){const mk=(v=0)=>{const c=new Car(CARS[id]);c.place(0,0,0,0);const n={throttle:0,brake:0,steer:0};for(let i=0;i<240;i++)c.step(dt,n,flat);if(v){c.v[2]=v;for(const w of c.wh)w.om=v/c.s.R;c.gear=v>25?3:2;c.oe=v/c.s.R*c.s.gears[c.gear-1]*c.s.fd}return c};
 let c=mk(),t=0;console.log(id,'rest y',c.p[1].toFixed(3),'loads',c.wh.map(w=>w.fz|0).join());const y0=c.p[1];while(c.speed<27.78&&t<20){c.step(dt,{throttle:1,brake:0,steer:0},flat);t+=dt}console.log(' 0-100',t.toFixed(2),'gear',c.gear,'x',c.p[0].toFixed(2));
 while(t<60){c.step(dt,{throttle:1,brake:0,steer:0},flat);t+=dt}console.log(' vmax',(c.speed*3.6).toFixed(0));
 c=mk(27.78);let z=c.p[2];t=0;while(c.speed>.5&&t<9){c.step(dt,{throttle:0,brake:1,steer:0},flat);t+=dt}console.log(' 100-0 m',(c.p[2]-z).toFixed(1));
 c=mk(22);t=0;let g=0,b=0;while(t<5){c.step(dt,{throttle:.35,brake:0,steer:Math.min(1,t*.6)},flat);t+=dt;if(t>2){g=Math.max(g,Math.abs(c.w[1]*c.speed)/9.81);b=Math.max(b,Math.abs(c.beta))}}console.log(' corner g',g.toFixed(2),'beta',(b*57).toFixed(1),'v',(c.speed*3.6).toFixed(0),'yaw',c.w[1].toFixed(2));
 // handbrake entry, then hold about 32 degrees with throttle and steering, like a player would
 for(const v0 of[17,24]){c=mk(v0);t=0;let log=[];let sc=0;while(t<7){const hb=t>.3&&t<.62;const b=-c.beta;const e=.56-b;const inp=t<.62?{throttle:hb?0:.3,brake:0,steer:1,hb}:{throttle:e>-.1?1:.45,brake:0,steer:Math.max(-1,Math.min(1,e*2.2+.15))};c.step(dt,inp,flat);t+=dt;if(Math.round(t/dt)%120==0)log.push((c.beta*57|0)+'@'+(c.speed*3.6|0)+'/'+c.gear)}console.log(' drift',log.join(' '))}
 // keyboard: full throttle and steer held, nothing else
 c=mk(17);t=0;let log=[];while(t<6){c.step(dt,{throttle:1,brake:0,steer:t<4?1:0,hb:t>.3&&t<.6},flat);t+=dt;if(Math.round(t/dt)%120==0)log.push((c.beta*57|0)+'@'+(c.speed*3.6|0))}console.log(' held',log.join(' '));
}
