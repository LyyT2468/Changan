// Export the project's own geometry as compact, standard glTF 2.0 instanced GLB.
// No third-party scans are included. Material color is preserved per instance group.
import {Matrix4,Vector3,Quaternion,Color} from '../vendor/three.module.js'
export function encodeStudy(root,name){
 const json={asset:{version:'2.0',generator:'Chang’an cultural education · non-survey reconstruction',extras:{provenance:'Original educational geometry; not a measured scan'}},extensionsUsed:['EXT_mesh_gpu_instancing'],extensionsRequired:['EXT_mesh_gpu_instancing'],scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]}
 const parts=[];let bytes=0
 const accessor=(a,type,componentType,min,max)=>{
   const data=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),pad=(4-data.length%4)%4
   const bv=json.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.length})-1
   parts.push(data);if(pad)parts.push(new Uint8Array(pad));bytes+=data.length+pad
   const count=a.length/({SCALAR:1,VEC3:3,VEC4:4}[type])
   return json.accessors.push({bufferView:bv,componentType,type,count,...(min?{min,max}:{})})-1
 }
 const matMap=new Map(),c=new Color(),m=new Matrix4(),tr=new Vector3(),q=new Quaternion(),s=new Vector3()
 for(const o of root.children){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal
   if(!n)g.computeVertexNormals();g.computeBoundingBox()
   const position=accessor(new Float32Array(p.array),'VEC3',5126,g.boundingBox.min.toArray(),g.boundingBox.max.toArray())
   const normal=accessor(new Float32Array(g.attributes.normal.array),'VEC3',5126)
   const idx=accessor(new Uint32Array(g.index?.array||Array.from({length:p.count},(_,i)=>i)),'SCALAR',5125)
   const groups=new Map()
   for(let i=0;i<o.count;i++){
     o.getColorAt(i,c);const key=c.toArray().map(v=>Math.round(v*10000)/10000).join(',')
     if(!groups.has(key))groups.set(key,{t:[],r:[],s:[]})
     const z=groups.get(key);o.getMatrixAt(i,m);m.decompose(tr,q,s);z.t.push(...tr.toArray());z.r.push(...q.toArray());z.s.push(...s.toArray())
   }
   for(const [key,z] of groups){
     let material=matMap.get(key)
     if(material==null){material=json.materials.push({doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...key.split(',').map(Number),1],metallicFactor:o.material.metalness,roughnessFactor:o.material.roughness}})-1;matMap.set(key,material)}
     const mesh=json.meshes.push({primitives:[{attributes:{POSITION:position,NORMAL:normal},indices:idx,material}]})-1
     const node=json.nodes.push({name,mesh,extensions:{EXT_mesh_gpu_instancing:{attributes:{TRANSLATION:accessor(new Float32Array(z.t),'VEC3',5126),ROTATION:accessor(new Float32Array(z.r),'VEC4',5126),SCALE:accessor(new Float32Array(z.s),'VEC3',5126)}}}})-1
     json.scenes[0].nodes.push(node)
   }
 }
 json.buffers[0].byteLength=bytes
 const utf=new TextEncoder().encode(JSON.stringify(json)),jsonLen=(utf.length+3)&~3
 const out=new Uint8Array(28+jsonLen+bytes),dv=new DataView(out.buffer)
 ;[[0,0x46546c67],[4,2],[8,out.length],[12,jsonLen],[16,0x4e4f534a],[20+jsonLen,bytes],[24+jsonLen,0x004e4942]].forEach(([i,v])=>dv.setUint32(i,v,true))
 out.fill(32,20,20+jsonLen);out.set(utf,20);let at=28+jsonLen
 for(const x of parts){out.set(x,at);at+=x.length}
 return out
}
