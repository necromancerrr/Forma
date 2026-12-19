import * as T from './vendor/three.module.min.js'
import {lightStudio,softShadow} from './studio.js'
export function release(m){
 if(!m)return
 m.geometry.dispose();m.material.map?.dispose();m.material.dispose()
}
// Each view owns a single renderer. Changing settings replaces just the mesh.
export function turntable(host,onSpin=()=>{}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.01,60)
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,canvas:host.querySelector('canvas')})}catch{
   const img=document.createElement('img')
   img.alt='Front photo. WebGL 2 is needed to orbit the model.'
   host.append(img)
   host.classList.add('no-gl')
   return {set(m,r){img.src=r.front},reset(){},zoom(){},spin(){},wire(){},resize(){},clear(){img.removeAttribute('src')}}
 }
 lightStudio(scene,renderer)
 const shadow=softShadow(scene,2.6,1.14,.28)
 shadow.position.y=-1.12;shadow.rotation.x+=.095
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 let current,autoplay=false,frame=0,previous=0,yaw=-.32,pitch=.025,goal=yaw,tip=pitch,drag=null,scale=1
 const el=renderer.domElement
 const paint=now=>{
  frame=0
  if(!current||!host.clientWidth||!host.clientHeight)return
  const dt=Math.min(.07,(now-previous)*.001);previous=now
  if(autoplay)goal+=dt*.65
  const alpha=motion?1-Math.exp(-dt*16):1
  yaw+=alpha*(goal-yaw);pitch+=alpha*(tip-pitch)
  current.rotation.set(pitch,yaw,0,'YXZ')
  const {x,y,z}=current.geometry.boundingBox.max
  const radius=Math.hypot(x,z)
  camera.position.z=scale**-1*Math.max((y*1.27+.10)*4.17,radius*5.24/camera.aspect)+.28
  camera.position.y=.075;camera.lookAt(0,-.032,0)
  shadow.scale.x=1.05*radius*(.38+.62*Math.abs(Math.cos(yaw)))
  renderer.render(scene,camera)
  if(autoplay||Math.abs(goal-yaw)+Math.abs(tip-pitch)>.0003)wake()
 }
 function wake(){if(!frame)frame=requestAnimationFrame(paint)}
 function resize(){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,2400/Math.max(w,h)))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();wake()
 }
 new ResizeObserver(resize).observe(host)
 function spin(value=!autoplay){autoplay=value;onSpin(value);wake()}
 function reset(angle=0){
   spin(false);goal=angle+Math.round((yaw-angle)/(2*Math.PI))*2*Math.PI;tip=0;scale=1;wake()
 }
 function zoom(step){scale=Math.max(.65,Math.min(2.35,scale*step));wake()}
 el.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   spin(false);drag={x:e.clientX,y:e.clientY,yaw,pitch};el.setPointerCapture(e.pointerId)
 })
 el.onpointermove=e=>{
   if(!drag)return
   goal=drag.yaw+(e.clientX-drag.x)*.011
   tip=Math.max(-1.34,Math.min(1.34,drag.pitch+(e.clientY-drag.y)*.009));wake()
 }
 el.onlostpointercapture=()=>{drag=null}
 el.onwheel=e=>{if(e.ctrlKey||innerWidth>780){e.preventDefault();zoom(Math.exp(-.001*e.deltaY))}}
 el.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
   e.preventDefault();e.stopPropagation();spin(false)
   if(e.key==='Home')reset()
   else goal+=e.key==='ArrowRight'?.42:-.42
   wake()
 }
 const clear=()=>{spin(false);if(current)scene.remove(current);current=null;renderer.clear()}
 return {spin,reset,zoom,resize,clear,
   wire(flag){if(current){current.material.wireframe=flag;wake()}},
   set(m){
     if(current)scene.remove(current)
     current=m;m.geometry.computeBoundingBox()
     scene.add(m);resize()
   }}
}
