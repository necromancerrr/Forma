import * as T from './vendor/three.module.min.js'
import {wardrobeItems as items,part} from './collection.js?v=7'
import {personalWear} from './wear.js?v=7'
import {walkingShoe} from './sneakers.js?v=7'
import {tickWatch} from './watches.js?v=7'
import {dimensions,proportions,profile,tailored,wrist,pattern,grade,clamp,smooth,mix} from './tailor.js?v=7'
import {mannequin} from './mannequin.js?v=7'
import {drape} from './drape.js?v=7'
import {softShadow} from './studio.js'

export function makeFigure(source,heights,width,wake=()=>{}){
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
 let bodyOnly=false,settings=profile(),values=dimensions(settings),goal=values.slice(),dirty=true
 let lastBreath=-1,lastAngle=-.18,wind=0,force=0,wear={},clock=0,walk=0,stepOffset=0,activeIdle=false
 function build(i){
   const p=items[i],slot=part(p)
   const holder=new T.Group(),parts=[]
   const id=p.id
   body.add(holder)
   if(p.record)return personalWear(p,holder,()=>{dirty=true;wake()})
   const o=source(i)
   if(slot==='Top'||slot==='Bottom'){
     const cut=tailored(o,id,heights[id],width(id))
     const motion=drape(id)
     for(const layer of cut.layers)layer.m.material.uniforms.chain.value=motion.chain
     holder.add(cut.group)
     return {i,holder,fit:cut.fit,dispose:cut.dispose,motion,t:0,size:grade(i,settings.sizes)}
   }
   for(const part of o.parts){
     const m=part.clone()
     m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1)
     parts.push(m);holder.add(m)
   }
   const bends=slot==='Shoes'?parts.map(walkingShoe):[]
   const fit=a=>{
     const m=parts[0]
     const mount=(object,x,y,z,w,h,depth)=>{
       object.position.set(a.axis(y)+x,a.rise(y),a.leanZ(y)+z)
       object.scale.set(w/width(id),h/heights[id],depth)
     }
     if(slot==='Hat'){
       const hat=[[.726,.52,2.645],[.635,.488,2.59],[.964,.547,2.536],[.95,.545,2.536]][id-32]
       mount(m,0,hat[2],id===33?.096:-.012,hat[0],hat[1],hat[0]/width(id))
     }else if(slot==='Bag'||slot==='Watch'){
       const y=wrist
       if(slot==='Bag'){
         const x=a.arm(1,y)+.096
         mount(m,x,y-.66,.132+a.reach(1,y),.903,.946,.62)
         m.rotation.x=.158*a.step
         m.rotation.y=-.55
       }else{
         mount(m,a.arm(-1,y)-.078,y-.044,a.reach(-1,y)+.082,.219,.369,.195)
         m.scale.set(.115,.10,.13)
         m.rotation.set(.017,-.75,Math.PI/2,'YXZ')
         tickWatch(m,clock)
       }
     }else for(const [j,obj] of parts.entries()){
       const d=j?1:-1
       const x=a.stance(d,-3.07),z=a.stride(d,-3.07)
       if(slot==='Socks'){
         const sock=1+.061*a.sockSize
         mount(obj,x,-3.048+.379*sock+a.lift(d,-2.66),.112+z,.592*sock,.758*sock,.341*sock)
         obj.rotation.y=1.489
       }else{
         const ankleLift=a.lift(d,-3)
         mount(obj,x,-3.071+ankleLift,.162+z,1,1,1)
         obj.rotation.y=Math.PI/2+d*(.111+.087*a.lean)
         obj.rotation.z=-d*a.step*ankleLift*1.74
         bends[j].set(.13*Math.min(1,ankleLift*6)*(.74+.26*Math.abs(a.step)))
         const size=.372
         // EU sizes advance by two thirds of a centimetre per full step.
         const eu=a.shoeSize
         obj.scale.set(size*(1+eu*.0244),size*(1+eu*.011),d*size*(1+eu*.016))
       }
     }
   }
   return {i,holder,fit,dispose(){for(const shoe of bends)shoe.dispose()},t:0,size:grade(i,settings.sizes)}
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
   bodyOnly=next?.bodyOnly===true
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
   for(const piece of worn.values()){
     const target=grade(piece.i,settings.sizes),diff=target-piece.size
     if(!diff)continue
     piece.size+=instant||Math.abs(diff)<.001?diff:diff*(1-Math.exp(-dt*12))
     dirty=moving=true
   }
   const idle=settings.idle===true&&!instant
   // Reskin at most 24 times per second for idle breathing. Camera,
   // garment springs, walking and all direct edits still tick every frame.
   if((idle&&clock-lastBreath>=1/24)||activeIdle!==idle){
     dirty=true;lastBreath=clock
   }
   activeIdle=idle
   if(walk>0||stepOffset!==0){
     walk=instant?0:Math.max(0,walk-dt)
     stepOffset=Math.sin(2*Math.PI*(4.16-walk)/1.04)*smooth(Math.min(walk,4.16-walk)/.31)
     dirty=true
   }
   if(dirty){
     const pose=values.slice()
     pose[9]=idle?.85*Math.sin(clock*1.62)+.15*Math.sin(clock*3.24-.41):0
     pose[10]=idle?.51*Math.sin(clock*.984+.2):0
     if(walk>0){
       const ramp=smooth(Math.min(walk,4.16-walk)/.31)
       const phase=2*Math.PI*(4.16-walk)/1.04
       pose[6]=pose[6]*(1-ramp)+stepOffset*.876
       pose[7]=ramp*Math.cos(phase)
       pose[9]+=.36*Math.sin(phase*.5)*ramp
       pose[10]-=1.045*pose[7]
       pose[11]=ramp*(.38+.66*Math.cos(2*phase))
     }
     const a=proportions(pose)
     a.topSize=worn.get('Top')?.size||0
     a.bottomSize=worn.get('Bottom')?.size||0
     a.shoeSize=worn.get('Shoes')?.size||0
     a.sockSize=worn.get('Socks')?.size||0
     const visible=bodyOnly?{}:{...wear}
     for(const [slot,piece] of worn)if(piece.ready===false)delete visible[slot]
     const photoTop=worn.get('Top')?.pattern
     const photoBottom=worn.get('Bottom')?.pattern
     // The shoulder seam and waistband are attachment points. Fit the
     // wearer inside a sleeve by bending the arm, never by moving the hand
     // up and down when a different garment size is selected.
     if(visible.Top!=null){
       const cut=photoTop||pattern(visible.Top,a.topSize)
       a.topEdge=a.rise(cut.origin)-cut.drop
       if(cut.cuff)a.cuffEdge=a.rise(cut.origin)-cut.cuff
       if(![14,16].includes(visible.Top)&&cut.sleeve!==null){
         const arm=a.arm
         const sleeve=cut.sleeve??.647*cut.shoulders+.23*cut.width+.476*Math.max(0,cut.seat-cut.shoulders)
         a.arm=(d,y)=>{
           const center=d*sleeve+.041*a.lean
           return center+Math.max(-.046,Math.min(.046,(arm(d,y)-center)*.55))
         }
       }
     }
     if(visible.Bottom!=null){
       const cut=photoBottom||pattern(visible.Bottom,a.bottomSize)
       a.trouserEdge=a.rise(cut.origin)-cut.drop
     }
     // Keep exposed arms and the area below a cropped hem visible. Under
     // a short-sleeved scan, tuck the mannequin inside the opaque torso.
     if(visible.Top===5&&photoTop?.sleeve===null){
       const across=y=>Math.min(a.across(y),mix(1.2,.82,smooth((a.rise(y)-a.topEdge+.07)/.22)))
       figure.fit({...a,across},{...visible,Top:null},settings.finish)
     }else figure.fit(a,visible,settings.finish)
     for(const [j,m] of contacts.entries()){
       const d=j?1:-1
       m.position.set(a.stance(d,-3.07)+a.axis(-3.07),-3.072,.19+a.stride(d,-3.07)+a.leanZ(-3.07))
       m.rotation.z=-d*.11
       m.scale.set(1+a.shoeSize*.016,1+a.shoeSize*.0244,1)
       m.material.uniforms.density.value=.56-2.45*a.lift(d,-3)
     }
     for(const piece of worn.values()){
       piece.holder.visible=!bodyOnly&&piece.ready!==false
       if(piece.holder.visible)piece.fit(a,visible.Top)
     }
     dirty=false
   }
   wind=instant?0:Math.max(0,wind-dt)
   const gust=wind>0?Math.sin(wind*5.52)*Math.sin(wind*Math.PI/2.62)*.168:0
   force=instant?0:force*Math.exp(-dt*8.3)
   for(const [slot,piece] of worn){
     if(piece.ready===false)continue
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
       const movingCloth=motion.advance(dt,flex*(gust+force+.039*stepOffset+.071*spin+.071*lift+(idle?.004*Math.sin(clock*1.62):0)),.051*spin+gust*.45+.024*stepOffset,instant)
       moving ||= movingCloth
     }
     if(slot==='Bag')holder.rotation.z+=.49*gust+.11*spin+.038*stepOffset
     moving ||= u>0
   }
   return idle||moving||wind>0||Math.abs(force)>.0001||walk>0
 }
 return {root,dress,draw,adjust,walk(){walk=walk>0?0:4.16;dirty=true},breeze(){wind=2.62},get bodyOnly(){return bodyOnly}}
}
