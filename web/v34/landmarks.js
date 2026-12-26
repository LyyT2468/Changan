// MediaPipe normalized landmarks, corrected for camera aspect ratio.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const angle=(a,b,c)=>{const u=[a.x-b.x,a.y-b.y,a.z-b.z],v=[c.x-b.x,c.y-b.y,c.z-b.z];return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)||1))))*180/Math.PI};
export function classify(points,aspect=1){if(!points||points.length!==21)return null;const p=points.map(q=>({x:q.x*aspect,y:q.y,z:(q.z||0)*aspect}));const scale=dist(p[0],p[9]);if(scale<.035)return null;const states=[5,9,13,17].map(i=>{const a=angle(p[i],p[i+1],p[i+2]),b=angle(p[i+1],p[i+2],p[i+3]),reach=dist(p[i],p[i+3])/Math.max(.001,dist(p[i],p[i+1])+dist(p[i+1],p[i+2])+dist(p[i+2],p[i+3]));return a>150&&b>145&&reach>.82?1:a<125||b<120||reach<.65?0:-1});const [i,m,r,l]=states;return states.every(v=>v===1)?'open':states.every(v=>v===0)?'fist':i===1&&r===0&&l===0?(m===0?'point':m===1?'two':null):null}
export function center(p){return 1-[0,5,9,13,17].reduce((s,i)=>s+p[i].x,0)/5}
export function controller(viewer){
 let anchor,last,candidate,applied,frames,held,near,gap
 function reset(){anchor=last=candidate=applied=null;frames=near=0;held=false;gap=0}
 reset()
 return {reset,update(p,aspect=1){
  if(!p||p.length!==21){reset();return '等待手势'}
  const pose=classify(p,aspect),d=(i,j)=>Math.hypot((p[i].x-p[j].x)*aspect,p[i].y-p[j].y)
  const size=Math.max(d(0,9),d(5,17)*.85)
  if(size<.035){reset();return '请靠近镜头'}
  const ratio=d(4,8)/size,x=1-(p[4].x+p[8].x)/2,y=(p[4].y+p[8].y)/2
  const closed=pose==='fist'&&d(8,0)<size*1.15
  const pinch=ratio<.32&&!closed
  near=pinch?near+1:0
  if(!held&&near>=2){held=true;anchor={x,y};gap=ratio;viewer.beginGesture?.();last=null}
  if(held&&(closed||pose==='open'&&ratio>.5)){held=false;anchor=null;last=null}
  if(held){
   frames=0;candidate=null
   const dx=x-anchor.x,dy=y-anchor.y,delta=ratio-gap
   if(Math.hypot(dx,dy)>.24){anchor={x,y};gap=ratio;return '已抓取'}
   if(Math.max(gap,ratio)>.35&&Math.abs(delta)>.024){
    viewer.gesture?.(0,0,Math.exp(-Math.max(-.19,Math.min(.19,delta))*1.22))
    gap=ratio;anchor={x,y};if(viewer.pan&&Math.hypot(dx,dy)>.003)viewer.pan(dx*1.25,dy*1.25);return delta>0?'双指放大':'双指缩小'
   }
   if(ratio<.43&&Math.hypot(dx,dy)>.003){
    if(viewer.pan)viewer.pan(dx*1.65,dy*1.65)
    else viewer.gesture?.(dx*5,dy*4,1)
    anchor={x,y}
   }
   if(ratio>=.43)anchor={x,y}
   return ratio<.43?'抓取平移':'双指缩放'
  }
  const s=pose==='open'||closed?pose:null
  frames=s===candidate?frames+1:1;candidate=s
  if(s&&frames>=3){
   last=null
   if(viewer.particles){if(applied!==s)viewer.particles(s==='open');applied=s;return s==='open'?'散开':'聚拢'}
   viewer.gesture?.(0,0,s==='open'?1/1.035:1.035);return s==='open'?'放大':'缩小'
  }
  if(pose==='point'&&!pinch){
   const t={x:1-p[8].x,y:p[8].y}
   if(last){const a=t.x-last.x,b=t.y-last.y;if(Math.hypot(a,b)<.18&&Math.hypot(a,b)>.004)viewer.gesture?.(a*6.5,b*5.5,1)}
   last=t;return '单指旋转'
  }
  last=null;return '等待手势'
 }}
}
