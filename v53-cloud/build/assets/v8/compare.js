// 仅比较同构图的馆藏图。候选分数不代表文物身份或年代。
const cache=new Map()
async function signature(src){
 const img=new Image();img.src=src
 await img.decode()
 const c=document.createElement('canvas');c.width=c.height=24
 const g=c.getContext('2d',{willReadFrequently:true})
 g.fillStyle='white';g.fillRect(0,0,24,24);g.drawImage(img,0,0,24,24)
 const pixels=g.getImageData(0,0,24,24).data
 const a=Float32Array.from({length:576},(_,i)=>(pixels[4*i]*.3+pixels[4*i+1]*.59+pixels[4*i+2]*.11))
 const mean=a.reduce((x,y)=>x+y,0)/a.length
 const norm=Math.sqrt(a.reduce((x,y)=>x+(y-mean)**2,0))
 if(norm<100)return null
 return a.map(x=>(x-mean)/norm)
}
export async function compare(url,ids,active){
 const target=await signature(url)
 if(!target)return
 const scores=[]
 for(let i=0;i<ids.length&&active();i+=3){
  await Promise.all(ids.slice(i,i+3).map(async id=>{
   const path=window.originalPhotos[id]
   if(!path?.startsWith('传智杯图片收集/'))return
   if(!cache.has(id))cache.set(id,signature('/'+path).catch(()=>null))
   const ref=await cache.get(id)
   if(ref)scores.push([id,ref.reduce((v,x,j)=>v+x*target[j],0)])
  }))
 }
 scores.sort((a,b)=>b[1]-a[1])
 if(scores[0]?.[1]>.955&&scores[0][1]-(scores[1]?.[1]??0)>.04)return scores[0][0]
}
