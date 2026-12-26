// 只保留一个入口。拖拽超过阈值不触发导航，跨页面沿用相对坐标。
(()=>{
 if(window.self!==window.top||document.getElementById('cloud-tour'))return
 const button=document.createElement('div')
 button.id='cloud-tour';button.setAttribute('role','button');button.tabIndex=0;button.title='长安云游 · 拖动可移动，点击定位主站的云游功能'
 button.setAttribute('aria-label',button.title)
 const root=button.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{all:initial!important;position:fixed!important;display:block!important;width:72px!important;height:94px!important;touch-action:none!important;cursor:grab!important;user-select:none!important;z-index:99998!important;appearance:none!important;filter:drop-shadow(0 5px 9px #31160042)!important;left:var(--cloud-x)!important;top:var(--cloud-y)!important}
 :host(:focus-visible){outline:3px solid #d4a552!important} :host(:active){cursor:grabbing!important}
 *{box-sizing:border-box;pointer-events:none}b{display:grid;place-items:center;width:64px;height:78px;margin:5px 4px;background:#8c3d2c;color:#fff0d1;border:4px double #e6c78f;border-radius:9px;font:600 19px/1.3 KaiTi,serif;letter-spacing:3px;text-align:center;box-shadow:0 3px 9px #38231855}:host(:hover) b{background:#a65036}
 @media(max-width:760px){:host{width:50px!important;height:60px!important}b{width:46px;height:54px;margin:2px;font-size:14px;letter-spacing:1px}}
 :host([hidden]){display:none!important}</style><b>长安<br>云游</b>`
 document.body.append(button)
 let point=[1,.39],drag=null,moved=false
 const key='changan.tour.position',clamp=n=>Math.min(Math.max(0,n),1)
 try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))point=v.map(clamp)}catch{}
 function place(x,y){
   if(document.getElementById('landing')&&innerWidth<=760){button.style.setProperty('--cloud-x',Math.max(0,innerWidth-130)+'px');button.style.setProperty('--cloud-y','2px');return}
   const r=button.getBoundingClientRect(),w=Math.max(1,innerWidth-r.width-32),h=Math.max(1,innerHeight-r.height-32)
   if(x!=null)point=[clamp((x-16)/w),clamp((y-16)/h)]
   button.style.setProperty('--cloud-x',16+point[0]*w+'px')
   button.style.setProperty('--cloud-y',16+point[1]*h+'px')
 }
 place();addEventListener('resize',()=>place());addEventListener('pageshow',()=>{
   try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))point=v.map(clamp)}catch{}
   place()
 })
 button.onpointerdown=e=>{
   if(document.getElementById('landing')&&innerWidth<=760)return
   if(!e.isPrimary||e.button!==0)return
   const r=button.getBoundingClientRect();moved=false
   drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top,id:e.pointerId}
   button.setPointerCapture(e.pointerId)
 }
 button.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.hypot(x,y)>5)moved=true
   if(moved)place(drag.left+x,drag.top+y)
 }
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(drag?.id!==e.pointerId)return
   drag=null
   try{localStorage.setItem(key,JSON.stringify(point))}catch{}
 }
 button.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();button.click()}
 }
 const menu=document.createElement('div');menu.id='cloud-tour-menu';menu.hidden=true
 menu.setAttribute('role','menu');menu.setAttribute('aria-label','长安云游快捷入口')
 menu.style.cssText='position:fixed;z-index:99999;width:210px;padding:10px;border:1px solid #c9ac7c;border-radius:10px;background:#fff8e9;color:#6f3a28;box-shadow:0 8px 22px #33211640;font:14px system-ui'
 document.body.append(menu)
 const hall=document.createElement('a');hall.textContent='三维展厅';hall.href='/v8/hall.html';hall.setAttribute('role','menuitem');hall.style.cssText='display:block;color:inherit;text-decoration:none;padding:10px 8px;border-bottom:1px solid #dfceb1';menu.append(hall);const studyLink=hall.cloneNode(false);studyLink.textContent='西西双模型研学';studyLink.href='/v50/index.html';menu.append(studyLink);menu.style.maxHeight='85vh';menu.style.overflowY='auto';const entries=[['照片环廊与三维','places','gallery','360-viewer'],['馆藏文物与识别','culturalRelic','scan','mc-scan'],['景点门票','places','tickets','placeGrid'],['演出预约','heritage','performances','mc-performances'],['我的旅行手账','passport','journal','mc-journal']]
 for(const [name,page,key,target] of entries){
   const a=document.createElement('a');a.textContent=name;a.href='/长安一眼千年.html?page='+page+'&cloud='+key;a.setAttribute('role','menuitem')
   a.style.cssText='display:block;color:inherit;text-decoration:none;padding:10px 8px;border-radius:5px;border-bottom:1px solid #dfceb1'
   a.onclick=async e=>{
    menu.hidden=true
    if(location.pathname.includes('长安一眼千年')||typeof window.changePage==='function'){
     e.preventDefault();await window.changePage?.(page)
     const el=document.getElementById(target);if(el){if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}
    }
   };menu.append(a)
 }
 menu.style.maxHeight='calc(100dvh - 16px)';menu.style.overflowY='auto';menu.style.boxSizing='border-box';
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menu.hidden=true;button.focus()}});
 function hide(e){if(!menu.contains(e.target)&&e.target!==button)menu.hidden=true}
 document.addEventListener('click',hide)
 addEventListener('resize',()=>menu.hidden=true)
 button.onclick=e=>{
   e.stopPropagation()
   if(moved&&e.detail){moved=false;return}
   const was=menu.hidden;menu.hidden=!was
   if(was&&innerWidth<=760&&document.getElementById('landing')){menu.style.left=(innerWidth-222)+'px';menu.style.top='64px';menu.style.maxHeight='calc(100dvh - 74px)';return}
   if(was){const r=button.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,r.left>218?r.left-218:r.right+8))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-menu.getBoundingClientRect().height-8,r.top))+'px'}
 }
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='/mobile51.css';document.head.append(css)
 const main=document.getElementById('navLinks')
 if(main && document.getElementById('atmosphereControls')){
   const mq=matchMedia('(max-width:760px), (max-height:500px) and (pointer:coarse)')
   const music=document.getElementById('atmosphereControls')
   const marker=document.createComment('music')
   music.before(marker)
   const bar=document.createElement('nav')
   bar.id='phone51';bar.setAttribute('aria-label','手机快捷导航')
   const tabs=[
     ['首页','home','M3 10 12 3 21 10 M5 9V21H10V14H14V21H19V9'],
     ['古迹','places','M3 20H21 M6 19V12 M12 19V12 M18 19V12 M2 11H22L16 7H8Z M6 6H18L12 2Z'],
     ['展厅','hall','M12 2 22 8V17L12 22 2 17V8Z M2 8 12 13 22 8 M12 13V22'],
     ['西西','xixi','M4 18 3 22 9 19C24 22 26 3 12 3 3 3 0 11 4 18Z M8 10H9 M15 10H16 M9 14Q12 17 15 14'],
     ['云游','cloud','M7 19H17A5 5 0 0 0 18 9A7 7 0 0 0 5 10C0 11 1 19 7 19Z M8 14H15']
   ]
   for(const [title,id,d] of tabs){
     const el=document.createElement('button');el.type='button';el.dataset.tab=id
     el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'+title
     el.onclick=e=>{
       e.stopPropagation()
       if(id==='cloud'){moved=false;button.click();return}
       menu.hidden=true
       if(id==='hall')location.assign(hall.href)
       else if(id==='xixi')document.getElementById('xx-launch')?.click()
       else {main.querySelector('a[aria-label="'+(id==='home'?'首页':'游古迹')+'"]')?.click();window.scrollTo(0,0)}
     }
     bar.append(el)
   }
   document.body.append(bar)
   const sync=()=>{
     const page=new URLSearchParams(location.search).get('page')||'home'
     for(const el of bar.children)el.setAttribute('aria-current',el.dataset.tab===page?'page':'false')
     bar.lastChild.setAttribute('aria-expanded',String(!menu.hidden))
   }
   new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['hidden']})
   new MutationObserver(sync).observe(main,{subtree:true,attributes:true,attributeFilter:['class','aria-current']})
   addEventListener('popstate',sync)
   const layout=()=>{
     menu.hidden=true
     document.body.classList.toggle('phone-layout',mq.matches)
     if(mq.matches){menu.append(music);button.hidden=true}
     else {marker.after(music);button.hidden=false;place()}
     sync()
   }
   mq.addEventListener('change',layout);layout()
 }
})()
