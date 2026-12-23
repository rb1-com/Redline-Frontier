// Controls for fingers: a steering pad under the left thumb, pedals and extras under the right. They appear the first time the screen is touched.
import {clamp} from '../core/util.js';
const B={car:[['th','Gas','gas'],['br','Brake','brk'],['hb','Drift','a'],['n','Nitro','b']],moto:[['th','Gas','gas'],['br','Brake','brk'],['hb','Slide','a'],['n','Wheelie','b']],motoair:[['th','Front flip','gas'],['br','Back flip','brk']],bike:[['th','Pedal','gas'],['br','Brake','brk'],['n','Wheelie','b']],bikeair:[['th','Front flip','gas'],['br','Back flip','brk']]};
const TOP=[['Escape','Pause'],['KeyR','Reset'],['KeyC','View']];
export class Touch{
 constructor(input,press){this.i=input;this.on=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',this.on);const n=this.n=document.createElement('div');n.id='pad';n.hidden=true;n.innerHTML=`<div class="tw" aria-label="Steer"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><i></i><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></div><div class="tp">${TOP.map(([k,t])=>`<button tabindex="-1" data-p="${k}">${t}</button>`).join('')}</div><div class="tb"></div>`;document.body.append(n);
  this.w=n.querySelector('.tw');this.k=this.w.querySelector('i');this.r=n.querySelector('.tb');this.set='';this.held=new Map();const T=input.touch;
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!this.on){this.on=true;document.body.classList.add('touch')}},true);
  // the thumb can land anywhere on the left; how far it moves sideways from there is how far the wheel turns
  this.w.addEventListener('pointerdown',e=>{e.preventDefault();this.w.setPointerCapture(e.pointerId);this.sid=e.pointerId;const b=this.w.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5;this.x0=Math.abs(x)>.22?b.left+b.width/2:e.clientX;this.steer(e.clientX)});
  this.w.addEventListener('pointermove',e=>{if(e.pointerId===this.sid)this.steer(e.clientX)});const off=e=>{if(e.pointerId===this.sid){this.sid=null;T.s=0;this.k.style.transform='';}};this.w.addEventListener('pointerup',off);this.w.addEventListener('pointercancel',off);
  // a finger can slide from one pedal to another without lifting
  const hit=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest?.('#pad .tb button')?.dataset.k;const sync=()=>{const on=new Set(this.held.values());for(const k of['th','br','hb','n'])T[k]=on.has(k);for(const b of this.r.children)b.classList.toggle('on',on.has(b.dataset.k))};this.sync=sync;
  this.r.addEventListener('pointerdown',e=>{e.preventDefault();const k=hit(e);if(k){this.held.set(e.pointerId,k);sync()}});addEventListener('pointermove',e=>{if(this.held.has(e.pointerId)){const k=hit(e);if(k&&k!==this.held.get(e.pointerId)){this.held.set(e.pointerId,k);sync()}}});
  const up=e=>{if(this.held.delete(e.pointerId))sync()};addEventListener('pointerup',up);addEventListener('pointercancel',up);n.querySelector('.tp').addEventListener('click',e=>{const p=e.target.closest('button')?.dataset.p;if(p)press(p)});n.addEventListener('contextmenu',e=>e.preventDefault())}
 steer(x){const R=62,d=clamp((x-this.x0)/R,-1,1),a=Math.abs(d)<.08?0:d;this.i.touch.s=-Math.sign(a)*Math.abs(a)**1.35;this.k.style.transform=`translateX(${(d*46).toFixed(0)}px)`}
 clear(){this.held.clear();this.sid=null;this.i.touch.s=0;this.k.style.transform='';this.sync()}
 show(set){if(!this.on)set='';if(set===this.set)return;this.set=set;this.n.hidden=!set;if(!set)return this.clear();this.r.innerHTML=B[set].map(([k,t,c])=>`<button tabindex="-1" data-k="${k}" class="${c}">${t}</button>`).join('');this.sync()}
}
