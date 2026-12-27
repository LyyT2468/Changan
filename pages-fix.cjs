// Run only in the disposable Pages build checkout.
const fs=require('node:fs'), path=require('node:path')
const dir=path.resolve('v53-cloud/build'), root=path.join(dir,'assets')
const read=p=>fs.readFileSync(p,'utf8'), asset=p=>path.join(root,p)
const kb=JSON.parse(read(asset('v8/knowledge.json')))
function guide(question){
 const q=question.replace(/\s/g,'').toLowerCase()
 const rows=pagesKB.map(r=>{
  const name=r.title.toLowerCase()
  let score=q.includes(name)?100+name.length:0
  for(let i=0;i<name.length-1;i++)if(q.includes(name.slice(i,i+2)))score++
  return {r,score}
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score)
 const hits=rows.filter(x=>x.score>=Math.min(rows[0].score,100)).slice(0,3)
 return {mode:'local',answer:hits.map(({r})=>r.title+' · '+r.kind+'\n'+r.text+'（项目资料 '+r.id+'）').join('\n\n')||'资料库暂未匹配，请输入具体名称，例如西安城墙、大雁塔或秦腔。'}
}
let x=read(asset('xixi.js'))
if(!x.includes('else d=await agentStream(question,pending);'))throw Error('Check xixi.js version')
x=x.replace('async function checkService(){',`const pagesKB=${JSON.stringify(kb)};\n${guide.toString()}\nasync function checkService(){serviceStatus('local','西西 · 项目资料检索','可输入景点、文物或非遗名称。在线生成、识图和云端行程未接入。');return true;\n`)
.replace('else d=await agentStream(question,pending);','else {d=guide(question);pending.remove();}')
.replace('try{let d;if(mode', "try{if(current||mode==='image')throw Error('当前展示版仅提供文字资料检索。');let d;if(mode")
fs.writeFileSync(asset('xixi.js'),x)
let w=read(path.join(dir,'worker.mjs'))
const i=w.indexOf("if(path.endsWith('/'))")
if(i<0||!w.includes("from './manifest.mjs'"))throw Error('Check worker version')
w=read(path.join(dir,'manifest.mjs')).replaceAll('export const ','const ')+'\n'+w.slice(0,i).replace(/^import .*manifest.mjs.*$/m,'').replace('export function rangeOf','function rangeOf')+'return env.ASSETS.fetch(req);}};'
fs.writeFileSync(asset('_worker.js'),w)
if(!fs.existsSync(asset('404.html')))fs.writeFileSync(asset('404.html'),'<meta charset="utf-8"><a href="/">返回长安首页</a>')
let v=read(asset('v8/rotate.html'))
v=v.replace("const record=await fetch('./knowledge.json').then(r=>r.json()).catch(()=>[])","const record="+JSON.stringify(kb.map(({title})=>({title}))).replaceAll('<','\\u003c'))
.replace('const available=study||', "let fallback=false;load.textContent='正在加载三维场景…';const available=study||!!names[id]||")
.replace('const loaded=study?', 'let loaded=study?')
.replace('if(loaded){label',`if(!loaded&&!study&&names[id]){fallback=true;loaded=await (await init()).showStudy(id)}
   if(loaded){label`).replace("label.textContent=(study?", "label.textContent=((study||fallback)?")
.replace("await (await init()).show(id,{allowStudy:false})","await (await init()).show(id,{allowStudy:false})")
fs.writeFileSync(asset('v8/rotate.html'),v)
let viewer=read(asset('v8/viewer.js')).replace("const res=await fetch('/v8/study-models/'+id+'.glb?v=29')","const res=await fetch('/v8/study-models/'+id+'.glb?v=29',{signal:AbortSignal.timeout(9000)})")
fs.writeFileSync(asset('v8/viewer.js'),viewer)
console.log('Pages build: knowledge entries',kb.length,'assets',fs.existsSync(asset('index.html')))
fs.writeFileSync(asset('v8/viewer.js'),viewer.replace("head=await fetch(url,{method:'HEAD'})","head=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(5000)})").replace("const res=await fetch(url)","const res=await fetch(url,{signal:AbortSignal.timeout(15000)})"))
