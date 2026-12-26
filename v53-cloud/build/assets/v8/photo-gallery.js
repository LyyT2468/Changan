/* Photo-only rotating ring: no WebGL, image requests have bounded waits.
   The primary photo renders immediately; additional angles arrive progressively. */
import {fallbackPhotos} from './photo-manifest.js?v=21'
const defaultPhoto='/missing-photo.svg'
export const realPhoto=url=>!!url&&typeof url==='string'&&!url.includes('/v8/previews/')&&!url.includes('/xixi-assets/eras/')&&!url.includes('missing-photo.svg')&&!url.includes('about:blank')
const element=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el}
const urlKey=url=>{try{return new URL(url,location.href).href}catch{return url}}
export function loadPhotoGallery(host,{id,title,primary,live,signal}){
 const root=element('div','mc-ring'),sky=element('div','mc-ring-sky'),track=element('div','mc-ring-track'),status=element('div','mc-ring-message','正在准备实拍照片…'),bar=element('div','mc-ring-bar'),count=element('small','mc-ring-count','')
 root.append(sky,track,status,bar);host.replaceChildren(root)
 let visible=true;let closed=false,photos=[],angle=0,zoom=1,auto=true,drag=null,raf=0,last=0,loaded=0,pending=0
 let shiftX=0,shiftY=0;let gestureAngle=0,gesturePitch=0;let active=0,pitch=0,destination=null,velocity=0;let reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch{};auto=!reduce
 const seen=new Set(),items=[],timers=new Set()
 const setStatus=()=>{count.textContent=photos.length?(active+1)+' / '+photos.length+' 张实拍'+(pending?' · 正在补充':''):'实拍照片';status.hidden=photos.length>0;if(!photos.length)status.textContent=pending?'正在读取实拍图集…':'未找到可读取的原照片。请将原“传智杯图片收集”放回 web 文件夹。';prev.disabled=next.disabled=photos.length<2;play.disabled=photos.length<2;live?.(photos.length,pending)}
 function button(label,fn,aria=label){const b=element('button','mc-ring-button',label);b.type='button';b.setAttribute('aria-label',aria);b.addEventListener('click',fn);return b}
 // Only the explicit Pause/Play button changes auto mode. Manipulating the ring does not.
 const clearMotion=()=>{destination=null;velocity=0;gestureAngle=gesturePitch=0}
 const wrap=(x,n)=>((x%n)+n)%n
 function step(amount){if(photos.length<2)return;const nextAngle=Math.round(destination??angle)+amount;clearMotion();destination=nextAngle;if(reduce){angle=destination;destination=null;paint()}schedule()}
 function changeZoom(value){zoom=Math.max(.72,Math.min(1.48,value));paint();schedule()}
 const prev=button('‹',()=>step(-1),'上一张照片'),next=button('›',()=>step(1),'下一张照片'),play=button(auto?'暂停':'自动旋转',()=>{auto=!auto;play.textContent=auto?'暂停':'自动旋转';destination=null;velocity=0;last=0;schedule()}),plus=button('＋',()=>changeZoom(zoom+.10),'放大'),minus=button('−',()=>changeZoom(zoom-.10),'缩小'),reset=button('复位',()=>{clearMotion();angle=0;pitch=0;zoom=1;last=0;paint();schedule()})
 bar.append(prev,play,next,plus,minus,reset,count)
 if(String(id)==='4'){
  const credit=element('a','mc-ring-button mc-ring-credit','照片来源 ↗');credit.href='/v8/photo-credits.html';credit.target='_blank';credit.rel='noopener noreferrer';credit.setAttribute('aria-label','查看小雁塔补充照片的摄影者与授权');bar.append(credit)
 }
 function paint(){
  const n=photos.length;if(!n)return
  pitch=Math.max(-24,Math.min(24,pitch))
  active=wrap(Math.round(angle),n)
  const W=root.clientWidth||900,H=Math.max(130,(root.clientHeight||400)-60)
  const w=Math.min(W*(W<600?.57:.42),H*1.12,680)*zoom,h=Math.min(H*.85,580)*zoom
  const gap=Math.max(26,Math.min(65,W*.038))*zoom
  // Front arc of a real perspective ring. Radius is derived from the card size,
  // giving neighbouring photos space at every point in the continuous rotation.
  const unit=.57,R=(w+gap)/(2*Math.sin(unit/2)),depthGain=.85
  for(let i=0;i<n;i++){
   const card=items[i],dist=n===1?0:wrap(i-angle+n/2,n)-n/2,theta=dist*unit
   const visible=Math.abs(dist)<1.72 || n===1
   card.dataset.slot=!visible?'hidden':i===active?'center':dist<0?'left':'right'
   card.hidden=!visible
   if(!visible)continue
   const x=shiftX*W+(n===1?0:Math.sin(theta)*R),z=(Math.cos(theta)-1)*R*depthGain
   const yaw=n===1?Math.max(-36,Math.min(36,-angle*24)):theta*180/Math.PI
   const fade=Math.min(1,Math.max(0,(1.72-Math.abs(dist))/.32))
   card.style.width=w+'px';card.style.height=h+'px';card.style.opacity=String((1-Math.min(.23,Math.abs(dist)*.14))*fade)
   card.style.transform='translate(-50%, -50%) translate3d('+x.toFixed(2)+'px, '+(shiftY*H+Math.sin(theta)*pitch*1.4).toFixed(2)+'px, '+z.toFixed(2)+'px) rotateY('+yaw.toFixed(2)+'deg) rotateX('+pitch.toFixed(2)+'deg)'
   card.style.zIndex=String(100-Math.round(Math.abs(dist)*20))
  }
  setStatus()
 }
 function schedule(){if(!visible||document.hidden||closed||!root.isConnected||raf||drag||!(auto&&photos.length>1||destination!==null||Math.abs(velocity)>.01||Math.abs(gestureAngle)+Math.abs(gesturePitch)>.001))return;raf=requestAnimationFrame(tick)}
 function tick(t){
  raf=0;if(closed||!root.isConnected)return
  const dt=last?Math.max(0,Math.min(.06,(t-last)/1000)):0;last=t
  if(!drag){
   if(Math.abs(gestureAngle)+Math.abs(gesturePitch)>.001){angle+=gestureAngle*.35;pitch+=gesturePitch*.35;gestureAngle*=.65;gesturePitch*=.65}
   else if(destination!==null){const d=destination-angle;if(Math.abs(d)<.005){angle=destination;destination=null}else angle+=d*(1-Math.exp(-dt*13))}
   else if(Math.abs(velocity)>.01){angle+=velocity*dt;velocity*=Math.exp(-dt*6);if(Math.abs(velocity)<.08){velocity=0;destination=Math.round(angle)}}
   if(auto&&photos.length>1)angle+=dt*.23
   // Keep a bounded angle without jumping; wrapping by a whole revolution is identical.
   if(photos.length>1&&destination===null&&Math.abs(angle)>photos.length*4)angle=wrap(angle,photos.length)
   paint()
  }
  if(!(auto||destination!==null||Math.abs(velocity)>.01))last=0
  schedule()
 }
 function add(url,displayImmediately=false){
  if(closed||!realPhoto(url))return
  const key=urlKey(url);if(seen.has(key))return;seen.add(key);pending++
  const img=element('img','mc-ring-photo');img.alt=title+' 实拍照片';img.decoding='async';img.draggable=false
  const card=element('div','mc-ring-card');card.append(img)
  let settled=false,committed=false
  const commit=()=>{if(committed||closed)return;committed=true;photos.push(url);items.push(card);track.append(card);paint();setStatus();schedule()}
  const finish=ok=>{if(settled||closed)return;settled=true;clearTimeout(timer);timers.delete(timer);pending=Math.max(0,pending-1);if(ok){loaded++;commit()}else if(committed){const i=items.indexOf(card);if(i>=0){items.splice(i,1);photos.splice(i,1)}card.remove();paint()}setStatus()}
  const timer=setTimeout(()=>finish(false),6500);timers.add(timer)
  img.addEventListener('load',()=>finish(true),{once:true});img.addEventListener('error',()=>finish(false),{once:true})
  if(displayImmediately)commit()
  img.src=url
  if(img.complete&&img.naturalWidth>0)finish(true)
  setStatus()
 }
 // A known good photograph is already visible on the main card; do not wait for the API.
 if(realPhoto(primary))add(primary,true)
 const candidates=fallbackPhotos[id]||[] 
 // Manifest URLs are relative to the module (not the main HTML).
 for(const url of candidates){let resolved;try{resolved=new URL(url,import.meta.url).href}catch{resolved=url}add(resolved)}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500)
 fetch('/api/photo-gallery?id='+id,{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!closed&&Array.isArray(data?.photos))for(const p of data.photos.slice(0,12))add(p)}).catch(()=>{}).finally(()=>{clearTimeout(timer);if(!closed)setStatus()})
 root.tabIndex=0;root.setAttribute('aria-label',title+'立体照片环廊，鼠标拖动旋转，松手自动继续，滚轮缩放，左右方向键旋转')
 root.addEventListener('pointerdown',e=>{if(e.target.closest?.('button,a,.gesture-host'))return;if(e.pointerType==='mouse'&&e.button!==0)return;clearMotion();drag={x:e.clientX,y:e.clientY,angle,pitch,time:performance.now(),lastX:e.clientX};last=0;root.setPointerCapture?.(e.pointerId);root.classList.add('mc-ring-dragging')})
 root.addEventListener('pointermove',e=>{
  if(!drag)return;const span=Math.max(120,Math.min((root.clientWidth||900)*.42,350))*zoom,now=performance.now()
  angle=drag.angle-(e.clientX-drag.x)/span;const tilt=24;pitch=Math.max(-tilt,Math.min(tilt,drag.pitch+(e.clientY-drag.y)*.11))
  if(now>drag.time)velocity=Math.max(-3,Math.min(3,-(e.clientX-drag.lastX)/span/((now-drag.time)/1000)))
  drag.lastX=e.clientX;drag.time=now;paint()
 })
 function release(cancel=false){if(!drag)return;const recent=performance.now()-drag.time<100;drag=null;root.classList.remove('mc-ring-dragging');last=0
  if(auto){
   // During an actual drag the visitor has direct control. On release the
   // continuously spinning ring resumes from the exact current angle.
   clearMotion();schedule();return
  }
  if(cancel||!recent||reduce||photos.length<2)velocity=0
  if(photos.length>1&&!velocity){destination=Math.round(angle);if(reduce){angle=destination;destination=null;paint()}}schedule()
 }
 root.addEventListener('pointerup',()=>release())
 for(const name of ['pointercancel','lostpointercapture'])root.addEventListener(name,()=>release(true))
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}else if(e.key==='+'||e.key==='-'){e.preventDefault();changeZoom(zoom+(e.key==='+'?.1:-.1))}})
 root.addEventListener('wheel',e=>{if(e.target.closest?.('button,a,.gesture-host'))return;e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.001))},{passive:false})
 const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;if(visible)schedule();else if(raf){cancelAnimationFrame(raf);raf=0}}):null;visibility?.observe(root);
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;resize?.observe(root);const barResize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{track.style.bottom=bar.offsetHeight+'px';paint()}):null;barResize?.observe(bar)
 let gesture=null;if(window.Vue)import('../v34/gesture.js?v=45').then(({mountGesture})=>{if(!closed)gesture=mountGesture({beginGesture(){if(closed||drag)return;destination=null;velocity=0},pan(dx,dy){if(closed||drag)return;shiftX=Math.max(-.34,Math.min(.34,shiftX+dx));shiftY=Math.max(-.32,Math.min(.32,shiftY+dy));gestureAngle-=dx*1.5;gesturePitch+=dy*28;paint();schedule()},gesture(dx,dy,factor){if(closed||drag)return;destination=null;velocity=0;gestureAngle-=dx*2.1;gesturePitch+=dy*35;if(factor!==1)changeZoom(zoom/factor);schedule()}},bar)}).catch(console.warn);
 const stop=()=>{gesture?.unmount();closed=true;controller.abort();clearTimeout(timer);for(const t of timers)clearTimeout(t);timers.clear();resize?.disconnect();barResize?.disconnect();visibility?.disconnect();document.removeEventListener?.('visibilitychange',resume);if(raf)cancelAnimationFrame(raf)}
 const resume=()=>{last=0;schedule()};document.addEventListener?.('visibilitychange',resume);signal?.addEventListener('abort',stop,{once:true});setStatus();paint();schedule()
 return {stop}
}
