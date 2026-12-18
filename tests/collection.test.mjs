import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { shapes } from '../dist/shapes.js'

globalThis.window = {}
const {items, rooms, groups, img} = await import('../dist/collection.js')

test('Each room has distinct, addressable items', () => {
  assert.equal(rooms.length,5)
  assert.deepEqual(groups.map(g=>g.length),[14,14,12,6,6])
  assert.equal(items.length,52)
  assert.equal(new Set(items.map(p=>p.id)).size,52)
  for (const [i,item] of items.entries()) {
    assert.equal(item.i,i)
    assert.equal(groups[item.room][item.slot],item)
    assert.equal(item.sizes.length,item.room===3?11:item.room>=2 ? item.category==='Socks'?3:1 : 5)
  }
})

test('Each garment has local textures and matching geometry', () => {
  for (const {id} of items) for (const side of ['f','b']) {
    const path = img(id,side)
    assert.ok(fs.existsSync('dist/'+path),path)
    if(id>=40)continue
    const shape=shapes['f'+id]
    assert.ok(shape?.w>0 && shape.h>0)
    const samples=Buffer.from(shape.vertices,'base64')
    assert.equal(samples.length%14,0)
    const n=samples.length/14
    assert.ok(n>900 && n<65536)
    const tris=Buffer.from(shape.triangles,'base64')
    assert.equal(tris.length%6,0)
    for(let j=0;j<tris.length;j+=2)assert.ok(tris.readUInt16LE(j)<n)
  }
})

test('Original saved indices still point to the same pieces',()=>{
  assert.deepEqual(items.slice(0,36).map(p=>p.id),[0,2,5,6,4,11,10,9,7,3,8,1,12,13,14,15,16,17,18,19,20,21,22,23,24,29,32,25,30,35,26,31,34,27,33,28])
})
test('The 12 new modeled designs have valid geometry and moving hands',async()=>{
 const {watch,tickWatch}=await import('../dist/watches.js')
 const {sneaker}=await import('../dist/sneakers.js')
 for(let n=0;n<6;n++){
   const dial=watch(n)
   const hand=dial.getObjectByName('seconds')
   const before=hand.rotation.z
   tickWatch(dial,1)
   assert.notEqual(hand.rotation.z,before)
   for(const model of [dial,sneaker(n)])model.traverse(m=>{
     if(!m.isMesh)return
     const pos=m.geometry.attributes.position
     assert.ok(pos.count>2&&pos.array.every(Number.isFinite))
     if(m.geometry.index)assert.ok(m.geometry.index.array.every(j=>j<pos.count))
   })
 }
})
