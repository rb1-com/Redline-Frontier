export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);
 return lerp(lerp(h2(i,j),h2(i+1,j),f),lerp(h2(i,j+1),h2(i+1,j+1),f),g)*2-1}
export function fbm(x,y,o=5){let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);const t=x*1.6+y*1.2;y=-x*1.2+y*1.6;x=t;a*=.5}return s}
export function ridge(x,y,o=6){let s=0,a=.5,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x,y));n*=n;s+=a*n*p;p=n;const t=x*1.6+y*1.2;y=-x*1.2+y*1.6;x=t;a*=.5}return s}
export const fmtTime=t=>{if(t==null||!isFinite(t))return'--';t=Math.round(t*1000)/1000;const m=Math.floor(t/60),s=t-m*60;return m?`${m}:${s.toFixed(3).padStart(6,'0')}`:s.toFixed(3)};
export const fmtInt=n=>Math.round(n).toLocaleString('en-US');
