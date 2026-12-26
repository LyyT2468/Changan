// Original Chang'an food game: collection, combos, culture quiz and Xixi suggestions.
const canvas=document.getElementById('gameCanvas'),ctx=canvas.getContext('2d')
const $=id=>document.getElementById(id)
const foods=[
 {id:44,name:'肉夹馍',emoji:'🥙',fact:'馍夹上肉馅，便于拿着吃，是西安街头常见风味。'},
 {id:45,name:'biangbiang面',emoji:'🍜',fact:'宽厚的手工面条常配辣子，油泼时香气扑鼻。'},
 {id:46,name:'羊肉泡馍',emoji:'🥣',fact:'吃羊肉泡馍时，常要先把馍掰成小块再交给店家煮。'},
 {id:48,name:'凉皮',emoji:'🍝',fact:'凉皮常搭配黄瓜、面筋等，调入醋、辣椒油等调料。'},
 {id:49,name:'甑糕',emoji:'🍚',fact:'甑糕常用糯米与红枣等层层蒸制，是关中传统风味。'},
 {id:50,name:'豆花泡馍',emoji:'🥘',fact:'豆花与馍、调汤相搭配，是陕西地方风味之一。'}
]
const quizzes=[
 {q:'哪种美食通常需要先把馍掰成小块？',options:['羊肉泡馍','甑糕','凉皮'],correct:0,why:'泡馍常从掰馍开始，馍块大小影响汤汁吸收和口感。'},
 {q:'哪种美食常用糯米与红枣蒸制？',options:['肉夹馍','甑糕','biangbiang面'],correct:1,why:'甑糕属于蒸制点心，糯米与红枣带来软糯香甜的口感。'},
 {q:'哪种美食的宽面条较有辨识度？',options:['凉皮','豆花泡馍','biangbiang面'],correct:2,why:'biangbiang面的特色之一就是宽而有韧性的手工面条。'}
]
for(const f of foods){const img=new Image();img.onload=()=>{f.img=img};img.onerror=()=>{};const src=window.photoFor?.(f.id);if(src&&!src.includes('missing-photo'))img.src=src}
let score=0,combo=0,bestCombo=0,round=0,items=[],foodCounts={},playing=false,frame=0,elapsed=0,last=null,spawnAt=0,lastCatch=-Infinity,quizDone=false
const player={x:172,y:530,width:56,height:44},keys={ArrowLeft:false,ArrowRight:false},timeLimit=32
function best(){try{return +(localStorage.getItem('changan-food-best')||0)}catch{return 0}}
function saveBest(){if(score>best())try{localStorage.setItem('changan-food-best',String(score))}catch{}}
function updateHUD(){
 $('score').textContent=score;$('combo').textContent=combo;$('collection').textContent=Object.values(foodCounts).filter(x=>x).length+' / '+foods.length
 $('high-score').textContent=best();const left=foods.filter(f=>!foodCounts[f.name]);$('mission').textContent=left.length?'收集任务：'+left.slice(0,2).map(f=>f.name).join('、')+'…':'六味集齐！继续积累连击'
}
function spawn(){
 const missing=foods.filter(f=>!foodCounts[f.name]),pool=missing.length&&Math.random()<.62?missing:foods
 const f=pool[Math.floor(Math.random()*pool.length)],size=48
 items.push({...f,x:12+Math.random()*(canvas.width-size-24),y:134,w:size,h:size,speed:108+Math.random()*48+Math.min(54,elapsed*1.6)})
}
function drawBg(){
 const grad=ctx.createLinearGradient(0,0,0,canvas.height);grad.addColorStop(0,'#432820');grad.addColorStop(1,'#75432b');ctx.fillStyle=grad;ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#edc780';ctx.globalAlpha=.16;for(let i=0;i<11;i++){ctx.beginPath();ctx.arc(23+i*40,115+(i%2)*18,9,0,2*Math.PI);ctx.fill()}ctx.globalAlpha=1
 ctx.fillStyle='#35231d';ctx.fillRect(0,575,400,25);ctx.fillStyle='#ba895f';ctx.fillRect(0,573,400,3)
}
function drawItem(o){
 ctx.save();ctx.beginPath();ctx.arc(o.x+o.w/2,o.y+o.h/2,o.w/2,0,2*Math.PI);ctx.fillStyle='#fdf4dd';ctx.fill();ctx.clip()
 let painted=false;const img=foods.find(f=>f.id===o.id)?.img;if(img&&img.naturalWidth&&img.naturalHeight){try{const scale=Math.max(o.w/img.naturalWidth,o.h/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,o.x+(o.w-w)/2,o.y+(o.h-h)/2,w,h);painted=true}catch{}}if(!painted){ctx.font='34px sans-serif';ctx.fillStyle='#6b442f';ctx.fillText(o.emoji,o.x+3,o.y+35)}
 ctx.restore();ctx.strokeStyle='#e6c680';ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x+o.w/2,o.y+o.h/2,o.w/2,0,2*Math.PI);ctx.stroke()
 ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff4d7';ctx.fillText(o.name,o.x+o.w/2,o.y+o.h+13);ctx.textAlign='start'
}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='#e7b968';ctx.beginPath();ctx.ellipse(28,11,28,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff1c7';ctx.beginPath();ctx.ellipse(28,11,23,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b47b42';ctx.beginPath();ctx.moveTo(0,12);ctx.quadraticCurveTo(7,43,28,43);ctx.quadraticCurveTo(49,43,56,12);ctx.closePath();ctx.fill();ctx.fillStyle='#f4d58c';ctx.fillRect(11,35,34,3);ctx.restore()}
function intersects(o){return o.x<player.x+player.width&&o.x+o.w>player.x&&o.y<player.y+player.height&&o.y+o.h>player.y}
function draw(t){
 if(!playing)return
 // The RAF clock is self-contained. Never subtract a performance.now() value
 // from a RAF timestamp, and never let a suspended/negative frame reverse time.
 const dt=last===null?0:Math.max(0,Math.min(.10,(t-last)/1000||0));last=t
 elapsed=Math.min(timeLimit,elapsed+dt)
 $('countdown').textContent=Math.max(0,Math.min(timeLimit,Math.ceil(timeLimit-elapsed)))
 if(elapsed>=timeLimit){endGame();return}
 if(elapsed>=spawnAt){spawn();spawnAt=elapsed+Math.max(.48,.83-elapsed*.009)}
 if(keys.ArrowLeft)player.x-=320*dt;if(keys.ArrowRight)player.x+=320*dt
 player.x=Math.max(0,Math.min(canvas.width-player.width,player.x))
 drawBg()
 for(let i=items.length-1;i>=0;i--){const o=items[i];o.y+=o.speed*dt
  if(intersects(o)){const first=!foodCounts[o.name];foodCounts[o.name]++;combo=elapsed-lastCatch<2.6?combo+1:1;bestCombo=Math.max(combo,bestCombo);lastCatch=elapsed;score+=10+Math.min(5,combo-1)*3+(first?15:0);items.splice(i,1);updateHUD()}
  else if(o.y>canvas.height){items.splice(i,1);combo=0;updateHUD()}else drawItem(o)
 }
 drawPlayer();frame=requestAnimationFrame(draw)
}
function startGame(){
 stop();round++;score=0;combo=0;bestCombo=0;quizDone=false;foodCounts=Object.fromEntries(foods.map(f=>[f.name,0]))
 items=[];player.x=172;keys.ArrowLeft=keys.ArrowRight=false;playing=true;elapsed=0;last=null;lastCatch=-Infinity;spawnAt=.65
 $('start-overlay').classList.add('hidden');$('result-modal').classList.add('hidden');$('quiz').replaceChildren();updateHUD();$('countdown').textContent=timeLimit
 // First food is visible immediately, even while the local image is still loading.
 spawn();drawBg();for(const item of items)drawItem(item);drawPlayer();frame=requestAnimationFrame(draw)
}
function stop(){playing=false;cancelAnimationFrame(frame)}
function endGame(){
 stop();saveBest();updateHUD();$('result-modal').classList.remove('hidden')
 const sorted=foods.slice().sort((a,b)=>foodCounts[b.name]-foodCounts[a.name]),fav=sorted[0],total=Object.values(foodCounts).reduce((a,b)=>a+b,0),collected=Object.values(foodCounts).filter(Boolean).length
 $('result-score').textContent=score+' 分 · '+collected+' 种风味 · 最长连击 '+bestCombo
 $('favorite-food').textContent=total?fav.name:'暂无'
 $('ai-recommendation').textContent=total?fav.fact+' 西西正在补充游览建议……':'再挑战一次，试着接住更多不同的西安风味！'
 if(total){try{localStorage.setItem('xixi-food-profile',JSON.stringify({food:fav.name,counts:foodCounts}))}catch{}}
 const q=quizzes[Math.floor(Math.random()*quizzes.length)],quiz=$('quiz'),title=document.createElement('strong');title.textContent='风味小考 · '+q.q;quiz.append(title)
 q.options.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.addEventListener('click',()=>{if(quizDone)return;quizDone=true;for(const b of quiz.querySelectorAll('button'))b.disabled=true;const ok=i===q.correct;if(ok){score+=30;saveBest();updateHUD();$('result-score').textContent=score+' 分（含知识奖励） · '+collected+' 种风味'}const p=document.createElement('p');p.textContent=(ok?'答对！加 30 分。':'正确答案：'+q.options[q.correct]+'。')+q.why;quiz.append(p)});quiz.append(b)})
 if(total){
  const thisRound=round,ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000)
  fetch('/api/food',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({food:fav.name}),signal:ctl.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{if(round===thisRound)$('ai-recommendation').textContent=fav.fact+' '+(data.answer||'可在吃西安板块继续了解。')}).catch(()=>{if(round===thisRound)$('ai-recommendation').textContent=fav.fact+' 可在吃西安板块探索这道美食。'}).finally(()=>clearTimeout(timer))
 }
}
window.startGame=startGame;window.resetGame=startGame
document.addEventListener('keydown',e=>{if(playing&&e.key in keys){e.preventDefault();keys[e.key]=true}})
document.addEventListener('keyup',e=>{if(e.key in keys)keys[e.key]=false})
function move(e){if(!playing)return;const r=canvas.getBoundingClientRect();player.x=Math.max(0,Math.min(canvas.width-player.width,(e.clientX-r.left)*canvas.width/r.width-player.width/2))}
canvas.style.touchAction='none';canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);move(e)});canvas.addEventListener('pointermove',e=>{move(e)})
window.addEventListener('blur',()=>{keys.ArrowLeft=keys.ArrowRight=false});window.addEventListener('pagehide',stop);drawBg();drawPlayer();$('high-score').textContent=best()
