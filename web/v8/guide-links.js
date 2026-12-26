/* Allowlisted, local navigation. Model text cannot supply a destination URL or
   execute a booking, save, page action, or external call without a click. */
import {tickets} from './catalog.js'
let records=[];const readiness=fetch('/v8/guide-targets.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{if(Array.isArray(data))records=data;return records}).catch(()=>[])
const el=(tag,cls='',txt='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
const button=(text,action,primary=false)=>{const b=el('button','guide-link'+(primary?' guide-primary':''),text);b.type='button';b.onclick=action;return b}
const external=(text,url)=>{const a=el('a','guide-link',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
const lookup=id=>records.find(r=>r.id===Number(id))
export function matchName(name){
 const norm=s=>String(s).toLowerCase().replace(/[\s·（）()、，,:：]/g,'')
 const q=norm(name)
 const matches=records.flatMap(r=>[r.title,...r.aliases].map(a=>({r,a:norm(a)}))).filter(x=>x.a&&q.includes(x.a)).sort((a,b)=>b.a.length-a.a.length)
 return matches[0]?.r
}
const closeGuide=()=>{const dlg=document.getElementById('xx-dialog');if(dlg?.open)dlg.close()}
export async function jump(page,section){
 closeGuide();await window.changePage?.(page)
 if(section)window.MainCloud?.focusTarget?.(section)
}
export async function openTarget(id,mode='detail'){
 await readiness;const target=lookup(id);if(!target)return false
 if(target.kind==='place'){
  await jump('places')
  if(mode==='gallery'&&target.gallery)return window.MainCloud?.openGallery?.(target.id)
  return window.MainCloud?.openPlace?.(target.id,mode==='model')
 }
 if(target.kind==='relic'){await jump('culturalRelic');window.MainCloud?.openRelic?.(target.id,mode==='model');return true}
 if(target.kind==='heritage'){
  await jump('heritage')
  const card=document.querySelector('[data-heritage-detail="'+target.key+'"]')
  if(card){card.querySelector('summary')?.click();card.scrollIntoView({block:'center'})}
  else window.MainCloud?.focusTarget?.('heritage')
  return true
 }
 if(target.kind==='food'){
  await jump('food')
  const node=[...document.querySelectorAll('#foodGrid .food-card')].find(c=>c.querySelector('h3')?.textContent?.trim()===target.title)
  node?.scrollIntoView({block:'center'});return true
 }
 return false
}
function addCollect(row,item){
 const b=button('贴入手账',()=>{if(window.MainCloud?.collect?.(item.title)){b.textContent='已贴入手账';b.disabled=true}})
 row.append(b)
}
const provenance={named:'你提到的展项',plan:'行程中的展项',source:'相关资料导览',vision:'识图候选 · 请比对实物'}
export async function render(host,items,opts={}){
 await readiness
 if(!host||!Array.isArray(items))return
 const accepted=items.filter((x,i)=>lookup(x?.id)&&Object.hasOwn(provenance,x.relation)&&items.findIndex(y=>y?.id===x.id)===i).slice(0,4)
 if(!accepted.length)return
 const section=el('section','guide-discovery')
 section.append(el('h4','',opts.vision?'可能相关的站内展品':'继续探索 · 站内联动'))
 if(opts.vision)section.append(el('p','guide-disclaimer','依据识图回复的名称检索，并非鉴定结论；请与馆藏介绍、照片核对。'))
 for(const item of accepted){
  const t=lookup(item.id),card=el('article','guide-target'),head=el('div','guide-target-label')
  head.append(el('strong','',t.title),el('small','',provenance[item.relation]))
  const row=el('div','guide-actions')
  row.append(button(t.kind==='heritage'?'进入非遗':t.kind==='food'?'查看美食':'查看详情',()=>openTarget(t.id),true))
  if(t.kind==='place'||t.kind==='relic')row.append(button('观看三维',()=>openTarget(t.id,'model')))
  if(t.gallery)row.append(button('照片环廊',()=>openTarget(t.id,'gallery')))
  if(t.kind==='place'){
   const ticket=tickets.find(x=>x.id===t.id);if(ticket)row.append(external([7,8].includes(t.id)?'游览信息 ↗':'门票预约 ↗',ticket.url))
   row.append(external('高德地图 ↗','https://uri.amap.com/search?'+new URLSearchParams({keyword:t.title,city:'西安',view:'map',src:'changan-guide',callnative:'0'})))
  }
  if([13,15,19].includes(t.id))row.append(button('体验非遗小游戏',()=>jump('heritage','heritage')))
  if(t.kind!=='heritage')addCollect(row,t)
  card.append(head,row);section.append(card)
 }
 section.append(button('打开旅行纪念册 →',()=>jump('passport','journal')))
 host.append(section)
}
export function receipt(host,info){
 if(!info||!Array.isArray(info.steps)||!info.steps.length)return
 const box=el('details','guide-receipt'),summary=el('summary','','本次任务执行记录 · '+info.steps.length+' 步')
 const mode={ai:'在线知识讲解',app:'百炼应用讲解',local:'本地资料',tool:'工具任务结果'}[info.mode]||'任务结果'
 box.append(summary,el('p','',mode+' · 前端等待 '+Math.max(0,Number(info.seconds)||0).toFixed(1)+' 秒'))
 const list=el('ol');for(const step of info.steps.slice(0,18))if(typeof step==='string')list.append(el('li','',step.slice(0,180)))
 box.append(list);host.append(box)
}
export function planStop(host,title){
 const item=matchName(title);if(!item||item.kind!=='place')return
 const row=el('div','guide-plan-links'),t=tickets.find(x=>x.id===item.id)
 row.append(button('景点详情',()=>openTarget(item.id)),button('三维',()=>openTarget(item.id,'model')))
 if(t)row.append(external([7,8].includes(item.id)?'游览信息 ↗':'预约 ↗',t.url))
 host.append(row)
}
window.GuideLinks={render,receipt,openTarget,jump,matchName,planStop,ready:readiness}
for(const b of document.querySelectorAll('[data-guide-prompt]'))b.addEventListener('click',()=>window.XixiAsk?.(b.dataset.guidePrompt))
window.addEventListener?.('v32-open-target',e=>{if(Number.isInteger(e.detail))void openTarget(e.detail)});
const studyTarget=Number(new URLSearchParams(globalThis.location?.search||'').get('studyTarget'));
if(studyTarget>0){window.addEventListener('load',()=>{void openTarget(studyTarget)},{once:true});}
