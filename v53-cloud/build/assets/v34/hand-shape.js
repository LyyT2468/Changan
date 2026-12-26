// Upright hand silhouette classifier. Background calibration is still required.
export function handShape(frame,bg,w,h){return analyzeHand(frame,bg,w,h)?.shape??null}
export function analyzeHand(frame,bg,w,h){
 const n=w*h,mask=new Uint8Array(n),q=new Int32Array(n);for(let i=0;i<n;i++){let p=i*4;mask[i]=+(Math.abs(frame[p]-bg[p])+Math.abs(frame[p+1]-bg[p+1])+Math.abs(frame[p+2]-bg[p+2])>65)}
 // Prefer skin-coloured moving pixels when enough are present; otherwise retain foreground.
 const skin=new Uint8Array(n);let skinCount=0,fgCount=0;for(let i=0;i<n;i++){if(!mask[i])continue;fgCount++;let p=i*4,r=frame[p],g=frame[p+1],b=frame[p+2];const cb=128-.168736*r-.331264*g+.5*b,cr=128+.5*r-.418688*g-.081312*b;if(r>35&&cr>132&&cr<185&&cb>70&&cb<135&&r>b*1.08){skin[i]=1;skinCount++}}
 if(skinCount>n*.008&&skinCount>fgCount*.18)mask.set(skin);
 let best=[];for(let i=0;i<n;i++){if(!mask[i])continue;let a=0,b=1;q[0]=i;mask[i]=0;while(a<b){let k=q[a++],x=k%w,y=k/w|0;for(const j of [x?k-1:-1,x<w-1?k+1:-1,y?k-w:-1,y<h-1?k+w:-1])if(j>=0&&mask[j]){mask[j]=0;q[b++]=j}}if(b>best.length)best=Array.from(q.subarray(0,b))}
 if(best.length<n*.004||best.length>n*.6)return null;for(const i of best)mask[i]=1;
 const dist=new Float32Array(n);let max=0,cx=0,cy=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(mask[i])dist[i]=1+Math.min(dist[i-1],dist[i-w],dist[i-w-1],dist[i-w+1])}
 for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){let i=y*w+x;if(mask[i]){dist[i]=Math.min(dist[i],1+Math.min(dist[i+1],dist[i+w],dist[i+w-1],dist[i+w+1]));if(dist[i]>max){max=dist[i];cx=x;cy=y}}}
 if(max<3)return null;
 // Ignore the wrist sector (downward for a normally raised hand). Use angular
 // protrusions instead of horizontal scan lines, which confuse a tilted finger.
 const radial=Array(72).fill(0);for(const i of best){let x=i%w,y=i/w|0;let dx=x-cx,dy=y-cy;if(dy>max*.85&&Math.abs(dx)<dy*.85)continue;let a=Math.floor((Math.atan2(dy,dx)+Math.PI)*72/(2*Math.PI))%72;radial[a]=Math.max(radial[a],Math.hypot(dx,dy))}
 const smooth=radial.map((v,i)=>Math.max(v,Math.min(radial[(i+71)%72],radial[(i+1)%72])));
 const threshold=max*1.78;let runs=[];let start=smooth.findIndex(v=>v<=threshold);if(start<0)start=0;let run=[];for(let j=1;j<=72;j++){let i=(start+j)%72;if(smooth[i]>threshold)run.push(i);else if(run.length){runs.push(run);run=[]}}if(run.length)runs.push(run);
 runs=runs.filter(r=>r.length>=2||smooth[r[0]]>max*2.25);
 const long=runs.filter(r=>Math.max(...r.map(i=>smooth[i]))>max*2.05);
 let splitRows=0;for(let y=Math.max(0,Math.floor(cy-max*3.5));y<cy-max*.7;y++){let count=0,len=0;for(let x=0;x<=w;x++){if(x<w&&mask[y*w+x])len++;else{if(len>=2)count++;len=0}}if(count>=3)splitRows++}
 let shape='closed';if(splitRows>=2||runs.length>=3||long.length>=2)shape='open';else if(long.length===1)shape='point';else if(runs.length===2)shape='open';
 // Strict finger-count commands: no default scatter on ambiguous silhouettes.
 // Count separated protrusions on horizontal slices above the palm, with
 // angular runs as a fallback for a sideways pointing finger.
 const votes=[0,0,0,0,0,0];let gapSum=0,gapN=0;
 for(let y=Math.max(1,Math.round(cy-max*2.8));y<cy-max*1.15;y++){
  const spans=[];let start=-1;for(let x=0;x<=w;x++){if(x<w&&mask[y*w+x]){if(start<0)start=x}else if(start>=0){if(x-start>=2)spans.push([start,x-1]);start=-1}}
  if(spans.length<6)votes[spans.length]++;if(spans.length===2){gapSum+=spans[1][0]-spans[0][1]-1;gapN++}
 }
 let fingers=0;const minVotes=Math.max(2,Math.round(max*.23));
 if(votes[3]+votes[4]+votes[5]>=minVotes||runs.length>=3)fingers=3;
 else if(votes[2]>=minVotes&&gapSum/gapN>=1)fingers=2;
 else if(long.length===1&&votes[2]<minVotes)fingers=1;
 else if(long.length===2&&votes[2]>=minVotes)fingers=2;
 return {shape,fingers,spread:fingers===2&&gapSum/gapN>=max*.45,x:1-cx/w,y:cy/h,area:best.length};
}
