// Drift loop: the recorded tyre squeal and skid, slowed to a deep rubber growl, two voices apart in stereo, with recorded air for the hiss. node tools/make-drift-sound.mjs
import fs from 'node:fs';
const rd=n=>{const b=fs.readFileSync(`tools/raw/snd/${n}.wav`);let o=12;while(b.toString('latin1',o,o+4)!=='data')o+=8+b.readUInt32LE(o+4);const L=b.readUInt32LE(o+4)>>1,a=new Float32Array(L);for(let i=0;i<L;i++)a[i]=b.readInt16LE(o+8+i*2)/32768;return a};
const SR=44100,LEN=SR*6,FD=SR*.7|0,N=LEN+FD;const sq=rd('squeal'),sk=rd('skid'),wi=rd('wind');
// loop a source at a given speed, cross-fading at the seam
const play=(a,r,off,wob=0,ph=0)=>{const M=a.length,F=Math.min(9000,M*.2|0),o=new Float32Array(N);let p=off;for(let i=0;i<N;i++){const q=p%(M-F),s=x=>{const k=Math.floor(x),f=x-k;return a[k%M]*(1-f)+a[(k+1)%M]*f};let v=s(q);if(q<F){const w=q/F;v=v*Math.sin(w*Math.PI/2)+s(q+M-F)*Math.cos(w*Math.PI/2)}o[i]=v;p+=r*(1+wob*Math.sin(i/SR*Math.PI*2/3+ph))}return o};
const lp=(a,f,Q=.7)=>{const w=2*Math.PI*f/SR,al=Math.sin(w)/(2*Q),c=Math.cos(w),a0=1+al;let x1=0,x2=0,y1=0,y2=0;return a.map(x=>{const y=((1-c)/2*(x+2*x1+x2)+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y})};
const hp=(a,f)=>{const l=lp(a,f);return a.map((x,i)=>x-l[i])};
const mix=(L,sh)=>{const o=new Float32Array(N);for(const[a,g]of L)for(let i=0;i<N;i++)o[i]+=a[i]*g;return o};
const ch=k=>mix([[lp(play(sq,.56,k?41000:3000,.012,k*2),1500),.62],[lp(play(sq,.4,k?9000:70000,.01,k*2+1),900),.7],[lp(play(sk,.33,k?20000:0),420),.95],[lp(hp(play(wi,1.5,k?90000:0),900),5200),.5]]);
const C=[ch(0),ch(1)].map(a=>{const o=new Float32Array(LEN);for(let i=0;i<LEN;i++){if(i<FD){const w=i/FD;o[i]=a[i]*Math.sin(w*Math.PI/2)+a[i+LEN]*Math.cos(w*Math.PI/2)}else o[i]=a[i]}return o});
// even out the level so nothing pulses, then a soft limit
let rm=0;for(const a of C)for(const v of a)rm+=v*v;rm=Math.sqrt(rm/(2*LEN));const g=.2/rm;const R=22050,out=Buffer.alloc(44+LEN/2*4);out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(R,24);out.writeUInt32LE(R*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(LEN/2*4,40);
for(let i=0;i<LEN/2;i++)for(let k=0;k<2;k++)out.writeInt16LE(Math.round(Math.tanh((C[k][i*2]+C[k][Math.min(LEN-1,i*2+1)])/2*g*1.1)*30000),44+i*4+k*2);fs.writeFileSync('tools/raw/snd/drift.wav',out);console.log('drift.wav',out.length>>10,'KB');
