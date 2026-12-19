import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.module.min.js'
import {sizeBand} from '../dist/watches.js'

globalThis.window={}
const {displayRoom,positionDisplay}=await import('../dist/displays.js')

test('Closed bracelets wrap around the wrist and rest on the stand at every size',()=>{
 const {rack}=displayRoom(4)
 assert.equal(rack.length,6)
 const caster=new T.Raycaster()
 for(const object of rack){
   const model=object.parts[0],strap=model.getObjectByName('bracelet')
   const initial=strap.children.map(m=>m.geometry.attributes.position.array.slice())
   let lastHeight=0
   for(const mm of [140,175,210]){
     sizeBand(model,mm)
     positionDisplay(object,{a:0,f:0,here:true,angle:0,tilt:0,enter:1,motion:1,open:0,clock:0})
     object.group.updateMatrixWorld()
     const box=new T.Box3().setFromObject(strap,true)
     const pad=object.base.getWorldPosition(new T.Vector3())
     assert.ok(Math.abs(box.min.y-pad.y)<.0001,model.name+' touches the pad')
     assert.ok(box.max.y-box.min.y>lastHeight)
     lastHeight=box.max.y-box.min.y
     // Cast from above, below and behind the watch. A cropped, open strap
     // would miss the two arcs or the closing clasp at the back.
     for(const [y,z] of [[1,0],[-1,0],[0,-1]]){
       const origin=new T.Vector3(.04,y*3,z*3-model.userData.wristDepth).applyMatrix4(model.matrixWorld)
       const dir=new T.Vector3(0,-y,-z).transformDirection(model.matrixWorld)
       caster.set(origin,dir)
       const [hit]=caster.intersectObject(strap,true)
       assert.ok(hit&&hit.distance<3,model.name+' closes around the wrist')
     }
   }
   sizeBand(model,175)
   strap.children.forEach((mesh,i)=>assert.ok(mesh.geometry.attributes.position.array.every((v,k)=>v===initial[i][k])))
 }
})
