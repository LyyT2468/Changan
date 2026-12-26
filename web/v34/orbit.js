import {mountGesture} from './gesture.js?v=45'
import * as T from '../vendor/three.module.js'
export function attach(cam,controls){
 let busy=false
 controls.addEventListener('start',()=>busy=true)
 controls.addEventListener('end',()=>busy=false)
 mountGesture({
  beginGesture(){},
  pan(x,y){
   if(busy)return
   const h=2*cam.position.distanceTo(controls.target)*Math.tan(cam.fov*Math.PI/360)
   const next=controls.target.clone().add(new T.Vector3(-x*h*cam.aspect,y*h,0).applyQuaternion(cam.quaternion)).clampLength(0,6)
   cam.position.add(next.clone().sub(controls.target));controls.target.copy(next);controls.update()
  },
  gesture(x,y,k){
   if(busy)return
   const s=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
   s.theta-=x;s.phi-=y;s.radius*=k;s.makeSafe()
   cam.position.setFromSpherical(s).add(controls.target);controls.update()
  }
 })
}
