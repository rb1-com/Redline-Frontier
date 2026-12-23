// Draws a car from its simulation state: body, wheels, lights, smoke, skid marks.
import * as THREE from 'three';
import {model} from './assets.js';
import {glow} from '../world/pass.js';
import {lerp,clamp} from '../core/util.js';
export const PAINTS={mx250:[['Cobalt',0x234e95],['Orchid',0xa04a86],['Crimson',0x9c1f2b],['Forest',0x2c6b46],['Slate',0x4a5268],['Champagne',0xa98f62]],rf180:[['Pearl',0xe9e6ea],['Orchid',0xa04a86],['Slate',0x4a5268],['Midnight',0x1b2140],['Ember',0x7c1f24],['Sage',0x66786a]],kestrel:[['Orchid',0x8e2f74],['Slate',0x46506a],['Pearl',0xe6e3e8],['Wine',0x7a0f1c],['Indigo',0x25306e],['Champagne',0xa98f62]],solenne:[['Graphite',0x3a3d4a],['Lavender',0x7d72b4],['Pearl',0xe6e3e8],['Orchid',0x9a3a7e],['Midnight',0x151b3a],['Champagne',0xa98f62]],strada:[['Wine',0x7a0f1c],['Orchid',0x8e2f74],['Graphite',0x2c3038],['Pearl',0xe4e2e6],['Indigo',0x25306e],['Champagne',0xa98f62]]};
export class CarView{
 constructor(spec){this.s=spec;this.g=new THREE.Group();this.body=new THREE.Group();this.g.add(this.body);this.wh=[];this.cal=[]}
 async load(){const src=(await model(this.s.model)).clone(true);src.updateMatrixWorld(true);const S=this.s;const all=[];src.traverse(o=>all.push(o));const get=n=>all.find(o=>o.name===n);this.mats={};
  src.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.material=this.mat(o.material)});
  // axle centre of the model lines up with the simulation's
  const c=n=>new THREE.Box3().setFromObject(get(n)).getCenter(new THREE.Vector3());const f=c('X_wheel_FL'),r=c('X_wheel_RL');this.zs=(S.wb[0])-f.z;
  this.wb0=f.z-r.z;
  for(const n of['FL','FR','RL','RR']){const o=get('X_wheel_'+n),p=c('X_wheel_'+n);const piv=new THREE.Group(),spin=new THREE.Group();o.updateWorldMatrix(true,false);const m=o.matrixWorld.clone();o.removeFromParent();o.matrixAutoUpdate=true;m.premultiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));m.decompose(o.position,o.quaternion,o.scale);
   // some source models are posed with the front wheels already turned: straighten them
   let yaw=0;if(n[0]==='F'){let xx=0,zz=0,xz=0;o.updateMatrix();o.traverse(q=>{if(!q.isMesh)return;const A=q.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<A.count;i+=3){v.fromBufferAttribute(A,i).applyMatrix4(o.matrix);xx+=v.x*v.x;zz+=v.z*v.z;xz+=v.x*v.z}});yaw=.5*Math.atan2(2*xz,zz-xx)}
   const un=new THREE.Group();un.rotation.y=-yaw;un.add(o);spin.add(un);piv.add(spin);piv.position.set(p.x,p.y,n[0]==='F'?S.wb[0]:-S.wb[1]);this.g.add(piv);
   const k=get('X_caliper_'+n);if(k){k.updateWorldMatrix(true,false);const q=k.matrixWorld.clone();k.removeFromParent();q.premultiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));q.decompose(k.position,k.quaternion,k.scale);const a=new THREE.Group();a.rotation.y=-yaw;a.add(k);piv.add(a)}
   this.wh.push({piv,spin,y:p.y,x:p.x})}
  const sw=get('X_steerwheel');if(sw){const p=c('X_steerwheel');sw.updateWorldMatrix(true,false);const m=sw.matrixWorld.clone();sw.removeFromParent();m.premultiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z));const tilt=new THREE.Group(),sp=new THREE.Group();tilt.rotation.x=-.42;m.premultiply(new THREE.Matrix4().makeRotationX(.42));m.decompose(sw.position,sw.quaternion,sw.scale);sp.add(sw);tilt.add(sp);tilt.position.copy(p).add(new THREE.Vector3(0,0,this.zs));this.body.add(tilt);this.sw=sp;this.swp=tilt.position}
  src.position.z+=this.zs;this.body.add(src);this.src=src;
  // lamps
  const b=new THREE.Box3().setFromObject(src);this.box=b;const sp=(x,y,z,c,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glow(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));m.position.set(x,y,z);m.scale.setScalar(s);this.body.add(m);return m};
  const LP={s13:[.6,.6,.62,.7],coupe:[.72,.66,.62,.8],goblin:[.78,.62,.8,.78],hyper:[.82,.52,.56,.67]}[S.model],[hx,hy,tx,ty]=LP;this.tl=[sp(tx,ty,b.min.z-.04,0xff2030,.5),sp(-tx,ty,b.min.z-.04,0xff2030,.5)];this.hl=[sp(hx,hy,b.max.z-.05,0xfff0d8,.9),sp(-hx,hy,b.max.z-.05,0xfff0d8,.9)];
  this.beam=new THREE.SpotLight(0xffe9cc,0,75,.62,.7,1.4);this.beam.position.set(0,.75,b.max.z+.1);this.beam.target.position.set(0,-.5,b.max.z+16);this.body.add(this.beam,this.beam.target);
  this.fl=[-1,1].map(k=>{const m=new THREE.Mesh(flameGeo(),flameMat());m.position.set(k*(S.model==='goblin'?.22:S.model==='hyper'?.12:.5),S.model==='s13'||S.model==='coupe'?.3:S.model==='hyper'?.5:.42,b.min.z+.03);m.visible=false;m.castShadow=false;this.body.add(m);return m});
  // soft contact shadow
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const x=cv.getContext('2d');x.filter='blur(9px)';x.fillStyle='#000';x.fillRect(14,16,36,96);const t=new THREE.CanvasTexture(cv);this.ao=new THREE.Mesh(new THREE.PlaneGeometry(2.5,5.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));this.ao.renderOrder=1;this.g.add(this.ao);
  return this}
 mat(m){if(this.mats[m.name])return this.mats[m.name];let n=m;const N=m.name;const P=(o)=>new THREE.MeshPhysicalMaterial(o);
  if(N==='car-body'){n=P({map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.5});const u=this.uPaint={value:new THREE.Color(0x7a0f1c)};n.onBeforeCompile=s=>{s.uniforms.uPaint=u;s.fragmentShader='uniform vec3 uPaint;float gPaint;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat rd=diffuseColor.r-max(diffuseColor.g,diffuseColor.b);gPaint=smoothstep(.04,.14,rd);diffuseColor.rgb=mix(diffuseColor.rgb,uPaint,gPaint);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,gPaint);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.55,gPaint);')}}
  else if(N==='CarPaint'||N==='CarPaint_H'||N==='SuperPaint'){n=P({color:0xe9e6ea,metalness:.35,roughness:.36,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.35});this.uPaint={value:n.color}}
  else if(N==='CarPaint2'){n=P({color:0x3a3a42,metalness:.4,roughness:.42,clearcoat:.8,envMapIntensity:1.2})}
  else if(/Windows|Glass_ext/.test(N)){n=P({color:0x080a0c,metalness:0,roughness:.03,transparent:true,opacity:N==='Windows'?.93:/^Glass_ext/.test(N)?.36:.72,envMapIntensity:1.8,side:THREE.DoubleSide,depthWrite:N==='Windows'});n.userData.win=true}
  else if(/Glass_-_Red|TailAlpha|Taillight/.test(N)){n=m.clone();n.transparent=N==='TailAlpha';if(N==='TailAlpha')n.opacity=.45;n.color.set(0xb01020);n.emissive=new THREE.Color(0xff1020);n.emissiveIntensity=.15;n.roughness=.12;(this.tail||(this.tail=[])).push(n)}
  else if(/HeadAlpha|Glass_-_Clear/.test(N)){n=P({color:0xffffff,transparent:true,opacity:.18,roughness:.05,metalness:0,envMapIntensity:1.6,depthWrite:false})}
  else{n=m.clone();if(/mirror/i.test(N)){n.metalness=1;n.roughness=.04;n.color.set(0xb0b4ba)}if(N==='LedWhite')n.emissiveIntensity=1.6;if(N==='SuperBody'){n.envMapIntensity=1.25}if(N==='GlossBlack')n.envMapIntensity=1.3;if(/Tyre/.test(N)){n.roughness=.85;n.metalness=0}if(/^Rims/.test(N)){n.metalness=.85;n.roughness=.28;n.envMapIntensity=1.3}}
  n.name=N;return this.mats[N]=n}
 paint(hex){if(this.uPaint)this.uPaint.value.set(hex)}
 sync(c,a=1,brake=0,night=0){const p=c.p,q=c.q;const pp=c.pp||p,pq=c.pq||q;const o=this.g;o.position.set(lerp(pp[0],p[0],a),lerp(pp[1],p[1],a),lerp(pp[2],p[2],a));const Q=new THREE.Quaternion(pq[0],pq[1],pq[2],pq[3]).slerp(new THREE.Quaternion(q[0],q[1],q[2],q[3]),a);o.quaternion.copy(Q);
  const cg=c.s.cg;o.translateY(-cg);for(let i=0;i<4;i++){const W=c.wh[i],v=this.wh[i];const st=c.s.m*9.81*.25/c.s.kS[W.f?0:1];v.y0=lerp(v.y0??0,clamp((W.on?W.x:-.02)-st,-.09,.11),.35);v.piv.position.y=v.y+v.y0;v.piv.rotation.y=W.f?c.steer:0;v.spin.rotation.x=W.rot%(Math.PI*2)}
  if(this.sw)this.sw.rotation.z=-c.steer*5;this.ao.position.y=.03;this.ao.material.opacity=c.air?.2:.72;
  const na=c.na||0;for(const f of this.fl){f.visible=na>.04;if(f.visible)f.scale.set(.8+.3*na,.8+.3*na,na*(.8+Math.random()*.5))}
  this.lights(brake,night)}
 lights(brake,night){const on=night>.3;for(const t of this.tl)t.material.opacity=Math.max(on?.3:0,brake?.85:0);for(const m of this.tail||[])m.emissiveIntensity=brake?3.2:on?.9:.12;for(const h of this.hl)h.material.opacity=on?.8:0;this.beam.intensity=on?420:0}
}
let fg,fm;const flameGeo=()=>{if(fg)return fg;fg=new THREE.ConeGeometry(.075,.95,14,6,true).translate(0,.475,0).rotateX(-Math.PI/2);return fg};
const flameMat=()=>fm||(fm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying float z;varying vec3 n,e;void main(){z=-position.z/.95;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float z;varying vec3 n,e;void main(){float r=pow(abs(dot(normalize(n),normalize(e))),1.3);float a=(1.-z)*r;gl_FragColor=vec4(mix(vec3(.55,.75,1.8),vec3(.75,.35,1.3),z)*a*1.6,a);}'}));
// Smoke and dust: soft billboards lit by the sun colour
export class Puffs{
 constructor(n=260){this.n=n;this.i=0;const g=this.geo=new THREE.InstancedBufferGeometry();const q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.attributes={...q.attributes};this.a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('pa',this.a);g.setAttribute('pb',this.b);g.instanceCount=n;this.p=Array.from({length:n},()=>({l:0,m:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:1,g:1,o:0,r:0,c:0}));
  this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:{value:new THREE.Color(1,1,1)}},vertexShader:'attribute vec4 pa,pb;varying vec2 u;varying float o,c;void main(){u=uv;o=pb.x;c=pb.z;vec4 mv=viewMatrix*vec4(pa.xyz,1.);float s=sin(pb.y),k=cos(pb.y);mv.xy+=mat2(k,-s,s,k)*position.xy*pa.w;gl_Position=projectionMatrix*mv;}',
   fragmentShader:`varying vec2 u;varying float o,c;uniform vec3 uL;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){vec2 d=u-.5;float r=length(d)*2.;float a=smoothstep(1.,.1,r);a*=.35+.9*(n(u*4.+c*9.)*.6+n(u*9.)*.4);if(a*o<.004)discard;vec3 k=mix(vec3(.86,.85,.87),vec3(.55,.45,.34),floor(c));gl_FragColor=vec4(k*uL*(.75+.35*u.y),a*o);}`});
  this.mesh=new THREE.Mesh(g,this.m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5}
 emit(x,y,z,vx,vy,vz,s,g,o,m,dust=0){const p=this.p[this.i=(this.i+1)%this.n];Object.assign(p,{x,y,z,vx,vy,vz,s,g,o,l:m,m,r:Math.random()*6.28,c:dust+Math.random()*.9})}
 step(dt){for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l>0){p.l-=dt;const d=1-1.6*dt;p.vx*=d;p.vy*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=(p.vy+.35)*dt;p.z+=p.vz*dt;p.s+=p.g*dt}const k=Math.max(0,p.l/p.m);this.a.setXYZW(i,p.x,p.y,p.z,p.s);this.b.setXYZW(i,p.l>0?p.o*k*Math.min(1,(1-k)*8+.1):0,p.r,p.c,0)}this.a.needsUpdate=this.b.needsUpdate=true}
 clear(){for(const p of this.p)p.l=0}}
export class Skids{
 constructor(n=1400){this.n=n;const g=new THREE.BufferGeometry();this.P=new Float32Array(n*12);this.C=new Float32Array(n*4*4);const I=[];for(let i=0;i<n;i++)I.push(i*4,i*4+2,i*4+1,i*4+1,i*4+2,i*4+3);g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('color',new THREE.BufferAttribute(this.C,4));g.setIndex(I);this.g=g;this.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1;this.i=0;this.last=[]}
 add(k,x,y,z,rx,rz,w,o){const L=this.last[k];const a=[x-rx*w,y+.028,z-rz*w,x+rx*w,y+.028,z+rz*w,o];if(o<.03){this.last[k]=null;return}if(L){if((L[0]-a[0])**2+(L[2]-a[2])**2<.09)return;const i=this.i++%this.n;this.P.set([...L.slice(0,6),...a.slice(0,6)],i*12);for(let v=0;v<4;v++){const j=i*16+v*4;this.C[j]=this.C[j+1]=this.C[j+2]=.012;this.C[j+3]=v<2?L[6]:o}this.g.attributes.position.needsUpdate=this.g.attributes.color.needsUpdate=true}this.last[k]=a}
 clear(){this.P.fill(0);this.last=[];this.g.attributes.position.needsUpdate=true}}
