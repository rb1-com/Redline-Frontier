// Motocross track as pure geometry: a dirt lap laid over hills, with one height for every point on the map.
import {Ring,MX,STEP} from './ring.js';import {clamp,lerp,smooth} from '../core/util.js';
export const MW=4.2,SK=3.2;
const EDGE=MW+.2;
export class MxRing extends Ring{
 constructor(d){super(d);this.gg={i:0,s:0,t:0,h:0};
  // speed that carries a rider from the lip to the down slope
  const js=this.items.filter(q=>q.t!=='pad');this.feat.forEach((f,i)=>{const q=js[i];if(q.t==='table'||q.t==='double'){const D=q.g+q.v*(q.t==='double'?8:7);f.v=Math.sqrt(D*9.81/Math.sin(2*.3))}else if(q.t==='whoops')f.v=11.5})}
 get mx(){return true}
 // flat projection onto the lap
 near(x,y,z,hint=-1){const C=this.C,n=this.n,D=i=>(C[i*3]-x)**2+(C[i*3+2]-z)**2;let i=hint,d;if(!(i>=0)){d=1e18;for(let j=0;j<n;j++){const q=D(j);if(q<d){d=q;i=j}}}else{d=D(i);for(let g=0;g<60;g++){const a=(i+1)%n,b=(i+n-1)%n;let q=D(a);if(q<d){d=q;i=a;continue}q=D(b);if(q<d){d=q;i=b;continue}break}}
  const T=this.T,o=this.gg,tl=Math.hypot(T[i*3],T[i*3+2])||1,tx=T[i*3]/tl,tz=T[i*3+2]/tl;const a=(x-C[i*3])*tx+(z-C[i*3+2])*tz,fwd=a>=0,j=fwd?(i+1)%n:(i+n-1)%n;const L0=Math.hypot(C[j*3]-C[i*3],C[j*3+2]-C[i*3+2])||STEP,w=clamp(Math.abs(a)/L0,0,1);
  const cx=lerp(C[i*3],C[j*3],w),cz=lerp(C[i*3+2],C[j*3+2],w);let lx=lerp(this.L[i*3],this.L[j*3],w),ly=lerp(this.L[i*3+1],this.L[j*3+1],w),lz=lerp(this.L[i*3+2],this.L[j*3+2],w);const l=1/Math.hypot(lx,lz);lx*=l;lz*=l;ly*=l;
  // height along the lap follows a smooth curve through the 2 m points
  const y0=C[i*3+1],y1=C[j*3+1],s0=T[i*3+1]/tl*L0*(fwd?1:-1),tj=Math.hypot(T[j*3],T[j*3+2])||1,s1=T[j*3+1]/tj*L0*(fwd?1:-1),w2=w*w,w3=w2*w;const cy=(2*w3-3*w2+1)*y0+(w3-2*w2+w)*s0+(-2*w3+3*w2)*y1+(w3-w2)*s1;
  o.i=i;o.t=(x-cx)*lx+(z-cz)*lz;o.cy=cy;o.ly=ly;o.s=(i*STEP+(fwd?1:-1)*w*STEP+this.len)%this.len;o.h=y-cy-o.t*ly;o.f=0;return o}
 surfY(x,z,hint){const o=this.near(x,0,z,hint),t=o.t,a=Math.abs(t);if(a<=MW)return o.cy+t*o.ly;const g=this.height(x,z);if(a>=MW+SK)return g;return lerp(o.cy+clamp(t,-MW,MW)*o.ly,g,smooth(MW,MW+SK,a))}
 surf(x,z,y,hint,g){const e=.35,h=this.surfY(x,z,hint);const o=this.gg,i=o.i,a=Math.abs(o.t);const hx=this.surfY(x+e,z,i),hz=this.surfY(x,z+e,i);const nx=(h-hx)/e,nz=(h-hz)/e,l=1/Math.hypot(nx,1,nz);g.i=i;g.y=h;g.nx=nx*l;g.ny=l;g.nz=nz*l;const off=smooth(MW-.3,MW+1.4,a);g.mu=lerp(1,.74,off)*(this.grip??1);g.rr=lerp(.022,.13,off);g.off=off;return g}
 // the rider can use the whole width but never leaves it: close to the edge the bike is turned along the track, keeping its speed, in the air as well
 edge(c,dt){const o=c.tq,a=Math.abs(o.t);if(a<EDGE-1.5)return;const sd=Math.sign(o.t),i=Math.max(0,c.ti|0)*3,T=this.T,l=1/(Math.hypot(T[i],T[i+2])||1),tx=T[i]*l,tz=T[i+2]*l,lx=tz*sd,lz=-tx*sd,v=c.v,k=smooth(EDGE-1.5,EDGE,a);const out=v[0]*lx+v[2]*lz;
  if(out>0){const al=v[0]*tx+v[2]*tz,q=out*(a>=EDGE?1:1-Math.exp(-k*14*dt)),left=out-q,sp=Math.hypot(out,al),na=Math.sign(al||1)*(Math.sqrt(Math.max(0,sp*sp-left*left))*.8+Math.abs(al)*.2);v[0]=tx*na+lx*left;v[2]=tz*na+lz*left}
  if(!c.fell){const h=Math.atan2(tx,tz),r=Math.atan2(Math.sin(c.h-h),Math.cos(c.h-h));if(r*sd>0&&Math.abs(r)<1.7)c.h-=r*(1-Math.exp(-k*10*dt))}
  if(a>EDGE){c.p[0]-=lx*(a-EDGE);c.p[2]-=lz*(a-EDGE)}}
 stand(c,s,t=0){const a=this.at(s);c.place(a.p[0]+a.L[0]*t,this.surfY(a.p[0]+a.L[0]*t,a.p[2]+a.L[2]*t,a.i),a.p[2]+a.L[2]*t,Math.atan2(a.T[0],a.T[2]),Math.asin(clamp(a.T[1],-1,1)));for(const w of c.wh)w.hint=a.i;c.ti=a.i;return a}
 // back on the bike before the obstacle that threw the rider, with a run-up
 safe(s){let r=s-5;for(const f of this.feat){const d=((s-f.s0)%this.len+this.len)%this.len;if(d<f.s1-f.s0+10)r=Math.min(f.s0-24,r)}return((r%this.len)+this.len)%this.len}
 slot(k){return this.s0-4-Math.floor(k/3)*4.5}
 lane(k){return[1.9,-1.9,0][k%3]}
}
export const mxDef=id=>MX.find(d=>d.id===id);
