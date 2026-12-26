/* Local cultural gift atlas; details and 西西 share the same catalog identifiers. */
const $=id=>document.getElementById(id)
const el=(tag,cls='',txt='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
const atlas=$('gift-atlas')
const cards=[...document.querySelectorAll('.atlas-card')]
let data=new Map(),selected='all',expanded=false,dialog,returnFocus
const catalog=fetch('/v8/gift-catalog.json?v=28').then(res=>{if(!res.ok)throw Error('catalog');return res.json()}).then(items=>{data=new Map(items.map(p=>[p.id,p]));return data})
// Do not fail other pages when the optional atlas fails.
catalog.catch(()=>{})
function btn(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b}
function anchor(label,url){const a=el('a','atlas-map',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function mapURL(p){return 'https://uri.amap.com/search?'+new URLSearchParams({keyword:p.keyword,city:p.city,view:'map',src:'changan-gifts',callnative:'0'})}
function art(p){const a=el('div','gift-art gift-art-'+p.art);a.setAttribute('role','img');a.setAttribute('aria-label',p.name+' · AI风格示意');return a}
function collected(p){try{return JSON.parse(localStorage.getItem('v8collect')||'[]').includes(p.name)}catch{return false}}
function collectBtn(p){const b=btn('','gift-collect-detail',()=>{if(window.MainCloud?.collect(p.name))refresh()});const refresh=()=>{let yes=collected(p);b.textContent=yes?'已收入手账 ✓':'收入旅行手账';b.setAttribute('aria-pressed',String(yes))};b.dataset.detailCollect=p.id;refresh();return b}
function updateCollect(){for(const b of document.querySelectorAll('[data-detail-collect]')){const p=data.get(b.dataset.detailCollect);if(p){let yes=collected(p);b.textContent=yes?'已收入手账 ✓':'收入旅行手账';b.setAttribute('aria-pressed',String(yes))}}}
function section(title,text){const box=el('section','gift-detail-part');box.append(el('h3','',title),el('p','',text));return box}
function status(msg){const p=$('gift-rec-status');if(p)p.textContent=msg}
function ask(q){if(!window.XixiGiftAsk){status('西西尚未加载，请稍后重试。');return false}if(!window.XixiGiftAsk(q)){status('西西正在处理其他任务或附件，请稍后重试。');return false}status('已发送给西西。');return true}
function initDialog(){
 if(dialog)return
 dialog=el('dialog','gift-detail-dialog');dialog.id='gift-detail';dialog.setAttribute('aria-labelledby','gift-detail-title')
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{returnFocus?.focus?.();returnFocus=null})
 document.body.append(dialog)
}
async function openGift(id,trigger){
 try{await catalog}catch{status('图鉴数据暂未加载，请通过新版启动器打开网站。');return}
 const p=data.get(id);if(!p)return;initDialog();returnFocus=trigger||document.activeElement
 // Close the chat modal before opening gift details so the focus trap is never stacked.
 const current=[...document.querySelectorAll('dialog[open]')].find(d=>d!==dialog)
 if(current)current.close()
 const header=el('header','gift-modal-header'),k=el('span','gift-kicker','陕西风物 · '+p.category),title=el('h2','',p.name);title.id='gift-detail-title'
 const name=el('div');name.append(k,title,el('p','',p.origin));header.append(name,btn('×','gift-modal-close',()=>dialog.close()));header.lastChild.setAttribute('aria-label','关闭特产详情')
 const content=el('div','gift-modal-content'),left=el('div','gift-modal-visual'),right=el('div','gift-modal-copy')
 left.append(art(p),el('small','','AI 风格示意 · 非实物商品照片'),el('blockquote','',p.summary))
 right.append(section('风物故事',p.story),section('特色与工艺',p.features),section('适合送给谁',p.gift),section('选购与携带',p.tips))
 const locations=el('section','gift-detail-part gift-buyers');locations.append(el('h3','','去哪买'))
 for(const row of p.buyers){const line=el('div','gift-buyer'),copy=el('div');copy.append(el('strong','',row.label),el('p','',row.note));line.append(copy,anchor('高德查找 ↗',mapURL(row)));locations.append(line)}
 locations.append(el('small','','地图搜索方向，实际商品、营业时间、价格及库存以商家为准。'))
 const sources=el('div','gift-detail-source');sources.append(el('span','','文化资料：'),anchor(p.source.label+' ↗',p.source.url));right.append(locations,sources);content.append(left,right)
 const actions=el('footer','gift-modal-actions');actions.append(collectBtn(p),btn('问西西推荐类似礼物 →','gift-ask-similar',()=>{dialog.close();ask('我想找类似'+p.name+'的陕西伴手礼，请推荐适合送人的其他礼物。')}),btn(current?'返回西西':'返回图鉴','gift-return-atlas',()=>{dialog.close();if(current)window.XixiAsk?.('')}))
 dialog.replaceChildren(header,content,actions);if(!dialog.open)dialog.showModal();header.lastChild.focus();dialog.scrollTop=0
}
function apply(){
 const q=($('gift-search')?.value||'').trim().toLowerCase()
 let count=0,visible=0
 for(const card of cards){
  const p=data.get(card.dataset.giftId)
  const hay=[card.textContent,p?.origin,p?.aliases?.join(' ')].join(' ').toLowerCase()
  const match=(selected==='all'||[card.dataset.giftArea,card.dataset.giftCategory].includes(selected))&&(!q||hay.includes(q))
  if(match)count++
  const show=match&&(expanded||selected!=='all'||q||count<=8)
  card.hidden=!show;if(show)visible++
 }
 $('gift-more').hidden=selected!=='all'||!!q||count<=8
 $('gift-more').textContent=expanded?'收起更多 ↑':'展开全部 14 件 ↓'
 $('gift-empty').hidden=!!count
 $('gift-filter-result').textContent='展示 '+visible+' / '+count+' 件'
}
if(atlas){
 atlas.querySelectorAll('[data-gift-filter]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.giftFilter;atlas.querySelectorAll('[data-gift-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));apply()}))
 $('gift-search').addEventListener('input',apply)
 $('gift-more').addEventListener('click',()=>{expanded=!expanded;apply();if(!expanded)atlas.scrollIntoView({block:'start'})})
 $('gift-recommend').addEventListener('submit',e=>{e.preventDefault();ask('请推荐西安或陕西伴手礼送给'+$('gift-recipient').value+'，偏好：'+$('gift-preference').value+'。'+$('gift-extra').value.trim()+'。请推荐适合送人的特产、理由和购买地点。')})
 catalog.then(()=>apply()).catch(()=>{})
}
document.addEventListener('click',e=>{
 const control=e.target.closest('[data-gift-detail]')
 if(control){e.preventDefault();openGift(control.dataset.giftDetail,control);return}
 const c=e.target.closest('#changan-gifts .gift-card')
 if(c&&!e.target.closest('a,button'))openGift(c.dataset.giftId,c.querySelector('[data-gift-detail]'))
})
window.addEventListener('changan:collection',updateCollect);window.addEventListener('storage',updateCollect)
async function renderRecommendations(host,records){
 if(!Array.isArray(records)||!records.length)return
 try{await catalog}catch{return}
 const list=el('div','gift-chat-cards')
 for(const r of records){const p=data.get(r.id);if(!p)continue;const card=el('article','gift-chat-card'),pic=art(p),body=el('div');body.append(el('strong','',p.name),el('small','',p.origin),el('p','',String(r.reason||p.gift).slice(0,240)),btn('查看详情与购买点 →','gift-chat-link',e=>openGift(p.id,e.currentTarget)));card.append(pic,body);list.append(card)}
 if(list.children.length){host.append(list);const a=el('a','gift-chat-atlas','打开陕西特产图鉴 →');a.href='长安一眼千年.html?page=passport&cloud=gifts';host.append(a)}
}
window.GiftGuide={openGift,renderRecommendations}
