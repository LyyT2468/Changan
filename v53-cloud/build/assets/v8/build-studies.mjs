import {build} from './models.js'
import {encodeStudy} from './study-glb.js'
import {writeFileSync,readFileSync} from 'node:fs'
const names=JSON.parse(readFileSync(new URL('./knowledge.json',import.meta.url),'utf8'))
for(const id of (process.argv.length>2?process.argv.slice(2).map(Number):[...Array.from({length:12},(_,i)=>i+1),...Array.from({length:21},(_,i)=>23+i)])){
 const m=build(id),bytes=encodeStudy(m,names[id-1].title+' · 教学复原（非实测）')
 writeFileSync(new URL('./study-models/'+id+'.glb',import.meta.url),bytes)
 console.log(id,Math.round(bytes.length/1024)+' KB')
}
