// Original interactive heritage activities, with locally saved best scores.
const host=document.querySelector('.heritage-intro')
if(host)createHeritageGames(host)
function createHeritageGames(host){
 const make=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
 const btn=(text,fn,cls='hg-button')=>{const e=make('button',cls,text);e.type='button';e.addEventListener('click',fn);return e}
 const section=make('section','hg-workshop');section.id='heritage-games'
 const heading=make('div','hg-head'),meta=make('small','','非遗互动体验'),h2=make('h2','','长安小戏台'),intro=make('p','','动动手，认识舞台、影偶和剪纸的技艺。')
 heading.append(meta,h2,intro)
 const nav=make('div','hg-tabs'),panel=make('div','hg-panel'),best=make('div','hg-best'),live=make('div','hg-live');live.setAttribute('aria-live','polite');panel.append(live)
 const record=btn('把非遗成绩写进手账',()=>{
  const r=bestRead(),text='非遗小戏台体验：秦腔节拍 '+(r.rhythm||0)+' 分，皮影排演 '+(r.shadow||0)+' 关，剪纸 '+(r.paper||0)+' 幅。'
  window.MainCloud?.recordExperience?.(text)
 },'hg-button hg-record');record.hidden=true
 section.append(heading,nav,panel,best,record);host.append(section)
 let active='rhythm',stops=[],batch=0
 const bestRead=()=>{try{return JSON.parse(localStorage.getItem('changan-heritage-bests')||'{}')}catch{return {}}}
 function save(key,score){const records=bestRead();if(score>(records[key]||0)){records[key]=score;try{localStorage.setItem('changan-heritage-bests',JSON.stringify(records))}catch{}}renderBest()}
 function renderBest(){const r=bestRead();best.textContent='我的最佳 · 秦腔 '+(r.rhythm||0)+' 分 · 皮影 '+(r.shadow||0)+' 关 · 剪纸 '+(r.paper||0)+' 幅';record.hidden=!Object.values(r).some(v=>v>0)}
 function later(fn,ms){const token=batch,id=setTimeout(()=>{if(token===batch)fn()},ms);stops.push(()=>clearTimeout(id));return id}
 function clear(){batch++;for(const stop of stops)stop();stops=[];panel.replaceChildren()}
 const games=[['rhythm','秦腔入门','舞台节拍'],['shadow','皮影戏','操偶记忆'],['paper','剪纸坊','对称挑战']]
 for(const [key,a,b] of games){const button=btn('',()=>select(key),'hg-tab');button.dataset.game=key;button.append(make('strong','',a),make('small','',b));nav.append(button)}
 function select(key){clear();active=key;for(const el of nav.children)el.setAttribute('aria-pressed',String(el.dataset.game===key));({rhythm,shadow,paper}[key])();renderBest()}
 function header(title,desc){const box=make('div','hg-game-heading');box.append(make('h3','',title),make('p','',desc));panel.append(box)}
 // A visual reaction challenge, not a transcription or reproduction of an opera pattern.
 function rhythm(){
  header('秦腔 · 锣鼓点','当光点进入每一击变化的金色区域时，点击“击鼓”或聚焦按钮后按空格。感受舞台配合的节拍；这是反应练习，并非真实秦腔曲谱。')
  const stage=make('div','hg-stage hg-opera'),art=make('div','hg-stage-label','锣 鼓 经'),track=make('div','hg-track'),target=make('div','hg-target'),dot=make('div','hg-dot')
  track.append(target,dot);stage.append(art,track);const stat=make('div','hg-stats','第 0 / 8 击 · 0 分'),feedback=make('p','hg-feedback','准备登台'),click=btn('开始挑战',press,'hg-button hg-primary'),actions=make('div','hg-actions hg-rhythm-actions')
  let muted=false;try{muted=localStorage.getItem('changan-drum-muted')==='1'}catch{}
  const sound=btn(muted?'鼓声：关':'鼓声：开',()=>{muted=!muted;sound.textContent=muted?'鼓声：关':'鼓声：开';sound.setAttribute('aria-pressed',String(!muted));try{localStorage.setItem('changan-drum-muted',muted?'1':'0')}catch{}},'hg-button hg-sound')
  sound.setAttribute('aria-pressed',String(!muted));actions.append(click,sound);panel.append(stage,stat,feedback,actions)
  let drum;try{drum=new Audio('/v8/audio/drum-hit.wav');drum.preload='auto';drum.volume=.72}catch{}
  function hitSound(){if(muted||!drum)return;try{drum.currentTime=0;const playback=drum.play();playback?.catch(()=>{})}catch{}}
  let hits=0,score=0,combo=0,startTime=0,duration=1800,raf=0,running=false,waiting=false,left=.54,width=.24,previous=-1
  function stop(){running=false;waiting=false;if(raf)cancelAnimationFrame(raf);try{drum?.pause()}catch{}}stops.push(stop)
  function start(){stop();hits=0;score=0;combo=0;previous=-1;feedback.textContent='看准金色区域！';click.textContent='击鼓';click.disabled=false;running=true;next()}
  function next(){
   if(hits>=8){stop();save('rhythm',score);feedback.textContent='谢幕！得分 '+score+'。戏曲演员借助锣鼓点配合唱做与身段。';click.textContent='再登台';click.disabled=false;return}
   width=Math.max(.15,.25-hits*.012)
   // Alternate visual lanes; every beat has a genuinely different target.
   const lanes=[.18,.40,.64].filter(v=>v!==previous),lane=lanes[Math.floor(Math.random()*lanes.length)]
   previous=lane;left=Math.min(.96-width,lane+(Math.random()-.5)*.05)
   target.style.left=(left*100).toFixed(2)+'%';target.style.width=(width*100).toFixed(2)+'%'
   target.dataset.hit='';stage.dataset.hit='';duration=Math.max(1150,2050-hits*100);startTime=performance.now();waiting=false;dot.style.left='0%';click.disabled=false;stat.textContent='第 '+(hits+1)+' / 8 击 · '+score+' 分'
   raf=requestAnimationFrame(tick)
  }
  const progress=()=>Math.max(0,(performance.now()-startTime)/duration)
  function tick(){if(!running||waiting)return;const p=progress();dot.style.left=Math.min(100,p*100)+'%';if(p>=1){resolve(false);return}raf=requestAnimationFrame(tick)}
  function resolve(ok){
   if(!running||waiting)return;waiting=true;cancelAnimationFrame(raf);hits++;click.disabled=true;stage.dataset.hit=ok?'yes':'no';target.dataset.hit=stage.dataset.hit
   if(ok){combo++;score+=100+Math.min(combo-1,4)*15;feedback.textContent='好！连击 '+combo+'，节拍稳稳接住。'}else{combo=0;feedback.textContent='没对准鼓点，下一击再来。'}
   stat.textContent=hits+' / 8 击 · '+score+' 分';later(next,550)
  }
  function press(){if(!running){start();return}if(waiting)return;hitSound();const p=progress();resolve(p>=left&&p<=left+width)}
  stage.addEventListener('pointerdown',()=>{if(running&&!waiting)press()})
  stage.setAttribute('aria-label','击鼓舞台，光点进入金色区域时点击')
  // Space activates the actual focused button natively, without duplicate events.
 }
 function shadow(){
  header('华州皮影 · 小小操偶师','记住影偶的动作顺序，再依次点按钮排演。灯光、影偶、操纵与唱腔共同组成皮影戏。')
  const stage=make('div','hg-stage hg-shadow'),light=make('div','hg-lantern'),puppet=make('div','hg-puppet'),head=make('i','hg-puppet-head'),body=make('i','hg-puppet-body'),arm=make('i','hg-puppet-arm'),leg=make('i','hg-puppet-leg')
  puppet.append(head,body,arm,leg);stage.append(light,puppet)
  const stat=make('div','hg-stats','第 1 关 · 记住动作'),cue=make('div','hg-cue','准备揭幕'),out=make('p','hg-feedback','先观看动作，再自己操偶。'),actions=make('div','hg-actions'),start=btn('开始排演',()=>newLevel(level),'hg-button hg-primary')
  const verbs=['抬手','转身','迈步'];let level=1,seq=[],input=0,accept=false,run=0
  function pose(v){puppet.dataset.pose=v;cue.textContent=v}
  const buttons=verbs.map(v=>btn(v,()=>choose(v)));for(const b of buttons){b.disabled=true;actions.append(b)}
  panel.append(stage,stat,cue,out,actions,start)
  function allow(v){accept=v;for(const b of buttons)b.disabled=!v}
  function newLevel(l){
   level=l;input=0;allow(false);start.disabled=true;const token=++run;seq=Array.from({length:l+2},()=>verbs[Math.floor(Math.random()*verbs.length)])
   stat.textContent='第 '+l+' 关 · '+seq.length+' 个动作';out.textContent='观察顺序……';let i=0
   function show(){if(token!==run)return;if(i>=seq.length){puppet.dataset.pose='';cue.textContent='轮到你了';out.textContent='依次选择刚才看到的动作。';allow(true);return}pose(seq[i++]);later(show,800)}
   show()
  }
  function choose(v){if(!accept)return;pose(v)
   if(v!==seq[input]){allow(false);out.textContent='顺序不对，保持耐心再排练一次。';start.textContent='重新排练';start.disabled=false;return}
   input++;out.textContent='正确！'+input+' / '+seq.length
   if(input===seq.length){allow(false);save('shadow',level);if(level>=4){out.textContent='演出成功！你完成了四关操偶排演。';start.textContent='从头挑战';level=1;start.disabled=false}else{out.textContent='本关过啦，准备增加一个动作。';later(()=>newLevel(level+1),900)}}
  }
 }
 function paper(){
  header('关中剪纸 · 窗花对称','左侧是已剪好的图案，在右侧点选对应格子，使两边沿中线成镜像。')
  const patterns=[
   ['011','111','010','111','011'],['001','011','111','011','001'],['110','011','111','011','110'],['101','010','111','010','101']
  ]
  let index=0,done=0,solved=false,grid=make('div','hg-paper-grid'),stat=make('div','hg-stats','已完成 0 幅'),out=make('p','hg-feedback','从右边开始补齐图案。'),actions=make('div','hg-actions')
  panel.append(grid,stat,out,actions)
  actions.append(btn('检查窗花',check,'hg-button hg-primary'),btn('下一幅',next))
  let right=[]
  function render(){grid.replaceChildren();right=[];solved=false;const pattern=patterns[index%patterns.length]
   for(let r=0;r<5;r++){
    for(let c=0;c<3;c++){const cell=make('div','hg-paper-cell');cell.dataset.filled=pattern[r][c];grid.append(cell)}
    for(let c=0;c<3;c++){const cell=btn('',()=>{if(solved)return;cell.dataset.filled=cell.dataset.filled==='1'?'0':'1';cell.setAttribute('aria-pressed',String(cell.dataset.filled==='1'))},'hg-paper-cell hg-paper-play');cell.dataset.filled='0';cell.setAttribute('aria-label','右侧第'+(r+1)+'行第'+(c+1)+'格');cell.setAttribute('aria-pressed','false');right.push(cell);grid.append(cell)}
   }
   out.textContent='第 '+(index+1)+' 幅 · 镜像中线在正中间。'
  }
  function check(){if(solved){out.textContent='这一幅已经完成；点击下一幅继续。';return}const pat=patterns[index%patterns.length],wrong=right.filter((b,i)=>b.dataset.filled!==pat[Math.floor(i/3)][2-i%3]).length
   if(!wrong){solved=true;done++;save('paper',done);stat.textContent='已完成 '+done+' 幅';out.textContent='漂亮！左右完全对称，折纸剪刻可以产生这样的成对纹样。'}else out.textContent='还有 '+wrong+' 格需要调整，注意沿中线镜像。'
  }
  function next(){index++;if(index>=patterns.length){index=0;done=0;stat.textContent='已完成 0 幅'}render()}render()
 }
 select(active)
}
