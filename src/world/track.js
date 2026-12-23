// Road centreline: a list of [length m, turn deg, grade %] pieces sampled every 2 m.
import {clamp,lerp,smooth,wrap} from '../core/util.js';
export const STEP=2;
// Alpine Pass: long traverses joined by hairpins, about 5.8 km and +420 m. Turn + = left.
const P=[
 [130,0,2],[70,-28,4],[60,0,5],[90,42,6],[80,0,7],[70,-50,7],[90,0,8],[60,34,8],[60,0,8],
 [46,128,5],[90,0,8],[80,-34,8],[70,0,8],[90,52,8],[60,0,7],[80,-48,8],[70,0,8],[60,24,8],
 [48,-136,5],[70,0,8],[90,36,8],[50,0,8],[80,-46,8],[110,0,7],[70,40,8],[60,-26,8],[60,0,8],
 [46,134,5],[110,0,8],[60,-30,8],[60,38,8],[80,0,8],[80,-44,8],[60,30,8],[90,0,8],
 [50,-140,5],[80,0,8],[60,30,8],[60,-34,8],[120,0,7],[80,46,8],[50,0,8],[70,-38,8],[60,0,8],
 [46,132,5],[90,0,9],[70,-40,8],[90,0,8],[70,44,8],[60,-30,8],[80,0,8],
 [50,-138,5],[100,0,8],[70,38,8],[60,0,8],[60,-36,8],[90,0,8],[70,30,8],[50,0,8],
 [46,130,5],[80,0,8],[70,-32,8],[70,0,8],[80,42,8],[60,0,8],[70,-44,8],[80,0,8],
 [48,-134,5],[80,0,8],[60,34,8],[70,0,8],[60,-32,8],[110,0,7],[70,36,7],[60,0,6],
 [50,126,5],[90,0,7],[80,-36,7],[90,0,6],[90,40,5],[70,-30,4],[140,0,2]];
export class Track{
 constructor(pieces=P,h0=.95,half=4.4){this.half=half;const X=[],Z=[],H=[],K=[];let x=0,z=0,h=h0;const kk=[],gg=[];
  for(const[l,t,g]of pieces){const n=Math.round(l/STEP);for(let i=0;i<n;i++){const u=(i+.5)/n;const e=t?Math.min(1,u/.3,(1-u)/.3):0;kk.push(e/.7*t*Math.PI/180/l);gg.push(g/100)}}
  const sm=(a,r)=>a.map((_,i)=>{let s=0,c=0;for(let j=-r;j<=r;j++){const q=a[clamp(i+j,0,a.length-1)];s+=q;c++}return s/c});const G=sm(gg,14);const k=sm(kk,2);
  const Y=[];let y=0;const n=this.n=k.length;for(let i=0;i<n;i++){X.push(x);Z.push(z);H.push(h);Y.push(y);K.push(k[i]);h+=k[i]*STEP;x+=Math.sin(h)*STEP;z+=Math.cos(h)*STEP;y+=G[i]*STEP}
  this.X=Float64Array.from(X);this.Z=Float64Array.from(Z);this.H=Float64Array.from(H);this.Y=Float64Array.from(Y);this.K=Float64Array.from(K);this.B=Float64Array.from(sm(K.map(v=>clamp(v*2.6,-.085,.085)),4)); // bank: outer side up
  this.len=(n-1)*STEP;
  // hash for nearest lookups
  this.cell=24;this.hash=new Map();for(let i=0;i<n;i++){const c=this.key(X[i],Z[i]);let a=this.hash.get(c);if(!a)this.hash.set(c,a=[]);a.push(i)}
  this.out={i:0,s:0,t:0,d:0,y:0,h:0}}
 key(x,z){return Math.floor(x/this.cell)*100003+Math.floor(z/this.cell)}
 nearest(x,z,r=3){let b=1e18,bi=-1;const cx=Math.floor(x/this.cell),cz=Math.floor(z/this.cell);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const a=this.hash.get((cx+i)*100003+cz+j);if(a)for(const k of a){const d=(this.X[k]-x)**2+(this.Z[k]-z)**2;if(d<b){b=d;bi=k}}}return bi}
 // project a point near index hint -> {s along, t left(+)}
 project(x,z,hint=-1){let i=hint;if(i<0)i=this.nearest(x,z,8);if(i<0)i=0;const D=j=>(this.X[j]-x)**2+(this.Z[j]-z)**2;let d=D(i);for(let g=0;g<60;g++){if(i+1<this.n&&D(i+1)<d){d=D(++i);continue}if(i>0&&D(i-1)<d){d=D(--i);continue}break}
  const h=this.H[i],dx=x-this.X[i],dz=z-this.Z[i],o=this.out;const a=dx*Math.sin(h)+dz*Math.cos(h);let t=dx*Math.cos(h)-dz*Math.sin(h);const u=clamp(a/STEP,-1,1);const j=clamp(i+(u>0?1:-1),0,this.n-1),w=Math.abs(u);
  t+=-0*w;const h2=lerp(h,h+wrap(this.H[j]-h),w);const cx=lerp(this.X[i],this.X[j],w),cz=lerp(this.Z[i],this.Z[j],w);t=(x-cx)*Math.cos(h2)-(z-cz)*Math.sin(h2);
  o.i=i;o.s=clamp((i+u)*STEP,0,this.len);o.t=t;o.h=h2;o.b=lerp(this.B[i],this.B[j],w);o.y=lerp(this.Y[i],this.Y[j],w);o.g=(this.Y[Math.min(i+1,this.n-1)]-this.Y[Math.max(i-1,0)])/(STEP*2);o.k=lerp(this.K[i],this.K[j],w);o.d=Math.sqrt(d);return o}
 at(s){const f=clamp(s/STEP,0,this.n-1.001),i=Math.floor(f),w=f-i;return{x:lerp(this.X[i],this.X[i+1],w),z:lerp(this.Z[i],this.Z[i+1],w),y:lerp(this.Y[i],this.Y[i+1],w),h:this.H[i]+wrap(this.H[i+1]-this.H[i])*w,k:this.K[i],b:this.B[i],i}}
}
