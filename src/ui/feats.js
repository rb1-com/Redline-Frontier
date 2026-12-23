// Short callouts at the right-hand side: how far the slide went, how long the jump lasted, a nitro blast. The newest is on top and a running one counts up.
export class Feats{
 constructor(hud){this.n=document.createElement('div');this.n.className='ft-l';hud.append(this.n);this.live={};this.L=[]}
 clear(){this.n.replaceChildren();this.live={};this.L=[]}
 row(name){const e=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=name;e.append(a,b);this.n.prepend(e);const r={e,b,t:1.9,v:''};this.L.unshift(r);while(this.L.length>4)this.L.pop().e.remove();return r}
 add(name,v=''){const r=this.row(name);r.b.textContent=v;return r}
 // a value that is still growing: on says whether it is running
 run(k,on,name,v){let r=this.live[k];if(on){if(!r||!this.L.includes(r))r=this.live[k]=this.row(name);r.t=1.9;if(r.v!==v)r.b.textContent=r.v=v}else if(r)this.live[k]=null}
 step(dt){for(let i=this.L.length-1;i>=0;i--){const r=this.L[i];r.t-=dt;if(r.t<.35)r.e.classList.add('out');if(r.t<=0){r.e.remove();this.L.splice(i,1)}}}
}
