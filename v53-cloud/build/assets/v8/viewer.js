import {sampleModel} from './particles.js?v=45';
import * as T from '../vendor/three.module.js'
import {OrbitControls} from '../vendor/OrbitControls.js'
import {build} from './models.js?v=29'
const $=id=>document.getElementById(id)
export function viewer(){
 const mount=$('canvas'),scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.01,250)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.outputEncoding=T.sRGBEncoding
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 mount.append(renderer.domElement)
 const controls=new OrbitControls(cam,renderer.domElement)
 controls.autoRotateSpeed=1.5;controls.enableDamping=true;controls.dampingFactor=.11
 controls.enablePan=true;controls.screenSpacePanning=true;controls.maxPolarAngle=Math.PI-.05
 let mesh,current,sequence=0,local=false,fit=12,spin=false,anim=0,dirty=true,w=0,h=0
 let gestureX=0,gestureY=0;let mouseActive=false,mouseUntil=0;let cloud=null,amount=0,target=0,openingDots=false;
 function clearCloud(){if(cloud){scene.remove(cloud.points);cloud.points.geometry.dispose();cloud.points.material.map?.dispose();cloud.points.material.dispose();cloud=null}amount=target=0;openingDots=false}
 function particles(scatter){if(!mesh)return;if(!cloud){if(!scatter)return;cloud=sampleModel(mesh);if(!cloud)return;scene.add(cloud.points)}openingDots=false;target=scatter?1:0;request()}
 const sun=new T.DirectionalLight(0xffe8cf,2.18),rim=new T.DirectionalLight(0xabddff,1.65)
 sun.position.set(-7,11,6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:40})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00032;sun.shadow.normalBias=.012
 rim.position.set(3,5,-7)
 scene.add(new T.HemisphereLight(0xfff6e8,0xa6b1ca,1.5),sun,rim)
 const floor=new T.Mesh(new T.PlaneGeometry(65,65),new T.ShadowMaterial({opacity:.27}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const isVisible=()=>!document.hidden&&!$('museum').hidden&&mesh
 function render(){
   anim=0
   if(!isVisible())return
   let moving=Math.abs(gestureX)+Math.abs(gestureY)>.0005;
   if(moving){const v=cam.position.clone().sub(controls.target),s=new T.Spherical().setFromVector3(v);s.theta-=gestureX*.32;s.phi=Math.max(.08,Math.min(Math.PI-.08,s.phi-gestureY*.32));cam.position.copy(controls.target).add(v.setFromSpherical(s));gestureX*=.68;gestureY*=.68;dirty=true}else{gestureX=gestureY=0}
   const changed=controls.update()
   if(cloud&&(amount!==target||amount>0)){amount+=(target-amount)*.09;if(Math.abs(target-amount)<.002)amount=target;const p=cloud.points.geometry.attributes.position;const t=performance.now()*.00035;for(let i=0;i<p.array.length;i+=3){const x=cloud.home[i]+(cloud.away[i]-cloud.home[i])*amount,z=cloud.home[i+2]+(cloud.away[i+2]-cloud.home[i+2])*amount;const a=t*amount+Math.sin(i*.013)*amount*.55;p.array[i]=x*Math.cos(a)-z*Math.sin(a);p.array[i+2]=x*Math.sin(a)+z*Math.cos(a);p.array[i+1]=cloud.home[i+1]+(cloud.away[i+1]-cloud.home[i+1])*amount+Math.sin(t*3+i*.01)*amount*.18;}p.needsUpdate=true;mesh.visible=amount<.025;cloud.points.visible=amount>=.025;dirty=true;if(amount===0&&target===0){mesh.visible=true;cloud.points.visible=false}}
   if(changed||dirty){renderer.render(scene,cam);dirty=false}
   if((spin||changed||moving||amount!==target||amount>0)&&!anim)anim=requestAnimationFrame(render)
 }
 function request(){dirty=true;if(!anim&&isVisible())anim=requestAnimationFrame(render)}
 function size(){
   w=mount.clientWidth;h=mount.clientHeight;if(!w||!h)return
   cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h,false)
   if(!mesh)return
   const dims=mesh.userData.bounds.getSize(new T.Vector3()).multiplyScalar(mesh.scale.x)
   const radius=Math.hypot(dims.x,dims.z)
   const vfov=Math.tan(cam.fov*Math.PI/360)
   fit=Math.max((dims.y*.94+radius*.31)*.70/vfov+radius*.25,radius*.56/(cam.aspect*vfov)+dims.z*.2)
   if(current>=23)fit=Math.max(fit,Math.max(dims.y,dims.x)*2.36)
   controls.minDistance=1.46;controls.maxDistance=fit*2.4
   reset()
 }
 function rotate(b){
   spin=b;controls.autoRotate=b;$('spin').setAttribute('aria-pressed',String(b))
   $('spin').textContent=b?'暂停':'环绕';request()
 }
 function reset(x=.49,y=.37,z=1){
   gestureX=gestureY=0;
   controls.target.set(0,-.12,0)
   cam.position.set(x,y,z).normalize().multiplyScalar(fit).add(controls.target)
   controls.update();request()
 }
 function zoom(factor){
   const v=cam.position.clone().sub(controls.target)
   cam.position.copy(controls.target).add(v.multiplyScalar(factor));controls.update();request()
 }
 function dispose(object){
   if(!object)return
   scene.remove(object)
   const geometries=new Set(),materials=new Set(),textures=new Set()
   object.traverse(o=>{
    if(o.isInstancedMesh)o.dispose?.()
    if(o.geometry)geometries.add(o.geometry)
    for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}
   })
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())
 }
 function install(object,id,isLocal){
   clearCloud();dispose(mesh);mesh=object;current=id;local=isLocal
   const box=mesh.userData.bounds,d=box.getSize(new T.Vector3()),s=8/Math.max(d.x,d.y,d.z,.001)
   mesh.scale.setScalar(s);mesh.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-s)
   scene.add(mesh)
   floor.visible=id<23;floor.position.y=-d.y*s*.5-.02
   renderer.shadowMap.needsUpdate=true
   rotate(false);size()
   if([23,27,30,41].includes(id))reset(.05,2.01,1)
   $('load').hidden=true
   const label=document.querySelector('header small[data-model-label]')
   if(label)label.textContent=(isLocal?'本机授权模型':'教学复原（非实测）')+' · 拖动旋转 / 滚轮缩放'
 }
 async function show(id,{allowStudy=true}={}){
   if(current===id){request();return local}
   const requestId=++sequence
   if(allowStudy)install(build(id),id,false)
   try{
     const url='/v8/models/'+id+'.glb',head=await fetch(url,{method:'HEAD'})
     if(!head.ok)return false
     const res=await fetch(url)
     if(!res.ok)return false
     const {parseGLB}=await import('./local-model.js'),obj=await parseGLB(await res.arrayBuffer())
     if(requestId!==sequence){dispose(obj);return false}
     install(obj,id,true);return true
   }catch(e){console.warn('本机模型未加载',e);return false}
 }
 async function showStudy(id){
   const requestId=++sequence
   try{
    const res=await fetch('/v8/study-models/'+id+'.glb?v=29')
    if(!res.ok)throw Error('教学复原文件缺失')
    const {parseGLB}=await import('./local-model.js'),obj=await parseGLB(await res.arrayBuffer())
    if(requestId!==sequence){dispose(obj);return false}
    install(obj,id,false);return true
   }catch(e){console.warn('读取教学 GLB 失败，尝试本地原始几何',e);if(requestId!==sequence)return false;install(build(id),id,false);return true}
 }
 async function importFile(file,id){
   if(!/\.glb$/i.test(file.name))throw Error('请选择 GLB 文件')
   if(file.size>200*1024*1024)throw Error('模型超过 200 MB，请先在 Blender 中减面')
   const requestId=++sequence,{parseGLB}=await import('./local-model.js'),obj=await parseGLB(await file.arrayBuffer())
   if(requestId!==sequence){dispose(obj);return false}
   install(obj,id,true);return true
 }
 new ResizeObserver(size).observe(mount)
 document.addEventListener('visibilitychange',request)
 controls.addEventListener('start',()=>{mouseActive=true;gestureX=gestureY=0;rotate(false)});controls.addEventListener('end',()=>{mouseActive=false;mouseUntil=performance.now()+250})
 controls.addEventListener('change',request)
 $('spin').onclick=()=>rotate(!spin)
 $('front').onclick=()=>{rotate(false);reset(0,.018,1)}
 $('over').onclick=()=>{rotate(false);reset(.05,3,.6)}
 $('reset').onclick=()=>{rotate(false);reset()}
 $('closer').onclick=()=>zoom(.79);$('out').onclick=()=>zoom(1.27)
 function beginGesture(){}
 function gesture(dx,dy,factor){if(!mesh||!isVisible()||mouseActive||performance.now()<mouseUntil)return;beginGesture();gestureX+=dx;gestureY+=dy;if(factor!==1)zoom(factor);request()}

 function pan(dx,dy){
   if(!isVisible()||mouseActive||performance.now()<mouseUntil)return
   beginGesture();gestureX+=dx*1.1;gestureY+=dy*.85
   const height=2*cam.position.distanceTo(controls.target)*Math.tan(cam.fov*Math.PI/360)
   const offset=new T.Vector3(-dx*height*cam.aspect,dy*height,0).applyQuaternion(cam.quaternion)
   const next=controls.target.clone().add(offset).clampLength(0,5.5)
   cam.position.add(next.clone().sub(controls.target));controls.target.copy(next);controls.update();request()
 }
 function dots(){particles(true);openingDots=true;target=0;amount=0;if(cloud){mesh.visible=false;cloud.points.visible=true;dirty=true;request()}}
 return {show,showStudy,importFile,gesture,beginGesture,particles,pan,dots}
}
