/* Xixi 3D: one renderer, independent of any chat SDK. Keep the original GLB files. */
(() => {
'use strict';
const base = new URL('./', document.currentScript.src);
let state='idle', gesture='', gestureAt=0, mouthAt=-1000, controller=null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const api={setState(s){state=s;controller?.stateChanged();},gesture(s='greet'){gesture=s;gestureAt=performance.now();controller?.playGesture(s);},mouthPulse(){mouthAt=performance.now();},get info(){return controller?.info||null}};
window.XixiAvatar=api;
async function init(){
 const host=document.getElementById('xx-model'); if(!host||host.dataset.initialized)return;host.dataset.initialized='1';
 const status=msg=>{host.dataset.modelStatus=msg;window.dispatchEvent(new CustomEvent('xixi:model',{detail:msg}));};
 let renderer;
 try{
  const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=2;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,100),pivot=new T.Group(),turn=new T.Group();scene.add(pivot);pivot.add(turn);
  scene.add(new T.AmbientLight(0xffffff,.6));for(const [color,intensity,pos] of [[0xffffff,2,[5,5,5]],[0xffffff,1,[-5,0,-5]],[0xfff0e0,1.2,[0,10,0]]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l);}
  const loader=new GLTFLoader(); const parse=buffer=>new Promise((resolve,reject)=>loader.parse(buffer,base.href,resolve,reject));
  async function unpack(buffer){const bytes=new Uint8Array(buffer);if(bytes[0]!==31||bytes[1]!==139)return buffer;if(!window.DecompressionStream)throw Error('gzip unsupported');return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
  let gltf,last;for(const name of ['model-accurate.glb.gz','model-accurate.glb','model.glb']){try{const res=await fetch(new URL(name,base));if(!res.ok)throw Error('HTTP '+res.status);gltf=await parse(await unpack(await res.arrayBuffer()));break;}catch(e){last=e;}}
  if(!gltf)throw last||Error('missing model');
  const model=gltf.scene;model.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(!m)continue;if(m.map)m.map.anisotropy=renderer.capabilities.getMaxAnisotropy();if('metalness'in m)m.metalness=.1;if('roughness'in m)m.roughness=.8;}});
  const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),scale=3.2/Math.max(size.x,size.y,size.z,.001);model.scale.setScalar(scale);model.position.copy(center.multiplyScalar(-scale));turn.add(model);turn.rotation.y=-Math.PI/2;
  const mixer=new T.AnimationMixer(model),clips=gltf.animations||[];let active=null,activeName='',gestureAction=null;
  const patterns={idle:/idle|stand|breath|待机|呼吸/i,listening:/listen|待机|idle/i,thinking:/think|ponder|思考/i,speaking:/talk|speak|explain|讲解|说话/i,greet:/wave|hello|greet|招手|挥手|欢迎/i,happy:/cheer|happy|celebrat|开心|庆祝/i};
  function switchClip(name){const clip=clips.find(c=>patterns[name]?.test(c.name));if(!clip){if(active&&activeName!=='idle'){active.fadeOut(.2);active=null;activeName='';}if(name!=='idle')switchClip('idle');return;}if(activeName===name&&active?.isRunning())return;active?.fadeOut(.2);active=mixer.clipAction(clip);activeName=name;active.reset().setLoop(T.LoopRepeat,Infinity).fadeIn(.2).play();}
  function playGesture(name){if(motion.matches)return;const clip=clips.find(c=>patterns[name]?.test(c.name));if(!clip)return;gestureAction?.stop();active?.fadeOut(.15);gestureAction=mixer.clipAction(clip);gestureAction.reset().setLoop(T.LoopOnce,1);gestureAction.clampWhenFinished=true;gestureAction.fadeIn(.15).play();}
  mixer.addEventListener('finished',e=>{if(e.action===gestureAction){gestureAction.stop();gestureAction=null;active=null;activeName='';switchClip(state);}});
  const morphs=[];model.traverse(o=>{if(!o.morphTargetDictionary||!o.morphTargetInfluences)return;for(const [name,i] of Object.entries(o.morphTargetDictionary)){const key=name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'').replace(/^(blendshape|blendshapes|arkit|face|expression|facial|shape|key)/,'');const kind=/^(eyeblink(left|right|l|r)?|blink(left|right|l|r)?|eyeclose(left|right|l|r)?|eyeclosed(left|right|l|r)?|vrcblink(left|right|l|r)?|闭眼|眨眼)$/.test(key)?'blink':/^(jawopen|mouthopen|moutha|visemeaa|visemea|vrcvaa|vrca|a|张嘴|开口)$/.test(key)?'mouth':/^(mouthsmile(left|right|l|r)?|smile(left|right|l|r)?|happy|joy|微笑|开心)$/.test(key)?'smile':null;if(kind)morphs.push({o,i,kind});}});
  const info={clips:clips.map(c=>c.name),morphs:[...new Set(morphs.map(m=>m.kind))]};controller={info,stateChanged(){if(!gestureAction)switchClip(state);},playGesture};switchClip(state);
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.append(canvas);host.classList.add('xx-model-ready');status('3D 原模型已加载 · '+(info.morphs.length?'表情通道 '+info.morphs.length+' 类':'肢体动作模式（模型无已识别表情通道）'));
  let yaw=-Math.PI/2,drag=null;canvas.addEventListener('pointerdown',e=>{if(!host.closest('#xx-dialog[open]'))return;drag={x:e.clientX,yaw};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag)yaw=drag.yaw+(e.clientX-drag.x)*.012;});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
  function resize(){const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,Math.max(5,5/camera.aspect));camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(host);resize();
  let lastRender=0;let prev=performance.now(),nextBlink=prev+3200,blinkAt=-1000;function frame(now){requestAnimationFrame(frame);if(now-lastRender<(host.closest('#xx-dialog[open]')?33:66))return;lastRender=now;const dt=Math.min((now-prev)/1000,.05);prev=now;if(document.hidden||!host.getBoundingClientRect().width)return;const t=now/1000;const reduced=motion.matches;if(!reduced)mixer.update(dt);const age=(now-gestureAt)/1000,g=gesture&&age<1.5&&!reduced?Math.sin(Math.PI*age/1.5):0;let y=0,rx=0,rz=0,ry=yaw;if(!reduced){y=Math.sin(t*2)*.045; if(state==='thinking'){rz=.09*Math.sin(t*2.4);rx=.07;}if(state==='listening')rx=-.055;if(state==='speaking'){y+=.045*Math.sin(t*7);rx=.045*Math.sin(t*6);rz=.025*Math.sin(t*4);}if(g){y+=.17*g;rz+=.13*Math.sin(age*11)*g;ry+=.19*g;}}pivot.position.y=T.MathUtils.lerp(pivot.position.y,y,.15);pivot.rotation.x=T.MathUtils.lerp(pivot.rotation.x,rx,.15);pivot.rotation.z=T.MathUtils.lerp(pivot.rotation.z,rz,.15);turn.rotation.y=T.MathUtils.lerp(turn.rotation.y,ry,.15);
   if(now>nextBlink){blinkAt=now;nextBlink=now+2800+Math.random()*2400;}for(const m of morphs){let v=0;if(!reduced){if(m.kind==='blink'&&now-blinkAt<180)v=Math.sin(Math.PI*(now-blinkAt)/180);if(m.kind==='mouth'&&state==='speaking')v=.12+.35*Math.abs(Math.sin(t*10))+.22*Math.max(0,1-(now-mouthAt)/170);if(m.kind==='smile')v=gesture==='happy'&&g? .7*g:state==='speaking'?.23:state==='idle'?.10:0;}m.o.morphTargetInfluences[m.i]=T.MathUtils.lerp(m.o.morphTargetInfluences[m.i],v,.38);}renderer.render(scene,camera);}
  requestAnimationFrame(frame);
 }catch(e){console.warn('西西3D加载失败，保留静态入口',e);renderer?.dispose();status('静态导览 · 3D 暂未加载');}
}
window.addEventListener('xixi:ready',init,{once:true});if(document.getElementById('xx-model'))init();
})();
