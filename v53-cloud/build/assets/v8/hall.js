import {viewer} from './viewer.js?v=45'
import {classify} from '../v34/landmarks.js?v=45'
import {mountGesture} from '../v34/gesture.js?v=49'
const $=id=>document.getElementById(id),dust=$('dust'),ctx=dust.getContext('2d')
const stars=Array.from({length:670},()=>[Math.random(),Math.random(),Math.random()*1.65])
function sky(t){
 if(dust.width!==innerWidth||dust.height!==innerHeight){dust.width=innerWidth;dust.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='#ffe29d'
 for(const [x,y,r] of stars){ctx.globalAlpha=.38+.32*Math.sin(x*200+t*.0015);ctx.fillRect(x*innerWidth,((y+1-t*.000009*r%1)%1)*innerHeight,r,r)}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(sky)
}
sky(0)
$('back').onclick=e=>{if(document.referrer.startsWith(location.origin+'/')){e.preventDefault();history.back()}}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='请按 F11'}}
document.onfullscreenchange=()=>$('full').textContent=document.fullscreenElement?'退出全屏':'全屏'
const all=Array.from({length:33},(_,i)=>i<12?i+1:i+11)
const records=await fetch('./knowledge.json').then(r=>r.json())
let v,mode='opening',pool=all,id=3,timer,scatter=false,sequence=0,ready=false
try{v=viewer();await v.showStudy(3);v.dots();$('spin').click();ready=true}
catch(e){$('load').hidden=false;$('load').textContent='三维展厅需要 WebGL，请启用浏览器硬件加速';throw e}
function pause(){clearTimeout(timer);timer=null;$('play').textContent='继续轮播'}
function play(){pause();$('play').textContent='暂停轮播';timer=setTimeout(()=>step(1,true),7000)}
function filter(type){
 pool=all.filter(n=>!type||(type===1?n<=12:n>12))
 document.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.type===type))
 $('list').replaceChildren(...pool.map(n=>{
 const b=document.createElement('button');b.innerHTML='<small>'+String(all.indexOf(n)+1).padStart(2,'0')+'</small>';b.append(records[n-1].title);b.onclick=()=>show(n,true);return b
 }))
}
document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>filter(+b.dataset.type))
function directory(){
 if(mode==='burst'||!$('directory').hidden)return
 pause();filter(0);$('directory').hidden=false;$('directory').scrollTop=0;$('tools').hidden=true;$('enter').hidden=true
}
function close(){
 $('directory').hidden=true
 if(mode==="opening"){pool=all;show(3,true)}
 else{$('tools').hidden=false;pool=all}
}
function burst(){
 if(mode!=='opening'||!ready||!$('directory').hidden)return
 mode='burst';$('intro').hidden=$('enter').hidden=true;v.particles(true)
 setTimeout(()=>{mode='opening';directory()},860)
}
async function show(n,auto){
 const seq=++sequence;pause();mode='view';id=n;scatter=false
 $('directory').hidden=$('intro').hidden=$('enter').hidden=$('moon').hidden=true
 $('tools').hidden=$('label').hidden=false;$('effect').textContent='粒子散开'
 $('number').textContent=(n<13?'建筑与景区':'馆藏文物')+' · '+String(all.indexOf(n)+1).padStart(2,'0')+' / 33'
 $('name').textContent=records[n-1].title
 $('studyLink').href='/v50/index.html?item='+encodeURIComponent(records[n-1].title)
 $('load').hidden=false;$('load').textContent='载入中…'
 try{await v.showStudy(n);if(seq!==sequence||!$('directory').hidden)return
 if(auto){if($('spin').getAttribute('aria-pressed')!=='true')$('spin').click();play()}}
 catch{$('load').textContent='展品读取失败，请切换下一件'}
}
function step(delta,auto=false){show(pool[(pool.indexOf(id)+delta+pool.length)%pool.length],auto)}
function effect(on){
 if(!$('directory').hidden)return
 if(mode==='opening'){if(on)burst();return}
 if(mode!=='view'||scatter===on)return
 pause();scatter=on;v.particles(on);$('effect').textContent=on?'粒子聚拢':'粒子散开'
}
$('enter').onclick=burst;$('catalog').onclick=directory;$('close').onclick=close
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('play').onclick=()=>timer?pause():play()
$('effect').onclick=()=>effect(!scatter)
for(const action of ['pointerdown','wheel'])$('canvas').addEventListener(action,pause)
for(const b of ['spin','reset'])$(b).addEventListener('click',e=>{if(e.isTrusted)pause()})
document.onkeydown=e=>{if(!$('directory').hidden){if(e.key==='Escape')close();return}if(mode==='view'&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1)}
const music=$('hallMusic'),musicButton=$('musicToggle');
music.volume=.16;
let musicWanted=true;
function musicState(){musicButton.textContent=music.paused?'播放音乐':'暂停音乐';musicButton.setAttribute('aria-pressed',String(!music.paused))}
async function startMusic(){if(!musicWanted)return;try{await music.play()}catch{}musicState()}
musicButton.onclick=()=>{musicWanted=music.paused;if(musicWanted)startMusic();else music.pause();musicState()};
music.addEventListener('play',musicState);music.addEventListener('pause',musicState);
for(const event of ['pointerdown','keydown'])document.addEventListener(event,e=>{if(e.target!==musicButton&&musicWanted&&music.paused)startMusic()});
window.addEventListener('pagehide',()=>music.pause());startMusic();
let cursor=null,target=null,started=0,armed=false,locked=false,near=0,until=0;
function clearAir(){target?.classList.remove('air-target');target=null;cursor=null;started=0;armed=false;locked=false;near=0;until=0;$('airCursor').hidden=true}
function airFrame(p,aspect){
 const directoryOpen=!$('directory').hidden,now=performance.now();
 if(!p||p.length!==21){clearAir();return directoryOpen?'等待双指':null}
 const pose=classify(p,aspect),d=(i,j)=>Math.hypot((p[i].x-p[j].x)*aspect,p[i].y-p[j].y);
 const size=Math.max(d(0,9),d(5,17)*.85,.001);
 const pinch=Math.max(d(4,8),d(4,12),d(8,12))/size;
 if(locked){if(now<until||pinch<.48)return '已确认 · 请松开';clearAir();return '已松开'}
 if(armed&&target&&pinch<.36){
  if(++near>=3){const selected=target;locked=true;until=now+650;armed=false;target.classList.remove('air-target');target=null;$('airCursor').hidden=true;selected.click();return '已确认 · 请松开'}
  return '捏合确认中';
 }
 near=0;
 if(pose!=='two'||pinch<.42){
  if(armed&&target&&now-started<1800)return '三指捏合确认';
  clearAir();return directoryOpen?'等待双指':null;
 }
 const clamp=x=>Math.max(0,Math.min(1,x));
 const point={x:clamp((1-(p[8].x+p[12].x)/2-.12)/.76)*innerWidth,y:clamp(((p[8].y+p[12].y)/2-.12)/.76)*innerHeight};
 cursor=cursor?{x:cursor.x+(point.x-cursor.x)*.42,y:cursor.y+(point.y-cursor.y)*.42}:point;
 const hit=document.elementFromPoint(cursor.x,cursor.y)?.closest('#directory button,header button,header a,footer button,footer a,#studyLink');
 const valid=hit&&!hit.disabled&&hit.getClientRects().length?hit:null;
 if(valid!==target){target?.classList.remove('air-target');target=valid;started=now;armed=false;target?.classList.add('air-target')}
 const dot=$('airCursor');dot.hidden=false;dot.style.left=cursor.x+'px';dot.style.top=cursor.y+'px';
 if(target&&now-started>=250)armed=true;
 if(armed)started=now;
 return armed?'三指捏合确认':target?'正在选择':'双指选择';
}
mountGesture({particles:effect,...Object.fromEntries(['gesture','beginGesture','pan'].map(k=>[k,(...args)=>{if(mode==='view'&&$('directory').hidden){pause();v[k](...args)}}]))},$('hands'),{autoStart:true,onFrame:airFrame,onReset:clearAir})
