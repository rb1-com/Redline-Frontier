// Turns a pull through the gears into two steady engine loops: straighten the pitch, then cross-fade the ends. node tools/make-moto-sound.mjs in.wav
import {readFileSync,writeFileSync} from 'node:fs';const b=readFileSync(process.argv[2]);let o=12;while(b.toString('ascii',o,o+4)!=='data')o+=8+b.readUInt32LE(o+4);const n=b.readUInt32LE(o+4)/2,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=b.readInt16LE(o+8+i*2)/32768;const R=44100;
const make=(t0,t1,f0,f1,f,name)=>{const out=[];let p=t0*R;while(p<t1*R-2){const k=(p/R-t0)/(t1-t0),i=p|0,w=p-i;out.push(a[i]*(1-w)+a[i+1]*w);p+=f/(f0+(f1-f0)*k)}
 let y=0,x0=0;for(let i=0;i<out.length;i++){const x=out[i];y=.994*(y+x-x0);x0=x;out[i]=y}
 const X=R*.22|0,per=R/f;let best=-1,len=0;const L0=out.length-X-Math.round(per*2);for(let L=L0;L<out.length-X;L++){let c=0;for(let i=0;i<X;i+=5)c+=out[i]*out[L+i];if(c>best){best=c;len=L}}
 const r=out.slice(0,len);for(let i=0;i<X;i++){const k=i/X;r[i]=out[i]*Math.sqrt(k)+out[len+i]*Math.sqrt(1-k)}
 // even loudness
 const W=R*.12|0;let e=0;const g=[];for(let i=0;i<len+W;i++){const v=r[i%len];e+=(v*v-e)/W;if(i>=W)g[i%len]=Math.sqrt(e)}for(let i=0;i<len;i++)r[i]=Math.max(-.98,Math.min(.98,r[i]*.24/(g[i]||.24)));
 const h=Buffer.alloc(44+len*2);h.write('RIFF');h.writeUInt32LE(36+len*2,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(R,24);h.writeUInt32LE(R*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(len*2,40);r.forEach((v,i)=>h.writeInt16LE(v*32767|0,44+i*2));writeFileSync('public/snd/'+name,h);console.log(name,(len/R).toFixed(2)+'s')};
make(10,13.2,98,121,110,'moto_hi.wav');make(2.6,4.4,54,75,62,'moto_lo.wav');
