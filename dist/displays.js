import {softShadow} from './studio.js'
import * as T from './vendor/three.module.min.js'
import {sneaker} from './sneakers.js?v=7'
import {watch,tickWatch} from './watches.js?v=7'
import {groups} from './collection.js?v=7'

const tau=Math.PI*2
const build=(parent,geometry,material,y)=>{
 const m=new T.Mesh(geometry,material)
 m.position.y=y
 parent.add(m)
 return m
}
function plinth(parent,fine){
 const top=new T.MeshStandardMaterial({color:fine?0x3a393b:0x303338,roughness:fine?.95:.54})
 const rim=new T.MeshStandardMaterial({color:fine?0x8a8076:0x7a838d,metalness:.47,roughness:.29})
 const radius=fine?.965:1.89
 function disc(r,y,h,mat){
  return build(parent,new T.CylinderGeometry(r,r,h,96),mat,y)
 }
 if(fine){
  // An inset felt pad with a single hairline metal edge.
  disc(radius-.022,-.022,.044,top)
  disc(radius,-.048,.036,rim)
  disc(radius-.049,-.082,.032,top)
  return
 }
 const light=new T.MeshBasicMaterial({color:0xddf6ff})
 disc(radius,-.13,.24,top)
 disc(radius+.01,-.195,.036,rim)
 disc(radius+.008,-.071,.023,light)
 disc(radius*.85,-.32,.18,top)
 for(const k of [.86,.96]){
  const ring=build(parent,new T.TorusGeometry(radius*k,k===.86?.006:.012,6,96),k===.86?rim:light,0)
  ring.rotation.x=Math.PI/2
 }
 // Machine-cut radial notches are one instanced draw per turntable.
 const marks=new T.InstancedMesh(new T.BoxGeometry(.011,.012,.072),rim,60)
 const m=new T.Matrix4()
 for(let j=0;j<60;j++){
  const a=tau*j/60
  marks.setMatrixAt(j,m.makeRotationY(a).setPosition(radius*.91*Math.sin(a),0,radius*.91*Math.cos(a)))
 }
 parent.add(marks)
}

export function displayRoom(room){
 const root=new T.Group(),rig=new T.Group(),rack=[],pickables=[]
 const fine=room===4
 root.add(rig)
 for(const {id,i,slot} of groups[room]){
  const group=new T.Group(),cloth=new T.Group(),base=new T.Group()
  root.add(group);group.add(cloth,base)
  plinth(base,fine)
  const primary=fine?watch(id-46):sneaker(id-40)
  const parts=fine?[primary]:[primary,primary.clone()]
  if(!fine)parts[1].scale.z=-1
  cloth.add(...parts)
  cloth.traverse(m=>{
   if(m.isMesh){m.userData.index=i;pickables.push(m)}
  })
  const contact=parts.map(()=>softShadow(base,fine?1.55:3.55,fine?1.16:1.61,fine?.73:.79))
  rack.push({group,cloth,parts,contact,base,over:0,i,slot,id})
 }
 return {room,root,rig,rack,pickables}
}

export function positionDisplay(o,{a,f,here,angle,tilt,enter,motion,open,clock}){
 const {group,base,cloth,parts,id,slot,over}=o
 const fine=id>=46,cos=Math.cos(a),sin=Math.sin(a),out=here?0:f
 const x=sin*(fine?3.59:4.69),z=3.56-(1-cos)*3.8
 const near=cos**5,split=here?open:0
 const pulse=Math.sin(motion*Math.PI)**2
 group.visible=(here||f<.998)&&cos>-.15
 if(!group.visible)return
 const arrive=Math.min(1,enter*1.24-.045*(slot%5))
 const drop=(1-arrive)**3
 group.position.set(x*(1+out),-1.945+drop*(fine?5:-4)-out*6+over*(fine?0:.12),z+over*.37-4*out)
 group.scale.setScalar(1+((fine?.068:.125)*near-.27*(1-near))*(1-f))
 base.position.y=(fine?-parts[0].userData.restY:-.75)-4*f
 base.visible=f<.84
 base.rotation.y=0
 o.contact[0].position.y=.014
 const pitch=here?tilt*f:0
 const yaw=(here?angle*f:0)+drop*(fine?Math.PI:tau)+motion*tau+over*.22
 if(fine){
  const model=parts[0]
  tickWatch(model,clock)
  // Orbit about the wrist center so the dial and buckle both stay in frame.
  // Keep the bottom arc on the pad, even at the two wrist-size limits.
  model.position.z=model.userData.wristDepth
  cloth.position.set(0,pulse*.06,-.69*(1-f))
  cloth.rotation.set(pitch+pulse*.49,yaw-(.235+sin*.59)*(1-f),
    .28*Math.sin(tau*motion)*pulse,'YXZ')
  base.position.z=cloth.position.z
  o.contact[0].position.y=.003
  o.contact[0].rotation.order='YXZ'
  o.contact[0].rotation.y=cloth.rotation.y
  return
 }
 cloth.rotation.set(pitch+.012*(1-f),yaw+sin*.38,0,'YXZ')
 cloth.position.set(0,over*.035+pulse*.19,0)
 for(let j=0;j<2;j++){
  const shoe=parts[j],d=j?1:-1
  const s=f*(split*.81+.12)+pulse*.55
  shoe.position.set(d*(.38+s*.36),-.733+.204*f+d*(s*.61+f*.061),-d*(.492+s*.24))
  shoe.rotation.set(.011+d*s*.14,.48-d*(.11+s*.31),d*s*.32,'YXZ')
  const shadow=o.contact[j]
  shadow.position.set(shoe.position.x,.012,-d*.492)
  shadow.rotation.order='YXZ';shadow.rotation.y=shoe.rotation.y+sin*.38
  shoe.rotation.x+=pulse*(j?1.45:-.94)
 }
}
