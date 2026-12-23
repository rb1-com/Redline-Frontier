import {clamp,damp} from '../core/util.js';
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'hb',ShiftLeft:'nitro',ShiftRight:'nitro',KeyN:'nitro',KeyX:'clutch',KeyV:'back'};
export class Input{
 constructor(){this.k={};this.st=0;this.ev=()=>{};this.gp={};this.touch={};this.override=null;
  addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const a=MAP[e.code];if(a){this.k[a]=true;if(this.live)e.preventDefault()}if(!e.repeat)this.ev(e.code,e)});
  addEventListener('keyup',e=>{const a=MAP[e.code];if(a)this.k[a]=false;});addEventListener('blur',()=>this.k={})}
 pads(){const p=navigator.getGamepads?.()||[];for(const g of p)if(g&&g.mapping==='standard')return g;return null}
 read(dt,v=0){if(this.override)return this.override;const k=this.k,T=this.touch;let s=(k.left?1:0)-(k.right?1:0),th=k.up?1:0,br=k.down?1:0,hb=!!k.hb,ni=!!k.nitro,an=false;const g=this.pads();
  if(g){const x=g.axes[0],a=Math.abs(x)<.1?0:(Math.abs(x)-.1)/.9;if(a){s=-Math.sign(x)*a**1.5;an=true}th=Math.max(th,g.buttons[7].value);br=Math.max(br,g.buttons[6].value);hb=hb||g.buttons[0].pressed;ni=ni||g.buttons[1].pressed;const ed=(i,c)=>{const d=g.buttons[i]?.pressed;if(d&&!this.gp[i])this.ev(c);this.gp[i]=d};ed(5,'KeyE');ed(4,'KeyQ');ed(3,'KeyC');ed(8,'KeyR');ed(9,'Escape')}
  this.back=!!k.back||!!T.bk||!!g?.buttons[2]?.pressed;if(T.k)s=T.k;if(T.s){s=T.s;an=true}if(T.th)th=1;if(T.br)br=1;if(T.hb)hb=true;
  // keys ramp in quickly and centre faster, so taps are small corrections
  this.st=an?s:damp(this.st,s,s?Math.max(12,20-Math.max(0,v-55)*.2):22,dt);return{steer:clamp(this.st,-1,1),throttle:th,brake:br,hb,nitro:ni||!!T.n,clutch:!!k.clutch,analog:an}}
}
