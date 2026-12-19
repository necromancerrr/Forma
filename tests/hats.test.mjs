import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.module.min.js'
import {hat} from '../dist/hats.js'
import {shapes} from '../dist/shapes.js'

const up=new T.Vector3(0,1,0)
test('Each hat has a hollow opening, a full crown, and a centered root for fitting',()=>{
 for(const [id,height] of [[32,1.94],[33,1.9],[34,1.59],[35,1.55]]){
   const shape=shapes['f'+id],width=height*shape.w/shape.h
   const model=hat(id,width,height)
   model.updateMatrixWorld(true)
   const bounds=new T.Box3().setFromObject(model,true)
   const size=bounds.getSize(new T.Vector3())
   assert.ok(bounds.getCenter(new T.Vector3()).length()<1e-5)
   assert.ok(Math.abs(size.x-width)<1e-5&&Math.abs(size.y-height)<1e-5)
   assert.ok(size.z>.98*size.x)
   const lining=new T.Raycaster(new T.Vector3(0,-2,0),up).intersectObject(model,true)[0]
   assert.ok(lining?.point.y>.2*height,'The underside stays open to the crown')
   for(let i=0;i<24;i++){
     const a=i*Math.PI/12
     const origin=new T.Vector3(3*Math.sin(a),.12*height,3*Math.cos(a))
     const hit=new T.Raycaster(origin,new T.Vector3(-Math.sin(a),0,-Math.cos(a))).intersectObject(model,true)[0]
     assert.ok(hit&&hit.distance<3-width*.22,'The full crown is visible from every direction')
   }
   model.traverse(o=>{
     if(!o.isMesh)return
     for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
     assert.equal(o.material.isMeshStandardMaterial,true)
   })
 }
})
