// fewer triangles for the street lamp in the light prop set
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplifyPrimitive,dequantize,quantize,reorder,prune} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;const f='public/models/props_lite.glb';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});const d=await io.read(f);
const l=d.getRoot().listMeshes().find(m=>/lamp/.test(m.getName()));const n=p=>p.getIndices().getCount()/3;for(const p of l.listPrimitives()){const a=n(p);if(a<2500)continue;simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:.13,error:.02});console.log('lamp',a,'->',n(p))}
await d.transform(prune());await io.write(f,d);
