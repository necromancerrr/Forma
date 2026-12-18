import * as T from './vendor/three.module.min.js'
import {items,part} from './collection.js'
import {tickWatch} from './watches.js'

// All coordinates share a single mannequin, with waist at y = 0.18.
// Each fitting is a separate pivot, so changing shoes leaves the coat at rest.
export function makeFigure(source,heights,width){
 const root=new T.Group(),body=new T.Group(),worn=new Map()
 const clay=new T.MeshStandardMaterial({color:0x3d3936,roughness:.78})
 const brass=new T.MeshStandardMaterial({color:0xb89773,metalness:.34,roughness:.36})
 function shape(parent,x,y,z,w,h,d,mat=clay){
   const m=new T.Mesh(new T.SphereGeometry(1,28,20),mat)
   m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m)
   return m
 }
 root.add(body)
 shape(body,0,2.27,0,.337,.47,.345)
 shape(body,0,1.83,-.045,.169,.41,.174)
 shape(body,0,1.78,-.04,.18,.03,.178,brass)
 const bare=new T.Group(),legs=new T.Group()
 body.add(bare,legs)
 shape(bare,0,.83,0,.495,1.04,.245)
 shape(body,0,.303,0,.347,.62,.129)
 shape(bare,0,1.44,0,.72,.215,.22)
 for(const d of [-1,1]){
   shape(bare,d*.67,.76,0,.138,.795,.156).rotation.z=d*.15
   shape(body,d*.288,-2.717,.013,.113,.375,.145)
   shape(legs,d*.28,-1.35,-.014,.197,1.64,.198)
 }
 const foot=new T.Mesh(new T.CylinderGeometry(1.18,1.24,.075,68),clay)
 foot.position.y=-3.107;root.add(foot)
 const edge=new T.Mesh(new T.TorusGeometry(1.187,.012,8,70),brass)
 edge.rotation.x=Math.PI/2;edge.position.y=-3.075;root.add(edge)
 function build(i){
   const p=items[i],slot=part(p),o=source(i)
   const holder=new T.Group(),model=new T.Group()
   holder.add(model);body.add(holder)
   const id=p.id,wide=width(id),high=heights[id]
   const mount=(j,x,y,z,w,h,depth)=>{
     const m=o.parts[j].clone()
     m.position.set(x,y,z);m.rotation.set(0,0,0)
     m.scale.set(w/wide,h/high,depth)
     model.add(m)
     return m
   }
   if(slot==='Top'){
     const dress=p.category==='Dresses',long=p.category==='Coats',crop=[12,21].includes(id)
     const h=dress?4.17:long?3.33:crop?1.76:2.04
     const m=mount(0,0,1.73-h*.5,.043,dress?1.62:long?1.99:1.94,h,1.28)
     if(p.category==='Shirts')m.scale.z=1.53
   }else if(slot==='Bottom'){
     mount(0,0,-1.144,0,1.146,3.192,1.21)
   }else if(slot==='Hat'){
     mount(0,0,2.641,.015,1.02,.58,.75)
   }else if(slot==='Bag'){
     mount(0,1.064,-.418,.249,1.045,1.07,.71).rotation.y=-.36
   }else if(slot==='Socks'){
     for(const d of [-1,1]){
       const m=mount(d<0?0:1,d*.296,-2.623,.08,.48,.723,.514)
       m.rotation.y=1.47
     }
   }else if(slot==='Shoes'){
     for(const d of [-1,1]){
       const m=mount(d<0?0:1,d*.311,-3.063,.19,1,1,1)
       m.rotation.y=Math.PI/2+d*.14
       m.scale.set(.416,.416,d*.416)
     }
   }else{
     const m=mount(0,-.98,.003,.26,.356,.713,.27)
     m.rotation.z=-.19;m.rotation.y=.22
     tickWatch(m,0)
   }
   return {i,holder,t:0,sign:['Watch','Top','Socks'].includes(slot)?-1:1}
 }
 function dress(ids,instant){
   const wanted=new Map(ids.map(i=>[part(items[i]),i]))
   for(const [slot,piece] of worn){
     if(wanted.get(slot)===piece.i)continue
     body.remove(piece.holder)
     worn.delete(slot)
   }
   bare.visible=!wanted.has('Top')
   legs.visible=!wanted.has('Bottom')
   for(const [slot,i] of wanted){
     if(worn.has(slot))continue
     const piece=build(i)
     piece.t=instant?1:0
     worn.set(slot,piece)
   }
 }
 function draw(dt,turn,tilt,instant){
   body.rotation.set(tilt,turn,0,'YXZ')
   let moving=false
   for(const piece of worn.values()){
     const {holder,sign}=piece
     piece.t=instant?1:Math.min(1,piece.t+dt/.69)
     const r=1-piece.t,t=r**3
     holder.position.set(sign*t*4.1,Math.sin(Math.PI*r)*.48,t*2.28)
     holder.rotation.set(t*.36,-sign*t*1.7,sign*t*.29)
     holder.scale.setScalar(1-t*.45)
     moving ||= r>0
   }
   return moving
 }
 return {root,dress,draw}
}
