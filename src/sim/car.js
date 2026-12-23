// 6-DOF car: four sprung wheels, combined-slip tyres, real clutch, gearbox and limited-slip diff. Fixed 240 Hz, no rendering code.
import {clamp,lerp,damp} from '../core/util.js';
// a flying car comes down harder than real gravity, so jumps feel heavy and short
export const FALL=14.5;
// how hard the car bites when the wheel is turned without sliding, m/s2 on top of the tyres
export const TURN=v=>v<58?28:Math.max(20,28-(v-58)*.22);
export const CARS={
 rf180:{id:'rf180',name:'RF-180SX',cls:'Drift coupe',model:'s13',box:[2.17,2.29,.92],drive:'RWD',m:1240,power:220,wb:[1.22,1.25],zoff:0,track:[.74,.735],R:.308,cg:.47,I:[430,1750,1880],
  kS:[34000,30000],cS:[3300,3000],arb:[14000,6000],travel:.17,mu:[1.02,1.0],tq:[[800,150],[2000,205],[3200,262],[4800,275],[6000,262],[7200,215],[7800,120]],red:7400,idle:900,gears:[3.32,1.9,1.31,1,.76],fd:4.08,shift:.16,brake:[3100,1700],hb:3200,lsd:900,steer:.82,cd:.36,cl:[.12,.2],ie:.17,
  desc:'Light, balanced and easy to read. Teaches you to drift.'},
 strada:{id:'strada',name:'Strada GT',cls:'Track GT',model:'coupe',box:[2.27,2.22,1.01],drive:'RWD',m:1420,power:480,wb:[1.40,1.40],track:[.80,.80],R:.36,cg:.45,I:[520,2150,2300],
  kS:[52000,50000],cS:[4900,4700],arb:[22000,15000],travel:.14,mu:[1.16,1.18],tq:[[800,300],[2000,440],[3500,560],[5200,590],[6600,540],[7600,440],[8000,200]],red:7600,idle:850,gears:[3.1,2.05,1.55,1.21,.97,.78],fd:3.7,shift:.07,brake:[4300,2500],hb:4200,lsd:1500,steer:.74,cd:.4,cl:[.55,.85],ie:.2,
  desc:'Serious power and downforce. Quick, but it bites.'},
 kestrel:{id:'kestrel',name:'Kestrel V12',cls:'Supercar',super:true,model:'goblin',box:[2.62,2.0,1.09],drive:'RWD',m:1460,power:770,wb:[1.54,1.10],track:[.805,.91],R:.36,cg:.40,I:[480,1950,2080],
  kS:[72000,76000],cS:[6400,6600],arb:[30000,17000],travel:.11,mu:[1.5,1.62],tq:[[900,380],[2500,540],[4500,655],[6500,690],[7600,665],[8500,610],[9000,300]],red:8500,idle:950,gears:[3.05,2.1,1.6,1.28,1.05,.86,.71],fd:3.75,shift:.05,brake:[6200,3700],hb:5200,lsd:2000,steer:.78,cd:.37,cl:[1.0,1.45],ie:.17,
  desc:'Mid-engined V12, rear-wheel drive. Slides whenever you ask it to.'},
 solenne:{id:'solenne',name:'Solenne H1',cls:'Hypercar',super:true,model:'hyper',box:[2.28,2.29,1.04],drive:'AWD',rear:.7,m:1540,power:1010,wb:[1.49,1.46],track:[.83,.87],R:.322,cg:.38,I:[520,2250,2400],
  kS:[82000,84000],cS:[7300,7400],arb:[30000,21000],travel:.1,mu:[1.6,1.66],tq:[[900,760],[2500,900],[4500,940],[6500,930],[7800,900],[8400,820],[8800,350]],red:8300,idle:950,gears:[2.75,1.95,1.5,1.2,.98,.8,.66],fd:3.35,shift:.04,brake:[6900,4200],hb:5600,lsd:1800,steer:.74,cd:.36,cl:[1.5,1.95],ie:.17,
  desc:'All-wheel drive hybrid. The most grip and the most speed.'},
 vortex:{id:'vortex',name:'Vortex R1',cls:'Hypercar',super:true,model:'vortex',box:[2.33,2.33,1.01],drive:'RWD',m:1390,power:980,wb:[1.36,1.33],track:[.845,.815],R:.355,cg:.38,I:[470,1950,2080],
  kS:[76000,78000],cS:[6700,6800],arb:[30000,18000],travel:.1,mu:[1.6,1.7],tq:[[900,560],[2500,720],[4500,830],[6500,850],[7800,820],[8800,760],[9300,320]],red:8800,idle:950,gears:[2.9,2.02,1.54,1.23,1.01,.83,.68],fd:3.55,shift:.04,brake:[6500,3900],hb:5400,lsd:2000,steer:.78,cd:.34,cl:[1.2,2.05],ie:.17,
  desc:'The quickest car on nitro. Rear-wheel drive, light and very fast on long straights.'},
 ironvale:{id:'ironvale',name:'Ironvale GT',cls:'1969 muscle',model:'ironvale',box:[2.33,2.34,.94],drive:'RWD',m:1480,power:560,wb:[1.36,1.42],track:[.785,.795],R:.337,cg:.47,I:[540,2250,2400],
  kS:[50000,46000],cS:[4700,4400],arb:[22000,12000],travel:.15,mu:[1.14,1.16],tq:[[800,480],[2000,680],[3500,740],[4800,720],[5800,640],[6500,470],[6900,180]],red:6500,idle:800,gears:[2.9,1.95,1.42,1.1,.88,.72],fd:3.35,shift:.1,brake:[4200,2400],hb:4400,lsd:1500,steer:.8,cd:.4,cl:[.4,.65],ie:.21,
  desc:'Old-school V8 with a huge shove from low speed. Loves long, smoky slides.'}
};
// every car: a fifth more engine, longer gearing and less drag, so they pull harder and keep pulling
for(const k in CARS){const c=CARS[k];c.tq=c.tq.map(([r,t])=>[r,Math.round(t*1.22)]);c.power=Math.round(c.power*1.2/10)*10;c.fd*=.93;c.cd*=.88}
// peak at rho=1, falls to about .83 when fully sliding
const mf=r=>{const x=1.72*r;return 1.0*Math.sin(1.42*Math.atan(x-.12*(x-Math.atan(x)))) };
const MFP=(()=>{let b=0,bi=0;for(let r=.2;r<4;r+=.01){const v=mf(r);if(v>b){b=v;bi=r}}return[b,bi]})();
const grip=r=>mf(r*MFP[1])/MFP[0]*(r>1?lerp(1,1.06,clamp((r-1)/4,0,1)):1);
export class Car{
 constructor(spec,setup={}){this.s={...spec,...setup};this.p=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];
  this.wh=[0,1,2,3].map(i=>({f:i<2,l:i%2===0,om:0,x:0,px:0,fz:0,al:0,ka:0,slip:0,rot:0,fx:0,fy:0,g:0,c:[0,0,0],hint:-1,surf:0,on:false}));
  this.gear=1;this.oe=100;this.steer=0;this.sh=0;this.cl=1;this.nitro=0;this.na=0;this.dr=0;this.ds=1;this.da=0;this.ns=0;this.nt=0;this.ht=0;this.ft=0;this.rl=0;this.co=0;this.wc=0;this.dax=0;this.day=0;this.daz=0;this.stick=false;this.airT=0;this.hit=0;this.rpm=900;this.beta=0;this.auto=true;this.as={abs:true,tc:false,stab:false,steer:true};this.thr=0;this.R=new Float64Array(9);this.surf={y:0,nx:0,ny:1,nz:0,mu:1,rr:0,k:0};this.time=0}
 place(x,y,z,h,pitch=0){this.p=[x,y+this.s.cg+.02,z];const c=Math.cos(h/2),s=Math.sin(h/2),cp=Math.cos(-pitch/2),sp=Math.sin(-pitch/2);this.q=[c*sp,s*cp,-s*sp,c*cp];this.v=[0,0,0];this.w=[0,0,0];this.gear=1;this.oe=100;this.steer=0;this.sh=0;this.dr=this.na=this.wc=this.dax=this.day=this.daz=0;this.stick=false;this.airT=0;this.ti=-1;for(const w of this.wh){w.om=0;w.x=w.px=.06;w.hint=-1}this.rot()}
 rot(){const[x,y,z,w]=this.q,R=this.R;R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*w);R[2]=2*(x*z+y*w);R[3]=2*(x*y+z*w);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*w);R[6]=2*(x*z-y*w);R[7]=2*(y*z+x*w);R[8]=1-2*(x*x+y*y)}
 get fwd(){return[this.R[2],this.R[5],this.R[8]]}
 get speed(){const v=this.v;return Math.hypot(v[0],v[1],v[2])}
 get vf(){const R=this.R,v=this.v;return v[0]*R[2]+v[1]*R[5]+v[2]*R[8]}
 torque(rpm){const t=this.s.tq;if(rpm<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(rpm<t[i][0])return lerp(t[i-1][1],t[i][1],(rpm-t[i-1][0])/(t[i][0]-t[i-1][0]));return 0}
 shift(d){const g=clamp(this.gear+d,-1,this.s.gears.length);if(g===0&&d>0){this.gear=1;this.sh=this.s.shift;return}if(g===0&&d<0){if(this.speed<3)this.gear=-1;return}if(g!==this.gear){this.gear=g;this.sh=this.s.shift;this.shifted=d}}
 step(dt,inp,world){
  const S=this.s,R=this.R,p=this.p,v=this.v,w=this.w;this.time+=dt;this.rot();const D3=!!world.d3;
  const rx=R[0],ry=R[3],rz=R[6],ux=R[1],uy=R[4],uz=R[7],fx=R[2],fy=R[5],fz=R[8]; // +X is the car's left
  const vf=this.vf,vl=v[0]*rx+v[1]*ry+v[2]*rz,sp=Math.hypot(vf,vl);
  this.beta=sp>2?Math.atan2(vl,Math.abs(vf)):0;
  // yaw is measured about the car's own up axis on a stunt track, about the vertical on a normal road
  const ax=D3?ux:0,ay=D3?uy:1,az=D3?uz:0,wy_=w[0]*ax+w[1]*ay+w[2]*az;
  // Drift state: only the drift key (handbrake) starts it, and it lasts while that key is held. Steering and gas alone never slide the car.
  const an=-this.beta,go=!this.air&&sp>7&&vf>0&&!this.stick;const lean=inp.steer*Math.sign(an||1);
  // While sliding, ds is the side and da the angle the car is settling at. Letting go of the drift key brings the car straight.
  this.ht=inp.hb&&this.dr?this.ht+dt:0;
  if(!go){this.dr=0}
  else if(!this.dr){if(inp.hb&&Math.abs(inp.steer)>.25){this.dr=1;this.ds=Math.sign(Math.abs(an)>.12?an:inp.steer)||1;this.da=Math.abs(an);this.ns=0;this.nt=0;this.ft=0;this.rl=0}}
  else{const s=inp.steer*this.ds,full=(S.super?.66:.68)*clamp(1.12-sp/210,.74,1);
   this.ns=s>.06?Math.max(0,this.ns-dt*4):this.ns+dt;this.nt=inp.throttle>.3||inp.hb?Math.max(0,this.nt-dt*4):this.nt+dt;
   this.rl=inp.hb?0:this.rl+dt;this.co=s<-.6?this.co+dt:0; // how long the opposite way has been held: a tap corrects, a hold swings the car over
   const keep=.6*clamp(1.45-this.ns,0,1);let t=s>=0?full*(keep+(1-keep)*s):full*(keep+s*1.5);t*=clamp(1.5-this.nt*1.6,0,1);if(this.rl>.12)t=0;
   this.da+=(t-this.da)*(1-Math.exp(-dt*(this.rl>.12?6.5:t>this.da?(this.ft>0?11:7):s<-.2?(this.co>.14?16:7):this.nt>.5?6:2.8)));
   if(this.da<0){this.ds*=-1;this.da=-this.da;this.ns=0;this.ft=this.co>.14?.55:0;this.co=0}this.ft=Math.max(0,this.ft-dt);
   if(!inp.hb&&(Math.abs(an)<.1&&this.da<.12||this.rl>1.2))this.dr=0}
  // with the gas down the handbrake only starts the slide, then the engine carries it
  const hbk=!inp.hb?0:inp.throttle>.3?(this.dr?clamp(1.35-this.ht*2.6,0,1):sp<7?.12:1):1;
  if(sp>3){const c=((v[2]*this.dax-v[0]*this.daz)*ay+(v[1]*this.daz-v[2]*this.day)*ax+(v[0]*this.day-v[1]*this.dax)*az)/(sp*sp);this.wc+=(clamp(c,-2.5,2.5)-this.wc)*Math.min(1,dt*14)}else this.wc=0;
  // nitro: a tank that sliding refills quickly and time refills slowly
  const nb=inp.nitro&&this.nitro>0&&inp.throttle>.2&&this.gear>0;this.na=damp(this.na,nb?1:0,nb?9:6,dt);if(nb)this.nitro=Math.max(0,this.nitro-dt/(3.4*(S.tank||1)));else this.nitro=Math.min(1,this.nitro+dt*(.05+(this.dr&&Math.abs(an)>.2?.26*Math.min(1,sp/25):0)));
  // steering: limited by speed, with castor that turns the wheels towards the direction of travel
  const lim=this.as.steer?Math.min(this.dr?S.steer:.38+.14*clamp((sp-9)/7,0,1),Math.atan((S.wb[0]+S.wb[1])*13/Math.max(sp*sp,9))+.2):lerp(S.steer,.13,clamp((sp-4)/46,0,1)**.62);
  const ab=Math.abs(this.beta),into=inp.steer*this.beta<0;let tgt=inp.steer*lim*(this.as.steer&&into&&vf>3?1-clamp((ab-.42)/.3,0,1)*1.5:1);if(this.as.steer&&vf>3)tgt+=clamp(this.beta*.92-wy_*.10,-.78,.78)*clamp((sp-3)/6,0,1); // self-aligning
  tgt=clamp(tgt,-S.steer,S.steer);this.steer=damp(this.steer,tgt,(inp.analog?26:Math.abs(this.beta)>.2?20:22)*(this.dr?1:clamp(1.45-sp/110,.6,1)),dt);
  // gearbox
  let th=inp.throttle,br=inp.brake;let rev=this.gear===-1;
  if(this.auto){if(vf<1&&br>.1&&th<.05&&!inp.hb){if(!rev&&sp<1.2)this.gear=-1}else if(rev&&th>.1&&vf>-1.5)this.gear=1;if(this.gear===-1){const t=th;th=br;br=t}rev=this.gear===-1}
  const ratio=rev?-3.4*S.fd:S.gears[this.gear-1]*S.fd;const dr=S.drive==='FWD'?[0,1]:S.drive==='RWD'?[2,3]:[0,1,2,3];
  let om=0;for(const i of dr)om+=this.wh[i].om;om/=dr.length;const ot=om*ratio;
  if(this.sh>0)this.sh-=dt;else if(this.auto&&!rev&&!inp.clutch){const rpmW=Math.abs(vf/S.R*ratio)*9.549;if(this.oe*9.549>S.red-250&&this.gear<S.gears.length&&rpmW>S.red*.84)this.shift(1);else if(this.gear>1){const lo=Math.abs(vf/S.R*S.gears[this.gear-2]*S.fd)*9.549;if(lo<(th>.6?S.red*.62:S.red*.4))this.shift(-1)}}
  // engine and clutch
  let eng=1-clamp((9.549*this.oe-S.red)/120,0,1);let Te=this.torque(this.oe*9.549)*th*eng*(1+.7*this.na)-(14+this.oe*.045)*(1-th);if(this.oe*9.549<S.idle)Te+=(S.idle-this.oe*9.549)*.6;
  const eg=(inp.clutch||this.sh>0)?0:clamp((this.oe*9.549-600)/1100,0,1);const cap=Math.max(...S.tq.map(a=>a[1]))*2.3*eg;let Tc=clamp((this.oe-ot)*70/(1+70*dt*(1/S.ie+ratio*ratio/(1.7*dr.length))),-cap,cap);
  // traction: full launch control on the supercars, looser while drifting so the wheels can spin
  let ks=0;for(const i of dr)ks=Math.max(ks,this.wh[i].ka);if(Tc>0){const lim=this.as.tc&&!this.dr?.11:this.as.drift?(this.dr?.34:.12):9;if(ks>lim)Tc*=clamp(1-(ks-lim)*9,.12,1);if(this.dr&&S.super&&!inp.nitro)Tc*=1-(S.rear?.62:.45)*clamp((sp-22)/14,0,1)*clamp(Math.abs(an)/.35,0,1)}
  // outside a drift the driven wheels never get more torque than the tyres can hold, so the car launches straight instead of spinning up
  if(this.as.drift&&!this.dr&&Tc>0&&ratio){let hold=0;for(const i of dr){const W=this.wh[i],e=W.f?0:1;hold+=Math.max(W.fz,S.m*1.6)*S.mu[e]*S.R}if(S.rear){let r=0;for(const i of[2,3])r+=Math.max(this.wh[i].fz,S.m*1.6)*S.mu[1]*S.R;hold=Math.min(hold,r/S.rear)}Tc=Math.min(Tc,hold*1.02/(Math.abs(ratio)*.92)*clamp(1-(ks-.1)*8,.1,1))}
  this.dbg=[Te,Tc];this.oe=Math.max(40,this.oe+(Te-Tc)/S.ie*dt);this.rpm=this.oe*9.549;this.thr=th;
  const Td=Tc*ratio/dr.length*.92,TD=[Td,Td];if(S.rear){TD[0]=Td*2*(1-S.rear);TD[1]=Td*2*S.rear}
  // forces
  // a very fast car is pulled down harder in the air, so a jump on nitro still lands on the road
  let Fx=0,Fy=-(this.air&&!this.stick?FALL*(D3?clamp(1+(sp-54)/38,1,3):1):9.81)*S.m,Fz=0,Tx=0,Ty=0,Tz=0;const sf=this.surf;let load=0;
  const q=.5*1.2*sp*sp;const dg=q*S.cd*2.0;if(sp>.1){Fx-=dg*v[0]/sp;Fy-=dg*v[1]/sp;Fz-=dg*v[2]/sp}
  if(this.dr&&!S.super&&inp.throttle>.3&&sp>4){const t=S.m*1.7/sp;Fx+=v[0]*t;Fy+=v[1]*t;Fz+=v[2]*t}
  if(this.na>.01&&vf>0){const t=S.m*14*this.na*clamp((138-vf)/32,0,1);Fx+=fx*t;Fy+=fy*t;Fz+=fz*t}
  const st=this.steer;let maxS=0;this.air=true;
  for(let i=0;i<4;i++){const W=this.wh[i],a=W.f?S.wb[0]:-S.wb[1],b=(W.l?1:-1)*S.track[W.f?0:1],e=W.f?0:1;
   // hub rest position in world
   const hy=-S.cg+S.R+ .0;const wx=rx*b+ux*hy+fx*a,wy=ry*b+uy*hy+fy*a,wz=rz*b+uz*hy+fz*a;const X=p[0]+wx,Z=p[2]+wz;
   if(D3)world.ground(X,p[1]+wy,Z,W,sf);else world.ground(X,Z,W,sf);W.g=sf.y;W.surf=sf.k;
   const x0=(D3?S.R-sf.h:(sf.y+S.R-(p[1]+wy))*clamp(sf.ny*uy+sf.nx*ux+sf.nz*uz,.3,1))+S.m*9.81*.25/S.kS[e];W.x=clamp(x0,-.02,S.travel+.08);
   if(x0<=0||D3&&(sf.h<-.7||sf.nx*ux+sf.ny*uy+sf.nz*uz<.35)){W.on=false;W.fz=0;W.slip=0;W.px=0;W.om+=(dr.includes(i)?TD[e]/1.6*dt:0);if(inp.hb&&!W.f)W.om*=.8;if(br>0)W.om*=1-br*.1;W.om*=.9995;continue}W.on=true;this.air=false;
   const o=this.wh[i^1];let N=S.kS[e]*x0+S.cS[e]*clamp((x0-W.px)/dt,-4,4)*(x0>W.px?.8:1.15)+S.arb[e]*(x0-Math.max(0,o.x));W.px=x0;const tv=D3?Math.max(S.travel*.62,S.m*9.81*.25/S.kS[e]+.035):S.travel;if(x0>tv)N+=(x0-tv)*(D3?650000:180000)*(D3&&x0<W.lx?.12:1);W.lx=x0;if(D3&&x0<W.x1)N*=1-.45*clamp((W.x1-x0)/dt/.6,0,1);W.x1=x0;N=clamp(N,0,D3?70000:26000);
   N+=q*S.cl[e]*.9;W.fz=N;load+=N;
   // contact patch velocity
   const cx=D3?wx-sf.nx*S.R:wx,cz=D3?wz-sf.nz*S.R:wz,cy=D3?wy-sf.ny*S.R:wy-S.R,vx=v[0]+w[1]*cz-w[2]*cy,vy=v[1]+w[2]*cx-w[0]*cz,vz=v[2]+w[0]*cy-w[1]*cx;
   const dl=W.f?st:0,cs=Math.cos(dl),sn=Math.sin(dl);let hx=fx*cs+rx*sn,hyy=fy*cs+ry*sn,hz=fz*cs+rz*sn;let dn=hx*sf.nx+hyy*sf.ny+hz*sf.nz;hx-=sf.nx*dn;hyy-=sf.ny*dn;hz-=sf.nz*dn;let l=1/Math.hypot(hx,hyy,hz);hx*=l;hyy*=l;hz*=l;
   const sx=sf.ny*hz-sf.nz*hyy,sy=sf.nz*hx-sf.nx*hz,sz=sf.nx*hyy-sf.ny*hx; // left
   const vlo=vx*hx+vy*hyy+vz*hz,vla=vx*sx+vy*sy+vz*sz,den=Math.max(Math.abs(vlo),3.2);
   // slip with relaxation length
   const at=Math.atan2(vla,den),rl=clamp((Math.abs(vlo)+1)*dt/.28,0,1);W.al+=(at-W.al)*rl;
   const F0=S.m*9.81*.25;const mu=S.mu[e]*sf.mu*(1-.075*clamp(N/F0-1,-1,2.2))*(world.grip||1);
   const kp=.095,ap=Math.tan(.128);
   const calc=o2=>{const k=(o2*S.R-vlo)/den,a1=k/kp,a2=Math.tan(W.al)/ap,r=Math.hypot(a1,a2)+1e-6,g=mu*N*grip(r);return[g*a1/r,-g*a2/r,k,r]};
   const Tw=TD[e];let T=dr.includes(i)?Tw:0;
   if(dr.includes(i)){const o3=this.wh[i^1];T-=clamp((W.om-o3.om)*S.lsd*.12,-S.lsd*.5-Math.abs(Tw)*.35,S.lsd*.5+Math.abs(Tw)*.35)}
   const c0=calc(W.om),c1=calc(W.om+.4);const dF=Math.max(0,(c1[0]-c0[0])/.4);const Iw=(dr.includes(i)?1.7:1.15);
   let no=W.om+dt*(T-c0[0]*S.R)/(Iw+dt*dF*S.R);
   let bt=br*S.brake[e];if(this.as.abs&&br>0&&c0[2]<-.11&&sp>4)bt*=.25;if(!W.f&&inp.hb)bt+=S.hb*hbk;
   if(bt>0){const dw=bt*dt/(Iw+dt*dF*S.R);no=Math.abs(no)<dw?0:no-Math.sign(no)*dw}
   no-=no*sf.rr*dt*2;W.om=no;W.rot+=no*dt;
   const c=calc(no);let flo=c[0],fla=c[1];W.ka=c[2];W.fx=flo;W.fy=fla;W.slip=Math.max(0,c[3]-.9)*clamp(sp/4+Math.abs(no*S.R)/8,0,1);if(W.slip>maxS)maxS=W.slip;
   flo-=vlo*sf.rr*N*.02;
   // forces act along ground axes
   const gx=hx*flo+sx*fla+sf.nx*N,gy=hyy*flo+sy*fla+sf.ny*N,gz=hz*flo+sz*fla+sf.nz*N;
   Fx+=gx;Fy+=gy;Fz+=gz;W.c[0]=p[0]+cx;W.c[1]=D3?p[1]+cy:sf.y;W.c[2]=p[2]+cz;
   Tx+=cy*gz-cz*gy;Ty+=cz*gx-cx*gz;Tz+=cx*gy-cy*gx;
  }
  this.slip=maxS;this.load=load;
  if(this.as.stab&&!this.air){Ty-=w[1]*S.I[1]*1.1+this.beta*-S.I[1]*2.2*clamp(sp/10,0,1)}
  // Drift assist: a limited yaw push towards the angle the driver is asking for. Tyres still do the cornering.
  if(this.as.drift&&!this.air&&sp>5&&vf>0){let at=null,k=1;if(this.dr){at=this.ds*this.da}else if(Math.abs(an)>.07){at=Math.sign(an)*.05;k=1.3}
   if(at!==null){const want=this.wc+clamp((at-an)*4.6,-2.3-this.ft*2.4,2.3+this.ft*2.4);const q=clamp((want-wy_)*9,-11,11)*S.I[1]*k*clamp((sp-5)/6,0,1);Tx+=ax*q;Ty+=ay*q;Tz+=az*q}}
  // Turn-in: extra bite the way the driver points the wheels. The car is pushed across its path and turned with it, so grip corners and
  // slides both follow the key. It fades out at walking pace, in the air and when the car is already far sideways.
  if(!this.air&&!this.stick&&sp>4&&vf>0&&this.as.steer){const k=clamp((sp-3)/6,0,1)*clamp((.95-Math.abs(an))/.25,0,1)*Math.min(1,load/(S.m*6)),want=inp.steer*S.m*k*(sp>62&&!this.dr?clamp(Math.abs(this.steer)/Math.max(.02,Math.abs(inp.steer)*lim),0,1):1)*(this.dr?(inp.steer*this.ds>0?7:3.5):TURN(sp));
   const lx=ay*v[2]-az*v[1],ly=az*v[0]-ax*v[2],lz=ax*v[1]-ay*v[0],l=want/(Math.hypot(lx,ly,lz)||1);Fx+=lx*l;Fy+=ly*l;Fz+=lz*l;
   if(!this.dr){const q=clamp((this.wc+this.beta*2.6-wy_)*8,-12,12)*S.I[1]*k*Math.abs(inp.steer);Tx+=ax*q;Ty+=ay*q;Tz+=az*q;
    // hands off the wheel at speed: any leftover swing is taken out at once, so a fast car runs straight
    const h=clamp((sp-28)/30,0,1)*(1-Math.min(1,Math.abs(inp.steer)*1.4));if(h>0){const y=clamp((this.wc+this.beta*3-wy_)*9,-9,9)*S.I[1]*k*h;Tx+=ax*y;Ty+=ay*y;Tz+=az*y}}}
  if(!D3&&uy<.8){let l=Math.hypot(uz,ux),gx=-uz,gz=ux;if(l<.05){gx=fx;gz=fz;l=1}const k=S.I[1]*(14+34*(.8-uy))/l,D=S.I[1]*5;Tx+=gx*k-w[0]*D;Tz+=gz*k-w[2]*D}
  if(D3){const f=this.xf||(this.xf={F:[0,0,0],T:[0,0,0]});world.stunt(this,inp,dt,f);Fx+=f.F[0];Fy+=f.F[1];Fz+=f.F[2];Tx+=f.T[0];Ty+=f.T[1];Tz+=f.T[2]}
  // integrate
  this.dax=Fx/S.m;this.day=Fy/S.m;this.daz=Fz/S.m;const im=dt/S.m;v[0]+=Fx*im;v[1]+=Fy*im;v[2]+=Fz*im;
  // torque to body frame (Ixx pitch about X(left), Iyy yaw, Izz roll about Z(fwd))
  const bx=Tx*rx+Ty*ry+Tz*rz,by=Tx*ux+Ty*uy+Tz*uz,bz=Tx*fx+Ty*fy+Tz*fz;const jx=bx/S.I[2]*dt,jy=by/S.I[1]*dt,jz=bz/S.I[0]*dt;
  w[0]+=rx*jx+ux*jy+fx*jz;w[1]+=ry*jx+uy*jy+fy*jz;w[2]+=rz*jx+uz*jy+fz*jz;w[0]*=1-.25*dt;w[1]*=1-.12*dt;w[2]*=1-.25*dt;
  if(sp<.35&&th<.05&&!this.air){v[0]*=.96;v[2]*=.96;w[1]*=.95}
  p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;
  const Q=this.q,h=dt*.5,x=Q[0],y=Q[1],z=Q[2],W=Q[3];Q[0]+=h*(w[0]*W+w[1]*z-w[2]*y);Q[1]+=h*(w[1]*W+w[2]*x-w[0]*z);Q[2]+=h*(w[2]*W+w[0]*y-w[1]*x);Q[3]+=h*(-w[0]*x-w[1]*y-w[2]*z);const n=1/Math.hypot(...Q);for(let i=0;i<4;i++)Q[i]*=n;
  this.rot();D3?world.walls(this,dt):this.walls(world,dt);this.slideOff(dt);if(D3)world.hold(this,dt)}
 // nose against a barrier with the gas down: the car is turned until it slides along the wall instead of standing in it
 slideOff(dt){if(!this.wn||this.wallT<=0||this.thr<.2||this.gear<0||this.stick)return;const[nx,ny,nz,tx,ty,tz]=this.wn;const R=this.R,w=this.w,f=R[2]*nx+R[5]*ny+R[8]*nz,l=R[0]*nx+R[3]*ny+R[6]*nz;if(f>-.03)return;const d=f<-.85?Math.sign(R[0]*tx+R[3]*ty+R[6]*tz)||1:Math.sign(l)||1,yr=w[0]*R[1]+w[1]*R[4]+w[2]*R[7],want=d*Math.min(2.1,.4+2.4*-f),m=this.speed<9?1:Math.min(1,dt*30),a=(want-yr)*m;w[0]+=R[1]*a;w[1]+=R[4]*a;w[2]+=R[7]*a}
 walls(world,dt){const S=this.s,R=this.R,p=this.p,v=this.v,w=this.w;this.scrape=0;this.wallT=Math.max(0,(this.wallT||0)-dt);const[bf,bb,hw]=S.box;
  for(let i=0;i<4;i++){const a=i<2?bf:-bb,b=i%2?hw:-hw;const wx=R[0]*b+R[2]*a,wz=R[6]*b+R[8]*a;const h=world.wall?.(p[0]+wx,p[2]+wz,this.wh[i]);if(!h)continue;
   const[nx,nz,d]=h,k=Math.min(d*.6,.5);p[0]+=nx*k;p[2]+=nz*k;this.wallT=.25;if(i<2){const g=world.way||1;this.wn=[nx,0,nz,h[3]*g,0,h[4]*g]}const cvx=v[0]+w[1]*wz,cvz=v[2]-w[1]*wx,vn=cvx*nx+cvz*nz;if(vn>=0)continue;
   const rn=wz*nx-wx*nz,K=1/S.m+rn*rn/S.I[1];const j=-(1.2)*vn/K;const tx=-nz,tz=nx,vt=cvx*tx+cvz*tz,rt=wz*tx-wx*tz,Kt=1/S.m+rt*rt/S.I[1];const jt=clamp(-vt/Kt,-.18*j,.18*j);
   v[0]+=(nx*j+tx*jt)/S.m;v[2]+=(nz*j+tz*jt)/S.m;w[1]+=(rn*j+rt*jt)/S.I[1];this.scrape=Math.max(this.scrape,Math.abs(vt));if(-vn>this.hit)this.hit=-vn;this.hp=[p[0]+wx,p[1],p[2]+wz]}
 }
}
