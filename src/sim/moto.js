// Motocross bike and rider: sprung chassis on two wheels, dirt grip, lean, slides, jumps, whips and falls. 240 Hz, no rendering code.
// Shares the car's interface (p, q, v, w, R, wh, gear, rpm ...) so races, ghosts and friend rooms treat both alike. +X is left, +Y up, +Z ahead.
import {clamp,lerp,damp,wrap} from '../core/util.js';
const G=9.81;
export const MOTOS={mx250:{id:'mx250',moto:true,name:'Kaze MX250',cls:'Motocross',model:'moto',drive:'RWD',m:181,dry:106,power:41,cc:249,wb:[.745,.745],R:.34,cg:.62,I:[38,46,40],rad:.4,seg:[.6,0,-.6],
 k:9600,c:860,sag:.092,travel:.3,mu:.98,tq:[[2000,11],[4000,17],[6500,23.5],[8500,27.5],[9800,28.5],[11500,25.5],[12600,19],[13000,6]],red:12600,idle:1900,gears:[30.7,22.6,17.4,14.2,11.8],fd:1,shift:.09,steer:.62,cd:.42,
 desc:'Four-stroke 250. Light, loud and quick off the line.'}};
export class Moto{
 constructor(spec){this.s=spec;this.p=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];this.R=new Float64Array(9);this.wh=[0,1].map(i=>({f:i===0,l:false,om:0,rot:0,x:.09,slip:0,on:true,c:[0,0,0],hint:-1,yg:0,n:[0,1,0]}));this.as={};this.auto=true;this.g={};this.tq={s:0,t:0,h:0,f:0};this.clear()}
 clear(){this.h=0;this.pt=0;this.lean=0;this.wp=0;this.wl=0;this.gear=1;this.sh=0;this.oe=100;this.rpm=1900;this.steer=0;this.thr=0;this.beta=0;this.air=false;this.airT=0;this.hit=0;this.nitro=0;this.na=0;this.stick=false;this.fell=0;this.pre=0;this.hop=0;this.why='';this.land=0;this.whip=0;this.lat=0;this.acc=0;this.wc=0;this.peak=0;this.ti=-1;this.grd=1;this.sg=0;this.sq=0;this.fT=0;this.bT=0;this.ev=[];this.wt=0;this.wd=0;this.sh_=0;this.lift=0}
 place(x,y,z,h,pitch=0){this.clear();this.p=[x,y+this.s.cg,z];this.h=h;this.pt=pitch;this.v=[0,0,0];this.w=[0,0,0];for(const w of this.wh){w.om=0;w.hint=-1;w.x=this.s.sag;w.slip=0}this.pose()}
 // yaw, then pitch, then lean
 pose(){const a=this.h/2,b=-this.pt/2,c=-this.lean/2,cy=Math.cos(a),sy=Math.sin(a),cx=Math.cos(b),sx=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);const x=cy*sx,y=sy*cx,z=-sy*sx,w=cy*cx;this.q=[x*cz+y*sz,y*cz-x*sz,z*cz+w*sz,w*cz-z*sz];const q=this.q,R=this.R,[X,Y,Z,W]=q;R[0]=1-2*(Y*Y+Z*Z);R[1]=2*(X*Y-Z*W);R[2]=2*(X*Z+Y*W);R[3]=2*(X*Y+Z*W);R[4]=1-2*(X*X+Z*Z);R[5]=2*(Y*Z-X*W);R[6]=2*(X*Z-Y*W);R[7]=2*(Y*Z+X*W);R[8]=1-2*(X*X+Y*Y)}
 get fwd(){return[this.R[2],this.R[5],this.R[8]]}
 get speed(){const v=this.v;return Math.hypot(v[0],v[1],v[2])}
 get vf(){const R=this.R,v=this.v;return v[0]*R[2]+v[1]*R[5]+v[2]*R[8]}
 torque(r){const t=this.s.tq;if(r<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(r<t[i][0])return lerp(t[i-1][1],t[i][1],(r-t[i-1][0])/(t[i][0]-t[i-1][0]));return 0}
 shift(d){const g=clamp(this.gear+d,1,this.s.gears.length);if(g!==this.gear){this.gear=g;this.sh=this.s.shift}}
 fall(why){if(this.fell)return;this.fell=.0001;this.why=why;this.side=Math.sign(this.lean||this.beta||1);this.hit=Math.max(this.hit,3.4);this.wasAir=0}
 step(dt,inp,W){
  const S=this.s,p=this.p,v=this.v;let th=inp.throttle,br=inp.brake,st=inp.steer;const m=S.m;
  if(this.fell){this.fell+=dt;th=br=st=0}
  const f=this.wh[0],r=this.wh[1],sh=Math.sin(this.h),ch=Math.cos(this.h),cp=Math.cos(this.pt),sp_=Math.sin(this.pt);
  // ground under each wheel
  let F=0;const Y=p[1]-S.cg;const wb=S.wb[0];let up=0,tp=0,on=0,gx=0,gy=0,gz=0;const N=[0,0];
  for(let i=0;i<2;i++){const w=this.wh[i],k=i?-wb:wb;const x=p[0]+sh*cp*k,z=p[2]+ch*cp*k,g=W.surf(x,z,Y,w.hint,this.g);w.hint=g.i;w.yg=g.y;w.n[0]=g.nx;w.n[1]=g.ny;w.n[2]=g.nz;w.mu=g.mu;w.rr=g.rr;w.c[0]=x;w.c[1]=g.y;w.c[2]=z;
   const y=Y+sp_*k,x0=w.x;w.x=g.y+S.sag-y;w.on=w.x>0;if(!w.on){w.f_=0;continue}on++;
   // speed at which this end of the bike closes on the ground
   const vy=v[1]+cp*k*this.wp,gs=-(g.nx*v[0]+g.nz*v[2])/g.ny,xd=gs-vy;let Fz=S.k*w.x+S.c*clamp(xd,-6,14)*(xd<0?2.1:1);if(w.x>S.travel*.8)Fz+=(w.x-S.travel*.8)*S.k*9;Fz=clamp(Fz,0,m*G*7);w.f_=Fz;N[i]=Fz;F+=Fz;v[0]+=g.nx/g.ny*Fz/m*dt;v[2]+=g.nz/g.ny*Fz/m*dt;up+=Fz;tp+=Fz*k*cp;gx+=g.nx*Fz;gy+=g.ny*Fz;gz+=g.nz*Fz}
  const wasAir=this.air;this.air=!on;let turns=0;if(on&&wasAir){turns=Math.round(this.pt/6.28319);this.pt-=turns*6.28319;if(this.airT>.3)this.wp*=.25}if(on&&F>1){const l=1/Math.hypot(gx,gy,gz);gx*=l;gy*=l;gz*=l}else{gx=gz=0;gy=1}
  // ahead and left along the ground
  let fy=-(sh*gx+ch*gz)/gy,fl=1/Math.hypot(1,fy);const fx=sh*fl,fz=ch*fl;fy*=fl;const lx=gy*fz-gz*fy,ly=gz*fx-gx*fz,lz=gx*fy-gy*fx;
  const vf=v[0]*fx+v[1]*fy+v[2]*fz,vl=v[0]*lx+v[1]*ly+v[2]*lz,sp=Math.hypot(vf,vl);this.beta=sp>2.5?Math.atan2(vl,Math.abs(vf)):0;
  // engine and gears
  const ratio=S.gears[this.gear-1],wr=Math.max(0,this.air?r.om:vf/S.R)*ratio*9.549;this.sh=Math.max(0,this.sh-dt);
  if(this.auto&&!this.sh&&!this.air){if(wr>11600&&this.gear<5)this.shift(1);else if(this.gear>1&&wr*S.gears[this.gear-2]/ratio<9300)this.shift(-1)}
  const rt=clamp(Math.max(wr,S.idle+th*(this.gear===1?4600:2600)*(sp<9?1:0)),S.idle,13000);this.rpm=damp(this.rpm,this.air?clamp(S.idle+4200+th*6400,S.idle,12800):rt,this.air?7:22,dt);this.oe=this.rpm/9.549;this.thr=damp(this.thr,this.sh?0:th,18,dt);
  this.steer=damp(this.steer,st,10,dt);
  if(on){
   const fz=F/(m*G),mu=((f.on?f.mu:r.mu)+(r.on?r.mu:f.mu))/2;this.grd=mu;
   // front and rear brakes, engine, all inside the grip each tyre has
   const Fr=r.on?r.mu*S.mu*N[1]:0,Ff=f.on?f.mu*S.mu*N[0]:0;let drive=this.sh?0:this.thr*this.torque(this.rpm)*ratio/S.R*.92;if(wr>12700)drive=0;const eb=th<.05?90+vf*7:0;let brk=br*(1500)*(vf>.3?1:vf<-.3?-1:0),rb=(inp.hb?1100:0)+eb*(vf>.5?1:0);
   if(br>.1&&vf<.8&&th<.05&&!this.fell){drive=0;brk=vf>-2.4?420:0}// paddle backwards
   const rx=clamp(drive-rb*Math.sign(vf||1),-Fr,Fr),fxF=clamp(brk*.7,-Ff,Ff),rx2=clamp(rx-brk*.3,-Fr,Fr);const spin=drive>Fr?clamp((drive-Fr)/900,0,1):0;const lock=inp.hb&&sp>3?.8:0;
   const drag=S.cd*vf*Math.abs(vf)*.62+(f.rr+r.rr)*.5*m*G*clamp(vf,-1,1);const ax=(rx2-fxF-drag)/m;v[0]+=fx*ax*dt;v[1]+=fy*ax*dt;v[2]+=ch*fl*ax*dt;this.acc=damp(this.acc,ax,12,dt);tp+=clamp((rx2-fxF)*.42,-900,620);
   // cornering: the rider asks for a turn, dirt gives what it has. Power or a locked wheel lets the back step out.
   const use=clamp(Math.abs(rx2)/Math.max(Fr,1),0,1),cap=mu*S.mu*G*clamp(fz,.15,1.9);const lim=Math.min(cap*1.04/Math.max(sp,2),sp*Math.tan(S.steer)/1.49*.9);let rate=this.steer*lim*(vf<-.2?-1:1);
   // the back end: steady angle from throttle and steering, more with the rear brake
   const want=-this.steer*(this.thr*use*.3+(inp.hb?.62:0))*clamp((sp-4)/6,0,1);const e=this.beta-want;rate+=clamp(e,-1,1)*(inp.hb?3:4.4)*clamp(sp/6,0,1)*(vf>0?1:0);
   if(inp.hb&&sp>4)rate+=this.steer*1.1;
   this.wc=damp(this.wc,this.fell?this.wc*.5:rate,f.on?13:3,dt);this.h+=this.wc*dt;
   const latCap=cap*Math.sqrt(Math.max(.18,1-.62*use*use-(inp.hb?.45:0)));const al=clamp(-vl*15,-latCap,latCap);v[0]+=lx*al*dt;v[1]+=ly*al*dt;v[2]+=lz*al*dt;
   const slip=clamp(Math.abs(vl)/3.4,0,1.4);r.slip=Math.max(slip,spin,lock);f.slip=br>.75&&brk>Ff?.7:slip*.4;this.lat=damp(this.lat,al+gx*G*lx+gz*G*lz,9,dt);
   // lean matches the corner; on a banked wall it follows the bank as well
   const hl=Math.atan2(this.wc*vf,G);const lt=this.fell?this.side*1.42:clamp(hl,-1.05,1.05)+clamp(this.steer*.12,-.1,.1)*(sp>1?1:0);this.lean+=(lt-this.lean)*(1-Math.exp(-dt*(this.fell?5:9)));
   this.whip=damp(this.whip,0,9,dt);
   // hop: crouch, then spring off the lip
   this.sh_=inp.nitro?this.sh_+dt:0;if(inp.nitro)this.pre=Math.min(1,this.pre+dt/.32);else{if(this.pre>.25&&!this.fell&&this.lift<.3){v[1]+=1.75*this.pre;this.hop=.3}this.pre=0}
   if(!this.fell){if(Math.abs(this.beta)>1.12&&sp>7)this.fall('Slid too far');
    // front wheel pushed too hard on the brakes while turning
    if(br>.8&&!f.fold&&Math.abs(this.steer)>.75&&sp>13&&f.on){this.fold=(this.fold||0)+dt;if(this.fold>.55)this.fall('Front wheel tucked')}else this.fold=0}
   if(this.fell){const k=Math.min(1,6.5*dt/Math.max(sp,.1));v[0]-=v[0]*k;v[2]-=v[2]*k}
   up+=0;this.wp+=clamp(tp,-3400,3400)/S.I[0]*dt;this.wp*=1-3.2*dt;
   // wheelie: keep Shift down with the gas on and the front comes up to its balance point; let go or brake and it drops
   const gl=Math.asin(clamp(fy,-1,1)),wl=this.sh_>.32&&th>.2&&br<.1&&sp>3&&!this.fell;this.lift=this.pt-gl;if(wl)this.wp+=(33+(.60-this.lift)*70-this.wp*10)*dt;
   if(!f.on&&r.on&&this.lift>.2&&!this.fell){this.wt+=dt;this.wd+=sp*dt}else if(f.on&&this.wt){if(this.wt>.8&&!this.fell)this.ev.push({n:`${this.wd.toFixed(0)} m wheelie`,pts:Math.round(this.wd*10),clean:false});this.wt=this.wd=0}
   if(on===1&&!this.fell){const gs=Math.asin(clamp(fy,-1,1)),lift=this.pt-gs;if(lift>.5)this.wp-=(lift-.5)*60*dt+Math.max(0,this.wp)*7*dt;if(lift>1.25)this.fall('Looped it')}}
  else{
   // in the air: throttle lifts the nose, brake drops it, steering whips the bike and it straightens when released
   const path=Math.atan2(v[1],Math.hypot(v[0],v[2]));this.sh_=0;
   if(inp.trim){this.wp+=(th*2.5-br*4.4+(clamp(path,-.5,.5)*.6-this.pt)*(th||br?.7:2.4))*dt;this.wp*=1-1.5*dt}
   else{// a key still down from the ground does nothing. Press again in the air: a tap trims the nose, holding S is a backflip, holding W a frontflip.
    if(!wasAir||this.airT<.02){this.gw=th>.1;this.gs=br>.1}if(th<.1)this.gw=false;if(br<.1)this.gs=false;const bk=br>.1&&!this.gs,fr=th>.1&&!this.gw&&!bk;this.bT=bk?this.bT+dt:0;this.fT=fr?this.fT+dt:0;
    const dir=this.fell?0:this.bT>.1?1:this.fT>.1?-1:0;this.flip=dir;
    if(dir)this.wp+=(dir*9.8-this.wp)*(1-Math.exp(-20*dt));else{const near=Math.round(this.pt/6.28319)*6.28319+clamp(path,-.5,.5)*.75;const e=near-this.pt;this.wp+=(clamp(e*9,-9,9)-this.wp)*(1-Math.exp(-(Math.abs(e)>.4?18:9)*dt))}}
   this.whip=damp(this.whip,st,4.5,dt);const lt=this.fell?this.side*1.4:this.whip*.72;this.lean+=(lt-this.lean)*(1-Math.exp(-dt*5));const vh=Math.atan2(v[0],v[2]);const tgt=vh+this.whip*.42;if(Math.hypot(v[0],v[2])>3&&!this.fell)this.h+=wrap(tgt-this.h)*(1-Math.exp(-dt*4));this.wc=damp(this.wc,0,4,dt);v[0]+=lx*st*2.2*dt;v[2]+=lz*st*2.2*dt;const k=1-S.cd*.0022*this.speed*dt;v[0]*=k;v[2]*=k;for(const w of this.wh)w.slip=0;r.om=damp(r.om,th?110:r.om*.9,3,dt);this.pre=0;this.lat=damp(this.lat,0,5,dt)}
  // touching down
  if(wasAir&&on){const T=this.airT;if(T>.16){this.flip=0;let vn=-(v[0]*gx+v[1]*gy+v[2]*gz);this.land=Math.max(0,vn);const slope=Math.asin(clamp(fy,-1,1)),d=this.pt-slope,yaw=sp>5?Math.abs(this.beta):0;if(T>.3&&!this.fell){if(d<-.72)this.fall('Nose dived');else if(d>.98)this.fall('Landed on the back wheel');else if(Math.abs(this.lean)>.62)this.fall('Landed leaning over');else if(yaw>.8)this.fall('Landed sideways');else if(vn>13.5)this.fall('Landed too hard')}
     if(T>.3&&!this.fell){const n=Math.abs(turns),cl=Math.abs(d)<.22;if(n){this.ev.push({n:(n>1?n===2?'Double ':'Triple ':'')+(turns>0?'backflip':'frontflip'),pts:Math.round((turns>0?1000:1200)*(n>1?n===2?2.5:4.5:1)*(cl?1.25:1)),clean:cl});v[0]+=fx*2.6;v[1]+=fy*2.6;v[2]+=fz*2.6}else if(T>.9)this.ev.push({n:`${T.toFixed(1)} s of air`,pts:Math.round(T*200),clean:false})}
     if(vn>5.5){const k=1-clamp((vn-5.5)*.035,0,.3);v[0]*=k;v[2]*=k;this.hit=Math.max(this.hit,clamp((vn-5)*.35,0,3))}this.peak=T}}
  this.airT=this.air?this.airT+dt:0;
  v[1]+=(up/m-G*(this.air&&this.flip?.66:1))*dt;p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;this.pt+=this.wp*dt;if(on)this.pt=clamp(this.pt,-1.5,1.5);
  // never sink through the dirt
  const b=Math.max(f.x,r.x)-S.travel;if(b>0){p[1]+=b;if(v[1]<0)v[1]*=.6}
  if(on){const om=vf/S.R;f.om=om;r.om=om+r.slip*(this.thr>.3?14:0)*(inp.hb?0:1);if(inp.hb&&sp>2)r.om=0}f.rot+=f.om*dt;r.rot+=r.om*dt;
  this.w[1]=this.wc;this.pose();const o=W.near(p[0],p[1],p[2],this.ti);this.ti=o.i;this.tq.s=o.s;this.tq.t=o.t;this.tq.h=o.h;this.tq.f=0;W.edge?.(this,dt)}
}
// Computer rider: lines, braking points and nose control. Used for tests, rivals and pace ghosts.
export class MotoDriver{
 constructor(r,c,skill=1){this.r=r;const n=r.n,V=this.V=new Float64Array(n);const a=c.s.mu*G*.66*skill;for(let i=0;i<n;i++){let k=0;for(let j=-2;j<=2;j++)k=Math.max(k,Math.abs(r.K[(i+j+n)%n]));const bank=Math.abs(r.L[i*3+1]);V[i]=Math.min(36,Math.sqrt(a*(1+bank*1.1)/Math.max(k,1e-4)))}
  for(const f of r.feat)if(f.v)for(let i=Math.floor(f.s0/2)-1;i<=Math.ceil(f.lip/2)+1;i++)V[(i+n)%n]=Math.min(V[(i+n)%n],f.v*Math.min(1.04,.9+.1*skill));
  // no braking from the lip until the bike is back down
  const fly=new Uint8Array(n);for(const f of r.feat)if(f.v&&f.t!=='whoops')for(let i=Math.floor(f.lip/2)-2;i<=Math.ceil((f.s1+6)/2);i++)fly[(i+n)%n]=1;
  for(let l=0;l<2;l++)for(let i=n-1;i>=0;i--)V[i]=Math.min(V[i],fly[i]?V[(i+1)%n]:Math.sqrt(V[(i+1)%n]**2+2*4.6*Math.min(skill,1.05)*2))}
 input(c){const r=this.r,o=r.near(c.p[0],c.p[1],c.p[2],c.ti),i=o.i,sp=c.speed,la=3.6+sp*.36,A=r.at(o.s+la);const off=this.off||0;const x=A.p[0]+A.L[0]*off-c.p[0],z=A.p[2]+A.L[2]*off-c.p[2],e=wrap(Math.atan2(x,z)-Math.atan2(c.v[0],c.v[2])*(sp>3?1:0)-(sp>3?0:c.h));const need=2*Math.sin(e)/la*sp,lim=Math.min(c.s.mu*G*1.04/Math.max(sp,2),sp*.45+.2);const wide=Math.abs(o.t),v=wide>5?Math.min(9,this.V[i]):this.V[(i+2)%r.n];
  if(c.air){const g=r.at(o.s+sp*.25),t=Math.asin(clamp(g.T[1],-1,1)),d=c.pt+c.wp*.25-t-.06;return{steer:0,throttle:d<-.05?1:0,brake:d>.07?1:0,hb:false,analog:true,trim:true}}
  return{steer:clamp(need/lim,-1,1),throttle:sp<v?clamp((v-sp)*.7,.2,1):0,brake:sp>v+.7?clamp((sp-v)*.4,0,.78):0,hb:false,analog:true}}}
