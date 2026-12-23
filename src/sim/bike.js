// Downhill bicycle: two sprung contacts, rider mass, lean-to-turn, friction limits, jumps and crash reasons. 240 Hz, no rendering code.
import {clamp,lerp,damp,smooth} from '../core/util.js';
const G=9.81,TAU=Math.PI*2;
export class Bike{
 constructor(course,assist=true){this.c=course;this.assist=assist;this.a=.68;this.b=.55;this.m=92;this.hc=1.02;this.reset()}
 reset(){const C=this.c,p=C.at(C.start);this.x=p.x;this.z=p.z;this.yaw=p.h;this.v=0;this.vl=0;this.lean=0;this.steer=0;this.pitch=0;this.pr=0;this.y=p.y+this.hc;this.vy=0;this.i=p.i;this.f={x:.05,px:.05,on:true,fz:450,y:p.y};this.r={x:.05,px:.05,on:true,fz:450,y:p.y};this.s=C.start;this.t=0;this.air=0;this.crash=null;this.skid=0;this.load=1;this.yr=0;this.impact=0;this.scr=0;this.crank=0;this.dist=0;this.speed=0;this.top=0;this.done=false;this.lastG=null;this.ped=0;this.jump=0;/* balance: turning lean + wobble the rider has to catch */this.ln=0;this.wob=0;this.rr=0;this.slip=0;this.tilt=0;this.hd=0;this.hs=0;/* tricks */this.score=0;this.flips=0;this.ev=[];this.lw=this.ls=true;this.fh=0;this.fd=0;this.wh=false;this.wt=0;this.wd=0;this.wmax=0;this.wk=false;this.vmaxAir=0;this.hopT=0;this.hopK=true}
 // back on the wheels close to where it happened. The clock keeps running; a missed jump puts you on its landing.
 respawn(){const C=this.c,keep=['t','score','flips','top','wmax','turned','ev','crank'].map(k=>[k,this[k]]);let s=clamp(this.s,C.start,C.fin-3);const g=C.gaps.find(g=>s>=g.s0-3&&s<g.s1+4);if(g)s=g.s1+2.5;const falls=(this.falls||0)+1;this.reset();for(const[k,v]of keep)this[k]=v;const p=C.at(s);this.x=p.x;this.z=p.z;this.yaw=p.h;this.y=p.y+this.hc+.02;this.i=p.i;this.s=s;this.v=4.5;this.falls=falls;this.lastGap=null;const q=C.project(this.x,this.z,this.i);this.pitch=Math.atan(q.g);this.vy=q.g*this.v}
 trick(n,pts,clean){pts=Math.round(pts/10)*10;this.score+=pts;this.ev.push({n,pts,clean})}
 // riding on the back wheel: Shift pulls it up, letting go lets it fall. Past the balance point it goes over backwards.
 wheelie(dt,i,rel,slope){const A=this.assist,pull=!!i.pull,bal=.74;if(!this.wh){if(pull&&!this.wk&&this.v>1.6&&rel<.3){this.wh=true;this.pr=2.1;this.wt=0;this.wd=0}this.wk=pull;if(!this.wh)return}this.wk=pull;
  let a=5.2*(rel-bal)+(pull?6.4:0)-(i.brake>.1?11*i.brake:0)-this.pr*(A?4.2:2.6);if(A&&rel>bal-.02&&this.pr>0)a-=(rel-bal+.1)*46+this.pr*5;this.pr+=a*dt;this.wt+=dt;this.wd+=this.v*dt;
  if(rel>(A?1.4:1.22)){this.fail('Looped out');return}if(rel<.05&&this.wt>.22||this.v<.8){this.wh=false;this.pr*=.3;if(this.wd>this.wmax)this.wmax=this.wd;if(this.wt>.9)this.trick(`${this.wd.toFixed(0)} m wheelie`,this.wd*10,false)}}
 fail(r){if(!this.crash&&!this.done){this.crash=r;this.cv=[Math.sin(this.yaw)*this.v+Math.cos(this.yaw)*this.vl,this.vy,Math.cos(this.yaw)*this.v-Math.sin(this.yaw)*this.vl]}}
 step(dt,inp){if(this.crash)return;const C=this.c,raw0=inp;if(this.assist&&!this.done&&!this.air){const lim=safeSpeed(this,1.3);this.auto=this.v>lim?clamp((this.v-lim)*.7,0,1):0;if(this.auto>.02)inp={...inp,brake:Math.max(inp.brake,this.auto),pedal:0}}else this.auto=0;const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);const cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
  // contacts
  const o=C.project(this.x,this.z,this.i);this.i=o.i;const s=o.s,t=o.t,w=o.w,kind=o.k,th=o.h,cs=o.seg;this.s=s;this.off=t;this.wid=w;this.kind=kind;
  const wheel=(W,a,k,c,tr)=>{const X=this.x+sy*a*cp,Z=this.z+cy*a*cp;const q=C.project(X,Z,this.i);let g=C.ground(q,this.v);if(q.k==='gap')g=-1e3;
   const hub=this.y-this.hc+a*sp;let x=g-hub+.06;const slope=q.g;
   if(x<=0){W.on=false;W.fz=0;W.x=damp(W.x,0,14,dt);W.px=0;W.g=0;return 0}
   if(!W.on&&x>.42&&this.air>.2){this.fail('Landed short');W.fz=0;return 0}const xd=clamp((x-W.px)/dt,-6,9);W.px=x;W.on=true;let F=k*x+c*xd*(xd>0?1:1.5);if(x>tr)F+=(x-tr)*90000*(xd>.4?1:.1);W.x=x;W.xd=xd;W.g=slope;W.fz=Math.max(0,F);return W.fz};
  const Ff=wheel(this.f,this.a,7200,520,.20),Fr=wheel(this.r,-this.b,8600,600,.20);const N=Ff+Fr;const on=N>5;this.load=N/(this.m*G);
  // side of a landing or missed gap
  if(!on){if(this.wh&&this.air>.1){this.wh=false;if(this.wd>this.wmax)this.wmax=this.wd;if(this.wt>.9)this.trick(`${this.wd.toFixed(0)} m wheelie`,this.wd*10,false)}this.air+=dt;if(this.air>.12)this.jump=this.air}else{if(this.air>.22){const vn=-(this.vy-this.v*((this.f.g*Ff+this.r.g*Fr)/N));this.impact=Math.max(this.impact,vn);this.landed=vn;const nf=Math.round((this.pitch-Math.atan((this.f.g*Ff+this.r.g*Fr)/N))/TAU);const e=this.pitch-nf*TAU-Math.atan((this.f.g*Ff+this.r.g*Fr)/N);const A=this.assist,rl=A?.56:.42;this.le=e;this.ll=this.lean;if(vn>(A?10.5:9.6))this.fail('Landed too hard');else if(e<-(A?.62:.42))this.fail(e<-2?'Landed upside down':'Over the bars');else if(e>(A?.85:.6))this.fail(e>2?'Landed upside down':'Looped out');else if(Math.abs(this.lean)>rl)this.fail('Landed tilted');else{if(nf){this.pitch-=nf*TAU;this.turned=(this.turned||0)+nf;const k=Math.abs(nf),b=nf>0;this.flips+=k;this.trick((k>1?`${['','','Double','Triple'][k]||k+'x'} `:'')+(b?(k>1?'backflip':'Backflip'):(k>1?'frontflip':'Frontflip')),(b?1000:1200)*[0,1,2.5,4.5][Math.min(3,k)]*(Math.abs(e)<.16?1.25:1),Math.abs(e)<.16)}else if(this.air>.85)this.trick(`${this.air.toFixed(1)} s of air`,Math.round(this.air*20)*10,false);this.pr*=.35;this.wob=clamp(this.lean*(A?.6:.95)+Math.sign(this.lean||1)*Math.max(0,vn-6)*.02,-.34,.34);this.ln=0;this.rr=0}}this.air=0}
  const g=C.gaps.find(q=>s>=q.s0-.2&&s<q.s1);if(g){const need=g.land-.15;if(this.y-this.hc<need-1.3){this.fail(s<g.s0+(g.s1-g.s0)*.72?'Too slow for the jump':'Landed short')}}
  else if(!on&&this.lastGap&&this.y-this.hc<o.y-.75)this.fail('Landed short');this.lastGap=g||(this.lastGap&&this.air>0?this.lastGap:null);
  // hop: a tap springs the bike off the ground, a longer squeeze first goes higher
  {const h=!!raw0.hop;if(h&&on&&!this.wh&&!this.done)this.hopT=Math.min(.35,this.hopT+dt);else if(this.hopT>0&&!h){if(on&&this.v>1){this.vy+=2.5+this.hopT*4.6;this.y+=.03;this.pr+=.5}this.hopT=0}else if(!on)this.hopT=0}
  // vertical and pitch
  const slope=on?(this.f.g*Ff+this.r.g*Fr)/N:0;const nl=1/Math.hypot(1,slope);
  this.vy+=(N*nl/this.m-G)*dt;
  // brakes, pedalling, drag
  const mu=(kind==='wood'?.78:kind==='dirt'?.76:kind==='stair'?.80:.92)*(C.grip||1);const lim=mu*N/this.m;let ax=-slope*N*nl/this.m;const br=on?inp.brake:0;let ab=br*8.4;let as=Math.abs(this.v)*Math.abs(this.yr);
  // friction circle
  const front=smooth(2,9,this.v);let free=Math.sqrt(Math.max(0,lim*lim-as*as));this.skid=0;if(ab>free){this.skid=clamp((ab-free)/3,0,1);ab=free*.88}
  if(this.v>.05)ax-=Math.min(ab,this.v/dt);const P=on&&!inp.brake?inp.pedal*clamp(1-(this.v-12.2)/3,0,1):0;this.ped=P;ax+=P*Math.min(3.4,560/this.m/Math.max(1.2,this.v));this.crank+=(P>.05?this.v*1.35:0)*dt;
  ax-=.0036*this.v*this.v+(on?.10:0);
  this.v=Math.max(0,this.v+ax*dt);if(this.v<.02&&br)this.v=0;
  // rider keeps the bike matched to the slope; on the brakes weight moves forward
  const want=on?Math.atan(slope):clamp(Math.atan2(this.vy,Math.max(3,this.v))*.75,-.62,.35);const I=this.m*.30;/* in the air the rider tips the nose: pedal key down, brake key up */const w0=raw0.pedal>.3,s0=raw0.brake>.3;/* keys still held from the ground do nothing until they are let go */if(on){this.lw=w0;this.ls=s0;this.fh=0}else{if(!w0)this.lw=false;if(!s0)this.ls=false}const nose=on?0:(s0&&!this.ls?1:0)-(w0&&!this.lw?1:0);if(nose&&nose===this.fd)this.fh+=dt;else this.fh=0;this.fd=nose;const Tq=on?(Ff*this.a-Fr*this.b)*cp-ab*this.m*.20:0;
  // a tap trims the nose, a hold throws the whole bike round; letting go brings it level again the short way
  const rel=this.pitch-Math.atan(slope);if(on&&!this.done)this.wheelie(dt,raw0,rel,slope);
  if(this.wh){}else if(on)this.pr+=(Tq/I+(want-this.pitch)*70-this.pr*13)*dt;
  else if(nose&&this.fh>.16)this.pr+=clamp(nose*7.8-this.pr,-1,1)*34*dt;
  else{const goal=want+TAU*Math.round((this.pitch+this.pr*.12-want)/TAU),A=this.assist;this.pr+=(clamp(goal-this.pitch,-1.1,1.1)*(Math.abs(this.pitch)>1.4||Math.abs(this.pr)>2.5?(A?42:30):(A?20:9))+nose*(A?5:8.5)-this.pr*(Math.abs(this.pr)>2.5?(A?9:7):(A?6:4)))*dt}
  this.pitch+=this.pr*dt;if(on)this.pitch=clamp(this.pitch,-1.2,1.5);this.y+=this.vy*dt;
  // hard floor so the frame never passes through the ground
  if(on&&this.y<o.y+this.hc-.17){this.y=o.y+this.hc-.17;const along=slope*this.v*nl,r=this.vy-along;if(r<0)this.vy=along-r*.04}
  // steering: rider leans, lean turns the bike
  let st=clamp(inp.steer,-1,1);
  if(on){const as=this.assist;const A=C.at(s+4+this.v*.62);const dx=A.x-this.x,dz=A.z-this.z;const e=Math.atan2(Math.sin(Math.atan2(dx,dz)-this.yaw),Math.cos(Math.atan2(dx,dz)-this.yaw));const auto=clamp(e*2.9,-1,1);/* a rider holds a straight line without thinking; manual gives that only while no key is pressed */st=as?clamp(st*.95+auto*.42*(1-.7*Math.abs(st)),-1,1):clamp(st+clamp(e*2,-.28,.28)*(1-Math.min(1,Math.abs(st)*2)),-1,1)}
  const maxL=Math.atan(mu*1.02);const v=Math.max(this.v,.6);
  // balance. A key tips the bike its own way; the bike keeps falling the way it already tips.
  const A=this.assist,raw=clamp(inp.steer,-1,1);let wob=this.wob;
  if(on){/* taps lean a little, a long hold leans all the way past the grip */this.hd=raw*(this.hs||0)>.3*Math.abs(this.hs||0)&&Math.abs(raw)>.3?Math.min(1,this.hd+dt*1.7):Math.max(0,this.hd-dt*5);this.hs=Math.sign(raw);const tl=st*lerp(.18,maxL*(A?.98:.62+.6*this.hd),smooth(1,7,v));this.ln=damp(this.ln,tl,A?11:8,dt);
   const aw=Math.abs(wob),cat=raw*wob<0?1:0;let d=0;
   d+=aw<.05?-wob*3:wob*(A?(aw<.3?-1.1:1.6):1.35+1.6*(1-smooth(2,6,this.v)));                 // small wobbles are absorbed, big ones grow
   d+=raw*(cat?(A?1.5:1.15):.12);                                                             // steering against the tilt catches it
   if(!this.done){const rough=kind==='stair'?1:kind==='wood'?.25:.14;d+=(Math.sin(s*.61+1.3)+.6*Math.sin(s*1.37))*rough*(A?.07:.22)*smooth(3,12,this.v)*(1+br*.5);
    if(this.scr>.1)d-=Math.sign(t)*(A?.5:1.1)*this.scr}
   if(cat&&aw<Math.abs(d*dt))wob=0;else wob+=d*dt;this.wob=wob=clamp(wob,-1,1);this.lean=this.ln+wob;this.rr=clamp((this.lean-(this.pl??this.lean))/dt,-1.2,1.2)*(A?.3:.45);this.pl=this.lean;
   // grip left for leaning after the brakes have taken theirs
   const gl=Math.atan(mu*1.02*Math.sqrt(Math.max(.12,1-(ab/Math.max(1,mu*G))**2*(A?.35:.7)))),over=Math.abs(this.lean)-gl;
   if(!this.done&&over>0&&this.v>2.5){this.slip+=dt*(1+over*6);this.skid=Math.max(this.skid,clamp(.35+over*3,0,1));if(this.slip>(A?.75:.34)&&over>(A?.12:.05))this.fail(br>.4?'Front wheel washed out':'Leaned too far')}else this.slip=Math.max(0,this.slip-dt*1.5);
   if(!this.done&&Math.abs(wob)>(A?.6:.46))this.fail('Lost balance');
   const lk=Math.abs(wob)/(A?.6:.46),gk=Math.abs(this.lean)/(gl+.12);this.tilt=lk>gk?lk*Math.sign(wob):gk*Math.sign(this.lean)}
  else{this.rr+=(raw*(A?3.2:3.6)+this.lean*(A?-5:-.6)-this.rr*(A?3:2.2))*dt;this.lean=clamp(this.lean+this.rr*dt,-1.5,1.5);this.pl=this.lean;this.ln=this.lean;this.wob=0;this.slip=0;this.tilt=this.lean/(A?.56:.42)}
  let yr=on?G*Math.tan(this.lean)*Math.max(.2,Math.min(1.6,this.load))/v:0;yr=clamp(yr,-2.6,2.6);
  if(on){const lat=v*Math.abs(yr);if(lat>lim*1.02){const over=lat-lim;yr*=lim/lat;this.vl-=Math.sign(yr)*over*dt*.8;this.skid=Math.max(this.skid,clamp(over/3,0,1))}if(this.skid>.3&&br)this.vl-=Math.sign(this.lean)*this.skid*1.6*dt*Math.abs(this.lean)*4}
  this.vl*=Math.exp(-(on?6:.2)*dt);this.yr=damp(this.yr,yr,on?20:7,dt);this.yaw+=this.yr*dt;this.steer=damp(this.steer,clamp(this.yr*1.23/Math.max(2.2,this.v)+(this.v<3?st*.2:0),-.5,.5),16,dt);
  const s2=Math.sin(this.yaw),c2=Math.cos(this.yaw);this.x+=(s2*this.v*Math.cos(Math.atan(slope))+c2*this.vl)*dt;this.z+=(c2*this.v*Math.cos(Math.atan(slope))-s2*this.vl)*dt;
  // walls and edges
  const q=C.project(this.x,this.z,this.i);this.i=q.i;const L=q.w/2-.36;const seg=C.def[q.seg];this.scr=0;
  if(Math.abs(q.t)>L&&q.k==='gap'){/* over a jump the bike is kept above the path */const sd=Math.sign(q.t),d=Math.abs(q.t)-L,r=Math.sin(this.yaw-q.h)*sd;this.x-=Math.cos(q.h)*sd*d;this.z+=Math.sin(q.h)*sd*d;if(r>0)this.yaw-=sd*Math.asin(Math.min(1,r))*Math.min(1,16*dt)}
  else if(Math.abs(q.t)>L){const sd=Math.sign(q.t);const side=sd>0?seg.L:seg.R;const rel=Math.sin(this.yaw-q.h)*sd;const vn=this.v*rel+this.vl*Math.cos(this.yaw-q.h)*sd;
   if(side==='o'||(side==='r'&&this.y-this.hc>q.y+.95)){/* open edge: the bike is steered back along it and does not drop off */const d=Math.abs(q.t)-L;this.x-=Math.cos(q.h)*sd*d;this.z+=Math.sin(q.h)*sd*d;if(rel>0)this.yaw-=sd*Math.asin(Math.min(1,rel))*Math.min(1,16*dt);if(vn>0){this.vl*=.2;this.ln*=1-6*dt}}
   else{if(vn>(this.assist?5.4:4.6))this.fail(side==='r'?'Rail strike':'Wall strike');else{const d=Math.abs(q.t)-L;this.x-=Math.cos(q.h)*sd*d;this.z+=Math.sin(q.h)*sd*d;if(vn>0){this.v*=1-Math.min(.12,vn*.022);this.scr=clamp(vn/2+.2,0,1);this.vl*=.2;const back=Math.asin(clamp(rel,-1,1));this.yaw-=sd*back*Math.min(1,16*dt);this.ln*=1-6*dt}}}}
  if(g===undefined&&!on&&this.y-this.hc<q.y-3)this.fail('Landed short');
  this.speed=this.v;if(this.v>this.top)this.top=this.v;this.dist=s;if(s>C.start+1.5||this.t>0)this.t+=dt;if(s>=C.fin&&!this.done){this.done=true}
 }
}
// Test rider: follows the centreline, brakes for bends. Used for tests and reference ghosts.
// fastest speed that still makes every bend in the next 26 m
export function safeSpeed(b,skill=1){const C=b.c;let vmax=99;for(let d=1;d<28;d+=2){const i=clamp(Math.round((b.s+d)/.5),1,C.n-2);const k=Math.abs(C.H[i+1]-C.H[i-1])/1.0;if(k>.004){const vc=Math.sqrt(5.6*skill/k);vmax=Math.min(vmax,Math.sqrt(vc*vc+2*4.6*d))}}return vmax}
// seconds until the wheels touch down, on the present arc
export function land(b){let y=b.y-b.hc,v=b.vy,s=b.s;const C=b.c;for(let t=0;t<3;t+=.05){y+=v*.05;v-=.4905;s+=b.v*.05;const A=C.at(s);if(C.def[C.S[A.i]].k!=='gap'&&y<A.y)return t}return 3}
export function autoRide(b,skill=1){const C=b.c;const A=C.at(b.s+3.5+b.v*.5);const e=Math.atan2(A.x-b.x,A.z-b.z)-b.yaw;const vmax=safeSpeed(b,skill);
 if(b.air>.03){if(b.flip){const T=land(b);if(b.air<.09){b.go=T>1.15?b.flip:0;b.p0=b.pitch}if(b.go&&b.air>.12&&Math.abs(b.pitch-b.p0)<4.4&&T>.25)return{pedal:b.go<0?1:0,brake:b.go>0?1:0,steer:clamp(-b.lean*3-b.rr*1.2,-1,1)};if(b.go)return{pedal:0,brake:0,steer:clamp(-b.lean*3-b.rr*1.2,-1,1)}}const w=Math.atan2(b.vy,Math.max(3,b.v))*.8,d=b.pitch-w;return{pedal:d>.12?1:0,brake:d<-.08?1:0,steer:clamp(-b.lean*3-b.rr*1.2,-1,1)}}
 const st=clamp(Math.atan2(Math.sin(e),Math.cos(e))*2.7-b.wob*1.6,-.78,.78);
 return{pedal:b.v<vmax-.5?1:0,brake:b.v>vmax?clamp((b.v-vmax)*.6,0,1)*(Math.abs(b.lean)>.35?.6:1):0,steer:st}}
