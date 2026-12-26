/* Cloud-tour features are integrated into the existing main-site pages. */
import {tickets,panos,relics} from './catalog.js'
import {modelSource,referenceSource} from './model-sources.js?v=29'
import {loadPhotoGallery,realPhoto} from './photo-gallery.js?v=45'
const $=id=>document.getElementById(id)
const d=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
const action=(label,fn,primary=false)=>{const b=d('button',label,'mc-btn'+(primary?' mc-primary':''));b.type='button';b.dataset.mcAction='1';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(e)});return b}
const link=(label,url,primary=false)=>{const a=d('a',label,'mc-btn'+(primary?' mc-primary':''));a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.mcAction='1';a.onclick=e=>e.stopPropagation();return a}
const placesByKey={terracotta:1,citywall:2,wildgoose:3,smallWildgoose:4,museum:5,tangparadise:6,grandTangEverbrightCity:7,muslimquarter:8,bellTower:9,drumTower:10,huaqingPalace:11,damingPalace:12}
const gallerySpots=[[3,'大雁塔'],[6,'大唐芙蓉园'],[4,'小雁塔'],[2,'西安城墙'],[9,'西安钟楼'],[12,'大明宫 · 丹凤门']]
const modelIds=new Set([1,2,3,4,5,6,7,8,9,10,11,12,...relics])
const ticket=id=>tickets.find(t=>t.id===id)
const panorama=id=>panos.find(p=>p.id===id)
const blank='/missing-photo.svg'
function photoFromCard(id){
 const galleries=document.querySelector('[data-gallery-id="'+id+'"]')
 const c=document.querySelector('[data-model-id="'+id+'"]')||document.querySelector('[data-place-detail="'+Object.keys(placesByKey).find(k=>placesByKey[k]===id)+'"]')
 const galleryImg=galleries?.querySelector('img'),cardImg=c?.querySelector('img')
 return [galleryImg?.currentSrc,galleryImg?.src,cardImg?.currentSrc,cardImg?.src,window.photoFor?.(id)].find(realPhoto)||blank
}
const storageRead=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function storageWrite(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{notice('浏览器本地存储不可用');return false}}
let toastTimer
function notice(message){
 let t=$('mc-toast')
 if(!t){t=d('div','','mc-toast');t.id='mc-toast';t.setAttribute('role','status');document.body.append(t)}
 t.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.textContent='',2500)
}
function collect(title){
 if(storageWrite('v8collect',[...new Set([...storageRead('v8collect'),title])])){notice('已贴入旅行手账');renderJournal();window.dispatchEvent?.(new Event('changan:collection'));return true}return false
}
// One stage serves the same selected object in all modes.
function stage(host,id,title,photoDefault){
 host._mcStop?.();host.replaceChildren();host.hidden=false
 const root=d('div','','mc-stage'),head=d('div','','mc-stage-head'),label=d('strong',title),toolbar=d('div','','mc-controls'),view=d('div','','mc-viewport')
 const status=d('p','','mc-view-status'),extras=d('div','','mc-controls'),source=modelSource(id),reference=referenceSource(id),pano=panorama(id)
 let seq=0,photoController,modelFrame,requestController,onlineTimer
 const abort=()=>{clearTimeout(onlineTimer);photoController?.abort();requestController?.abort();if(modelFrame){modelFrame.src='about:blank';modelFrame=null}}
 host._mcStop=()=>{seq++;abort()}
 const ring=gallerySpots.some(([spotId])=>spotId===id)
 const photo=action(ring?'星空照片环廊':'查看实物照片',()=>select('photo'))
 const model=action('三维模型',()=>select('model'))
 const local=action('导入实测 GLB',()=>select('local'))
 const study=action('离线教学复原',()=>select('study'))
 const close=action('关闭查看器',()=>{host._mcStop();host.replaceChildren();host.hidden=true;host.dataset.open='0'})
 toolbar.append(photo,model)
 if(source)toolbar.append(link(source.archive?'实测档案原站 ↗':'进入模型原网站 ↗',source.url))
 if(reference)toolbar.append(link(reference.label,reference.url))
 if(pano)toolbar.append(link('在线实景 ↗',pano.url))
 toolbar.append(close)
 head.append(label,toolbar);root.append(head,view,status,extras);host.append(root)
 function mark(mode){photo.setAttribute('aria-pressed',String(mode==='photo'));model.setAttribute('aria-pressed',String(mode!=='photo'))}
 function realReference(){
  const fig=d('figure','','mc-model-reference'),img=d('img');img.dataset.eraProbe='1';img.alt=title+' 实拍参考';const desc=d('figcaption','实物参考照片')
  const absent=()=>{fig.replaceChildren(d('p','暂无可读取的实物照片','mc-reference-empty'),desc)}
  fig.append(img,desc);const url=photoFromCard(id)
  img.onerror=absent;if(realPhoto(url))img.src=url;else absent()
  return fig
 }
 function split(name,message,control){
  view.className='mc-viewport mc-model-viewport'
  const panel=d('div','','mc-model-panel'),copy=d('div','','mc-model-copy')
  copy.append(d('h3',name),d('p',message))
  if(control)copy.append(control)
  panel.append(realReference(),copy);view.replaceChildren(panel);return {panel,copy}
 }
 function modelPane(mode,url,heading,help){
  // Leave the real photograph visible even if WebGL or a third-party iframe fails.
  const {copy}=split(heading,help)
  // Always expose the offline option above the embedded viewer.
  if(mode==='online'||mode==='study'){
   const actions=d('div','','mc-controls mc-view-switch')
   const localSwitch=action('站内离线三维',()=>select('study'),mode==='study')
   localSwitch.setAttribute('aria-pressed',String(mode==='study'));actions.append(localSwitch)
   if(source?.embed){const onlineSwitch=action('在线三维预览',()=>select('online'),mode==='online');onlineSwitch.setAttribute('aria-pressed',String(mode==='online'));actions.append(onlineSwitch)}
   if(source)actions.append(link(source.archive?'实测档案来源 ↗':'模型来源 ↗',source.url))
   copy.append(actions)
  }
  modelFrame=d('iframe');modelFrame.title=title+' · '+heading;modelFrame.allow=mode==='study'||mode==='local'?"fullscreen; autoplay; camera 'self'":'fullscreen; autoplay';modelFrame.allowFullscreen=true;modelFrame.referrerPolicy='strict-origin-when-cross-origin'
  modelFrame.src=url;modelFrame.className='mc-model-frame';copy.append(modelFrame)
  if(mode==='online'){
   copy.append(d('small','第三方模型保留来源与署名，点击预览即可旋转、缩放。若网络加载失败，点上方「站内离线三维」，无需跳转。','mc-model-hint'))
   const frame=modelFrame
   let loaded=false
   frame.addEventListener('load',()=>{loaded=true})
   onlineTimer=setTimeout(()=>{if(frame===modelFrame){
    if(!loaded){select('study');status.textContent='在线模型连接超时，已自动切换内置教学复原；也可重新尝试在线预览。'}
    else status.textContent='若在线预览仍未显示，可使用上方「站内离线三维」，无需跳转或下载。'
   }},12000)
  }else if(mode==='study'||mode==='online'){
   copy.append(d('small','拖动旋转 · 滚轮缩放 · 环绕 / 暂停 · 正面 / 俯瞰。离线教学模型不代表真实测绘。','mc-model-hint'))
  }
 }
 function resources(){
  extras.append(study,local)
  const dl=d('a','下载教学 GLB（非实测）','mc-btn');dl.href='/v8/study-models/'+id+'.glb';dl.download=title+'-教学复原.glb';extras.append(dl)
  if(source){
   if(source.embed)extras.append(action('在线三维档案',()=>select('online'),true))
   extras.append(link(source.archive?'实测档案原站 ↗':'原站查看 ↗',source.url))
   if(source.embedPage)extras.append(link('在线预览来源 ↗',source.embedPage))
   if(source.previousPage)extras.append(link('旧在线参考模型 ↗',source.previousPage))
  }
  if(reference?.extra)extras.append(link(reference.extra.label,reference.extra.url))
 }
 function offline(){
   const detailed=id===9||id===12
   if(detailed){modelPane('study','/v8/rotate.html?id='+id+'&mode=study&v=45','站内精细三维复原',id===9?'参照钟楼两层楼阁、三重檐、十字券洞及绿琉璃瓦等形制制作。独立几何模型，非摄影测量。':'参照丹凤门保护展示建筑的门台、双重屋檐及两翼建筑制作。独立几何模型，非摄影测量或唐代原貌。');status.textContent='站内精细复原 · 无需加载外部在线模型 · 实拍照片及原站资料保留。';return}
   modelPane('study','/v8/rotate.html?id='+id+'&mode=study&v=45',[7,8,11].includes(id)?'本地三维场景示意':'本地三维教学复原',[7,8,11].includes(id)?'以街区/宫苑主题设计的原创场景示意，可旋转、缩放；不是实际街区或真实建筑测绘。':'内置可旋转、缩放的 GLB 模型。参照形制制作；非原件测绘，不代表准确尺寸或纹样。')
   status.textContent='本地教学复原 · 无需联网或另行导入。实测模型获得授权后可替换。'
 }
 async function select(mode){
  const stamp=++seq;abort();mark(mode);extras.replaceChildren()
  if(mode==='photo'){
   view.className='mc-viewport'
   if(ring){
    photoController=new AbortController()
    loadPhotoGallery(view,{id,title,primary:photoFromCard(id),signal:photoController.signal,live:(n,waiting)=>{if(stamp===seq)status.textContent=n?'实拍 '+n+' 张 · 拖动立体旋转 · 松手自动续转 / 滚轮缩放'+(waiting?' · 正在补充照片':''):'正在检查原图集；无可读取照片时会提示补齐。'}})
   }else{view.className='mc-viewport mc-single-reference';view.replaceChildren(realReference());status.textContent='馆藏实物参考照片。'}
   return
  }
  if(mode==='model'){
    split('实测三维模型','正在检查本机 GLB 文件。实物照片会保留，不再等待黑屏。')
    resources();status.textContent='实物参考照片 · 正在检查本机模型'
    requestController=new AbortController();const check=requestController,timer=setTimeout(()=>check.abort(),4000)
    let found=false;try{found=(await fetch('/v8/models/'+id+'.glb',{method:'HEAD',signal:check.signal})).ok}catch{}finally{clearTimeout(timer)}
    if(stamp!==seq)return
    if(found){modelPane('local','/v8/rotate.html?id='+id+'&mode=real&v=45','本机三维模型','已找到本机 GLB · 可拖动、缩放。');status.textContent='本机模型 · 请确认文件来源、授权及测绘性质。';return}
    if(source?.embed){
     modelPane('online',source.embed,'在线三维预览',source.embedCredit||source.credit)
     status.textContent='在线三维作品由来源平台提供；亦可立即切换内置本地教学复原。'
     return
    }
    offline();return
  }
  if(mode==='online'&&source?.embed){
   modelPane('online',source.embed,'在线三维预览',source.embedCredit||source.credit)
   status.textContent='在线档案由来源网站控制；实景照片和本地模型仍可用。';resources();return
  }
  if(mode==='study'||mode==='online'){
   offline();resources();return
  }
  modelPane('local','/v8/rotate.html?id='+id+'&mode=real&v=45','导入授权 GLB','如你另有授权的实测 GLB，可在下方导入。没有文件时请切换内置教学复原。')
  status.textContent='导入授权文件后可旋转、缩放。';resources()
 }
 host.dataset.open='1';select(photoDefault?'photo':'model')
 return {close,select}
}
let galleryReady=false,selectedGallery=3
function setupGallery(){
 const root=$('mc-gallery'),host=$('mc-gallery-stage');if(!root||!host)return
 const open=(id,name)=>{
  selectedGallery=id
  root.querySelectorAll('[data-gallery-id]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.galleryId)===id)))
  host.dataset.static='0';stage(host,id,name,true)
 }
 for(const [id,name] of gallerySpots){
  const b=root.querySelector('[data-gallery-id="'+id+'"]')
  if(!b)continue
  const image=b.querySelector('img')
  fetch('/api/photo-gallery?id='+id).then(r=>r.json()).then(p=>{if(p.photos?.length&&image)image.src=p.photos[0]}).catch(()=>{})
  b.addEventListener('click',e=>{e.preventDefault();open(id,name);host.scrollIntoView({behavior:'smooth',block:'nearest'})})
 }
 if(document.body.dataset.pageView==='places')open(3,'大雁塔')
 else {host.querySelector('iframe')?.setAttribute('src','about:blank');host.hidden=true;host.dataset.open='0'}
 galleryReady=true
 window.MainCloud.openGallery=(id)=>{const found=gallerySpots.find(([key])=>key===Number(id));if(found){open(...found);host.scrollIntoView({block:'nearest'});return true}if(host.dataset.open!=='1')open(selectedGallery,gallerySpots.find(([id])=>id===selectedGallery)?.[1]||'大雁塔');return true}
}
function resetDetail(){
 const actions=$('detailDialog')?.querySelector('.detail-actions')
 actions?.querySelectorAll('.mc-detail-action').forEach(n=>n.remove())
 const slot=$('mc-detail-stage');if(slot){slot._mcStop?.();slot.replaceChildren();slot.hidden=true}
}
function detailModel(id,title){
 const slot=$('mc-detail-stage')
 if(!slot||!modelIds.has(id))return
 stage(slot,id,title,false);slot.scrollIntoView({behavior:'smooth',block:'start'})
}
function openRelic(id,model=true){
 const c=document.querySelector('[data-model-id="'+id+'"]');if(!c)return
 if($('detailDialog')?.open){$('detailDialog').addEventListener('close',()=>openRelic(id,model),{once:true});$('detailDialog').close();return}
 c.click();if(model)detailModel(id,c.querySelector('h3').textContent)
}
function openPlace(id,model=false){
 const key=Object.keys(placesByKey).find(k=>placesByKey[k]===Number(id)),card=key&&document.querySelector('[data-place-detail="'+key+'"]');if(!card)return false
 if($('detailDialog')?.open){$('detailDialog').addEventListener('close',()=>openPlace(id,model),{once:true});$('detailDialog').close();return true}
 card.click();if(model)detailModel(id,card.querySelector('h3').textContent);return true
}
function onDetail(detail,kind){
 resetDetail()
 const actions=$('detailDialog')?.querySelector('.detail-actions');if(!actions)return
 let id=kind==='relic'?Number(detail.cloudId):kind==='place'?placesByKey[detail.cloudKey]:null
 const title=detail.title
 const add=element=>{element.classList.add('mc-detail-action');actions.insertBefore(element,actions.querySelector('[data-close-detail]'))}
 if(modelIds.has(id))add(action('观看三维模型',()=>detailModel(id,title),true))
 const t=ticket(id)
 if(t){add(link([7,8].includes(id)?'景区游览信息 ↗':'预约门票 ↗',t.url,true));add(action('记入行程',()=>planTicket(t)))}
 const panoramaRecord=panorama(id)
 if(panoramaRecord)add(link('360° 实景 ↗',panoramaRecord.url))
 if(kind==='relic'||kind==='place'||kind==='food')add(action('贴入手账',()=>collect(title)))
}
function cardButtons(){
 for(const card of document.querySelectorAll('#relicGrid .relic-card')){
  const id=Number(card.dataset.modelId),copy=card.querySelector('.place-body'),title=card.querySelector('h3')?.textContent,row=d('div','','mc-card-actions');if(!title||!copy||copy.querySelector('.mc-card-actions'))continue
  row.append(action('观看三维',()=>openRelic(id)),action('贴入手账',()=>collect(title)));copy?.append(row)
 }
 for(const card of document.querySelectorAll('#placeGrid .place-card')){
  const id=placesByKey[card.dataset.placeDetail],t=ticket(id),title=card.querySelector('h3')?.textContent,row=d('div','','mc-card-actions');if(!title||card.querySelector('.mc-card-actions'))continue
  if(t)row.append(link([7,8].includes(id)?'游览信息 ↗':'预约门票 ↗',t.url,true))
  if(modelIds.has(id))row.append(action('观看三维',()=>{card.click();detailModel(id,title)}))
  row.append(action('贴入手账',()=>collect(title)));card.querySelector('.place-body')?.append(row)
 }
 for(const card of document.querySelectorAll('#foodGrid .food-card')){
  const title=card.querySelector('h3')?.textContent;if(!title||card.querySelector('[data-mc-action]'))continue;card.querySelector('.food-card-body')?.append(action('贴入手账',()=>collect(title)))
 }
}
let activeTicket
const planner=d('dialog','','mc-planner');planner.id='mc-plan-dialog'
const plannerTitle=d('h3','记入出行计划'),nameLabel=d('p','','mc-plan-name'),form=d('form'),date=d('input'),count=d('input'),dateLabel=d('label','日期'),countLabel=d('label','人数')
date.type='date';date.required=true;count.type='number';count.min='1';count.max='20';count.required=true
dateLabel.append(date);countLabel.append(count);const row=d('div','','mc-controls'),save=d('button','保存计划','mc-btn mc-primary');save.type='submit'
row.append(action('取消',()=>planner.close()),save);form.append(dateLabel,countLabel,d('p','只保存计划，尚未预约或支付。'),row);planner.append(plannerTitle,nameLabel,form);document.body.append(planner)
function planTicket(t){
 activeTicket=t;nameLabel.textContent=t.name
 const dt=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
 date.min=date.value=dt;count.value='1';if(!planner.open)planner.showModal()
}
form.onsubmit=e=>{e.preventDefault();if(!activeTicket)return
 if(storageWrite('v8plans',[...storageRead('v8plans'),{id:activeTicket.id,name:activeTicket.name,date:date.value,count:+count.value}])){planner.close();notice('计划已记入手账，尚未订票');renderJournal()}
}
function setupPerformances(){
 const root=$('heritageGrid');if(!root)return
 const block=d('section','','mc-section mc-performances');block.id='mc-performances'
 const title=d('h3','长安有约 · 演出预约'),intro=d('p','选择演出，查看场次及票务。预约与支付均在票务平台完成。'),grid=d('div','','mc-perform-grid')
 for(const t of tickets.filter(x=>x.id>100)){
  const card=d('article','','mc-perform-card'),img=d('img'),body=d('div','','mc-perform-body'),photos=d('div','','mc-ticket-thumbs')
  img.alt=t.name;img.src=t.photos[0]||window.photoFor?.(t.id)||blank;img.loading='lazy';card.append(img)
  for(const [i,src] of t.photos.entries()){const b=action('',()=>{img.src=src;[...photos.children].forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)))})
   const th=d('img');th.src=src;th.alt='';b.append(th);b.setAttribute('aria-label',t.name+'照片'+(i+1));b.setAttribute('aria-pressed',String(i===0));photos.append(b)}
  if(photos.children.length)card.append(photos)
  const buttons=d('div','','mc-card-actions');buttons.append(link('预约演出 ↗',t.url,true),action('记入行程',()=>planTicket(t)))
  body.append(d('small',t.area),d('h4',t.name),d('p',t.note),buttons);card.append(body);grid.append(card)
 }
 block.append(title,intro,grid);root.before(block)
}
function setupScan(){
 const root=$('relicGrid');if(!root)return
 const box=d('details','','mc-section mc-scan');box.id='mc-scan'
 const sum=d('summary','慧眼识文物 · 上传照片识别');const frame=d('iframe');frame.title='文物智能识别';frame.loading='lazy';frame.className='mc-scan-frame'
 box.append(sum,frame);root.before(box)
 box.addEventListener('toggle',()=>{if(box.open&&!frame.getAttribute('src'))frame.src='/v8/index.html?embed=scan#scan'})
 addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='changan:model')return
  const id=Number(e.data.id);if(relics.includes(id))openRelic(id)})
}
function giftCard(name){return [...document.querySelectorAll('[data-gift-name]')].find(card=>card.dataset.giftName===name)}
function findPhoto(name){
 for(const card of document.querySelectorAll('#placeGrid .place-card,#relicGrid .relic-card,#foodGrid .food-card')){
  const t=card.querySelector('h3')?.textContent
  if(t===name)return card.querySelector('img')?.src||blank
 }
 if(window.mcRecords){const rec=window.mcRecords.find(r=>r.title===name);if(rec)return window.photoFor(+rec.id.slice(1))}
 return blank
}
let book,journalEditor
function renderJournal(){
 if(!book)return
 const collection=storageRead('v8collect'),plans=storageRead('v8plans'),notes=storageRead('v8notes')
 book.replaceChildren()
 const head=d('div','','mc-book-head'),seal=d('span','长安印','mc-seal'),title=d('h3','长安 · 私人旅行纪念册'),counts=d('small',collection.length+' 枚收藏 · '+plans.length+' 项计划 · '+notes.length+' 篇随笔');head.append(seal,title,counts)
 const spread=d('div','','mc-book-spread'),left=d('div','','mc-book-page'),right=d('div','','mc-book-page')
 left.append(d('h3','拾光 · 我的收藏'),d('small','旅行贴纸'))
 const collage=d('div','','mc-collage')
 function remove(k,i){const records=storageRead(k);records.splice(i,1);if(storageWrite(k,records)){renderJournal();window.dispatchEvent?.(new Event('changan:collection'))}}
 collection.forEach((name,i)=>{const card=d('article','','mc-book-photo'),img=d('img');const gift=giftCard(name);if(gift){const art=d('div','','gift-art gift-art-'+gift.dataset.giftIndex);art.setAttribute('role','img');art.setAttribute('aria-label',name+' · 示意图');card.append(art)}else{img.src=findPhoto(name);img.alt=name;card.append(img)}card.append(d('strong',name),d('small','长安留念'),action('×',()=>remove('v8collect',i)));collage.append(card)})
 if(!collection.length)collage.append(d('p','从景点、文物和美食卡片收集旅行贴纸。'))
 left.append(collage);right.append(d('h3','行旅 · 长安日记'),d('small','旅行计划与随笔'))
 for(const [i,p] of plans.entries()){const item=d('article','','mc-book-entry');item.append(d('small',p.date+' · '+p.count+' 人'),d('h4',p.name));const t=ticket(p.id)||tickets.find(t=>t.name===p.name)
  if(t)item.append(link('查看预约 ↗',t.url));item.append(action('移除',()=>remove('v8plans',i)));right.append(item)}
 for(const [i,n] of notes.entries()){const o=typeof n==='string'?{date:'旧日随笔',text:n}:n,item=d('article','','mc-book-entry');item.append(d('small',o.date),d('p',o.text),action('移除',()=>remove('v8notes',i)));right.append(item)}
 if(!notes.length&&!plans.length)right.append(d('p','把今天的故事写在这里。'))
 if(journalEditor)right.append(journalEditor);right.append(d('div','长安纪念','mc-stamp'));spread.append(left,right);book.append(head,spread)
}
function setupJournal(){
 const old=$('v6-journal');if(!old)return
 old.classList.add('mc-journal-integrated')
 // Retain the existing AI generation fields and listeners; move them into the diary page.
 const existing=[...old.children],aiForm=$('v6-journal-ai')||d('div','','mc-ai-diary')
 if(!aiForm.parentElement)for(const child of existing)if(!['H3'].includes(child.tagName)&&!child.classList.contains('kicker')&&child.id!=='mc-journal')aiForm.append(child)
 journalEditor=d('div','','mc-journal-editor')
 const note=d('textarea');note.maxLength=600;note.placeholder='今天在长安遇见了什么？';note.setAttribute('aria-label','旅行随笔')
 const bar=d('div','','mc-journal-bar')
 bar.append(note,action('写入手账',()=>{const v=note.value.trim();if(!v){notice('先写下你的旅行记忆');return}if(storageWrite('v8notes',[...storageRead('v8notes'),{text:v,date:new Date().toLocaleDateString('zh-CN')}])){note.value='';renderJournal()}},true))
 aiForm.insertBefore(d('h4','西西帮我整理旅程'),aiForm.firstChild)
 journalEditor.append(bar,aiForm)
 book=d('div','','mc-book');book.id='mc-journal'
 const top=d('div','','mc-journal-heading');top.append(d('h3','我的长安旅行手账'),action('打印纪念册',()=>{document.body.classList.add('mc-print-journal');window.print();document.body.classList.remove('mc-print-journal')}))
 const poster=d('div','','final-poster-shortcut'),posterCopy=d('div');posterCopy.append(d('strong','为这次探索留下一张海报'),d('p','汇集文化印章、旅行计划和收藏，生成你的专属纪念。'));const posterButton=action('生成纪念海报 →',()=>window.FinalJourney?.openPoster(),true);poster.append(posterCopy,posterButton);old.replaceChildren(top,poster,book)
 addEventListener('storage',e=>{if(['v8collect','v8plans','v8notes'].includes(e.key))renderJournal()})
 fetch('/v8/knowledge.json').then(r=>r.json()).then(data=>{window.mcRecords=data;renderJournal()}).catch(()=>{});renderJournal()
}
function focusTarget(route){
 const targets={gallery:'360-viewer',scan:'mc-scan',journal:'mc-journal',performances:'mc-performances',tickets:'placeGrid',itinerary:'routeForm',heritage:'heritage-games',gifts:'gift-atlas',graph:'culture-graph'}
 const target=$(targets[route]);if(!target)return false
 if(target.tagName==='DETAILS')target.open=true
 target.scrollIntoView({block:'start'});return true
}
function setupGifts(){
 const cards=[...document.querySelectorAll('[data-gift-name]')];if(!cards.length)return
 function refresh(){const list=storageRead('v8collect'),n=cards.filter(c=>Number(c.dataset.giftIndex)<6&&list.includes(c.dataset.giftName)).map(c=>c.dataset.giftName),home=new Set(cards.filter(c=>Number(c.dataset.giftIndex)<6).map(c=>c.dataset.giftName)),all=new Set(cards.map(c=>c.dataset.giftName))
  for(const card of cards){const b=card.querySelector('[data-gift-collect]'),yes=list.includes(card.dataset.giftName)
   b.textContent=yes?'已收入手账 ✓':'收入手账';b.setAttribute('aria-pressed',String(yes))}
  const meter=$('gift-count');if(meter)meter.textContent=new Set(n).size+' / '+home.size+' 件已收入手账';const atlas=$('atlas-count');if(atlas)atlas.textContent=[...all].filter(c=>list.includes(c)).length+' / '+all.size+' 件已收入手账'
 }
 for(const card of cards){const b=card.querySelector('[data-gift-collect]');b.addEventListener('click',()=>{if(collect(card.dataset.giftName))refresh()})}
 addEventListener('storage',refresh);addEventListener('changan:collection',refresh);refresh()
}
function setupQuickTarget(){const route=new URLSearchParams(location.search).get('cloud');if(route)setTimeout(()=>focusTarget(route),350)}
window.MainCloud={onDetail,openRelic,openPlace,focusTarget,collect,collectBatch(names,note=''){
 const prev=storageRead('v8collect'),prevNotes=storageRead('v8notes')
 const next=[...new Set([...prev,...names.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.slice(0,100))])]
 if(!storageWrite('v8collect',next))return false
 if(note&&!prevNotes.some(x=>x?.text===note)&&!storageWrite('v8notes',[...prevNotes,{text:note.slice(0,600),date:new Date().toLocaleDateString('zh-CN')}])){storageWrite('v8collect',prev);return false}
 renderJournal();window.dispatchEvent?.(new Event('changan:collection'));notice('已收入旅行手账');return true
},recordExperience(text){
 if(typeof text!=='string'||!text.trim())return false
 const notes=storageRead('v8notes')
 if(notes.some(n=>n?.text===text)){notice('这次体验已经记入手账');return true}
 if(storageWrite('v8notes',[...notes,{text:text.slice(0,600),date:new Date().toLocaleDateString('zh-CN')}])){renderJournal();notice('非遗体验已记入旅行手账');return true}
 return false
}}
const errors=[]
const safe=(label,fn)=>{try{fn()}catch(error){errors.push(label);console.error('[V21] '+label,error)}}
const dialog=$('detailDialog')
safe('详情按钮',()=>{if(dialog){
 const slot=d('div','','mc-detail-stage');slot.id='mc-detail-stage';slot.hidden=true
 dialog.querySelector('.detail-actions')?.after(slot)
 dialog.addEventListener('close',resetDetail)
}})
safe('照片与实测三维',setupGallery)
safe('景点/文物/美食卡片',cardButtons)
safe('慧眼识文物',setupScan)
safe('演出预约',setupPerformances)
safe('旅行手账',setupJournal)
safe('长安好礼',setupGifts)
safe('快捷入口',setupQuickTarget)
new MutationObserver(()=>{
 const host=$('mc-gallery-stage');if(!host)return
 if(document.body.dataset.pageView==='places'){if(galleryReady&&host.dataset.open!=='1')window.MainCloud.openGallery?.()}
 else if(host.dataset.open==='1'){host._mcStop?.();host.replaceChildren();host.hidden=true;host.dataset.open='0';$('mc-gallery')?.querySelectorAll('[data-gallery-id]').forEach(b=>b.setAttribute('aria-pressed','false'))}
}).observe(document.body,{attributes:true,attributeFilter:['data-page-view']})
const initState=$('mc-init-state')
if(initState)initState.textContent=errors.length?'部分功能初始化失败：'+errors.join('、')+'。':'选择景点，下方切换照片环廊、三维模型与实景来源。'
document.documentElement.dataset.cloudVersion='30'
