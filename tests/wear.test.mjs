import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.module.min.js'
import {personalWear} from '../dist/wear.js'
import {photoGeometry} from '../dist/reconstruct.js'
import {dimensions,profile,proportions} from '../dist/tailor.js'

const body=values=>proportions(dimensions(profile({values})))
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b)
function photo(record){
 const mask=new Uint8Array(80*104).fill(255)
 if(record.kind==='bottom'){
   for(let y=25;y<104;y++)mask.fill(0,y*80+36,y*80+44)
 }
 const g=photoGeometry({width:80,height:104,mask},record)
 return new T.Mesh(g,new T.MeshStandardMaterial({map:new T.Texture()}))
}
function size(mesh){
 mesh.geometry.computeBoundingBox()
 return mesh.geometry.boundingBox.getSize(new T.Vector3())
}

test('Personal garments attach only after reconstruction and retain the entered lengths',async()=>{
 for(const [kind,length,id] of [['top',65,5],['dress',125,14],['bottom',92,37],['bag',27,29]]){
   const holder=new T.Group(),i=101,record={kind,length}
   let wakes=0,disposed=0
   const piece=personalWear({i,id,record},holder,()=>wakes++,async r=>photo(r))
   assert.equal(piece.ready,false)
   await piece.loaded
   assert.equal(wakes,1)
   assert.equal(piece.ready,true)
   const mesh=holder.children[0]
   assert.equal(mesh.userData.index,i)
   for(const x of [mesh.geometry,mesh.material.map,mesh.material])x.addEventListener('dispose',()=>disposed++)
   piece.fit(body())
   const base=size(mesh),before=mesh.geometry.boundingBox.max.y+mesh.position.y
   close(base.y*mesh.scale.y,length*5.87/175)
   piece.fit(body([199,127,116,119,122]))
   const tall=size(mesh)
   assert.ok(mesh.geometry.boundingBox.max.y+mesh.position.y>before+.25)
   close(base.y,tall.y);close(base.x,tall.x)
   if(piece.motion){
     const shader={uniforms:{},vertexShader:'#include <begin_vertex>'}
     mesh.material.onBeforeCompile(shader)
     assert.ok(shader.vertexShader.includes('photoDrop'))
     assert.equal(shader.uniforms.photoChain.value,piece.motion.chain)
     assert.equal(shader.uniforms.pull,mesh.material.uniforms.pull)
     const step=body()
     step.stride=(d,y)=>d*(.4+.01*y)
     piece.fit(step)
     for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
   }
   piece.dispose();piece.dispose()
   assert.equal(holder.children.length,0)
   assert.equal(disposed,3)
 }
})

test('Swapping a pending import releases the late mesh and cannot resurrect it',async()=>{
 const holder=new T.Group(),record={kind:'top',length:64}
 const model=photo(record)
 let disposed=0,wakes=0
 for(const x of [model.geometry,model.material.map,model.material])x.addEventListener('dispose',()=>disposed++)
 const piece=personalWear({i:101,id:5,record},holder,()=>wakes++,async()=>model)
 piece.dispose()
 await piece.loaded
 assert.equal(holder.children.length,0)
 assert.equal(wakes,0)
 assert.equal(disposed,3)
})
