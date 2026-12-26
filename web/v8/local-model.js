// Static, uncompressed GLB 2.0 geometry and embedded PNG/JPEG textures.
import * as T from '../vendor/three.module.js'
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
export async function parseGLB(buffer){
 const dv=new DataView(buffer)
 if(buffer.byteLength<24||dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('需要 GLB 2.0 格式')
 let json,bin
 for(let at=12;at+8<=buffer.byteLength;){
  const n=dv.getUint32(at,true),type=dv.getUint32(at+4,true),start=at+8
  if(start+n>buffer.byteLength)throw Error('模型文件不完整')
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(buffer.slice(start,start+n)))
  if(type===0x004e4942)bin=buffer.slice(start,start+n)
  at=start+n
 }
 if(!json||!bin)throw Error('GLB 缺少几何数据')
 if(json.extensionsRequired?.some(e=>!['KHR_materials_unlit','EXT_mesh_gpu_instancing'].includes(e)))throw Error('请将模型导出为未压缩 GLB（禁用 Draco、Meshopt 和 KTX2）')
 const view=i=>{const v=json.bufferViews[i];if(v.buffer!==0)throw Error('请嵌入模型全部资源');return v}
 function accessor(i){
  const a=json.accessors[i],v=view(a.bufferView),C=types[a.componentType],w=widths[a.type]
  if(!C||!w||a.sparse)throw Error('不支持该几何数据格式')
  const b=C.BYTES_PER_ELEMENT,base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||b*w
  if(base+(a.count-1)*stride+b*w>bin.byteLength)throw Error('几何数据不完整')
  let out
  if(stride===b*w && base%b===0){out=new C(bin,base,a.count*w).slice()}
  else{out=new C(a.count*w);for(let j=0;j<a.count;j++)out.set(new C(bin.slice(base+j*stride,base+j*stride+b*w)),j*w)}
  return new T.BufferAttribute(out,w,!!a.normalized)
 }
 const textureCache=new Map()
 async function texture(i){
  if(textureCache.has(i))return textureCache.get(i)
  const t=json.textures[i],img=json.images[t.source]
  if(img.bufferView==null)throw Error('请导出嵌入 PNG/JPEG 贴图的 GLB')
  const v=view(img.bufferView),blob=new Blob([bin.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)],{type:img.mimeType})
  const url=URL.createObjectURL(blob)
  try{
   const tex=await new Promise((resolve,reject)=>new T.TextureLoader().load(url,resolve,undefined,reject))
   tex.flipY=false;tex.encoding=T.sRGBEncoding;tex.needsUpdate=true
   const s=json.samplers?.[t.sampler]
   if(s){const wraps={33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping,10497:T.RepeatWrapping};tex.wrapS=wraps[s.wrapS]||T.RepeatWrapping;tex.wrapT=wraps[s.wrapT]||T.RepeatWrapping}
   textureCache.set(i,tex);return tex
  }finally{URL.revokeObjectURL(url)}
 }
 const materials=await Promise.all((json.materials||[]).map(async m=>{
  const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],basic=!!m.extensions?.KHR_materials_unlit
  const opts={color:new T.Color(c[0],c[1],c[2]),opacity:c[3],transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide}
  if(m.alphaMode==='MASK')opts.alphaTest=m.alphaCutoff??.5
  if(p.baseColorTexture)opts.map=await texture(p.baseColorTexture.index)
  return basic?new T.MeshBasicMaterial(opts):new T.MeshStandardMaterial({...opts,metalness:p.metallicFactor??.1,roughness:p.roughnessFactor??.8})
 }))
 const meshData=(json.meshes||[]).map(m=>m.primitives.filter(p=>p.mode==null||p.mode===4).map(p=>{
  const g=new T.BufferGeometry(),names={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'}
  for(const [name,idx] of Object.entries(p.attributes))if(names[name])g.setAttribute(names[name],accessor(idx))
  if(p.indices!=null)g.setIndex(accessor(p.indices))
  if(!g.attributes.normal)g.computeVertexNormals()
  const material=(materials[p.material]||new T.MeshStandardMaterial({color:0xe6d6bd,roughness:.85})).clone()
  if(g.attributes.color)material.vertexColors=true
  return {g,material}
 }))
 const nodes=(json.nodes||[]).map(n=>{
  const group=new T.Group()
  const inst=n.extensions?.EXT_mesh_gpu_instancing?.attributes
  for(const {g,material} of meshData[n.mesh]||[]){
   let m
   if(inst){
    const t=inst.TRANSLATION==null?null:accessor(inst.TRANSLATION),r=inst.ROTATION==null?null:accessor(inst.ROTATION),s=inst.SCALE==null?null:accessor(inst.SCALE)
    const count=(t||r||s)?.count||0
    const matrix=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3()
    m=new T.InstancedMesh(g,material,count)
    for(let i=0;i<count;i++){if(t)v.fromBufferAttribute(t,i);else v.set(0,0,0);if(r)q.fromArray(r.array,i*4);else q.identity();if(s)scale.fromBufferAttribute(s,i);else scale.set(1,1,1);matrix.compose(v,q,scale);m.setMatrixAt(i,matrix)}
    m.instanceMatrix.needsUpdate=true;m.frustumCulled=false
    // Three r128 Box3.setFromObject does not include instance transforms.
    g.computeBoundingBox();m.userData.instanceBounds=new T.Box3()
    for(let i=0;i<count;i++){m.getMatrixAt(i,matrix);m.userData.instanceBounds.union(g.boundingBox.clone().applyMatrix4(matrix))}
   }else m=new T.Mesh(g,material)
   m.castShadow=true;m.receiveShadow=true;group.add(m)
  }
  if(n.matrix){group.matrix.fromArray(n.matrix);group.matrix.decompose(group.position,group.quaternion,group.scale)}
  else{if(n.translation)group.position.fromArray(n.translation);if(n.rotation)group.quaternion.fromArray(n.rotation);if(n.scale)group.scale.fromArray(n.scale)}
  return group
 })
 ;(json.nodes||[]).forEach((n,i)=>(n.children||[]).forEach(j=>nodes[i].add(nodes[j])))
 const root=new T.Group()
 for(const i of json.scenes?.[json.scene||0]?.nodes||[])root.add(nodes[i])
 root.updateMatrixWorld(true)
 const bounds=new T.Box3()
 root.traverse(o=>{if(o.userData.instanceBounds)bounds.union(o.userData.instanceBounds.clone().applyMatrix4(o.matrixWorld));else if(o.geometry){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}})
 if(bounds.isEmpty())throw Error('文件中没有可显示的三角网格')
 root.userData.bounds=bounds;return root
}
