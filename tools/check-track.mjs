import {Track,STEP} from '../src/world/track.js';
const t=new Track();console.log('len',t.len,'climb',t.Y[t.n-1].toFixed(0),'x',Math.min(...t.X)|0,Math.max(...t.X)|0,'z',Math.min(...t.Z)|0,Math.max(...t.Z)|0,'minR',(1/Math.max(...t.K.map(Math.abs))).toFixed(1));
let m=[];for(let i=0;i<t.n;i+=4)for(let j=i+40;j<t.n;j+=4){const d=Math.hypot(t.X[i]-t.X[j],t.Z[i]-t.Z[j]);if(d<34)m.push([i*2,j*2,d|0,(t.Y[j]-t.Y[i])|0])}console.log('close',m.length,JSON.stringify(m.filter((_,i)=>i%Math.ceil(m.length/20)==0)));
// ascii map
const W=70,H=46;const g=Array.from({length:H},()=>Array(W).fill(' '));const x0=Math.min(...t.X),x1=Math.max(...t.X),z0=Math.min(...t.Z),z1=Math.max(...t.Z);for(let i=0;i<t.n;i+=3)g[H-1-Math.floor((t.Z[i]-z0)/(z1-z0+1)*H)][Math.floor((t.X[i]-x0)/(x1-x0+1)*W)]='#';console.log(g.map(r=>r.join('')).join('\n'));
