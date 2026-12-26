// 长安建筑与器物研究模型。米制比例示意，Y 向上，Z 为正面。
// 同一几何体合批，砖、瓦、窗棂复用网格。材质色在旧版 Three 中需转线性。
import * as T from '../vendor/three.module.js'
const pi=Math.PI, tau=pi*2, {sin,cos}=Math, V=(...xyz)=>new T.Vector3(...xyz)
const red=0xa43821, lacquer=0x652218, black=0x262029, green=0x1f6960, tile=0x334853,
  edge=0x708786, gold=0xedad4d, light=0xffdc88, stone=0x86898a, ivory=0xe9d4ae,
  silver=0xcdb69b, jade=0x98b7a0, dark=0x382524, bronze=0x92602f
export function build(id){
 id=Number(id)
 const scene=new T.Group(), bounds=new T.Box3(), cache=new Map(), batch=new Map(), colors=new Map()
 let frame=new T.Matrix4(), seed=53267
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function at(x,y,z,rot,f,s=1){
   const old=frame
   frame=frame.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(rot)).scale(V(s,s,s))
   f();frame=old
 }
 const geom=(name,make)=>{if(!cache.has(name))cache.set(name,make());return cache.get(name)}
 const cube=new T.BoxGeometry(), orb=geom('orb',()=>new T.SphereGeometry(1,16,12))
 const obj=new T.Object3D(), bb=new T.Box3()
 function put(g,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
   obj.position.set(x,y,z);obj.scale.set(w,h,d)
   if(rx?.isQuaternion)obj.quaternion.copy(rx);else obj.rotation.set(rx,ry,rz)
   obj.updateMatrix()
   const m=new T.Matrix4().multiplyMatrices(frame,obj.matrix)
   if(!batch.has(g)){batch.set(g,[]);g.computeBoundingBox()}
   bounds.union(bb.copy(g.boundingBox).applyMatrix4(m))
   if(!colors.has(c))colors.set(c,new T.Color(c).convertSRGBToLinear())
   batch.get(g).push([m,colors.get(c)])
 }
 function box(c,...args){put(cube,c,...args)}
 function ball(c,x,y,z,r,h=r,d=r,...rot){put(orb,c,x,y,z,r,h,d,...rot)}
 function post(c,x,y,z,r,h,t=1,n=16,...rot){
   put(geom('p'+t+':'+n,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r,...rot)
 }
 function rod(c,a,b,r,n=6){
   const v=V(...b).sub(V(...a)),m=V(...a).addScaledVector(v,.5)
   if(v.length()<.00001)return
   post(c,...m.toArray(),r,v.length()+.002,1,n,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
 }
 function curve(c,pts,r,n=24,closed=false){
   const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)),closed)
   put(new T.TubeGeometry(path,n,r,7,closed),c,0,0,0)
 }
 function ring(c,x,y,z,r,w,rx=pi/2,ry=0,rz=0,s=1){
   put(geom('o'+w/r,()=>new T.TorusGeometry(1,w/r,8,48)),c,x,y,z,r,r*s,r,rx,ry,rz)
 }
 function four(w,d,f){for(let i=0;i<4;i++)at(0,0,0,i*pi/2,()=>f(i%2?d:w,(i%2?w:d)/2,i))}
 function circle(n,f){for(let i=0;i<n;i++)at(0,0,0,tau*i/n,()=>f(i))}
 // 直墙开券，洞口实际贯通，券石沿法线分缝。
 function arch(c,x,y,z,w,h,d,r,rise,trim=ivory){
   const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(-r,0);sh.lineTo(-r,rise)
   sh.absarc(0,rise,r,pi,0,true);sh.lineTo(r,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h);sh.lineTo(-w/2,h);sh.closePath()
   put(geom('A'+[w,h,d,r,rise].join(),()=>new T.ExtrudeGeometry(sh,{depth:d,curveSegments:16,bevelEnabled:false})),c,x,y,z-d/2)
   for(const sign of [-1,1]){
     const Z=z+sign*d/2
     for(let i=0;i<21;i++){
       const a=(i+.5)*pi/21
       box(i%2?trim:c,x+(r+.09)*cos(a),y+rise+(r+.09)*sin(a),Z,.205,(r+.085)*.144,.10,0,0,a)
     }
     for(let i of [-1,1])box(trim,x+i*(r+.09),y+rise/2,Z,.18,rise,.11)
   }
 }
 function masonry(w,d,h,n=1,step=.54,base=0){
   const span=w/n,r=Math.min(1.13,h*.32,span*.32),rise=h*.33
   for(let i=0;i<n;i++)arch(0x595553,(i-(n-1)/2)*span,base,0,span,h,d,r,rise,0xb4a58f)
   const tones=[0x898582,0x868382,0x807e7c,0x787978,0x93908d,0x7a7977]
   four(w,d,(len,z,side)=>{
     const rows=Math.ceil(h/(step*.45)),bh=h/rows
     for(let row=0;row<rows;row++){
       const y=row*bh
       for(let x=-len/2-(row%2)*step/2;x<len/2;x+=step){
         const a=Math.max(-len/2,x),b=Math.min(len/2,x+step)
         if(b-a<.04)continue
         if(side%2===0){
           const center=(Math.floor(((a+b)/2+w/2)/span)+.5)*span-w/2
           if(Math.hypot(Math.max(0,Math.abs((a+b)/2-center)-(b-a)/2),Math.max(0,y-rise))<r+.09)continue
         }
         box(tones[Math.floor(rand()*tones.length)],(a+b)/2,base+y+bh/2,z+.009,b-a-.012,bh-.012,.045)
       }
     }
     box(ivory,0,h+base+.04,z,len+.18,.12,.22)
   })
 }
 function rail(w,d,y,c=ivory){
   four(w,d,(l,z)=>{
     let n=Math.ceil(l/.74)
     for(let j=0;j<n;j++){
       let x=l*(j/n-.5)
       box(c,x,y+.29,z,.095,.58,.095)
       post(c,x,y+.62,z,.085,.1,.55,8)
       for(let k=1;k<=3;k++)box(c,x+l/n*k/4,y+.245,z,.034,.39,.034)
     }
     for(let b of [.08,.43])box(c,0,y+b,z,l,.065,.068)
   })
 }
 function lamp(x,y,z){
   rod(gold,[x,y,z],[x,y-.56,z],.012)
   ball(0xed4021,x,y-.26,z,.176,.196,.176)
   for(let b of [-1,1])post(gold,x,y-.26+.16*b,z,.109,.055)
   post(gold,x,y-.54,z,.025,.16,1.55,8)
 }
 // 瓦垄沿屋面曲线起翘，四坡在角脊相接。主脊长度由进深决定。
 function roof(w,d,y,h,c=tile,trim=gold){
   const inset=d/2, N=10
   four(w,d,(l,z,k)=>{
     const p=(u,t)=>[(l/2-inset*(1-t))*u,y+h*((1-t)**1.64+.255*Math.pow(Math.abs(u),5)*t**2),z-inset*(1-t)]
     const ps=[],ix=[],m=Math.ceil(l/.146)
     for(let i=0;i<=m;i++){
       const u=i*2/m-1
       for(let j=0;j<=N;j++){
         const a=p(u,j/N),b=p(u,(j+1)/N);ps.push(...a)
         if(j===N)continue
         const q=i*(N+1)+j
         if(i<m)ix.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)
         if(j>0||k%2===0)rod(c===tile?0x4f6471:0x34786a,a,b,.026,5)
         if(i===0)rod(trim,a,b,.062)
       }
       let a=p(u,1)
       if(i<m)rod(trim,a,p(u+2/m,1),.043)
       post(trim,a[0],a[1]-.017,a[2]+.012,.036,.055,1,8,pi/2)
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals()
     put(g,c,0,0,0)
     // 檐下暗部与椽头
     for(let j=0;j<m;j++){
       let a=p(2*j/m-1,1),b=p(2*(j+1)/m-1,1)
       rod(lacquer,[a[0],a[1]-.07,a[2]-.06],[b[0],b[1]-.07,b[2]-.06],.067)
     }
     for(let j=0;j<5;j++){
       const [x,Y,Z]=p(-1,.61+j*.083)
       post(trim,x,Y+.075,Z,.049,j===4?.25:.115,.64,7)
       ball(trim,x,Y+(j===4?.209:.151),Z,.056)
     }
   })
   box(lacquer,0,y-.06,0,w-1,.09,d-1)
   if(w-d>.04){
     box(c,0,y+h,0,w-d+.18,.214,.216)
     box(trim,0,y+h+.09,0,w-d+.26,.061,.227)
     for(let s of [-1,1]){
       let x=(w-d)/2*s
       curve(trim,[[x-s*.23,y+h+.1,0],[x,y+h+.16,0],[x+s*.14,y+h+.37,0],[x+s*.02,y+h+.42,0]],.06,12)
     }
   } else {
     for(let j=0;j<4;j++)post(trim,0,y+h+.09+j*.105,0,.21-j*.038,.105,.79,12)
     ball(gold,0,y+h+.51,0,.10,.158,.10)
   }
 }
 function hall(w,d,y,h,bays=5,side=3,pillars=red){
   box(dark,0,y+h*.45,0,w-.45,h*.9,d-.45)
   four(w,d,(l,z,k)=>{
     const n=k%2?side:bays,step=l/n
     for(let j=0;j<=n;j++){
       const x=-l/2+j*step
       post(pillars,x,y+h*.452,z,.104,h*.91,.86,12)
       post(ivory,x,y+.091,z,.153,.182,.85,8)
       for(let r=0;r<3;r++){
         const Y=y+h-.35+r*.12
         box(r===1?green:red,x,Y,z+.09*r,.31+r*.18,.115,.34+.12*r)
         for(let s of [-1,1])box(r===2?gold:green,x+s*(.12+.077*r),Y+.068,z+.11*r,.09,.075,.19)
       }
       if(j===n)continue
       const X=x+step/2
       if(h>1.4){
         for(let r of [-1,1]){
           rod(green,[X+r*step*.18,y+h-.171,z+.16],[X+r*step*.402,y+h-.54,z+.15],.042)
           ball(gold,X+r*step*.355,y+h-.412,z+.155,.037)
         }
       }
       box(0x8c321f,X,y+.22,z-.14,step-.12,.44,.084)
       box(0xe6a34b,X,y+h*.47,z-.185,step-.17,h*.48,.045)
       for(let a=0;a<=8;a++)box(a%4===0?red:lacquer,x+.08+(step-.16)*a/8,y+h*.466,z-.143,a%4===0?.047:.018,h*.5,.031)
       for(let a=0;a<6;a++)box(lacquer,X,y+h*(.232+.095*a),z-.137,step-.13,a%5?.019:.055,.033)
       if(Math.abs(j-(n-1)/2)<1){
         box(red,X,y+h*.361,z-.091,step-.18,.72*h,.042)
         for(let s of [-1,1]){
           box(lacquer,X+s*.017,y+h*.356,z-.059,.024,h*.702,.017)
           for(let a=0;a<5;a++)ball(gold,X+s*step*.25,y+.24+a*.19,z-.057,.027)
         }
       }
       if((j===0||j===n-1)&&h>1.5)lamp(X,y+h-.11,z+.36)
     }
     for(let j=0;j<4;j++)box([red,gold,green,red][j],0,y+h-.32+j*.092,z+.018,l+.32,j===1?.035:.103,.21)
     for(let j=0;j<n*4;j++)box(gold,l*((j+.5)/(n*4)-.5),y+h-.135,z+.127,.06,.059,.018,0,0,pi/4)
     if(k%2===0){
       box(gold,0,y+h-.385,z+.304,1.14,.38,.048);box(0x102c32,0,y+h-.385,z+.336,1.086,.324,.04)
       for(let j=-1;j<=1;j++)box(gold,j*.27,y+h-.385,z+.369,.103,.103,.016,0,0,pi/4)
     }
   })
 }
 function plinth(w,d){
   box(0x41312a,0,-.19,0,w,.37,d)
   box(gold,0,-.135,0,w+.038,.027,d+.038)
   box(0x696361,0,-.046,0,w+.11,.085,d+.11)
 }
 function wall(){
   plinth(18.6,8.6);masonry(18,7,3.6)
   box(stone,0,3.72,0,18.12,.16,7.15)
   four(18,7,(l,z,k)=>{
     let n=Math.round(l/.64)
     box(0x9b9388,0,3.99,z,l,.38,.27)
     for(let i=0;i<n;i++){
       const x=l*(i/n-.5)
       box(stone,x,4.353,z,.384,.356,.286)
       box(0xc1b4a0,x,4.55,z,.406,.06,.309)
       box(0x453d37,x,4.35,z+.145,.055,.16,.018)
     }
   })
   box(ivory,0,3.919,0,8.86,.24,4.48)
   // 城台步道、月台石阶与城门包边
   for(let i=-13;i<=13;i++)box(0x55565a,.64*i,3.801,0,.011,.002,6.69)
   for(let i=-8;i<=8;i++)box(0x5e5e62,0,3.801,.38*i,17.62,.002,.01)
   for(let side of [-1,1]){
     for(let j=0;j<3;j++)box(0xcabeab,0,3.84+.077*j,side*(2.75-.194*j),2.21,.08,.222)
     for(let j=-1;j<=1;j++)lamp(j*1.37,5.58,side*2.37)
     box(0xad9d82,0,2.953,side*3.579,1.233,.429,.075)
     box(0x483d33,0,2.953,side*3.626,1.138,.349,.034)
     for(let j=-1;j<=1;j++)box(gold,j*.312,2.953,side*3.654,.104,.104,.023,0,0,pi/4)
   }
   hall(7.9,3.65,4.04,1.83,7)
   roof(9.87,5.55,5.87,1.02,tile,edge)
   box(lacquer,0,6.50,0,7.34,.21,3.56)
   hall(6.85,3.05,6.58,1.51)
   roof(9.13,5.21,8.09,1.71,tile,0xb7b6a7)
   for(let s of [-1,1])for(let r of [-1,1]){
     const X=s*6.59,Z=r*2.34
     post(lacquer,X,5.07,Z,.041,2.55)
     ball(gold,X,6.394,Z,.067)
     for(let i=0;i<11;i++)box(i%10===0?gold:red,X+s*(.034+i*.068),5.86+.064*sin(i*.47),Z+.092*sin(.52*i),.078,.65-.023*i,.042)
   }
 }
 // V29: the two unstable external scans are replaced by original detailed models.
 // The geometry is an interpretive study, not a digital survey of the buildings.
 function craftRoof(w,d,iw,idp,y,h,palette,trim=gold,finial=false){
   const layers=12
   four(w,d,(l,z,k)=>{
     const inner=k%2?idp:iw, depth=(k%2?iw:idp)/2
     const P=(u,t)=>[u*(inner/2+(l-inner)*t/2),y+h*Math.pow(1-t,1.56)+h*.16*Math.pow(Math.abs(u),7)*Math.pow(t,2.4),depth+(z-depth)*t]
     const m=Math.max(12,Math.ceil(l/.112)),points=[],indices=[]
     for(let i=0;i<=m;i++)for(let j=0;j<=layers;j++){
       const u=i*2/m-1,t=j/layers,a=P(u,t);points.push(...a)
       if(i<m&&j<layers){const q=i*(layers+1)+j;indices.push(q,q+1,q+layers+1,q+1,q+layers+2,q+layers+1)}
       if(j<layers){
         const b=P(u,(j+1)/layers)
         rod(i===0||i===m?trim:palette[(i*3+j)%palette.length],a,b,i===0||i===m?.045:.024,6)
       }
       if(j===layers){
         if(i<m){rod(trim,a,P(u+2/m,t),.032);rod(lacquer,[a[0],a[1]-.088,a[2]-.042],[P(u+2/m,t)[0],P(u+2/m,t)[1]-.088,P(u+2/m,t)[2]-.042],.065)}
         post(palette[1],a[0],a[1]-.017,a[2]+.02,.040,.037,1,10,pi/2)
         if(i%3===0)rod(0xb5723e,[a[0]*.92,a[1]-.14,a[2]-.15],[a[0],a[1]-.1,a[2]+.01],.023,6)
       }
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();put(g,palette[0],0,0,0)
     // Ridge silhouettes, small end ornaments and carved timber undersides.
     for(let s of [-1,1])for(let j=0;j<4;j++){
       let a=P(s,.69+j*.09);post(trim,a[0],a[1]+.065,a[2],.045,.09+j*.02,.75,10);ball(trim,a[0],a[1]+.12+j*.02,a[2],.037)
     }
   })
   if(finial){
     if(iw>idp+.35){
       box(palette[0],0,y+h+.03,0,iw+.30,.16,.23)
       box(trim,0,y+h+.12,0,iw+.41,.055,.25)
       for(let s of [-1,1])curve(trim,[[s*(iw/2-.04),y+h+.09,0],[s*(iw/2+.19),y+h+.27,0],[s*(iw/2+.25),y+h+.43,0]],.06,12)
     }else{
       post(gold,0,y+h+.045,0,.23,.095,.72,16)
       post(0xbb7c24,0,y+h+.15,0,.19,.15,.58,16)
       ball(gold,0,y+h+.26,0,.14,.23,.14)
       post(light,0,y+h+.46,0,.065,.18,.18,14)
     }
   }
 }
 // Four façade slabs with true open archways and brick joints. The central
 // crossing is kept empty at the bottom instead of using a painted doorway.
 function gatePlatform(w,d,h,n,colors,passDepth=.58){
   const span=w/n, r=Math.min(h*.32,span*.28), spring=h*.40
   for(let j=0;j<n;j++){
     const x=(j-(n-1)/2)*span
     arch(colors[0],x,0,d/2-passDepth/2,span,h,passDepth,r,spring,colors[4])
     arch(colors[0],x,0,-d/2+passDepth/2,span,h,passDepth,r,spring,colors[4])
     // Narrow solid piers between the openings, leaving each path open.
     if(j<n-1)box(colors[0],x+span/2,h*.5,0,span-2*r-.05,h,d-passDepth*1.6)
     if(j===0||j===n-1)box(colors[0],x+(j===0?-1:1)*(span/2+r)/2,h*.5,0,span/2-r,h,d-passDepth*1.6)
   }
   if(n===1){for(let s of [-1,1])at(0,0,0,s*pi/2,()=>arch(colors[0],0,0,w/2-passDepth/2,d,h,passDepth,r,spring,colors[4]))
     for(let x of [-1,1])for(let z of [-1,1])box(colors[0],x*(w/2+r)/2,h*.50,z*(d/2+r)/2,w/2-r,h,d/2-r)
   }else{for(let s of [-1,1])box(colors[0],s*(w/2-.19),h*.5,0,.38,h,d)}
   box(colors[0],0,h-.135,0,w,.27,d)
   four(w,d,(len,z,side)=>{
     const gates=side%2?(n===1?1:0):n,unit=len/Math.max(1,gates)
     const bh=.137,bw=.327
     for(let row=0;row<Math.floor(h/bh);row++){
       const yy=(row+.5)*bh
       for(let x=-len/2+(row%2?-.16:0);x<len/2;x+=bw){
         const a=Math.max(x,-len/2),b=Math.min(len/2,x+bw);if(b-a<.04)continue
         const mid=(a+b)/2
         if(gates){const center=(Math.floor((mid+len/2)/unit)+.5)*unit-len/2;const A=Math.max(0,Math.abs(mid-center)-(b-a)/2),B=Math.max(0,yy-bh/2-spring);if(A*A+B*B<(r+.14)**2)continue}
         box(colors[1+Math.floor(rand()*3)],mid,yy,z+.014,b-a-.012,bh-.014,.046)
       }
     }
     box(colors[4],0,h+.055,z,len+.14,.12,.21)
     box(colors[0],0,h-.12,z+.035,len,.075,.12)
   })
 }
 function bracketBands(w,d,y,levels=2){
   four(w,d,(len,z)=>{
     const n=Math.round(len/.38)
     for(let i=0;i<=n;i++){
       const x=-len/2+len*i/n
       for(let j=0;j<levels;j++){
         box(j%2===0?0x226d65:0x9a402b,x,y+j*.092,z,.14+j*.086,.07,.18+j*.073)
         box(gold,x,y+.038+j*.092,z+.10+j*.035,.055,.031,.03)
       }
       box(0x203e49,x,y-.06,z,.115,.038,.21)
     }
     for(let [j,c] of [[0,0x3a2120],[1,0xc29854],[2,0x295f67]])box(c,0,y+.21+j*.055,z,len+.24,.046,.15)
   })
 }
 function detailedBell(){
   const glaze=[0x27594e,0x4a7c60,0x37715b,0x30604e,0x508068],rim=0xc49d52
   plinth(9.28,9.28)
   gatePlatform(8.62,8.62,2.13,1,[0x736f68,0x8a8175,0x81786e,0x91897d,0xbdb5a2],.55)
   box(0xbcaf94,0,2.19,0,8.88,.13,8.88);box(0xafa28d,0,2.27,0,8.59,.075,8.59);rail(8.38,8.38,2.31,0xcac4ad)
   // Two physical storeys, with three eaves rather than three storeys.
   hall(5.66,5.66,2.31,1.83,5,5);bracketBands(5.86,5.86,3.89)
   // Set the outer veranda posts at the five-bay line.
   four(6.22,6.22,(l,z)=>{for(let j=0;j<=5;j++){
     const x=-l/2+j*l/5;post(0x8e3623,x,3.18,z,.09,1.72,.92,14);post(ivory,x,2.39,z,.123,.145,.93,12)
   }})
   craftRoof(7.33,7.33,4.98,4.98,4.12,.67,glaze,rim)
   box(lacquer,0,4.56,0,5.23,.12,5.23);rail(5.18,5.18,4.60,red)
   hall(4.8,4.8,4.64,1.77,5,5);bracketBands(4.92,4.92,6.12,3)
   craftRoof(6.61,6.61,4.19,4.19,6.35,.64,glaze,rim)
   box(0x843721,0,6.78,0,3.87,.34,3.87)
   four(3.93,3.93,(l,z)=>{for(let j=0;j<12;j++)box(j%3?green:gold,(j-5.5)*l/12,6.82,z,.12,.19,.052)})
   craftRoof(5.78,5.78,.18,.18,6.97,1.57,glaze,rim,true)
 }
 function detailedDanfeng(){
   const slate=[0x34464c,0x4a5b62,0x3c5058,0x50656a,0x3a474f],rim=0xaa9463
   plinth(19.5,9.2)
   gatePlatform(17.7,6.68,3.03,5,[0x8c7b64,0xa29682,0x9a8c77,0xa99a83,0xc1af92],.62)
   box(0xc1b496,0,3.10,0,18.02,.17,6.99);rail(17.63,6.66,3.19,0xc8bca0)
   // Central pavilion and its two lower flanking volumes, forming the broad
   // roof silhouette visible at the modern protection-display building.
   hall(10.9,4.14,3.23,1.69,9,3);bracketBands(11.05,4.30,4.64)
   craftRoof(12.66,5.58,9.96,3.1,4.91,.68,slate,rim)
   hall(10.04,3.34,5.36,.85,9,3);bracketBands(10.21,3.48,5.94)
   craftRoof(11.7,5.22,6.67,.20,6.17,1.41,slate,rim,true)
   for(let s of [-1,1])at(7.05*s,0,0,0,()=>{
     hall(2.7,3.48,3.22,1.16,3,3);bracketBands(2.87,3.63,4.11)
     craftRoof(3.88,4.35,.22,.72,4.39,.86,slate,rim,true)
   })
   // Narrow vertical recesses, parapet joints and stone trim on the five gates.
   for(let side of [-1,1])for(let j=-2;j<=2;j++){
     const x=j*17.7/5, z=side*3.365
     box(0x675a47,x,2.62,z,1.40,.23,.063)
     for(let k=-1;k<=1;k++)box(0xa38a58,x+k*.30,2.62,z+side*.043,.11,.10,.02,0,0,pi/4)
   }
 }
 function bell(){
   plinth(10,10);masonry(8.34,8.34,2.72)
   box(ivory,0,2.89,0,8.57,.25,8.57);rail(8.26,8.26,3.02)
   hall(5.92,5.92,3.02,1.97,5,5)
   roof(8.11,8.11,4.99,1.32,green)
   box(red,0,5.58,0,6.28,.18,6.28);rail(6.17,6.17,5.67,red)
   hall(4.62,4.62,5.67,1.79,3,3);roof(7.5,7.5,7.46,1.15,green)
   hall(4.1,4.1,7.96,1.07,3,3);roof(6.71,6.71,9.03,2.37,green)
 }
 function palace(museum=false){
   plinth(18,9)
   const h=museum?1.08:3.12
   if(!museum)masonry(16,6,h,5)
   else for(let j=0;j<9;j++)box(0xd6c9b7,0,j*.12+.06,0,15-j*.39,.12,8.6-j*.34)
   box(ivory,0,h+.09,0,16.3,.19,6.35)
   rail(16,6.15,h+.185)
   if(!museum){
     hall(13.7,4.25,h+.19,2.25,11,3)
     roof(16.47,6.72,h+2.44,1.8,tile,0xc9b47d)
   }else{
     for(let s of [-1,1])at(5.8*s,0,-.1,0,()=>{hall(3.64,2.64,1.26,1.79,3,3,ivory);roof(5.17,4.26,3.05,1.07,tile,edge)})
     hall(7.5,4.27,1.26,2.68,7,3,ivory);roof(10.2,6.67,3.94,1.9,tile,edge)
   }
 }
 function pagoda(){
   plinth(8,8)
   for(let j=0;j<5;j++)box(0xbf9971,0,.085+j*.17,0,6.89-j*.21,.17,6.89-j*.21)
   let y=.85
   for(let j=0;j<7;j++){
     const w=5-j*.442,h=j===0?2.43:1.86-j*.068, c=0xbd8756
     box(0x45352c,0,y+h/2,0,w-.52,h,w-.52)
     four(w,w,(l,z,k)=>at(0,y,z-.129,0,()=>{
       const r=.232-j*.011,rise=h*.355
       arch(c,0,0,0,w,h,.255,r,rise,0xe6bf91)
       const n=j<3?6:4
       for(let i=0;i<n;i++){
         const x=(i/(n-1)-.5)*(w-.21)
         box(0xd9a875,x,h/2,.161,.179,h,.092)
         box(0xe6b882,x,h-.125,.19,.257,.098,.105)
       }
       for(let i=0;i<Math.floor(h/.108);i++){
         for(let x=-w/2+.152+(i%2)*.123;x<w/2-.12;x+=.259){
           if(i*.108>rise+r+.126||Math.abs(x)>r+.243)
             box(0xa97c58,x,i*.108+.053,.137,.012,.101,.018)
         }
         let Y=i*.108,outer=Y<rise+r+.18?r+.21:0
         for(let s of [-1,1])box(0xa27149,s*(w*.5+outer)/2,Y,.137,w*.5-outer,.014,.018)
       }
     }))
     y+=h
     for(let r=0;r<6;r++){
       const b=w+[.12,.226,.354,.47,.32,.105][r]
       box([0x916444,0xe3b281,0xa06a46,0xe5b780,0xa36a42,0xcb9664][r],0,y+.043,0,b,.086,b);y+=.086
     }
     if(j===6)for(let a=0;a<13;a++){
       const l=w-.161*a;box(c,0,y+.035,0,l,.07,l);y+=.07
     }
   }
   for(let j=0;j<6;j++)post(0x795135,0,y+.094+j*.179,0,.315-j*.044,.18,j%2?.74:1,10)
   ball(gold,0,y+1.14,0,.117)
 }

 function soldier(c,rank){
   // 腰甲片、发髻与披肩
   for(let side of [-1,1]){
     ball(0x664436,side*.286,1.412,0,.142,.077,.121)
     for(let i=0;i<3;i++)box(dark,side*.293,1.382-i*.039,.101,.197,.019,.036)
     ball(dark,side*.038,1.66,.159,.045,.009,.015,0,0,-side*.18)
     box(c,side*.231,.728,.207,.021,.388,.015,0,0,-side*.1)
   }
   box(0x93705a,0,.038,0,.68,.076,.54)
   for(let s of [-1,1]){
     box(dark,s*.155,.134,.065,.199,.105,.374)
     post(c,s*.147,.391,0,.086,.49,1.22,9)
     for(let i=0;i<5;i++)post(0x644c3f,s*.147,.22+i*.054,0,.097,.017,1,10)
     rod(c,[s*.267,1.354,0],[s*.367,1.012,.12],.108,10)
     rod(c,[s*.367,1.012,.12],[s*.302,1.053,.422],.09,10)
     ball(c,s*.302,1.06,.41,.075,.078,.102)
   }
   post(c,0,.748,0,.377,.487,.75,12)
   post(c,0,1.209,0,.301,.58,1.089,12)
   for(let i=0;i<5;i++){
     const y=1.01+i*.097
     circle(14,j=>{box((j+i)%2?0x735747:0x705144,0,y,.32,.131,.092,.035);ball(0xca9e68,0,y+.018,.346,.012)})
   }
   post(dark,0,.967,0,.334,.068)
   post(c,0,1.535,0,.109,.146)
   ball(c,0,1.726,0,.168,.215,.17)
   ball(0x4b372e,0,1.852,-.031,.178,.118,.177)
   ball(dark,.068,1.979,-.065,.079,.089,.084)
   for(let s of [-1,1]){
     ball(c,s*.165,1.706,0,.032,.06,.024)
     ball(dark,s*.061,1.729,.156,.035,.009,.01)
     box(dark,s*.057,1.764,.153,.091,.016,.018,0,0,s*.17)
   }
   ball(c,0,1.694,.162,.027,.046,.034)
   ball(lacquer,0,1.632,.149,.041,.011,.012)
   if(rank){
     post(dark,.299,1.105,.425,.018,2.19,1,8)
     post(bronze,.299,2.296,.425,.046,.203,0,7)
   }
 }
 function army(){
   plinth(8.6,6.6)
   for(let i=-2;i<=2;i++){
     box(0x775038,1.62*i,.074,0,1.504,.148,6.5)
     for(let j=-2;j<=2;j++)at(i*1.62,.148,j*1.185,.057*sin(i+j),()=>soldier([0xab7352,0x93654a,0xaf835c][(i+j+6)%3],(i+j)%2===0),1.08)
   }
 }
 function lathe(c,profile,n=72){
   put(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n),c,0,0,0)
 }
 function petals(r,y,h,c,n=16){
   const step=pi/n
   circle(n,()=>{
     const pts=[]
     for(let i=0;i<28;i++){
       const a=i/28*tau,phi=step*.86*sin(a),d=r+h*.21*cos(a)+(id===43?.03:.019)
       pts.push([sin(phi)*d,y+cos(a)*h*.5,cos(phi)*d])
     }
     curve(c,pts,.014,28,true)
     ball(c,0,y,r,.052,.052,.027)
   })
 }
 function bowl(c,style){
   lathe(c,[[0,.076],[.44,.076],[.49,0],[.554,0],[.536,.151],[.413,.206],[.424,.247],[.566,.28],[.785,.374],[.962,.536],[1.065,.747],[1.162,1.037],[1.173,1.11],[1.128,1.12],[1.084,1.007],[.997,.77],[.903,.589],[.756,.438],[.556,.341],[.35,.306],[0,.303]])
   for(let [r,y] of [[.54,.04],[.45,.199],[1.153,1.111],[1.13,1.02],[.67,.419]])ring(gold,0,y,0,r,.019)
   if(style===43){
     petals(1.094,.823,.413,light,16);petals(.935,.492,.207,bronze,16)
     circle(32,()=>ball(light,0,1.05,1.159,.019))
     circle(16,()=>{
       ball(0x90591f,0,.832,1.114,.052,.082,.026,.292)
       for(let s of [-1,1])ball(gold,s*.064,.74,1.083,.026,.052,.027,.26,0,-s*.52)
     })
   }
   if(style===29||style===32){
     for(let j=0;j<3;j++){
       let pts=[]
       for(let i=0;i<140;i++){
         const a=tau*i/140,f=.035*sin(a*12+j*.4),r=1.056+f*.41+.029*j
         pts.push([cos(a)*r,.689+j*.084+f,sin(a)*r])
       }
       curve(gold,pts,.012,140,true)
     }
     circle(style===32?2:4,()=>{ball(gold,0,.345,.403,.127,.026,.207);for(let s of [-1,1])ball(gold,s*.051,.336,.178,.055,.023,.099,0,s*.55)})
   }
 }
 function jar(c,style){
   const pot=style===42, oval=style===33
   lathe(c,[[0,0],[.55,0],[.561,.106],[.48,.135],[.846,.374],[1.031,.69],[1.07,1.092],[.981,1.442],[.763,1.641],[.598,1.727],[.618,1.85],[.682,1.906],[.551,1.926],[.49,1.692],[.804,1.435],[.961,1.027],[.856,.643],[0,.292]])
   for(let [r,y] of [[.55,.083],[.913,.505],[1.058,1.179],[.702,1.682],[.642,1.848]])ring(pot?ivory:gold,0,y,0,r,.021)
   petals(1.058,.87,.49,pot?ivory:gold,20)
   if(oval){
     for(let s of [-1,1])ring(gold,0,.93,s*1.068,.491,.028,0)
     post(gold,0,1.982,0,.611,.132,.625)
     ball(gold,0,2.127,0,.105)
   }
   if(pot){
     ball(c,0,1.912,0,.642,.178,.642)
     ball(c,0,2.153,0,.129)
     curve(c,[[-.83,1.316,0],[-1.183,1.598,0],[-1.194,1.987,0],[-1.373,2.01,0]],.103)
     ball(c,-1.25,1.986,0,.151,.107,.119)
   }
   curve(pot?jade:gold,pot?[[.78,1.45,0],[.872,2.193,0],[.557,2.59,0],[.012,2.629,0],[-.245,2.48,0],[0,2.186,0]]:[[-.845,1.533,0],[-.978,2.017,0],[-.583,2.557,0],[0,2.694,0],[.615,2.555,0],[.938,2.063,0],[.845,1.534,0]],pot?.084:.041,52)
   for(let s of [-1,1])ball(gold,.875*s,1.557,0,.098)
 }
 function relic(){
   switch(id){
   case 23:case 27:case 30:{
     const c=id===23?silver:id===27?gold:bronze
     post(c,0,0,0,1,id===27?.286:.088,.976,64)
     for(let r of [.169,.406,.815,.923])ring(id===30?gold:bronze,0,id===27?.145:.047,0,r,.015)
     if(id===30){
       ball(gold,0,.057,0,.127)
       circle(12,i=>{ball(gold,0,.052,.591,.056,.015,.132,0,.33);ring(gold,0,.047,.558,.153,.014)})
       circle(30,()=>ball(gold,0,.06,.875,.029))
     }else{
       circle(22,i=>{const a=.16+rand()*.62;ball(id===23?0xada79b:0xc89848,0,id===27?.145:.05,a,.031+rand()*.027,.008,.039+rand()*.036)})
     }
     break}
   case 24:
     lathe(0x747267,[[0,0],[.62,0],[.58,.115],[.429,.175],[.52,.33],[.924,1.294],[1,1.34],[.962,1.381],[.88,1.305],[.46,.375],[0,.26]],8)
     lathe(0xb88643,[[.925,1.288],[1,1.34],[.962,1.381],[.88,1.305]],8)
     lathe(0x7a9280,[[.57,.01],[.61,.02],[.59,.11],[.53,.14]],8)
     circle(8,()=>rod(0xc1a374,[0,.273,.51],[0,1.336,.988],.014))
     for(let i=0;i<8;i++)at(0,0,0,(i+.5)*pi/4,()=>{
       for(let j=0;j<3;j++){const y=.43+j*.27,r=.46+(y-.33)*.39,pts=[];for(let k=0;k<=28;k++){const a=tau*k/28;pts.push([.115*cos(a),y+.115*sin(a),r+.02+.038*sin(a)])}curve(0xb6a478,pts,.009,28,true)}
       for(let j=0;j<4;j++)ball(0xc5b68a,0,.42+j*.224,.49+j*.09,.024,.026,.019)
     })
     ring(0x9b7d4c,1.054,.91,0,.29,.058,0)
     ball(0xa68a58,1.177,1.211,0,.144,.083,.095);break
   case 25:{
     const profile=[[0,.05],[.37,.05],[.46,.08],[.44,.19],[.51,.23],[.7,.31],[.86,.43],[.98,.59],[1.06,.77],[1.09,.89],[1.055,.92],[1.015,.87],[.95,.72],[.84,.55],[.7,.40],[.54,.30],[.30,.26],[0,.26]]
     const N=112,points=[],indices=[]
     for(let j=0;j<profile.length;j++)for(let i=0;i<=N;i++){const a=i*tau/N,[r,y]=profile[j],lobe=1+.047*cos(8*a);points.push(1.20*r*lobe*cos(a),y,.83*r*lobe*sin(a))}
     for(let j=0;j<profile.length-1;j++)for(let i=0;i<N;i++){let k=j*(N+1)+i;indices.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();put(g,0xdce4ce,0,0,0)
     for(let i=0;i<8;i++){
      const mid=(i+.5)*tau/8,pts=[]
      for(let j=0;j<=30;j++){const f=j/30,a=mid+(f-.5)*.59,y=.48+.11*sin(f*tau),r=.87+.51*(y-.48);pts.push([1.20*r*cos(a),y,.83*r*sin(a)])}
      curve(0xc6d2bb,pts,.014,30)
      for(let k of [-1,1]){const a=mid+k*.15;ball(0xe3e8d7,1.2*.92*cos(a),.59,.83*.92*sin(a),.065,.029,.032,0,-a,k*.35)}
     }
     break}
   case 26:{
     const verts=[],faces=[]
     for(let i=0;i<3;i++)for(let s of [-1,1])for(let k=0;k<4;k++){
       const p=[.421*(k===0||k===3?1:-1),.421*(k<2?1:-1)];p.splice(i,0,s);verts.push(p)
     }
     for(let a of [-1,0,1])for(let b of [-1,0,1])for(let c of [-1,0,1]){
       const N=V(a,b,c);if(!N.length())continue
       N.normalize()
       const max=Math.max(...verts.map(p=>N.dot(V(...p))))
       const X=V(...verts.find(p=>N.dot(V(...p))>max-.002)).addScaledVector(N,-max).normalize(),Y=N.clone().cross(X)
       const f=verts.map(p=>V(...p)).filter(p=>N.dot(p)>max-.002).sort((p,q)=>Math.atan2(p.dot(Y),p.dot(X))-Math.atan2(q.dot(Y),q.dot(X)))
       for(let j=1;j<f.length-1;j++)faces.push(...f[0].toArray(),...f[j].toArray(),...f[j+1].toArray())
       for(let j=0;j<f.length;j++)rod(bronze,f[j].toArray(),f[(j+1)%f.length].toArray(),.012)
       for(let j of [-1,0,1]){
         const center=N.clone().multiplyScalar(max+.009).addScaledVector(X,j*.116)
         rod(silver,center.clone().addScaledVector(Y,-.141).toArray(),center.addScaledVector(Y,.141).toArray(),.013)
       }
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(faces,3));g.computeVertexNormals();put(g,black,0,0,0);break}
   case 28:
     box(silver,0,.439,0,1.87,.878,1.63);box(gold,0,.924,0,1.926,.137,1.687)
     box(silver,0,1.018,0,1.821,.079,1.573)
     four(1.87,1.63,(l,z)=>{for(let i=-2;i<=2;i++)ring(gold,i*.311,.467,z,.131,.019,0)})
     circle(8,()=>ball(gold,0,1.064,.353,.088,.027,.297));ring(gold,0,1.092,0,.69,.023);break
   case 29:case 32:case 43:bowl(id===43?0xd89332:id===32?0x779588:silver,id);break
   case 31:
     post(0x815023,0,.546,0,.83,.189,1,64,pi/2)
     for(let r of [.658,.703,.81])ring(0xd29452,0,.546,.11,r,.022,0)
     for(let i=0;i<48;i++){
       const a=i*tau/48;ball(0xe4aa62,.756*cos(a),.546+.756*sin(a),.124,.042)
     }
     ball(0xb57a3e,0,.59,.19,.652,.587,.225)
     ball(bronze,0,.66,.41,.123,.28,.14)
     for(let s of [-1,1]){
       ball(dark,s*.27,.665,.406,.135,.095,.037,0,0,s*.297)
       ball(gold,s*.27,.67,.441,.068);ball(dark,s*.27,.67,.497,.029)
       curve(0xd59b55,[[s*.04,.68,.47],[s*.19,.81,.444],[s*.44,.87,.34],[s*.57,.78,.29],[s*.49,.7,.33]],.059)
       curve(0xe7b766,[[s*.087,.85,.403],[s*.256,1.05,.315],[s*.481,1.055,.246],[s*.547,.92,.251]],.054)
       curve(gold,[[s*.13,.44,.49],[s*.33,.53,.437],[s*.55,.52,.325],[s*.478,.39,.361],[s*.345,.417,.383]],.042)
       for(let j=0;j<3;j++)curve(0xcf904b,[[s*.029,1.16-j*.095,.26+j*.053],[s*.1,1.126-j*.095,.283+j*.05],[s*.15,1.11-j*.095,.268+j*.046]],.017)
       ball(0xb78340,s*.091,.49,.544,.113,.08,.081);ball(0x472d1c,s*.083,.47,.612,.039,.025,.022)
       ball(gold,s*.172,.31,.48,.08,.113,.063)
     }
     ring(0xb2753c,0,-.305,.49,.614,.09,0)
     ring(0x78411e,0,.311,.475,.126,.053,0,pi/2);break
   case 33:case 34:case 42:jar(id===42?jade:silver,id);break
   case 35:
     ring(gold,0,0,0,1,.04);ring(gold,0,0,0,.791,.022,0)
     ball(bronze,0,0,0,.582)
     for(let i=-4;i<=4;i++){
       const y=i*.203,r=Math.sqrt(1-y*y),n=Math.round(21*r)
       circle(n,()=>{
         ring(gold,0,y,r,.111,.021,-Math.asin(y))
         ball(light,0,y,r,.036)
       })
     }
     for(let i=0;i<10;i++)ring(gold,0,1.02+i*.137,0,.094,.018,0,i%2*pi/2);break
   case 36:
     for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)at(i*.88,0,j,0,()=>soldier(j===1?red:green,true))
     break
   case 37:
     ball(0xb77833,0,1.318,0,1.028,.48,.43)
     for(let s of [-1,1])for(let k of [-1,1]){
       rod(bronze,[s*.637,1.331,.239*k],[s*.694,.555,.236*k],.109)
       rod(gold,[s*.692,.581,.234*k],[s*.701,.094,.242*k],.073)
       ball(dark,.701*s,.07,.241*k,.143,.07,.092)
     }
     curve(bronze,[[-.728,1.281,0],[-1.045,1.501,0],[-1.204,2.097,0],[-1.332,2.276,0]],.173)
     ball(bronze,-1.411,2.298,0,.283,.168,.152)
     for(let k of [-1,1]){
       ball(dark,-1.439,2.329,k*.143,.026);ball(gold,-1.252,2.445,k*.087,.039,.094,.045)
       box(green,0,1.363,k*.431,1.221,.665,.069)
       for(let i of [-1,1])box(gold,0,1.37+i*.261,k*.469,1.17,.026,.018)
       for(let i=-2;i<=2;i++){
         box(ivory,i*.215,1.37,k*.477,.133,.133,.018,0,0,.785)
         ball(red,i*.215,1.37,k*.494,.042)
       }
       for(let j=-3;j<=3;j++)ball(gold,j*.168,1.063,k*.451,.055)
       for(let i=-1;i<=1;i++)at(i*.416,1.694,k*.228,k===1?0:pi,()=>soldier(i===0?red:jade,false),.461)
     }
     break
   case 38:
     for(let s of [-1,1])at(s*.424,0,0,0,()=>{
       ball(bronze,0,.825,0,.579,.791,.48)
       post(gold,0,1.53,0,.236,.48,1.4,32)
       ring(gold,0,1.779,0,.34,.035)
       for(let j=0;j<8;j++)ring(gold,0,.332+j*.138,0,.554*Math.sqrt(1-((.332+j*.138-.82)/.79)**2),.019)
       post(bronze,0,.09,0,.399,.18,.713,24)
     });break
   case 39:{
     const p=[[-1.133,1.6,0],[-.338,1.686,.184],[.214,1.218,.135],[-.295,.705,-.051],[-.347,.109,.152],[.448,.281,.075],[.973,1.262,-.25],[.654,2.147,0],[1.018,2.46,0]]
     curve(gold,p,.082,86);ball(bronze,-1.19,1.621,0,.267,.132,.114)
     for(let s of [-1,1]){
       ball(dark,-1.256,1.693,.1*s,.032)
       curve(gold,[[-1.159,1.687,.086*s],[-.875,1.971,.18*s],[-.683,2.045,.258*s]],.025)
       curve(gold,[[.139,1.251,0],[.417,1.05,.293*s],[.72,.811,.346*s]],.045)
     }
     break}
   case 40:
     curve(0x82321c,[[-.883,.223,0],[-.347,.024,0],[.226,.096,0],[.636,.374,0],[.83,.73,0]],.262)
     post(0x843817,.824,.738,0,.284,.403,1.41,36)
     post(dark,.824,.943,0,.358,.006,1,36);ring(gold,.824,.944,0,.396,.022)
     ball(bronze,-.941,.244,0,.343,.245,.236);ball(gold,-1.218,.116,0,.176,.111,.142)
     for(let s of [-1,1]){
       curve(gold,[[-1.047,.323,.138*s],[-.803,.594,.284*s],[-.49,.484,.28*s]],.061)
       ball(black,-1.067,.292,.207*s,.042)
     }
     break
   case 41:
     ring(0xede2cd,0,0,0,1,.154)
     circle(4,()=>{post(gold,0,0,.984,.181,.419,1,24,0,0,pi/2);for(let x of [-.211,-.144,.144,.211])ring(bronze,x,0,.984,.183,.015,0,pi/2);ball(red,0,.184,.984,.081,.052,.08)})
     break
   default:throw Error('未知展项 '+id)
   }
 }
 function smallPagoda(){
   plinth(7,7)
   for(let i=0;i<5;i++)box(0x99816a,0,.065+.13*i,0,6.4-i*.29,.13,6.4-i*.29)
   let y=.65
   for(let j=0;j<13;j++){
     const w=4.62-.063*j-.0104*j*j,h=j===0?3.47:1.025-j*.035
     box(0x352519,0,y+h/2,0,w-.26,h,w-.26)
     four(w,w,(l,z,k)=>at(0,y,z-.074,0,()=>{
       const door=k%2===0,r=j===0?.44:.143, rise=j===0?1.31:h*.39
       if(door)arch(0xa97c57,0,0,0,w,h,.15,r,rise,0xc7986b)
       else box(0xae845f,0,h/2,0,w,h,.15)
       for(let a=.095;a<h;a+=.095){
         const gap=door&&a<rise+r+.17?r+.19:0
         for(let s of [-1,1])box(0x755d48,s*(gap+l/2)/2,a,.078,l/2-gap,.009,.009)
       }
       for(let s of [-1,1])box(0xc29975,s*(l/2-.077),h/2,.081,.14,h,.052)
     }))
     y+=h
     for(let [q,c] of [[.08,0x80583f],[.22,0xc19266],[.39,0x936949],[.55,0xc29669],[.68,0x735641],[.41,0xb78a5c],[.12,0xa77a59]]){
       box(c,0,y+.039,0,w+q,.078,w+q);y+=.078
     }
   }
   four(2.34,2.34,(l,z)=>at(0,y,z-.13,0,()=>{
     for(let i=0;i<11;i++){const h=.12+rand()*.38;box(0x966746,i*.21-1.05,h/2,0,.21,h,.27)}
   }))
 }
 function drumTower(){
   plinth(16.5,9);masonry(15.6,7.8,3.12)
   box(stone,0,3.25,0,15.8,.2,8.02);rail(15.1,7.6,3.35)
   hall(12.1,5.8,3.36,2.08,9,5);roof(14.5,7.6,5.44,1.67,green)
   hall(10.1,4.7,6.22,1.86,7,3);roof(12.8,6.8,8.08,1.92,green)
   for(let i=-4;i<=4;i++){post(0x7b301d,i*1.45,4.04,3.7,.42,.52,1,32,pi/2);ring(gold,i*1.45,4.04,3.97,.43,.022,0)}
 }
 function waterside(){
   plinth(16,10);box(0x416f71,0,.026,0,16,.06,10)
   box(stone,0,.31,0,8.7,.55,6.4);rail(8.52,6.2,.59,red)
   hall(6,4,.61,2,5,3);roof(8.8,6.4,2.61,1.64,green)
   hall(4.4,3,3.46,1.59,3,3);roof(6.9,5.6,5.05,1.95,tile)
   for(let s of [-1,1])at(s*5.65,0,0,0,()=>{hall(3.4,2,.56,1.45,3,3);roof(4.5,3.55,2.01,1.1,green);box(stone,0,.31,0,3.7,.54,2.6)})
   for(let i=-3;i<=3;i++)lamp(i*1.03,2.23,2.4)
 }
 // New representative scenes for places that are districts rather than single buildings.
 function nightAvenue(market=false){
   plinth(15,12);box(0x9b8d78,0,.055,0,14.6,.11,11.6)
   box(0x78756b,0,.13,0,4.25,.06,11.6)
   for(let i=-5;i<=5;i++)box(0xb8a68b,0,.17,i*.98,4.2,.025,.04)
   for(let side of [-1,1])for(let row=-1;row<=1;row++)at(side*(market?4.65:4.91),.12,row*3.65,side*pi/2,()=>{
    hall(market?3.25:3.38,3.14,0,market?1.57:2.13,3,3)
    roof(3.65,3.57,market?1.57:2.13,market?.66:1.09,market?tile:green)
    if(market){
     box(0xb24529,0,1.15,1.86,2.89,.13,.8,-.18)
     for(let x=-1.2;x<=1.2;x+=.4)box(ivory,x,1.13,2.21,.18,.12,.13)
     box(lacquer,0,.49,2.07,2.43,.24,.52)
     for(let k=-2;k<=2;k++)ball(gold,k*.4,.67,2.07,.105,.04,.105)
    }else{
     hall(2.45,2.16,2.69,1.08,3,3);roof(3.24,3.06,3.77,.93,green)
    }
    lamp(-1.04,1.62,2.35);lamp(1.04,1.62,2.35)
   })
   for(let side of [-1,1])for(let z of [-4,-2,0,2,4]){post(lacquer,side*2.28,1.29,z,.065,2.4);lamp(side*2.28,2.52,z)}
   if(!market){post(stone,0,.4,-.7,.48,.46,1,16);post(gold,0,1.08,-.7,.18,1.05,.5,12);ball(gold,0,1.63,-.7,.29,.18,.29)}
 }
 function palaceGarden(){
   plinth(15.8,12);box(0x8d9682,0,.035,0,15.5,.07,11.6)
   box(0x557d77,0,.10,2.7,7.5,.095,4.5)
   for(let side of [-1,1]){box(ivory,side*3.85,.22,2.7,.3,.28,4.8);box(ivory,0,.22,2.7+side*2.36,7.8,.28,.24)}
   box(stone,0,.27,-2.02,8.6,.44,5.24);rail(8.35,5.03,.5)
   hall(6.7,3.7,.54,2.1,5,3);roof(9,5.45,2.64,1.72,tile)
   for(let i=0;i<6;i++)box(ivory,0,.14+i*.068,.66+i*.11,2.2,.14,.34)
   for(let side of [-1,1]){at(side*5.7,.10,1.2,0,()=>{hall(2.2,2.1,0,1.35,3,3);roof(3,2.95,1.35,.84,green)})}
 }
 if(id===4)smallPagoda();else if(id===6)waterside();else if(id===2)wall();else if(id===3)pagoda();else if(id===9)detailedBell();else if(id===10)drumTower();else if(id===7||id===8)nightAvenue(id===8);else if(id===11)palaceGarden();else if(id===1)army();else if(id===12)detailedDanfeng();else if(id===5)palace(true);else relic()
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,metalness:id===25||id===42?.08:id>=23?.28:.075,roughness:id===25?.26:id>=23?.47:.79})
 let parts=0
 for(let [geometry,list] of batch){
   const mesh=new T.InstancedMesh(geometry,mat,list.length)
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   parts+=list.length;mesh.frustumCulled=false
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 scene.userData={bounds,parts}
 return scene
}
