import {controller} from './landmarks.js?v=45';
import {loadEngine} from './landmark-engine.js?v=45';
const {createApp,ref,onUnmounted,nextTick}=window.Vue;
// Camera ownership is shared across same-origin exhibit frames.
const owner=(()=>{try{return window.top.document?window.top:window}catch{return window}})();
export function mountGesture(viewer,parent=document.body,options={}){
 const host=document.createElement('aside');host.className='gesture-host';parent.append(host);
 const app=createApp({setup(){
 const active=ref(false),busy=ref(false),ready=ref(false),status=ref(''),video=ref(null),devices=ref([]),device=ref(''),details=ref(false);
 let stream,timer,generation=0,ended=false,engine,lastTime=-1; const control=controller(viewer);
 const canvas=document.createElement('canvas');canvas.width=160;canvas.height=120;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 function stop(){generation++;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;if(video.value)video.value.srcObject=null;active.value=busy.value=ready.value=false;control.reset();lastTime=-1;if(owner.__changanCameraStop===stop)delete owner.__changanCameraStop;options.onReset?.();status.value=''}
 function frame(){const v=video.value;if(!v||v.readyState<2||!v.videoWidth)return null;ctx.drawImage(v,0,0,160,120);return ctx.getImageData(0,0,160,120).data}
 async function start(){if(busy.value||ended)return;owner.__changanCameraStop?.();owner.__changanCameraStop=stop;const id=++generation;busy.value=true;details.value=false;status.value='正在连接…';try{
 if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('请用本机 127.0.0.1 或 HTTPS 打开');
 devices.value=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');const s=await navigator.mediaDevices.getUserMedia({video:device.value?{deviceId:{exact:device.value},width:{ideal:640},height:{ideal:480}}:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});if(id!==generation){s.getTracks().forEach(t=>t.stop());return}stream=s;active.value=true;await nextTick();if(id!==generation)return;
 const v=video.value;v.srcObject=s;await v.play();if(id!==generation)return;
 devices.value=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');device.value=s.getVideoTracks()[0]?.getSettings().deviceId||'';
 const deadline=performance.now()+5000;while(!frame()&&performance.now()<deadline&&id===generation)await new Promise(r=>setTimeout(r,100));if(id!==generation)return;if(!frame())throw Error('未收到视频帧，请更换摄像头或关闭其他视频软件');
 s.getVideoTracks()[0].addEventListener('ended',()=>{if(id===generation){stop();status.value='摄像头连接已断开'}});status.value='加载手部AI模型…';engine=await loadEngine();if(id!==generation)return;ready.value=true;status.value='等待手势';timer=setInterval(tick,50);
 }catch(e){if(id===generation){stop();status.value=({NotAllowedError:'请允许网站摄像头权限',NotFoundError:'未找到摄像头',NotReadableError:'摄像头被占用或不可用',OverconstrainedError:'所选设备不可用'})[e.name]||e.message;details.value=true}}finally{if(id===generation)busy.value=false}}
 async function changeDevice(e){const selected=e.target.value;stop();device.value=selected;await start()}
 function tick(){if(document.hidden)return;const v=video.value;if(!v||v.readyState<2||v.currentTime===lastTime)return;lastTime=v.currentTime;try{const result=engine.detectForVideo(v,performance.now());const points=result.landmarks?.[0],aspect=v.videoWidth/v.videoHeight;const custom=options.onFrame?.(points,aspect);if(custom!=null){control.reset();status.value=custom}else status.value=control.update(points,aspect)}catch(e){control.reset();status.value='识别中断，请重新开启';clearInterval(timer)}}

 const hide=()=>{if(document.hidden)stop()};window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',hide);onUnmounted(()=>{ended=true;stop();window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',hide)});
 if(options.autoStart)nextTick(()=>start());
 return{location:window.location,active,busy,ready,status,video,devices,device,details,start,stop,changeDevice,standalone:window.self!==window.top,openStandalone:()=>{stop();window.open(location.href,'_blank','noopener')},hasParticles:!!viewer.particles,scatter:()=>viewer.particles?.(true),gather:()=>viewer.particles?.(false)}
 },template:`<button type="button" class="gesture-toggle" :aria-pressed="active" :disabled="busy" @click="active?stop():start()" :title="hasParticles ? '捏住平移，双指缩放，单指旋转，张手散开，握拳聚拢' : '捏住平移，双指缩放，单指旋转，张手放大，握拳缩小'">{{busy?'连接中…':active?'关闭手势':'手势控制'}}</button><video ref="video" autoplay muted playsinline class="gesture-video" :class="{'is-active':active}" aria-hidden="true"></video><small v-if="status" role="status" class="gesture-status" :title="status">{{status}}</small><div v-if="details && !active" class="gesture-settings"><label v-if="devices.length">摄像头 <select :value="device" @change="changeDevice"><option v-for="(d,i) in devices" :value="d.deviceId">{{d.label||'摄像头 '+(i+1)}}</option></select></label><a v-if="standalone" :href="location.href" @click.prevent="openStandalone">独立窗口</a></div>`});app.mount(host);return{unmount(){app.unmount();host.remove()}}}
