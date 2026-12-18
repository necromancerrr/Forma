import fs from 'node:fs'
import test from 'node:test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/dist/'
const T=await import(dir+'vendor/three.module.min.js')
let reduced={matches:false}
globalThis.window={matchMedia:()=>reduced,addEventListener:()=>{}}
globalThis.document={hidden:true,createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
let fn,scene,camera
globalThis.requestAnimationFrame=draw=>{fn=draw;return 1}
globalThis.testRenderer={setSize(){},setPixelRatio(){},render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}}
const source=fs.readFileSync(dir+'rail.js','utf8').replace(/new T.WebGLRenderer\(.*\)/,'testRenderer').replace(/new T.TextureLoader\(\)/,'{load:a=>({src:a})}').replaceAll("from './","from '"+pathToFileURL(dir).href)
const {createRail}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const rail=createRail({clientWidth:1150,clientHeight:860,addEventListener(){},style:{},classList:{add(){},remove(){}}},()=>{},()=>{})
const {profile,fitNote,presets}=await import(dir+'tailor.js')
const {items}=await import(dir+'collection.js')
let t=0
function frames(count){let i=0;while(fn&&i<count){const next=fn;fn=null;next(t+=16.67);i++}return i}
function settle(){assert.ok(frames(365)<365,'should settle')}
function bounds(index,local=false){
 const box=new T.Box3()
 scene.traverseVisible(o=>{
   if(!o.isMesh||o.userData.index!==index||(local&&o.userData.lining))return
   const geo=o.geometry
   for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite))
   geo.computeBoundingBox();box.union(local?geo.boundingBox:geo.boundingBox.clone().applyMatrix4(o.matrixWorld))
 })
 return box
}
test('Sizing, animated fittings and motion preferences across all 24 tops',()=>{
const sizes=Object.fromEntries(items.map(p=>[p.i,p.sizes.at(-1)]))
let options={values:[185,123,96,101,112],pose:'Relaxed',form:'Female',finish:'Graphite',sizes,idle:true}
assert.deepEqual(profile(options),options)
assert.deepEqual(profile(JSON.parse(JSON.stringify(profile(options)))),options)
assert.deepEqual(profile({values:['abc',-8,90,105,Infinity],form:'Invalid',finish:'Paint',idle:'true',sizes:{0:' xxxl ',10:' xs ',37:'48',38:'24',45:39,52:'35',24:'39-42'}}),{values:[175,77,90,105,100],pose:'Neutral',finish:'Porcelain',form:'Male',sizes:{10:'XS',38:'24',45:'39',24:'39–42'},idle:false})
rail.look([2,37,41]);settle()
rail.tailor({sizes:{2:'XS',37:'28',41:'36'}});settle()
const small=[2,37,41].map(i=>bounds(i))
rail.tailor({sizes:{2:'XL',37:'36',41:'46'}});settle()
const large=[2,37,41].map(i=>bounds(i))
for(let i=0;i<3;i++){
 const a=small[i].getSize(new T.Vector3()),b=large[i].getSize(new T.Vector3())

 assert.ok(b.x>a.x&&b.z>a.z)
}
rail.tailor(options)
assert.equal(frames(95),95)
const x=bounds(2)
assert.equal(frames(47),47)
assert.ok(!bounds(2).equals(x))
reduced.matches=true
rail.tailor(options)
settle()
reduced.matches=false;rail.tailor({...options,idle:false});settle()
let sum=0
for(let i=0;i<24;i++){
  reduced.matches=true
  const bottom=i<12?36+i%2:38+i%2,shoe=40+i%6
  rail.look([i,bottom,shoe])
  for(const max of [false,true]){
   const cfg={form:i<12?'Male':'Female',values:max?[205,135,118,132,125]:[145,77,84,78,83],sizes:Object.fromEntries([i,bottom,shoe].map(i=>[i,items[i].sizes.at(max?-1:0)]))}
   rail.tailor(cfg);settle()
   const b=bounds(i)
   assert.ok(!b.isEmpty()&&b.max.y<4.4&&b.min.y>-3.23)
   sum++
  }
}
assert.equal(sum,48)
})

test('Body edits preserve the chosen cuts and camera while hems follow their anchors',()=>{
 reduced.matches=true
 const size=box=>box.getSize(new T.Vector3())
 const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' should equal '+b)
 for(const indices of [[2,37,40],[13,38,42],[14,42]]){
   const sizes=Object.fromEntries(indices.map(i=>[i,items[i].sizes[Math.floor(items[i].sizes.length/2)]]))
   rail.look(indices)
   const measure=values=>{
     rail.tailor({form:indices[0]===2?'Male':'Female',sizes,values});settle()
     // Measure in the garment frame. Camera yaw projects fabric depth onto screen width.
     const boxes=indices.map(i=>bounds(i,i<40))
     assert.ok(boxes.every(b=>!b.isEmpty()))
     return boxes
   }
   const base=measure([175,100,100,100,100])
   const cameraState=()=>[...camera.matrixWorld.elements,...camera.projectionMatrix.elements]
   const locked=cameraState()
   for(const values of [[175,77,84,78,83],[175,135,118,132,125],[193,102,100,100,100],[205,135,118,132,125]]){
     const changed=measure(values)
     assert.deepEqual(cameraState(),locked)
     for(const [j,i] of indices.entries()){
       same(size(base[j]).x,size(changed[j]).x)
       same(size(base[j]).y,size(changed[j]).y)
       if(i<40&&values[0]>175)assert.ok(changed[j].max.y>base[j].max.y+.3)
     }
   }
   const short=measure([145,100,100,100,100])
   same(size(short[0]).x,size(base[0]).x)
   assert.ok(short[0].max.y<base[0].max.y-.65)
   if(indices[0]!==14)same(size(short[0]).y,size(base[0]).y)
   for(const box of short)assert.ok(box.min.y>-3.21)
   rail.tailor({sizes,bodyOnly:true});settle()
   assert.ok(indices.every(i=>bounds(i).isEmpty()))
   const restored=measure([175,100,100,100,100])
   restored.forEach((box,j)=>same(size(box).y,size(base[j]).y))
 }
 rail.look(null);settle()
})

test('Fit notes distinguish sleeve, waist and hem clearance at a fixed clothing size',()=>{
 const note=(i,values)=>fitNote(items[i],profile({values,form:items[i].room===1?'Female':'Male'}))
 assert.equal(note(2,presets.Regular),'Regular')
 assert.equal(note(2,presets.Short),'Long sleeves')
 assert.equal(note(2,presets.Tall),'Short sleeves')
 assert.equal(note(2,presets.Broad),'Tight at shoulders')
 assert.equal(note(37,presets.Tall),'Above ankle')
 assert.equal(note(37,[175,100,100,129,100]),'Tight at waist')
 assert.equal(note(14,presets.Short),'Pools at hem')
 assert.equal(note(14,presets.Tall),'Above ankle')
})

test('Comparison keeps the original outfit intact while editing the other one',()=>{
 reduced.matches=true
 rail.look([14,40])
 rail.compare({ids:[2,37,40],fit:{form:'Female',sizes:{2:'XL'}}});settle()
 const pieces=new Set()
 scene.traverseVisible(n=>pieces.add(n.userData.index))
 for(const i of [2,37,14])assert.ok(pieces.has(i))
 rail.compare(null);settle()
 assert.ok(bounds(2).isEmpty()&&!bounds(14).isEmpty())
 rail.look(null);settle()
})

test('Collections use the open display and watches retain strap adjustment',()=>{
 assert.equal(scene.getObjectByName('Walk-in wardrobe'),undefined)
 assert.doesNotMatch(fs.readFileSync(dir+'index.html','utf8'),/room-options|clear-room|room-button/)
 for(const [r,i] of [0,13,31,40,46].entries()){
   rail.switchRoom(r,i);settle()
   assert.ok(!bounds(i).isEmpty())
 }
 rail.strap(46,210);settle()
 assert.equal(rail.strap(46),210)
 rail.strap(46,140);settle()
 assert.equal(rail.strap(46),140)
})

test('Outfit links allow only valid pieces, sizes and combinations, without body measurements',async()=>{
 const {shareCode,parseLook,suggest}=await import(dir+'stylist.js')
 const code=shareCode([2,37,40,24],profile({values:[181,118,100,88,101],sizes:{2:'XL',40:'44'}}))
 assert.equal(code,'#look=2-4.37-2.40-8.24-1')
 assert.deepEqual(parseLook('https://example.test/'+code),{ids:[2,37,40,24],sizes:{2:'XL',37:'32',40:'44',24:'39–42'}})
 for(const bad of ['#look=14-1.37-1','#look=99-1','#look=1-5','#look=0-0.1-1','#look=1-0<img>','#look='])assert.equal(parseLook(bad),undefined)
 const {part}=await import(dir+'collection.js')
 for(const p of items){
   const ids=[p.i,...suggest([p.i],'Female')]
   assert.equal(new Set(ids.map(i=>part(items[i]))).size,ids.length)
   assert.ok(!(ids.some(i=>items[i].category==='Dresses')&&ids.some(i=>part(items[i])==='Bottom')))
 }
})
