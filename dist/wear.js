import * as T from './vendor/three.module.min.js'
import {reconstruct} from './reconstruct.js'
import {drape} from './drape.js?v=7'
import {smooth,bell,wrist} from './tailor.js?v=7'

// At the neutral 175 cm setting the sculpt extends from -3.07 to 2.80.
// Freeze the pattern when the image loads. Only its anchors follow the body.
const cm=5.87/175
const range=(value,min,max)=>Math.min(max,Math.max(min,value))
function release(mesh){
 mesh.removeFromParent()
 mesh.geometry.dispose()
 mesh.material.map?.dispose()
 mesh.material.dispose()
}

// Use the same chain as the rack for in-place movement and fabric pulling.
// Keep PBR shading, the photographic atlas and its continuous seam normals.
function animate(mesh,motion,drop){
 mesh.geometry.setAttribute('photoDrop',new T.BufferAttribute(drop,1))
 const material=mesh.material
 const uniforms={pin:{value:new T.Vector3()},pull:{value:new T.Vector3()},photoChain:{value:motion.chain}}
 material.uniforms=uniforms
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader='attribute float photoDrop; uniform vec2 photoChain[8]; uniform vec3 pin, pull;\n'+
     shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float keyframe=clamp(photoDrop*7.,0.,6.999);
       int key=int(keyframe);
       vec2 swing=mix(photoChain[key],photoChain[key+1],fract(keyframe));
       vec3 delta=position-pin;
       transformed+=pull*exp(-dot(delta,delta)*2.28)*smoothstep(.012,.21,photoDrop);
       transformed.x+=swing.x;
       transformed.y+=abs(swing.x)*.21;
       transformed.z+=swing.y*position.x+.27*swing.x*sin(6.*position.x+photoDrop*4.);
     `)
 }
}

// Each front vertex is paired with the corresponding back vertex. Transform
// the two together so walking, gathering or turning never opens the side.
function bindPhoto(mesh,record,piece){
 const {kind,length}=record
 const drop=length*cm,bag=kind==='bag',bottom=kind==='bottom',dress=kind==='dress'
 const geometry=mesh.geometry,pos=geometry.attributes.position
 const half=pos.count/2,span=geometry.boundingBox.max.x
 const origin=bag?wrist-.235:bottom?.333:1.793
 const pattern={origin,drop}
 piece.pattern=pattern
 if(bag){
   mesh.scale.setScalar(drop*.5)
   return a=>{
     const x=a.arm(1,wrist)+.075
     mesh.position.set(x+a.axis(wrist),a.rise(origin)-drop*.5,a.reach(1,wrist)+a.leanZ(wrist)+.138)
     mesh.rotation.set(.145*a.step,-.59,.035,'YXZ')
   }
 }
 const v=new Float32Array(pos.count),rest=new Float32Array(half*6)
 let sleeveEnd=0,legMin=span,legMax=0
 for(let i=0;i<half;i++){
   const u=Math.abs(pos.getX(i))/span
   const t=v[i]=v[i+half]=(1-pos.getY(i))*.5
   if(u>.83&&t<.98)sleeveEnd=Math.max(sleeveEnd,t)
   if(t>.78&&t<.91){
     legMin=Math.min(legMin,Math.abs(pos.getX(i)))
     legMax=Math.max(legMax,Math.abs(pos.getX(i)))
   }
 }
 // Wide shoulders terminating high on a T-shirt leave the arms exposed.
 const sleeved=kind==='top'&&sleeveEnd>.61&&span>.61
 const width=bottom?range(span*drop*.5,.52,.81):dress?range(span*drop*.5,.61,1.18):
    range(span*drop*.56,sleeved?.93:.839,1.24)
 pattern.sleeve=null
 if(sleeved){
   let sum=0,n=0
   for(let i=0;i<half;i++){
     const u=Math.abs(pos.getX(i))/span
     if(v[i]>sleeveEnd-.078&&u>.71){sum+=u;n++}
   }
   pattern.sleeve=width*(n?sum/n:.84)
   pattern.cuff=sleeveEnd*drop
 }
 const legCenter=width*(legMin+legMax)/span*.5
 const depth=bottom?1.43:dress?1.87:1.45
 for(let i=0;i<half;i++){
   const k=i*6,t=v[i],x=pos.getX(i)/span*width
   const mid=(pos.getZ(i)+pos.getZ(i+half))*.5
   const radius=(pos.getZ(i)-pos.getZ(i+half))*.5
   const y=origin-drop*t
   const side=x<0?-1:1
   const limb=bottom?smooth((t-.16)/.29):dress?0:
     smooth((Math.abs(x)/width-.51)/.19)*smooth((t-.049)/.23)
   const chest=bell(y-1.15,.46)
   // Fold a flat photograph over the chest without displacing the seam.
   const structure=bottom?1:1+.137*chest+.093*bell(y-.1,.39)
   rest.set([x,y,mid*drop*.5,radius*depth*structure,side,limb],k)
 }
 animate(mesh,piece.motion,v)
 pos.setUsage(T.DynamicDrawUsage)
 const smoothNormal=new T.Vector3(),other=new T.Vector3()
 return a=>{
   const anchor=a.rise(origin),edge=anchor-drop
   const excess=Math.max(0,(bottom?-2.848:-2.985)-edge)
   const zone=Math.max(.73,excess*1.64)
   for(let i=0;i<half;i++){
     const k=i*6,x=rest[k],y=rest[k+1],side=rest[k+4],limb=rest[k+5]
     const fall=v[i]*drop,stack=excess*smooth(1-(drop-fall)/zone)
     let X=x+a.axis(y),Y=anchor-fall+stack,Z=rest[k+2]+a.leanZ(y),r=rest[k+3]
     if(bottom){
       const split=smooth(Math.abs(x)/.138)*limb
       X+=(a.stance(side,y)-side*legCenter)*split
       Y+=a.lift(side,y)*split
       Z+=a.stride(side,y)*split
       if(a.topEdge!=null)r*=1-.36*smooth((Y-a.topEdge+.025)/.19)
     }else{
       const chest=bell(y-1.15,.44)
       Y+=.046*(a.lean+.43*a.shift)*side*bell(y-1.53,.56)
       Z+=a.reach(side,y)*limb+.019*chest*a.step*x
       if(dress)Z+=.6*a.stride(side,y)*smooth((-y+.09)/1.43)*smooth(Math.abs(x)/.32)
       r*=1+(.027*a.breath+.048*a.f)*chest
     }
     r*=1+.105*Math.min(1,stack*5)*Math.sin(87*v[i]+7*Math.abs(x))
     pos.setXYZ(i,X,Y,Z+r)
     pos.setXYZ(i+half,X,Y,Z-r)
   }
   pos.needsUpdate=true
   geometry.computeVertexNormals()
   const normal=geometry.attributes.normal
   for(let i=0;i<half;i++)if(rest[i*6+3]===0){
     const j=i+half
     smoothNormal.fromBufferAttribute(normal,i).add(other.fromBufferAttribute(normal,j)).normalize()
     normal.setXYZ(i,smoothNormal.x,smoothNormal.y,smoothNormal.z)
     normal.setXYZ(j,smoothNormal.x,smoothNormal.y,smoothNormal.z)
   }
   geometry.computeBoundingSphere()
   geometry.boundingBox=null
 }
}

// The holder is created synchronously so rapid changes keep the rest of the
// outfit mounted. Only the currently worn piece may complete its attachment.
export function personalWear({id,i,record},holder,refresh,create=reconstruct){
 let cancelled=false,model
 const piece={i,holder,t:0,size:0,ready:false,motion:record.kind==='bag'?null:drape(id),
   fit(){},dispose(){cancelled=true;if(model){release(model);model=null}}}
 piece.loaded=create(record).then(mesh=>{
   if(cancelled){release(mesh);return}
   model=mesh
   model.userData.index=i
   piece.fit=bindPhoto(model,record,piece)
   holder.add(model)
   piece.ready=true
   refresh()
 }).catch(error=>{
   if(cancelled)return
   piece.dispose()
   console.warn('Could not dress the mannequin with this photo.',error)
   refresh()
 })
 return piece
}
