// Every downhill course: does it cross itself, can it be ridden, do flips and wheelies work?
import {Course,SPOTS} from '../src/world/course.js';import {Bike,autoRide} from '../src/sim/bike.js';
const H=1/240,ids=process.argv[2]?[process.argv[2]]:Object.keys(SPOTS);
const run=(C,f,as,o={})=>{const b=Object.assign(new Bike(C,as),o);let w=0;b.L=[];b.landed=0;while(b.t<200&&!b.crash&&!b.done){b.step(H,f(b));if(b.landed!==w){w=b.landed;b.L.push(w.toFixed(1)+'/'+b.jump.toFixed(1))}if(b.v<.3&&b.t>20)break}return b};
const say=b=>`${b.t.toFixed(1)}s top ${(b.top*3.6).toFixed(0)} score ${b.score} flips ${b.flips} ${b.crash?b.crash+'@'+b.s.toFixed(0)+' '+b.c.def[b.c.S[b.i]].k:b.done?'FINISH':'stuck@'+b.s.toFixed(0)}`;
for(const id of ids){const C=new Course(id);let m=1e9,at='';for(let i=0;i<C.n;i+=2)for(let j=i+70;j<C.n;j+=2){const d=Math.hypot(C.X[i]-C.X[j],C.Z[i]-C.Z[j]);if(d<m){m=d;at=(i/2)+'-'+(j/2)}}
 console.log(`\n${id} ${C.sp.name}: ${C.len.toFixed(0)} m, drop ${(C.Y[0]-C.Y[C.n-1]).toFixed(0)} m, closest to itself ${m.toFixed(0)} m at ${at}, jumps ${C.gaps.length}`);
 for(const[as,sk]of[[false,.8],[false,1],[false,1.3],[true,.8],[true,1]]){const b=run(C,b=>autoRide(b,sk),as);console.log(as?'assist':'manual',sk,say(b),b.L.join(' '))}
 // wheelies on the way: a careful rider (balances), one who holds Shift, one who taps once
 if(id==='d1'||id==='d3')for(const as of[false,true])for(const[n,f]of[['balances',b=>{const r=b.pitch-Math.atan(b.r.g);return r+b.pr*.22<.62}],['holds',()=>true],['taps',b=>b.wt<.15]]){const b=run(C,b=>{const st=C.def[C.S[b.i]],ok=!st.t&&st.k==='pave'&&b.v>3;return{...autoRide(b,1),pull:ok&&f(b)}},as);console.log('wheelie',as?'assist':'manual',n,say(b),'longest',b.wmax.toFixed(0),'m',b.ev.filter(e=>/wheelie/.test(e.n)).map(e=>e.n).join(', '))}
 for(const f of[1,-1])for(const as of[false,true])console.log(f>0?'backflips ':'frontflips',as?'assist':'manual',say(run(C,b=>autoRide(b,1),as,{flip:f})))}
