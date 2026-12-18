import * as T from './vendor/three.module.min.js'
import {items,part} from './collection.js'
import {tickWatch} from './watches.js'
import {dimensions,proportions,profile,tailored,cuffY,sleeveless,clamp} from './tailor.js'
import {mannequin} from './mannequin.js'
import {drape} from './drape.js'
import {softShadow} from './studio.js'

export function makeFigure(source,heights,width){
 const root=new T.Group(),body=new T.Group(),worn=new Map()
 root.add(body)
 const figure=mannequin(body)
 const bronze=new T.MeshStandardMaterial({color:0xb39269,roughness:.31,metalness:.69})
 const stone=new T.MeshStandardMaterial({color:0xa69a89,roughness:.7})
 function base(r,h,y,mat){
   const m=new T.Mesh(new T.CylinderGeometry(r,r+.009,h,112),mat)
   m.position.y=y;root.add(m)
 }
 base(1.159,.047,-3.157,stone)
 base(1.148,.018,-3.124,bronze)
 base(1.149,.038,-3.094,stone)
 const shade=softShadow(root,4.86,4.22,.31);shade.position.y=-3.184
 const contacts=[-1,1].map(()=>softShadow(body,.784,1.7,.56))
 let settings=profile(),values=dimensions(settings),goal=values.slice(),dirty=true
 let lastAngle=-.18,wind=0,force=0,wear={},clock=0,walk=0,stepOffset=0
 function build(i){
   const p=items[i],slot=part(p),o=source(i)
   const holder=new T.Group(),parts=[]
   const id=p.id
   body.add(holder)
   if(slot==='Top'||slot==='Bottom'){
     const cut=tailored(o,id,heights[id],width(id))
     const motion=drape(id)
     for(const layer of cut.layers)layer.m.material.uniforms.chain.value=motion.chain
     holder.add(cut.group)
     return {i,holder,fit:cut.fit,dispose:cut.dispose,motion,t:0}
   }
   for(const part of o.parts){
     const m=part.clone()
     m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1)
     parts.push(m);holder.add(m)
   }
   const fit=a=>{
     const m=parts[0]
     const mount=(object,x,y,z,w,h,depth)=>{
       object.position.set(a.axis(y)+x,a.rise(y),a.leanZ(y)+z)
       object.scale.set(w/width(id),h/heights[id],depth)
     }
     if(slot==='Hat'){
       const k=.9+.1*a.b
       const hat=id===32?[.765,.5,2.662]:id===33?[.855,.413,2.59]:[.953,.455,2.579]
       mount(m,0,hat[2],-.012,hat[0]*k,hat[1],.629*k)
     }else if(slot==='Bag'||slot==='Watch'){
       const y=wear.Top==null||sleeveless(wear.Top)?-.14:cuffY(wear.Top)
       if(slot==='Bag'){
         const x=a.arm(1,y)+.096
         mount(m,x,y-.691,.168+a.reach(1,y),.903,.946,.62)
         m.rotation.y=-.55
       }else{
         mount(m,a.arm(-1,y)-.041,y-.044,a.reach(-1,y)+.112,.219,.369,.195)
         m.rotation.set(.017,-.75,-.18)
         tickWatch(m,clock)
       }
     }else for(const [j,obj] of parts.entries()){
       const d=j?1:-1
       const x=a.stance(d,-3.07),z=a.stride(d,-3.07)
       if(slot==='Socks'){
         mount(obj,x,-2.656+a.lift(d,-2.66),.121+z,.573,.772,.377)
         obj.rotation.y=1.489
       }else{
         mount(obj,x,-3.065+a.lift(d,-3),.164+z,1,1,1)
         obj.rotation.y=Math.PI/2+d*(.111+.087*a.lean)
         obj.rotation.z=.64*a.lift(d,-3)
         const size=a.footScale*.372
         obj.scale.set(size,size,d*size)
       }
     }
   }
   return {i,holder,fit,t:0}
 }
 function dress(ids,instant){
   if(ids.some(i=>items[i].category==='Dresses'))ids=ids.filter(i=>part(items[i])!=='Bottom')
   const wanted=new Map(ids.map(i=>[part(items[i]),i]))
   wear=Object.fromEntries(ids.map(i=>[part(items[i]),items[i].id]))
   for(const [slot,piece] of worn){
     if(wanted.get(slot)===piece.i)continue
     body.remove(piece.holder)
     piece.dispose?.()
     worn.delete(slot);dirty=true
   }
   for(const [slot,i] of wanted){
     if(worn.has(slot))continue
     const piece=build(i)
     piece.t=instant?1:0
     worn.set(slot,piece);dirty=true
   }
   if(dirty)force=.062
 }
 function adjust(next,instant){
   settings=profile(next)
   goal=dimensions(settings)
   if(instant)values=goal.slice()
   dirty=true
 }
 function draw(dt,turn,tilt,instant){
   const spin=Math.max(-1,Math.min(1,(turn-lastAngle)/Math.max(dt,.004)*.13))
   lastAngle=turn;clock+=dt
   body.rotation.set(tilt,turn,0,'YXZ')
   let moving=false
   for(let i=0;i<values.length;i++){
     const diff=goal[i]-values[i]
     if(diff===0)continue
     const change=instant||Math.abs(diff)<.00065?diff:diff*(1-Math.exp(-dt*13))
     values[i]+=change;dirty=moving=true
     force+=change*(i===6?.46:.23)
   }
   if(walk>0||stepOffset!==0){
     walk=instant?0:Math.max(0,walk-dt)
     stepOffset=Math.sin(2*Math.PI*walk/.96)*Math.min(1,walk*3,(3.84-walk)*3)
     dirty=true
   }
   if(dirty){
     const pose=values.slice()
     if(walk>0){
       pose[6]=.32*stepOffset
       pose[7]=-Math.cos(2*Math.PI*walk/.96)*Math.min(1,walk*3,(3.84-walk)*3)
       pose[7]=pose[7]*(1-Math.min(1,walk*3,(3.84-walk)*3))+stepOffset
     }
     const a=proportions(pose)
     figure.fit(a,wear,settings.finish)
     for(const [j,m] of contacts.entries()){
       const d=j?1:-1
       m.position.set(a.stance(d,-3.07)+a.axis(-3.07),-3.072,.19+a.stride(d,-3.07)+a.leanZ(-3.07))
       m.rotation.z=-d*.11
       m.material.uniforms.density.value=.56-2.45*a.lift(d,-3)
     }
     for(const piece of worn.values())piece.fit(a,wear.Top)
     dirty=false
   }
   wind=instant?0:Math.max(0,wind-dt)
   const gust=wind>0?Math.sin(wind*5.52)*Math.sin(wind*Math.PI/2.62)*.168:0
   force*=Math.exp(-dt*8.3)
   for(const [slot,piece] of worn){
     const {holder,motion}=piece
     piece.t=instant?1:clamp(piece.t+dt/.46)
     const u=1-piece.t,side=['Watch','Top','Socks'].includes(slot)?-1:1
     const lift=Math.sin(u*Math.PI)
     // Put on only the newly selected part. Keep the camera and every
     // existing mount in place while the new fabric settles.
     holder.position.set(side*.084*u,.108*lift,u*.32)
     holder.rotation.set(0,side*.17*u,side*.023*lift)
     holder.scale.setScalar(1+.058*u)
     if(motion){
       const flex=slot==='Top'?1:.54
       const movingCloth=motion.advance(dt,flex*(gust+force+.044*stepOffset+.071*spin+.071*lift),.051*spin+gust*.45,instant)
       moving ||= movingCloth
     }
     if(slot==='Bag')holder.rotation.z+=.49*gust+.11*spin
     moving ||= u>0
   }
   return moving||wind>0||Math.abs(force)>.0001||walk>0
 }
 return {root,dress,draw,adjust,walk(){walk=walk>0?0:3.84},breeze(){wind=2.62},get height(){return values[0]}}
}
