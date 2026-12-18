import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { shapes } from '../dist/shapes.js'

globalThis.window = {}
const {items, rooms, img} = await import('../dist/collection.js')

test('Each room has twelve distinct, addressable items', () => {
  assert.equal(rooms.length,3)
  assert.equal(items.length,36)
  assert.equal(new Set(items.map(p=>p.id)).size,36)
  for (const [i,item] of items.entries()) {
    assert.equal(item.i,i)
    assert.equal(item.room*12+item.slot,i)
    assert.equal(item.sizes.length,item.room===2 ? item.category==='Socks'?3:1 : 5)
  }
})

test('Each garment has local textures and matching geometry', () => {
  for (const {id} of items) for (const side of ['f','b']) {
    const path = img(id,side)
    assert.ok(fs.existsSync('dist/'+path),path)
    const key=path.split('/').pop().split('.')[0]
    const shape=shapes[key]
    assert.ok(shape?.w>0 && shape.h>0)
    if(id<12) assert.equal(shape.profile.length,121)
    else {
      assert.equal(shape.rows.length,128)
      for (const row of shape.rows) {
        assert.equal(row.length%2,0)
        assert.ok(row.every((x,i)=>x>=0 && x<=shape.columns && (!i || x>row[i-1])))
      }
    }
  }
})
