(()=>{
 const dock=document.getElementById('xx-dock'), launch=document.getElementById('xx-launch');if(!dock||!launch)return;
 const key='changan.xixi.dock.v33', clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 let state={x:1,y:.88,scale:1},drag=null,suppress=false;
 try{const s=JSON.parse(localStorage.getItem(key));if(s&&[s.x,s.y,s.scale].every(Number.isFinite))state={x:clamp(s.x,0,1),y:clamp(s.y,0,1),scale:clamp(s.scale,.65,1.8)}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
 function place(x,y){if(dock.hidden)return;dock.style.setProperty('--xx-size',Math.min(Math.round((innerWidth<=680?87:116)*state.scale),Math.max(65,innerWidth-20),Math.max(65,innerHeight-95))+'px');const w=Math.max(0,innerWidth-dock.offsetWidth-16),h=Math.max(0,innerHeight-dock.offsetHeight-16);if(x!=null){state.x=w?clamp((x-8)/w,0,1):0;state.y=h?clamp((y-8)/h,0,1):0}dock.style.left=8+w*state.x+'px';dock.style.top=8+h*state.y+'px';dock.style.right='auto';dock.style.bottom='auto';}
 function resize(delta){const r=dock.getBoundingClientRect();state.scale=clamp(state.scale+delta,.65,1.8);place();place(r.left,r.top);save()}
 dock.classList.add('xx-movable');launch.title='点击对话 · 拖动位置 · 滚轮缩放';
 launch.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();resize(e.deltaY<0?.08:-.08)},{passive:false});
 launch.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;const r=dock.getBoundingClientRect();suppress=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};launch.setPointerCapture(e.pointerId)});
 launch.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>6)drag.moved=true;if(drag.moved){dock.classList.add('xx-dragging');place(drag.left+dx,drag.top+dy)}});
 function end(e){if(drag?.id!==e.pointerId)return;suppress=drag.moved;drag=null;dock.classList.remove('xx-dragging');save()}
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])launch.addEventListener(ev,end);
 launch.addEventListener('click',e=>{if(suppress&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true);
 launch.addEventListener('keydown',e=>{if(['+','=','-'].includes(e.key)){e.preventDefault();resize(e.key==='-'?-.1:.1);return}const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(delta){e.preventDefault();const r=dock.getBoundingClientRect();place(r.left+delta[0],r.top+delta[1]);save()}});
 addEventListener('resize',()=>place());document.getElementById('xx-dialog')?.addEventListener('close',()=>requestAnimationFrame(()=>place()));place();
})();
