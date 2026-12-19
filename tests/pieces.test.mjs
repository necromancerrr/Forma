import test from 'node:test'
import assert from 'node:assert/strict'
import {readPiece,importPiece} from '../dist/pieces.js'
globalThis.window={}
const {wardrobeItems,items,registerPiece,groups,part}=await import('../dist/collection.js?v=7')
const {parseLook,suggest,shareCode}=await import('../dist/stylist.js')

const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
const record={format:'forma.photo/1',kind:'top',name:'Test piece',length:65,depth:1,folds:.8,front:photo,back:null}

test('Photo projects round trip with an optional back and reject external assets or invalid settings',async()=>{
 const load=r=>importPiece(new Blob([JSON.stringify(r)]))
 for(const back of [null,photo]){
   const r={...record,back}
   assert.deepEqual(await load({...r,key:100,extra:true}),r)
 }
 for(const input of [{front:'https://example.com/image.png'},{back:'data:text/html,test'},{length:-4},{depth:3},{folds:'1'},{kind:['top']},{kind:'__proto__'}]){
   await assert.rejects(load({...record,...input}))
 }
 assert.doesNotMatch(readPiece({...record,name:'<img src="x">'}).name,/[<>"&]/)
})

test('Personal items stay out of the store and shared looks',()=>{
 const original=groups.flat().length
 for(const [key,[kind,slot]] of Object.entries({top:'Top',bottom:'Bottom',dress:'Top',bag:'Bag'}).entries()){
   const i=registerPiece({...record,kind,key:key+1})
   assert.equal(part(wardrobeItems[i]),slot)
   assert.equal(wardrobeItems[i].price,0)
   assert.equal(items[i],undefined)
   assert.equal(shareCode([i],{sizes:{}}),'')
   assert.equal(parseLook('#look='+i+'-0'),undefined)
   assert.ok(suggest([i],'Female').every(j=>part(items[j])!==slot&&(kind!=='dress'||part(items[j])!=='Bottom')))
 }
 assert.equal(registerPiece({...record,key:100,kind:'other'}),undefined)
 assert.equal(groups.flat().length,original)
 assert.equal(items.length,52)
})
