(() => {
'use strict';
const $=id=>document.getElementById(id), e=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const button=(label,fn)=>{const b=e('button','v6-button',label);b.type='button';b.onclick=fn;return b;};
const sources='https://whc.unesco.org/en/list/1442/maps/';
const eras=[
 {name:'秦',date:'公元前221年—前207年',title:'秦风 · 帝国初立',text:'秦始皇陵及兵马俑，见证统一帝国的制度与工艺。秦代都城咸阳与今天西安的城市范围并不完全相同。',source:'https://whc.unesco.org/en/list/441',sourceText:'世界遗产中心 · 秦始皇陵',question:'秦始皇陵与兵马俑有哪些历史价值？',art:'qin',artLabel:'秦 · 咸阳宫阙想象画卷',fallback:'qin-today',fallbackLabel:'秦俑博物馆主题 · AI示意图',today:'秦俑博物馆 · 项目实景照片'},
 {name:'汉',date:'公元前202年—公元220年（两汉）',title:'汉韵 · 长安肇始',text:'西汉长安城的未央宫遗址，是丝绸之路长安—天山廊道遗产点之一。遗址所处的历史都城范围与现代城区有别。',source:sources,sourceText:'世界遗产中心 · 未央宫遗址',question:'西汉长安城未央宫遗址有什么历史意义？',art:'han',artLabel:'汉 · 未央宫主题画卷',fallback:'han-today',fallbackLabel:'未央宫遗址公园主题 · AI示意图',today:'未央宫遗址公园 · 项目实景照片'},
 {name:'唐',date:'618—907年',title:'盛唐 · 万国来朝',text:'大明宫遗址、大雁塔和小雁塔均列入丝绸之路长安—天山廊道遗产名录。通过宫城与寺塔，理解唐长安的城市生活与文化交流。',image:'传智杯图片收集/建筑/大雁塔/1792585184774.png',source:sources,sourceText:'世界遗产中心 · 丝绸之路遗产点',question:'大明宫和大雁塔如何体现唐代长安的文化？',art:'tang',artLabel:'唐 · 宫阙与盛世长安主题画卷',fallback:'tang-today',fallbackLabel:'大雁塔主题 · AI示意图',today:'大雁塔 · 项目实景照片'},
 {name:'明',date:'1368—1644年',title:'明城 · 城垣与街巷',text:'今天西安城墙主体形成于明代，城楼、城门、瓮城与街巷共同构成古城独特的空间格局。它与唐长安的城墙并非同一范围。',image:'传智杯图片收集/建筑/西安城墙/31c6a19799398bf318d1790a6487743c.png',source:'https://touch.piao.qunar.com/touch/detail.htm?id=23613',sourceText:'去哪儿旅行 · 西安城墙参观信息',question:'现在的西安城墙和唐长安城墙有什么区别？',art:'ming',artLabel:'明 · 城门与古城街巷主题画卷',fallback:'ming-today',fallbackLabel:'西安城墙主题 · AI示意图',today:'西安城墙 · 项目实景照片'},
 {name:'今',date:'当代',title:'今朝 · 一城烟火',text:'从古迹、博物馆到非遗和市井美食，长安文化在今天的城市生活中延续。选择一处想探索的文化资源，让西西为你讲解。',image:'传智杯图片收集/建筑/大唐不夜城/ef00bc319568c72b1a4d8d2a6b9daa6f.jpg',source:'https://piao.qunar.com/ticket/detail_189381.html',sourceText:'去哪儿旅行 · 大唐不夜城游览信息',question:'第一次来西安可以怎样了解古今文化？',art:'now',artLabel:'今 · 古今相融的城市生活画卷',today:'大唐不夜城 · 项目实景照片',fallback:'now-night',fallbackLabel:'今 · 市井夜色主题 · AI插画'}];
const artPath=key=>'xixi-assets/eras/'+key+'.webp';
const root=$('v7-time');
if(root){
 root.innerHTML='<div class="v7-time-heading"><div><span>CHANG’AN · ACROSS TIME</span><h3 id="v7-time-title">古今长安 · 时空画卷</h3><p>循着朝代，认识一座城的文化变迁。</p></div><span class="v7-seal">千年<br>长安</span></div><div class="v7-era-tabs" role="group" aria-label="选择朝代"></div><div class="v7-era-content"></div>';
 const tabs=root.querySelector('.v7-era-tabs'),body=root.querySelector('.v7-era-content');
 let selected=2;
 function render(i){
  selected=i;const a=eras[i];
  tabs.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  body.replaceChildren();
  const left=e('div','v7-era-visual'),figure=e('figure','v7-visual-frame'),stage=e('div','v7-compare-stage');
  const ancient=e('img','v7-era-image v7-era-ancient'),modern=e('img','v7-era-image v7-era-modern');
  const divider=e('div','v7-compare-divider'),grip=e('span','v7-compare-grip','‹ ›');
  const caption=e('figcaption','v7-visual-caption');
  const leftLabel=e('span','v7-compare-left');
  const rightLabel=e('span','v7-compare-right');
  const slider=e('input','v7-compare-slider');
  slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value='50';
  slider.setAttribute('aria-label','古今画卷对比滑杆：向左展示更多今日风貌，向右展示更多历史画卷');
  const sub=e('small','v7-era-note','左侧为 AI 历史主题艺术画卷，非考古复原。拖动滑杆或图中分界线即可对比。');
  let usingPhoto=false;
  function showFallback(){
   usingPhoto=false;modern.src=artPath(a.fallback);modern.alt=a.fallbackLabel;
   rightLabel.textContent='右：'+a.fallbackLabel;
  }
  ancient.src=artPath(a.art);ancient.alt=a.artLabel+'（AI艺术插画）';
  ancient.draggable=false;modern.draggable=false;
  leftLabel.textContent='左：'+a.artLabel+' · AI插画';
  // Each era always has its own local fallback. Real images automatically replace it if available.
  showFallback();
  modern.onerror=()=>{if(usingPhoto){showFallback();}else{modern.alt='今日风貌备用素材未找到，请完整解压新版。';}};
  function updateSplit(value){
   const split=Math.max(0,Math.min(100,Math.round(Number(value)||0)));
   slider.value=String(split);stage.style.setProperty('--split',split+'%');
   slider.setAttribute('aria-valuetext','历史画卷 '+split+'%，今日风貌 '+(100-split)+'%');
  }
  slider.addEventListener('input',()=>updateSplit(slider.value));
  let dragging=null;
  function moveAt(clientX){const r=stage.getBoundingClientRect();if(r.width>0)updateSplit((clientX-r.left)/r.width*100);}
  stage.addEventListener('pointerdown',ev=>{if(!ev.isPrimary||(ev.pointerType==='mouse'&&ev.button!==0))return;dragging=ev.pointerId;stage.setPointerCapture?.(ev.pointerId);moveAt(ev.clientX);});
  stage.addEventListener('pointermove',ev=>{if(dragging===ev.pointerId)moveAt(ev.clientX);});
  function endDrag(ev){if(dragging===ev.pointerId){dragging=null;if(stage.hasPointerCapture?.(ev.pointerId))stage.releasePointerCapture(ev.pointerId);}}
  stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);stage.addEventListener('lostpointercapture',()=>dragging=null);
  divider.setAttribute('aria-hidden','true');divider.append(grip);
  stage.append(ancient,modern,divider);caption.append(leftLabel,rightLabel);figure.append(stage,caption);left.append(figure,slider,sub);
  updateSplit(50);
  // Optional user photo overrides (including Qin and Han) stay independent and never reuse other eras' images.
  const candidates=[a.image,a.art==='tang'?null:artPath(a.art+'-real')].filter(Boolean);
  function probePhoto(index){
   if(index>=candidates.length||!left.isConnected)return;
   const probe=new Image(),path=candidates[index];probe.dataset.eraProbe='true';
   probe.onload=()=>{if(!left.isConnected)return;usingPhoto=true;modern.src=path;modern.alt=a.today;rightLabel.textContent='右：'+a.today;};
   probe.onerror=()=>probePhoto(index+1);
   probe.src=path;
  }
  const info=e('div','v7-era-info');
  info.append(e('small','',a.date),e('h4','',a.title),e('p','',a.text));
  const link=e('a','',a.sourceText+' ↗');link.href=a.source;link.target='_blank';link.rel='noopener noreferrer';
  info.append(link,button('让西西讲给我听 →',()=>{
   const d=$('xx-dialog');if(!d?.open)$('xx-launch')?.click();
   const input=$('xx-input');if(input){input.value=a.question;input.focus();}
  }));
  body.append(left,info);probePhoto(0);
 }
 eras.forEach((a,i)=>tabs.append(button(a.name,()=>render(i))));
 render(selected);
}
async function post(path,b){const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(22000)});const d=await r.json();if(!r.ok)throw Error(d.error||'请求未完成');return d;}
function saveButton(plan){const b=button('保存到我的行程',async()=>{b.disabled=true;try{await window.ChanganAccount.saveTrip(plan);b.textContent='已保存到个人中心';}catch(err){b.textContent='保存行程';alert(err.message);}finally{b.disabled=false;}});return b;}
function dayTools(plan,i,rerender){const wrap=e('details','v7-daytools');wrap.append(e('summary','','调整当天景点 / 校验交通时间'));const form=e('div','v7-dayform'),day=plan.days[i],list=e('div','v7-day-editor');function changed(){plan.mode='edited';plan.notice='用户手动调整，需重新核验交通及开放情况。';window.V6.setPlan(plan);const card=wrap.closest('.v6-plan-card');if(card)card.querySelector('.v6-plan-mode').textContent='用户调整后的参考行程';const label=$('routeResult')?.querySelector('.xx-plan-label');if(label&&$('routeResult').contains(wrap))label.textContent='用户调整行程｜'+plan.summary;rerender();}for(let j=0;j<day.stops.length;j++){const row=e('div','v7-stop-edit');const name=e('input');name.maxLength=100;name.value=day.stops[j].title;name.setAttribute('aria-label','第'+(j+1)+'站景点名称');row.append(e('span','',day.stops[j].time),name,button('替换',()=>{const n=name.value.trim();if(n&&n!==day.stops[j].title){day.stops[j].title=n;day.stops[j].text='用户更换的地点，需重新核对行程。';changed();}}));if(j>0)row.append(button('↑',()=>{const a=day.stops[j],z=day.stops[j-1];[a.title,z.title]=[z.title,a.title];[a.text,z.text]=[z.text,a.text];changed();}));list.append(row);}form.append(list);const mode=e('select');mode.append(new Option('驾车','driving'),new Option('步行','walking'));mode.setAttribute('aria-label','交通方式');const out=e('div','v7-check-result');const check=button('检查当天交通时间',async()=>{check.disabled=true;out.textContent='正在查询分段交通…';try{const d=await post('day-check',{stops:day.stops,travel:mode.value});out.replaceChildren(e('p','',d.reason));for(const l of d.checks)out.append(e('p',l.status==='conflict'?'v7-conflict':'',l.label));}catch(err){out.textContent=err.message;}finally{check.disabled=false;}});form.append(mode,check,out,e('small','','仅检查两站间隔是否足以覆盖交通，不代表已核验游览时间或营业情况。'));wrap.append(form);return wrap;}
window.V7={dayTools,saveButton};
window.addEventListener('changan-account-changed',()=>{const d=$('xx-dialog');if(d?.open)d.close();});
})();
