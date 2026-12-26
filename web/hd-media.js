(()=>{
 let operaURL=''
 const opera=[]
 for(const v of document.querySelectorAll('video')){
  const isOpera=v.src.includes(encodeURIComponent('秦腔视频'))||v.querySelector('source[src*="秦腔"]')
  if(isOpera)opera.push(v)
  const box=document.createElement('details');box.className='hd-video-tools'
  const summary=document.createElement('summary'),input=document.createElement('input')
  summary.textContent=isOpera?'选择本机秦腔视频':'更换本机视频'
  input.type='file';input.accept='video/*';box.append(summary,input);v.after(box)
  const fail=()=>{box.open=true;summary.textContent=isOpera?'请载入本机秦腔视频':'请载入本机原视频'}
  v.addEventListener('error',fail);v.querySelector('source')?.addEventListener('error',fail)
  if(v.error)fail()
  input.onchange=()=>{
   const file=input.files[0];if(!file)return
   const url=URL.createObjectURL(file)
   if(isOpera){if(operaURL)URL.revokeObjectURL(operaURL);operaURL=url}
   else if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src)
   for(const player of isOpera?opera:[v]){
    player.hidden=false;player.src=url;player.load()
    const tools=player.nextElementSibling;tools.open=false;tools.querySelector('summary').textContent='已载入 '+file.name+' · 更换视频'
   }
   v.play().catch(()=>{})
  }
 }
})()
