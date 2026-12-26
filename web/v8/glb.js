// 将本地展品的实例矩阵写入顶点，得到不依赖扩展的标准 glTF 2.0 二进制文件。
import {Box3,Vector3,Color,Matrix4,Matrix3} from '../vendor/three.module.js'
export function encode(mesh,name){
 let n=0,m=0
 for(const o of mesh.children){
   n+=o.geometry.attributes.position.count*o.count
   m+=(o.geometry.index?.count??o.geometry.attributes.position.count)*o.count
 }
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Uint8Array(n*4),ind=new Uint32Array(m)
 const p=new Vector3(),v=new Vector3(),bounds=new Box3(),mat=new Matrix4(),normal=new Matrix3(),color=new Color()
 let vertex=0,index=0
 for(const o of mesh.children){
   const g=o.geometry,q=g.attributes.position.count
   for(let j=0;j<o.count;j++){
     o.getMatrixAt(j,mat);o.getColorAt(j,color);normal.getNormalMatrix(mat)
     const start=vertex,rgba=[...color.toArray().map(x=>Math.round(Math.min(1,x)*255)),255]
     for(let k=0;k<q;k++){
       p.fromBufferAttribute(g.attributes.position,k).applyMatrix4(mat);bounds.expandByPoint(p)
       p.toArray(pos,vertex*3)
       v.fromBufferAttribute(g.attributes.normal,k).applyMatrix3(normal).normalize()
       if(v.lengthSq()<1e-10)v.set(0,1,0)
       v.toArray(nor,vertex*3);col.set(rgba,vertex*4);vertex++
     }
     for(let k=0;k<(g.index?.count??q);k++)ind[index++]=start+(g.index?g.index.array[k]:k)
   }
 }
 const chunks=[pos,nor,col,ind];let bytes=0
 const bufferViews=chunks.map((a,i)=>{
   const view={buffer:0,byteOffset:bytes,byteLength:a.byteLength,target:i===3?34963:34962}
   bytes+=a.byteLength;return view
 })
 const json={asset:{version:'2.0',generator:'Chang’an · architectural and object studies'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:mesh.children[0].material.metalness,roughnessFactor:mesh.children[0].material.roughness}}],buffers:[{byteLength:bytes}],bufferViews,accessors:[
   {bufferView:0,componentType:5126,type:'VEC3',count:n,min:bounds.min.toArray(),max:bounds.max.toArray()},
   {bufferView:1,componentType:5126,type:'VEC3',count:n},
   {bufferView:2,componentType:5121,type:'VEC4',count:n,normalized:true},
   {bufferView:3,componentType:5125,type:'SCALAR',count:m}
 ]}
 const utf=new TextEncoder().encode(JSON.stringify(json)),size=(utf.length+3)&~3
 const out=new Uint8Array(28+bytes+size),view=new DataView(out.buffer)
 function u32(offset,val){view.setUint32(offset,val,true)}
 u32(0,0x46546c67);u32(4,2);u32(8,out.length);u32(12,size);u32(16,0x4e4f534a)
 out.fill(32,20,20+size);out.set(utf,20)
 u32(20+size,bytes);u32(24+size,0x004e4942)
 chunks.forEach((part,i)=>out.set(new Uint8Array(part.buffer),28+size+bufferViews[i].byteOffset))
 return out
}
export async function download(id,title){
 const {build}=await import('./models.js')
 const bytes=encode(build(id),title)
 const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
 const a=document.createElement('a');a.href=url;a.download=title+'.glb';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
