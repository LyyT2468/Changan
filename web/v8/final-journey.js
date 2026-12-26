/* V30: accessible culture graph, confirmed multi-tool journey actions and private canvas poster.
   All targets are resolved against local allowlists; no model text supplies executable URLs. */
const $=id=>document.getElementById(id)
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
const button=(text,fn,cls='final-btn')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b}
const safeRead=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}}
const safeWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const data=path=>fetch(path).then(r=>{if(!r.ok)throw Error('资料暂不可用');return r.json()})
let graphPromise,targetsPromise,giftsPromise
const graphData=()=>graphPromise??=data('/v8/culture-graph.json').catch(e=>{graphPromise=null;throw e})
const targets=()=>targetsPromise??=data('/v8/guide-targets.json').catch(e=>{targetsPromise=null;throw e})
const gifts=()=>giftsPromise??=data('/v8/gift-catalog.json').catch(e=>{giftsPromise=null;throw e})
const demo='请做一份一站式长安旅行方案：带父母来西安三天，喜欢唐代历史，少走路，不吃辣，帮我规划行程、查看文化脉络和地图；推荐方便携带、送朋友的陕西特产，最后整理旅行手账。'
const run=q=>window.XixiRunTask?.(q)||window.XixiAsk?.(q)
const closeChat=()=>$('xx-dialog')?.open&&$('xx-dialog').close()
const prefKey='changan-v30-travel-preferences',optKey='changan-v30-memory-opt-in'
const memoryOn=()=>safeRead(optKey,false)===true
function sanitized(p){
 if(!p||typeof p!=='object')return {}
 const r={}
 if(Number.isInteger(p.days)&&p.days>=1&&p.days<=6)r.days=p.days
 if(['长辈','亲子','独自','朋友'].includes(p.companion))r.companion=p.companion
 if(['轻松','紧凑'].includes(p.pace))r.pace=p.pace
 if(['清淡','可辣'].includes(p.diet))r.diet=p.diet
 if(Array.isArray(p.interests))r.interests=[...new Set(p.interests.filter(x=>['盛唐','历史','非遗','美食'].includes(x)))].slice(0,4)
 return r // No free-text, phone number, budget or uploaded content persists.
}
function profileText(p){return [p.days?p.days+'天':null,p.companion,p.pace?p.pace+'节奏':null,p.interests?.join('、'),p.diet?p.diet+'饮食':null].filter(Boolean).join(' · ')}
function refreshPreference(){
 for(const c of document.querySelectorAll('[data-final-remember]'))c.checked=memoryOn()
 for(const e of document.querySelectorAll('[data-final-memory-status]'))e.textContent=memoryOn()?(profileText(sanitized(safeRead(prefKey,{})))||'已开启，下次复合旅行任务可记住偏好'):'默认不记忆，仅使用当次输入'
}
function clearMemory(){try{localStorage.removeItem(prefKey);localStorage.removeItem(optKey)}catch{}refreshPreference()}
function profileForRequest(){return memoryOn()?sanitized(safeRead(prefKey,{})):{}}
function rememberProfile(p){if(memoryOn())safeWrite(prefKey,sanitized(p));refreshPreference()}
function initPreferences(){
 const area=$('xx-input')?.parentElement
 if(area&&!$('final-chat-pref')){
  const bar=el('div','final-memory final-chat-memory');bar.id='final-chat-pref'
  const label=el('label'),input=el('input');input.type='checkbox';input.dataset.finalRemember='1';label.append(input,document.createTextNode('记住旅行偏好（仅本机）'))
  const state=el('small');state.dataset.finalMemoryStatus='1';bar.append(label,button('清除记忆',clearMemory,'final-text-btn'),state);area.before(bar)
 }
 document.querySelectorAll('[data-final-remember]').forEach(x=>x.addEventListener('change',()=>{if(x.checked)safeWrite(optKey,true);else clearMemory();refreshPreference()}))
 document.querySelectorAll('[data-final-clear]').forEach(x=>x.addEventListener('click',clearMemory))
 refreshPreference()
}
window.addEventListener('changan-account-changed',clearMemory)
// Culture relational graph: theme filters, semantic edges and item-level evidence.
let currentTheme='tang',graphHost,activeGraph=null
const coords=[[22,22],[78,22],[13,54],[87,54],[25,86],[75,86]]
function sourceLinks(root,refs){
 const list=el('div','final-source-list')
 for(const r of refs||[]){
  if(!r||typeof r.title!=='string')continue
  if(typeof r.source_url==='string'&&/^https:\/\//.test(r.source_url)){
   const a=el('a','',r.title+' · '+r.id+' ↗');a.href=r.source_url;a.target='_blank';a.rel='noopener noreferrer';list.append(a)
  }else list.append(el('span','',r.title+' · '+r.id+'（项目资料）'))
 }
 if(list.children.length)root.append(list)
}
const graphArt={3:'/v8/landing-photos/pagoda-thumb.webp',4:'/v8/pagoda-photos/2024-01.webp',12:'/v8/landing-photos/danfeng-night-thumb.webp',2:'/v8/landing-photos/wall-thumb.webp',9:'/v8/landing-photos/bell-thumb.webp',1:'/v8/landing-photos/warriors-thumb.webp',13:'/xixi-assets/opera-stage.webp',22:'/xixi-assets/opera-crown.webp',14:'/v8/real/14.webp',15:'/v8/real/15.webp',19:'/v8/real/19.webp',20:'/v8/real/20.webp',10:'/v8/real/10.webp',8:'/v8/real/8.webp',46:'/v8/real/46.webp'};
const themeArt={tang:'/v8/landing-photos/danfeng-night-thumb.webp',qin:'/v8/landing-photos/warriors-thumb.webp',city:'/v8/landing-photos/wall-thumb.webp',craft:'/xixi-assets/opera-crown.webp',treasure:'/v8/previews/33.webp'};
function graphImage(n,f){const img=el('img','final-node-art');img.src=n?(graphArt[n.id]||'/v8/previews/'+n.id+'.webp'):themeArt[f.id];img.alt='';img.loading='lazy';return img}
async function renderGraph(theme=currentTheme,selected=null){
 graphHost=$('culture-graph');if(!graphHost)return
 const stage=$('final-graph-body'),filter=$('final-graph-themes');if(!stage||!filter)return
 stage.setAttribute('aria-busy','true')
 try{
  const themes=await graphData(),f=themes.find(x=>x.id===theme)||themes[0]
  if(!f)return
  currentTheme=f.id;activeGraph=f;filter.replaceChildren()
  for(const t of themes){const b=button(t.title,()=>renderGraph(t.id),'final-tab');b.setAttribute('aria-pressed',String(f.id===t.id));filter.append(b)}
  const view=el('div','final-graph-view'),diagram=el('div','final-graph-network'),detail=el('article','final-graph-detail')
  const center=button(f.center,()=>show(null),'final-node final-node-center');center.dataset.node='center';center.prepend(graphImage(null,f));diagram.append(center)
  const positions=f.nodes.length===2?[[22,50],[78,50]]:f.nodes.length===4?[[22,22],[78,22],[22,80],[78,80]]:f.nodes.length===5?[[22,16],[78,16],[15,54],[85,54],[50,85]]:coords
  f.nodes.forEach((n,i)=>{
   const [x,y]=positions[i];const edge=el('div','final-edge');edge.style.setProperty('--x',x+'%');edge.style.setProperty('--y',y+'%');diagram.append(edge)
   const b=button(n.title,()=>show(n),'final-node');b.dataset.node=String(n.id);b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%')
   b.prepend(el('small','',n.relation));b.prepend(graphImage(n,f));diagram.append(b)
  })
  function show(n){
   diagram.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.node===(n?String(n.id):'center'))))
   detail.replaceChildren(el('small','final-kicker',n?'关系 · '+n.relation:'主题 · '+f.description),el('h3','',n?n.title:f.center),el('p','',n?n.summary:f.summary))
   const art=graphImage(n,f);art.className='final-detail-art';detail.prepend(art);
   sourceLinks(detail,n?n.sources:f.sources)
   const actions=el('div','final-actions')
   if(n){
    actions.append(button('查看站内详情 →',()=>window.GuideLinks?.openTarget(n.id),'final-btn primary'),button('加入旅行手账',e=>{if(window.MainCloud?.collect(n.title))e.currentTarget.textContent='已收入手账 ✓'}))
   }
   actions.append(button('让西西讲解',()=>run(n?'讲讲'+n.title+'的文化意义，并说明它与'+f.center+'的联系。':'请讲解'+f.title+'的文化脉络，并根据资料说明相关展项。')))
   detail.append(actions)
  }
  view.append(diagram,detail);stage.replaceChildren(view);show(f.nodes.find(n=>n.id===selected)||null)
  stage.setAttribute('aria-busy','false')
 }catch{stage.replaceChildren(el('p','','图谱数据暂未加载。'),button('重新加载',()=>renderGraph(theme)));stage.setAttribute('aria-busy','false')}
}
async function openGraph(theme,node=null){
 closeChat();await window.changePage?.('places');await renderGraph(theme,node)
 $('culture-graph')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
// Multi-tool response: render only local IDs, display preference provenance and ask before collecting.
async function renderBundle(host,data){
 if(!host||!data||!Array.isArray(data.tasks))return
 const p=sanitized(data.profile);rememberProfile(p)
 const box=el('section','final-bundle');box.append(el('h4','','西西 · 旅程任务单'),el('small','final-task-mode',String(data.method||'受控工作流').slice(0,80)))
 const profile=profileText(p);if(profile)box.append(el('p','final-profile','旅行偏好：'+profile))
 if(Number.isFinite(data.profile?.budget))box.append(el('small','','已记录预算需求 '+data.profile.budget+' 元；未查询实时价格。'))
 const steps=el('div','final-steps')
 const label={plan:'分日行程',culture:'文化图谱',map:'交通查询',gift:'伴手礼',journal:'手账草稿'}
 for(const step of data.tasks){if(label[step])steps.append(el('span','',label[step]))}
 box.append(steps)
 if(Array.isArray(data.graph)&&data.graph.length){
  const grid=el('div','final-bundle-graph')
  for(const f of data.graph.slice(0,3)){
   if(typeof f.id!=='string'||typeof f.title!=='string')continue
   grid.append(button(f.title+' · 文化关系图 →',()=>openGraph(f.id),'final-btn'))
  }
  box.append(grid)
 }
 host.append(box)
 try{
  const [ts,gs]=await Promise.all([targets(),gifts()])
  const candidateIds=[...(data.graph||[]).flatMap(g=>Array.isArray(g.nodes)?g.nodes:[])].slice(0,8)
  const selected=ts.filter(t=>candidateIds.includes(t.id)).map(x=>x.title)
  const giftTitles=gs.filter(g=>Array.isArray(data.gifts)&&data.gifts.includes(g.id)).map(x=>x.name)
  const plan=data.plan&&Array.isArray(data.plan.days)&&data.plan.days.length?data.plan:null
  // Only allow a real, catalog-backed selection; no arbitrary text from model.
  const checks=el('div','final-selections'),names=[...new Set([...selected,...giftTitles])].slice(0,10)
  for(const name of names){const label=el('label','final-check');const cb=el('input');cb.type='checkbox';cb.checked=true;cb.value=name;label.append(cb,document.createTextNode(name));checks.append(label)}
  let noteFlag=null
  const note=typeof data.note==='string'?data.note.slice(0,450):''
  if(note||plan){const wrap=el('label','final-check');noteFlag=el('input');noteFlag.type='checkbox';noteFlag.checked=true;wrap.append(noteFlag,document.createTextNode('保存计划摘要'+(note?'与手账草稿':'')));checks.append(wrap)}
  if(checks.children.length)box.append(el('h5','','选择要收入手账的内容'),checks)
  const actions=el('div','final-actions'),feedback=el('p','final-feedback');feedback.setAttribute('role','status')
  if(plan)actions.append(button('打开行程页 →',async()=>{closeChat();await window.changePage?.('itinerary');window.XixiLoadPlan?.(plan)}))
  if(checks.children.length)actions.append(button('确认并收入手账',async e=>{
   const checked=[...checks.querySelectorAll('input:checked')].map(c=>c.value).filter(v=>names.includes(v))
   const summary=noteFlag?.checked?[plan?'计划：'+plan.days.map(d=>String(d.title).slice(0,100)).join('、')+'。':'',note,'此记录为旅行计划或线上探索。'].filter(Boolean).join('').slice(0,600):''
   if(!checked.length&&!summary){feedback.textContent='请先勾选内容。';return}
   if(!window.MainCloud?.collectBatch){feedback.textContent='手账模块暂未就绪，请重试。';return}
   const ok=window.MainCloud.collectBatch(checked,summary)
   feedback.textContent=ok?'已收入本机旅行手账，可在数字护照查看。':'浏览器存储不可用，尚未保存。'
   if(ok)e.currentTarget.textContent='已收入手账 ✓'
  },'final-btn primary'))
  actions.append(button('查看数字护照 →',async()=>{closeChat();await window.changePage?.('passport');$('v6-journal')?.scrollIntoView({block:'start'})}))
  box.append(actions,feedback)
 }catch{box.append(el('p','final-feedback','收藏目录暂未加载；已展示的行程和资料仍可使用。'))}
}
// Poster is built from local data only. It is a personal online-exploration memento.
let posterDialog,posterCanvas,posterTemplate='red',posterSeq=0,posterDownload
const posterSize=[900,1260]
function makePosterData(){
 const plan=window.V6?.getPlan?.(),stamps=window.V6?.stamps?.()||[]
 const raw=safeRead('v8collect',[]),collection=Array.isArray(raw)?raw.filter(x=>typeof x==='string').slice(0,8):[]
 return {stamps:stamps.filter(x=>typeof x==='string').slice(0,8),collection,days:Array.isArray(plan?.days)?plan.days.slice(0,6).map(d=>String(d.title||'').slice(0,28)):[],date:new Date().toLocaleDateString('zh-CN')}
}
function loadImage(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})}
function wrapLines(ctx,text,width,max=2){
 const out=[];let row=''
 for(const char of String(text)){if(ctx.measureText(row+char).width>width&&row){out.push(row);row=char;if(out.length>=max)break}else row+=char}
 if(out.length<max&&row)out.push(row)
 return out
}
async function drawPoster(){
 const seq=++posterSeq,canvas=posterCanvas;if(!canvas)return
 if(posterDownload)posterDownload.disabled=true
 const [w,h]=posterSize;canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)return
 const info=makePosterData(),green=posterTemplate==='green',ink=green?'#234943':'#7c362c',gold='#d5aa6d',paper='#f8eedb'
 const asset=green?'/v8/competition-art/changan-scroll.webp':'/v8/competition-art/passport-scroll.webp'
 let img;try{img=await loadImage(asset)}catch{}if(seq!==posterSeq)return
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h)
 if(img){const scale=Math.max(w/img.width,570/img.height),iw=img.width*scale,ih=img.height*scale;ctx.save();ctx.beginPath();ctx.rect(0,0,w,570);ctx.clip();ctx.drawImage(img,(w-iw)/2,(570-ih)/2,iw,ih);ctx.restore()}
 const grad=ctx.createLinearGradient(0,0,0,570);grad.addColorStop(0,'#f8eedbdf');grad.addColorStop(.48,'#f8eedb33');grad.addColorStop(1,paper);ctx.fillStyle=grad;ctx.fillRect(0,0,w,570)
 ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(26,26,w-52,h-52);ctx.strokeStyle=gold;ctx.lineWidth=1;ctx.strokeRect(37,37,w-74,h-74)
 const serif='"Noto Serif SC","Songti SC","SimSun",serif',sans='"Noto Sans SC","Microsoft YaHei",sans-serif'
 function text(t,x,y,size,color=ink,weight='normal',font=serif){ctx.font=weight+' '+size+'px '+font;ctx.fillStyle=color;ctx.fillText(t,x,y)}
 function rule(y){ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(830,y);ctx.stroke()}
 text('长安 · 数字旅行纪念',75,100,22,ink,'bold',sans)
 text('一城长安',70,208,88,ink,'bold');text('千年入梦',70,303,88,ink,'bold')
 text('我的文化探索画卷',74,354,30,ink)
 ctx.fillStyle=ink;ctx.fillRect(704,72,110,110);text('长安',724,122,36,'#f8ebca','bold');text('寻迹',724,162,36,'#f8ebca','bold')
 ctx.fillStyle=paper;ctx.fillRect(0,490,w,h-490);rule(490)
 text('文化印章',73,544,29,ink,'bold');text(info.stamps.length+' / 8',710,544,29,ink,'bold',sans)
 for(let i=0;i<8;i++){const x=114+(i%4)*194,y=613+Math.floor(i/4)*94;ctx.strokeStyle=i<info.stamps.length?ink:'#c6b99d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);ctx.stroke();text(i<info.stamps.length?'印':'待',x-13,y+8,25,i<info.stamps.length?ink:'#b9aa8e','bold');text(info.stamps[i]||'待探索',x+37,y+6,19,i<info.stamps.length?ink:'#8f8267','normal',sans)}
 rule(779)
 text('我的旅程',73,829,29,ink,'bold');text('珍藏的长安',485,829,29,ink,'bold')
 ctx.fillStyle='#ecdec2';ctx.fillRect(437,846,1,275)
 for(let i=0;i<Math.max(1,info.days.length);i++){const t=info.days[i]||'尚未生成旅行计划';ctx.font='21px '+sans;const parts=wrapLines(ctx,t,330,1);text((info.days.length?'第'+(i+1)+'天 · ':'')+(parts[0]||'').slice(0,16),73,877+i*38,20,ink,'normal',sans)}
 for(let i=0;i<Math.max(1,info.collection.length);i++){const t=info.collection[i]||'还没有收藏，期待下一次相逢';ctx.font='20px '+sans;const parts=wrapLines(ctx,t,335,1);text('· '+(parts[0]||'').slice(0,16),485,877+i*31,19,ink,'normal',sans)}
 rule(1140);text('寻味 · 寻迹 · 寻长安',73,1185,23,ink,'bold')
 text(info.date,670,1185,20,ink,'normal',sans)
 text('线上探索与旅行计划纪念 · 不代表到访或官方证书',73,1217,16,'#6c604c','normal',sans)
 if(posterDownload)posterDownload.disabled=false
}
function openPoster(){
 if(!posterDialog){
  posterDialog=el('dialog','final-poster-dialog');posterDialog.setAttribute('aria-labelledby','final-poster-title')
  const head=el('header','final-poster-head'),title=el('h2','','我的长安 · 纪念海报');title.id='final-poster-title'
  head.append(title,button('关闭',()=>posterDialog.close(),'final-btn'))
  const actions=el('div','final-poster-actions'),red=button('朱砂长安',()=>{posterTemplate='red';red.setAttribute('aria-pressed','true');jade.setAttribute('aria-pressed','false');drawPoster()}),jade=button('青绿长安',()=>{posterTemplate='green';red.setAttribute('aria-pressed','false');jade.setAttribute('aria-pressed','true');drawPoster()})
  red.setAttribute('aria-pressed','true');jade.setAttribute('aria-pressed','false')
  const status=el('small','final-feedback');status.setAttribute('role','status')
  posterDownload=button('下载 PNG 海报 ↓',()=>{if(!posterCanvas)return;posterCanvas.toBlob(blob=>{if(!blob){status.textContent='导出失败，请重试';return}const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='我的长安纪念海报.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent='已发起本机图片下载。'},'image/png')},'final-btn primary');actions.append(red,jade,posterDownload,status)
  posterCanvas=el('canvas','final-poster-canvas');posterCanvas.setAttribute('aria-label','根据当前文化印章、旅行计划和收藏生成的纪念海报')
  posterDialog.append(head,actions,posterCanvas,el('p','final-poster-note','仅使用此浏览器中的探索记录生成，不上传图片或个人信息；记录不是实际到访证明。'))
  document.body.append(posterDialog)
 }
 closeChat();if(!posterDialog.open)posterDialog.showModal();drawPoster()
}
function init(){
 document.querySelectorAll('[data-final-demo]').forEach(b=>b.addEventListener('click',()=>run(demo)))
 document.querySelectorAll('[data-final-graph]').forEach(b=>b.addEventListener('click',()=>openGraph('tang')))
 document.querySelectorAll('[data-final-poster]').forEach(b=>b.addEventListener('click',openPoster))
 initPreferences()
 const graph=$('culture-graph');if(graph){if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();renderGraph()}},{rootMargin:'150px'});io.observe(graph)}else renderGraph()}
 if(new URLSearchParams(location.search).get('cloud')==='graph')openGraph('tang')
}
window.FinalJourney={profileForRequest,renderBundle,openGraph,openPoster,rememberProfile,clearMemory,profileText,makePosterData}
init()
