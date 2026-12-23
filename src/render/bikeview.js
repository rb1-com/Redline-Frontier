// First-person downhill bike: frame, sprung fork, turning bars, spinning wheels and the rider's gloved arms.
import * as THREE from 'three';import {model} from './assets.js';import {clamp,damp,lerp} from '../core/util.js';
const HA=26*Math.PI/180;
export class BikeView{
 constructor(){this.g=new THREE.Group();this.g.rotation.order='YXZ'}
 async load(){const src=(await model('bike2')).clone(true);src.updateMatrixWorld(true);const get=n=>src.getObjectByName(n);src.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  const c=n=>{const b=new THREE.Box3();get(n).traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});return b.getCenter(new THREE.Vector3())};const F=c('X_wheel_F'),R=c('X_wheel_R');this.zs=.68-F.z;const root=this.root=new THREE.Group();root.position.z=this.zs;this.g.add(root);
  const steer=this.steer=new THREE.Group(),tilt=new THREE.Group();tilt.position.set(0,.95,F.z-.35);tilt.rotation.x=-HA;root.add(tilt);tilt.add(steer);const slide=this.slide=new THREE.Group();steer.add(slide);root.updateMatrixWorld(true);
  const sit=(o,p)=>{o.updateWorldMatrix(true,false);const m=o.matrixWorld.clone();p.updateWorldMatrix(true,false);m.premultiply(this.inv(p));o.removeFromParent();m.decompose(o.position,o.quaternion,o.scale);p.add(o)};
  root.position.z=0;this.g.updateMatrixWorld(true);const spin=(n,p,at)=>{const s=new THREE.Group();s.position.copy(at);root.add(s);s.updateMatrixWorld(true);sit(get(n),s);if(p){p.updateWorldMatrix(true,false);p.attach(s)}return s};
  this.rear=spin('X_wheel_R',null,R);this.front=spin('X_wheel_F',slide,F);this.crank=spin('X_crank',null,c('X_crank'));sit(get('X_frame'),root);sit(get('X_forklow'),slide);sit(get('X_bars'),steer);this.arms=get('X_arms');sit(this.arms,steer);this.trim();root.position.z=this.zs;this.ry=R.y;return this}
 // only the forearms are ever in front of the rider's eyes
 trim(){this.g.updateMatrixWorld(true);const v=new THREE.Vector3();this.arms.traverse(o=>{if(!o.isMesh)return;const g=o.geometry=o.geometry.clone(),p=g.attributes.position,I=g.index.array,K=[];const ok=new Uint8Array(p.count);for(let i=0;i<p.count;i++)ok[i]=v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).z>.06?1:0;for(let i=0;i<I.length;i+=3)if(ok[I[i]]||ok[I[i+1]]||ok[I[i+2]])K.push(I[i],I[i+1],I[i+2]);g.setIndex(K);o.material=o.material.clone();o.material.side=THREE.DoubleSide})}
 inv(o){return o.matrixWorld.clone().invert()}
 ghost(m){this.arms.visible=false;this.g.traverse(o=>{if(o.isMesh){o.material=m;o.castShadow=false}})}
 // s: {x,y,z,yaw,pitch,lean,steer,fx,rx,roll,crank}
 pose(s){const g=this.g;g.position.set(s.x,s.y,s.z);g.rotation.set(-s.pitch,s.yaw,-s.lean);this.steer.rotation.y=s.steer;this.slide.position.y=clamp(s.fx-.06,-.05,.17);this.front.rotation.x=s.roll;this.rear.rotation.x=s.roll;this.rear.position.y=this.ry+clamp(s.rx-.06,-.04,.12);this.crank.rotation.x=s.crank}
}
