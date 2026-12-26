import {tickets,panos,places,relics,tips} from './catalog.js'
import {modelSource} from './model-sources.js'
const $=id=>document.getElementById(id), el=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;return x}
const btn=(s,fn,cls)=>{const x=el('button',s,cls);x.type='button';x.onclick=fn;return x}
function link(text,url,primary=true){
 const a=el('a',text,primary?'btn primary':'btn');a.href=url;a.rel='noopener noreferrer';a.target='_blank';return a
}
function photo(id,alt){
 const img=el('img',null,'image');img.alt=alt;img.loading='lazy';img.referrerPolicy='no-referrer';img.src=window.photoFor(id);return img
}
let timer
function toast(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2400)}
function read(k){try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('浏览器本地存储不可用');return false}}
function collect(name){
 if(save('v8collect',[...new Set([...read('v8collect'),name])])){toast('已贴入旅行手账');journal()}
}
const params=new URLSearchParams(location.search),wanted=params.get('name'),embedded=params.get('embed')==='scan'
const alias={ticketCards:'tickets',panoCards:'panos',models:'museum',ticket:'tickets',pano:'panos',model:'museum',journal:'notes'}
let data=[],current=2,group=places,instance,boot,version=0
const item=id=>data[id-1],name=id=>({3:'大雁塔',12:'大明宫 · 丹凤门',1:'秦俑军阵'}[id]||item(id)?.title||'')
function openModel(id){
 if(embedded&&parent!==window){parent.postMessage({type:'changan:model',id},location.origin);return}
 current=id;group=relics.includes(id)?relics:places
 if(location.hash!=='#museum')location.hash='museum'
 else show()
}
async function show(){
 if(!data.length)return
 const stamp=++version,index=group.indexOf(current),record=item(current),isArt=group===relics
 $('title').textContent=name(current)
 $('idx').textContent=String(index+1).padStart(2,'0')+' / '+String(group.length).padStart(2,'0')
 $('piece').textContent=name(current)
 $('period').textContent=record.kind
 $('look').textContent=tips[current]||record.text
 $('photoLabel').textContent=[27,28].includes(current)?'同类器物参考':isArt?'展品参考':'实景对照'
 $('ref').src=window.photoFor(current);$('ref').alt=name(current);$('ref').style.objectFit=isArt?'contain':'cover'
 $('actions').replaceChildren()
 const ticket=tickets.find(t=>t.id===current)
 if(ticket)$('actions').append(link('去哪儿预约 ↗',ticket.url))
 const source=modelSource(current)
 if(source)$('actions').append(link(source.archive?'实测档案原站 ↗':'第三方模型来源 ↗',source.url,false))
 $('model-note').textContent=source?'模型资料来源：'+source.credit+'。在线浏览需联网；本地模型缺失时显示原三维示意（非实测）。':'本地三维示意 · 可通过下方导入获准使用的 GLB 模型。'
 $('actions').append(btn('贴入手账',()=>collect(record.title),isArt?'primary':''))
 const exportButton=btn('导出示意 GLB',async()=>{
   const id=current
   exportButton.disabled=true
   try{
     const glb=await import('./glb.js');await glb.download(id,name(id))
   }catch(e){toast('导出失败，请刷新后重试');console.error(e)}
   finally{exportButton.disabled=false}
 },'export')
 $('actions').append(exportButton)
 const strip=$('strip')
 strip.className=isArt?'relics':'places'
 Array.from($('categories').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(isArt))))
 if(strip.dataset.list!==strip.className){
   strip.dataset.list=strip.className;strip.replaceChildren()
   for(const id of group){
     const b=btn(name(id),()=>openModel(id));b.prepend(photo(id,''));strip.append(b)
   }
 }
 Array.from(strip.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 const target=strip.children[index]
 strip.scrollLeft+=target.getBoundingClientRect().left-strip.getBoundingClientRect().left+target.offsetWidth/2-strip.clientWidth/2
 try{
   boot??=import('./viewer.js').then(m=>m.viewer())
   instance=await boot
   if(stamp===version&&!$('museum').hidden){
     const loaded=await instance.show(current)
     if(stamp===version && loaded) $('model-note').textContent='已加载本机高精度 GLB 模型。请确保模型已取得授权，并补全来源资料。'
   }
 }catch(e){
   console.error(e)
   $('load').hidden=false;$('load').replaceChildren(el('span','三维加载失败：'+(e.message||e)),btn('重新加载三维',()=>{boot=null;instance=null;show()}));boot=null
 }
}
$('prev').onclick=()=>openModel(group[(group.indexOf(current)+group.length-1)%group.length])
$('next').onclick=()=>openModel(group[(group.indexOf(current)+1)%group.length])
$('categories').onclick=e=>{if(e.target.dataset.group)openModel(e.target.dataset.group==='relics'?43:2)}
$('model-file').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 if(!instance){toast('请等待三维查看器加载');return}
 const selected=current,stamp=version
 try{
  const used=await instance.importFile(file,selected)
  if(used&&stamp===version){$('model-note').textContent='已预览你选择的本机 GLB（仅当前页面）。请确认模型授权。';toast('已导入三维模型')}
 }catch(error){toast('模型无法打开：'+error.message)}
}
function wide(b){document.body.classList.toggle('wide',b);$('expand').textContent=b?'收起　×':'展开　⛶'}
$('expand').onclick=()=>wide(!document.body.classList.contains('wide'))
addEventListener('keydown',e=>{
 if(e.key==='Escape')wide(false)
 if(!$('museum').hidden&&e.target===document.body){
   if(e.key==='ArrowLeft')$('prev').click()
   if(e.key==='ArrowRight')$('next').click()
 }
})
function card(id,title,tag,desc,...buttons){
 const a=el('article'),img=el('div',null,'cover'),info=el('div',null,'info'),row=el('div',null,'row')
 const album=tickets.find(t=>t.id===id)?.photos||[]
 const main=photo(id,title)
 if(album.length)main.src=album[0]
 img.append(main,el('span',tag+(album.length?' · 演出照片':[101,102,103,104].includes(id)?' · 主题配图':'')))
 info.append(el('h3',title))
 if(desc)info.append(el('p',desc))
 row.append(...buttons);info.append(row);a.append(img)
 if(album.length>1){
  const gallery=el('div',null,'ticket-album')
  album.forEach((src,i)=>{
   const b=btn('',()=>{main.src=src;Array.from(gallery.children).forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)))})
   b.setAttribute('aria-label',title+' 第'+(i+1)+'张照片');b.setAttribute('aria-pressed',String(i===0))
   const thumb=el('img');thumb.src=src;thumb.alt='';thumb.loading='lazy';b.append(thumb);gallery.append(b)
  })
  a.append(gallery)
 }
 a.append(info);return a
}
let kind=0,plan
function choose(t){
 plan=t;$('dest').textContent=t.name
 const now=new Date()
 $('date').value=$('date').min=new Date(Date.now()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 $('count').value=1;$('planner').showModal()
}
$('cancel').onclick=()=>$('planner').close()
$('form').onsubmit=e=>{
 e.preventDefault()
 const record={id:plan.id,name:plan.name,date:$('date').value,count:+$('count').value}
 if(save('v8plans',[...read('v8plans'),record])){$('planner').close();toast('计划已记入手账，尚未订票');journal()}
}
function renderTickets(){
 const root=$('ticketCards'),term=$('query').value.trim().replace(/大秦囧囧|大秦赳赳/g,'赳赳大秦')
 root.replaceChildren()
 for(const t of tickets){
   if((kind===1&&t.id>100)||(kind===2&&t.id<100)||!(t.name+t.area+t.note).includes(term))continue
   const c=card(t.id,t.name,t.area,t.note,link([7,8].includes(t.id)?'去哪儿查看 ↗':'去哪儿预约 ↗',t.url),btn('记入行程',()=>choose(t)))
   c.id='q'+t.id;root.append(c)
 }
 if(!root.children.length)root.append(el('p','没有找到匹配的项目，请切换分类或换个关键词。'))
}
$('query').oninput=renderTickets
Array.from($('types').children).forEach((b,i)=>b.onclick=()=>{
 kind=i;Array.from($('types').children).forEach(x=>x.setAttribute('aria-pressed',x===b));renderTickets()
})
renderTickets()
for(const p of panos){
 const map='https://uri.amap.com/search?keyword='+encodeURIComponent(p.name)+'&city=西安'
 const c=card(p.id,p.name,'360° 实景摄影','',link('进入实景 ↗',p.url),link('地图周边 ↗',map,false))
 c.id='p'+p.id;$('panoCards').append(c)
}
function journal(){
 const root=$('journal'),collection=read('v8collect'),plans=read('v8plans'),notes=read('v8notes')
 root.replaceChildren();root.className='travel-book'
 function remove(k,index){const items=read(k);items.splice(index,1);if(save(k,items))journal()}
 const head=el('div',null,'book-head');head.append(el('div','長安印','book-seal'),el('div','长安 · 私人旅行纪念册','book-title'),el('small',`${collection.length} 枚收藏 · ${plans.length} 项计划 · ${notes.length} 篇随笔`));root.append(head)
 const spread=el('div',null,'book-spread'),left=el('div',null,'book-page'),right=el('div',null,'book-page');spread.append(left,right);root.append(spread)
 left.append(el('h2','拾光 · 我的收藏'),el('small','SOUVENIRS / 旅行贴纸'))
 const collage=el('div',null,'book-collage');left.append(collage)
 collection.forEach((n,i)=>{const t=data.find(x=>x.title===n),tile=el('article',null,'book-photo');if(t)tile.append(photo(+t.id.slice(1),n));tile.append(el('strong',n),el('small','长安留念'),btn('×',()=>remove('v8collect',i),'book-remove'));collage.append(tile)})
 if(!collection.length)collage.append(el('p','从下方美食或三维展厅收集你的第一张贴纸。'))
 right.append(el('h2','行旅 · 长安日记'),el('small','MEMORIES / 旅途随笔'))
 plans.forEach((p,i)=>{const line=el('article',null,'book-entry'),t=tickets.find(t=>t.id===p.id||t.name===p.name);line.append(el('small',p.date+' · '+p.count+' 人'),el('h3',p.name));if(t)line.append(link('去哪儿查看 ↗',t.url,false));line.append(btn('移除',()=>remove('v8plans',i),'book-delete'));right.append(line)})
 notes.forEach((n,i)=>{const line=el('article',null,'book-entry'),record=typeof n==='string'?{text:n,date:'旧日随笔'}:n;line.append(el('small',record.date),el('p',record.text),btn('移除',()=>remove('v8notes',i),'book-delete'));right.append(line)})
 if(!plans.length&&!notes.length)right.append(el('p','把今天的故事写在这里。','book-empty'))
 right.append(el('div','长安纪念','book-stamp'))
}
$('save').onclick=()=>{
 const n=$('note').value.trim();if(!n){toast('先写下你的旅行记忆');return}
 if(save('v8notes',[...read('v8notes'),{text:n,date:new Date().toLocaleDateString('zh-CN')}])){$('note').value='';journal()}
}
$('browse').onclick=()=>openModel(43)
let file=null,url,run=0
async function normalizedPhoto(input){
 const img=new Image(),src=URL.createObjectURL(input)
 try {
   img.src=src
   try{await img.decode()}catch{throw Error('浏览器无法解码该照片，请另存为 JPG 后重试。')}
   const c=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight))
   c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale))
   const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9))
   if(!blob||blob.size>5242880)throw Error('照片转换失败，请裁剪后重试。')
   return blob
 }finally{URL.revokeObjectURL(src)}
}
async function localReference(input,request){
 let visual
 try{const {compare}=await import("./compare.js");visual=await compare(url,relics,()=>request===run)}catch{}
 if(request!==run)return ""
 const id=visual||relics.find(n=>window.originalPhotos[n]?.split('/').pop()===input.name)
 if(!id||!item(id))return ''
 $('matches').append(btn('三维查看 · '+name(id),()=>openModel(id),'primary'))
 return (visual?'本机图集相似构图候选 · ':'按原图文件名查到的候选（未经视觉确认） · ')+item(id).id+' '+name(id)+'\n'+item(id).text
}
$('go').disabled=true
for(let key of ['file','camera'])$(key).onchange=e=>{
 const x=e.target.files[0];if(!x)return;e.target.value=''
 if((!/^image\/(jpeg|png|webp|avif|bmp)$/i.test(x.type)&&!/[.](jpe?g|png|webp|avif|bmp)$/i.test(x.name))||x.size>20*1024*1024){
   $('result').textContent='请选择 20 MB 以内的 JPG、PNG 或 WebP。当前预览未更换。';e.target.value='';return
 }
 if(url)URL.revokeObjectURL(url)
 file=x;run++;url=URL.createObjectURL(file);$('preview').src=url;$('preview').alt='待识别的照片'
 $('go').disabled=false;$('matches').replaceChildren();$('sample').textContent=x.name;$('result').textContent='确认照片后，点击开始识别。'
}
$('go').onclick=async()=>{
 const request=++run
 $('go').disabled=true;$('matches').replaceChildren();$('result').textContent='西西正在看这张照片…'
 try{
   if(!file)throw Error('请先上传一张文物照片');const blob=await normalizedPhoto(file)
   if(request!==run)return
   const health=await fetch('/api/health',{cache:'no-store'}).then(r=>r.json()).catch(()=>null)
   if(!health?.ok)throw Error('无法连接本机服务，请用 start-v15.cmd 启动后打开终端中的网址。')
   if(!health.model_configured)throw Error('百炼视觉模型尚未配置。双击 configure-v7.cmd 设置密钥，再重启服务。')
   if(request!==run)return
   const base64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)})
   if(request!==run)return
   const question='请描述照片可见特征，推断可能的名称及理由，不确定时说明。只在有把握时于末行写出最多两个匹配的编号，例如 K023。候选为 '+relics.map(i=>item(i).id+' '+item(i).title).join('、')
   const res=await fetch('/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,mime:blob.type,data:base64})})
   const out=await res.json()
   if(request!==run)return
   if(!res.ok||!out.answer)throw Error(out.error||'识别未完成，检查视觉模型权限后重试。')
   $('result').textContent=out.answer
   for(let n of relics.filter(i=>out.answer.includes(item(i).title)||out.answer.includes(item(i).id)).slice(0,2)){
     $('matches').append(btn('三维查看 · '+name(n),()=>openModel(n),'primary'))
   }
 }catch(e){if(request===run){
 $('result').textContent='正在核对本机图集…'
 const hint=file&&await localReference(file,request)
 if(request!==run)return
 $('result').textContent=(hint?hint+'\n\n':'')+'视觉识别未完成 · '+(e.message==='Failed to fetch'?'本机服务已断开，请重新启动。':e.message)
 }}
 finally{if(request===run)$('go').disabled=false}
}
function route(){
 const addr=location.hash.slice(1)||params.get('mode')||'museum'
 let dest=alias[addr]||addr
 if(!['museum','tickets','panos','notes','scan'].includes(dest))dest='museum'
 wide(false)
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==dest)
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+dest)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 scrollTo(0,0)
 if(dest==='museum')show()
 if(dest==='notes')journal()
 if(wanted&&(dest==='tickets'||dest==='panos')){
  const t=tickets.find(x=>x.name.includes(wanted)||wanted.includes(x.name.split(' · ')[0]))
  if(t)$(dest==='tickets'?'q'+t.id:'p'+t.id)?.scrollIntoView({block:'center'})
 }
}
addEventListener('hashchange',route)
fetch('knowledge.json').then(res=>res.json()).then(all=>{
 data=all
 const which=[...places,...relics].find(id=>wanted&&(item(id).title.includes(wanted)||wanted.includes(name(id))))
 if(which){current=which;group=relics.includes(which)?relics:places}
 for(const n of [44,45,46,51,48,53,54,50])$('food').append(card(n,name(n),'长安味道','',btn('贴入手账',()=>collect(name(n)))))
 route()
}).catch(e=>{$('load').textContent='资料加载失败，请用 start-v10.cmd 启动后刷新。';console.error(e)})
