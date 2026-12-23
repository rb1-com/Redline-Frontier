// Rides the course with test riders: perfect, sloppy (human delay, on/off keys) and hands-off.
import {Course} from '../src/world/course.js';import {Bike,autoRide,safeSpeed} from '../src/sim/bike.js';import {damp,rng} from '../src/core/util.js';
const C=new Course(),H=1/240;console.log('course',C.len,'m, drop',(C.Y[0]-C.Y[C.n-1]).toFixed(1));
const run=(f,as)=>{const b=new Bike(C,as);let sk=0;b.lands=[];b.landed=0;while(b.t<90&&!b.crash&&!b.done){const w=b.landed;b.step(H,f(b));if(b.landed!==w)b.lands.push(b.landed.toFixed(1));sk+=b.skid>.3?H:0;if(b.v<.3&&b.t>20)break}b.sk=sk;return b};
const say=b=>`t ${b.t.toFixed(2)} s ${b.s.toFixed(0)} top ${(b.top*3.6).toFixed(0)} skid ${b.sk.toFixed(1)}s lands ${b.lands.join('/')} ${b.crash||(b.done?'FINISH':'stuck')}`;
// a person: sees the bike 160 ms late and only taps keys
const human=(seed,sk)=>{const R=rng(seed),Q=[];let st=0,brk=false,k=0,n=0;return b=>{
 // aims where the bike will be shortly, as people do, then acts late and only with full key presses
 const T=.32,h=b.yaw+b.yr*T*.6,x=b.x+Math.sin(h)*b.v*T,z=b.z+Math.cos(h)*b.v*T,A=C.at(b.s+4+b.v*.85),e=Math.atan2(A.x-x,A.z-z)-b.yaw-b.yr*T,w=Math.atan2(Math.sin(e),Math.cos(e))+(R()-.5)*.02;
 Q.push([w,b.v-safeSpeed(b,sk),b.lean+b.rr*.15,b.wob,b.air>.05,b.pitch-Math.atan2(b.vy,Math.max(3,b.v))*.8]);const d=Q.length>38?Q.shift():Q[0];if(n--<=0){if(d[4])k=Math.abs(d[2])>.12?-Math.sign(d[2]):0;else if(Math.abs(d[3])>.13)k=-Math.sign(d[3]);else{k=Math.abs(d[0])>(k?.05:.1)?Math.sign(d[0]):0;if(k*d[2]>.55)k=0}n=14}st=damp(st,k,k?5:12,H);brk=d[1]>(brk?-.6:.2);if(b.air>.05)return{pedal:0,brake:d[5]<-.12?1:0,steer:st};return{pedal:brk?0:1,brake:brk?1:0,steer:st}}};
for(const sk of[.8,1,1.2,1.4,1.7])console.log('perfect',sk,say(run(b=>autoRide(b,sk),false)));
for(const as of[false,true])for(const sk of[.7,.9,1.1]){const r=[1,2,3,4,5,6].map(s=>run(human(s,sk),as));console.log(as?'assisted':'manual  ','keys',sk,r.map(b=>b.done?b.t.toFixed(1):b.crash+'@'+b.s.toFixed(0)).join('  '))}
console.log('assist, only pedal   ',say(run(()=>({pedal:1,brake:0,steer:0}),true)));console.log('assist, crawl        ',say(run(b=>({pedal:b.v<4?1:0,brake:b.v>5?.6:0,steer:0}),true)));
console.log('manual, no steering  ',say(run(()=>({pedal:1,brake:0,steer:0}),false)));console.log('manual, never brakes ',say(run(b=>({...autoRide(b,1),pedal:1,brake:0}),false)));

const jump=(air,as)=>say(run(b=>b.air>.05?{pedal:0,brake:0,steer:0,...air}:autoRide(b,1),as));
for(const as of[false,true]){const m=as?'assisted':'manual  ';console.log(m,'holds A in the air ',jump({steer:1},as));console.log(m,'holds W in the air ',jump({pedal:1},as));console.log(m,'holds S in the air ',jump({brake:1},as));console.log(m,'does nothing in air',jump({},as));
 console.log(m,'holds full A        ',say(run(b=>b.s>30?{pedal:1,brake:0,steer:1}:autoRide(b,1),as)));console.log(m,'brakes in bends     ',say(run(b=>{const a=autoRide(b,1);return Math.abs(b.lean)>.3?{...a,brake:1,pedal:0,steer:Math.sign(a.steer)}:a},as)))}
