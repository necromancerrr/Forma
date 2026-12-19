import test from 'node:test'
import assert from 'node:assert/strict'
import {photoMask,photoGeometry,brush} from '../dist/reconstruct.js'

function photo(width,height,paint){
 const data=new Uint8ClampedArray(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   data.set(paint(x,y),4*(y*width+x))
 }
 return {width,height,data}
}

test('A plain backdrop with a light gradient is removed and brush corrections stay local',()=>{
 const img=photo(180,210,(x,y)=>{
   const shade=213+Math.floor(.13*x+.07*y)
   return x>=38&&x<150&&y>=34&&y<180||x===16&&y===19?[150,74,52,255]:[shade,shade,shade,255]
 })
 const cut={...img,mask:photoMask(img)}
 assert.equal(cut.mask[19*180+16],0)
 assert.equal(cut.mask[210*180-1],0)
 assert.equal(cut.mask[75*180+120],255)
 brush(cut,120,75,5,false)
 assert.equal(cut.mask[75*180+120],0)
 assert.equal(cut.mask[75*180+130],255)
 brush(cut,120,75,5,true)
 assert.equal(cut.mask[75*180+120],255)
 assert.ok(photoMask(img,0).every(a=>a===255))
})

test('A supplied alpha channel survives reimport and empty masks are rejected',()=>{
 const img=photo(63,84,(x,y)=>[205,205,227,x<3?0:x===3?117:255])
 assert.deepEqual([...photoMask(img,95)],Array.from(img.data).filter((v,i)=>i%4===3))
 assert.throws(()=>photoGeometry({width:5,height:8,mask:new Uint8Array(40)}),/silhouette/)
})

test('An open handle remains open, both sides meet smoothly and a depth change preserves the outline',()=>{
 const img=photo(76,96,(x,y)=>{
   const outer=Math.hypot(x-38,y-27)<25
   const opening=Math.hypot(x-38,y-27)<15
   const bag=y>38&&x>3&&x<73
   return [176,16,63,bag||outer&&!opening?255:0]
 })
 const cut={...img,mask:photoMask(img)}
 const g=photoGeometry(cut,{kind:'bag'}),thin=photoGeometry(cut,{kind:'bag',depth:.5})
 const {normal,uv,position:p}=g.attributes
 assert.equal(g.boundingBox.max.y,1)
 assert.equal(g.boundingBox.min.y,-1)
 assert.ok(g.boundingBox.max.z>.2)
 assert.equal(g.boundingBox.max.z,thin.boundingBox.max.z*2)
 assert.deepEqual(g.index.array,thin.index.array)
 for(const a of [normal,uv,p])assert.ok(a.array.every(Number.isFinite))
 assert.ok(uv.array.every(x=>x>=0&&x<=1))
 const n=p.count/2
 let seam=0
 for(let i=0;i<n;i++){
   assert.equal(p.getX(i),p.getX(i+n))
   assert.equal(p.getY(i),p.getY(i+n))
   assert.equal(p.getX(i),thin.attributes.position.getX(i))
   assert.ok(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.98)
   assert.ok(Math.hypot(p.getX(i),p.getY(i)-.46)>.2)
   if(p.getZ(i)!==p.getZ(i+n))continue
   assert.equal(normal.getX(i),normal.getX(i+n))
   assert.equal(normal.getY(i),normal.getY(i+n))
   assert.equal(normal.getZ(i),normal.getZ(i+n))
   assert.ok(Math.abs(uv.getX(i+n)-uv.getX(i)-.5)<1e-6)
   seam++
 }
 assert.ok(seam>200)
 // Topologically closed after identifying duplicated UV seam vertices.
 const idx=g.index.array,edges=new Map()
 const weld=i=>i>=n&&p.getZ(i)===p.getZ(i-n)?i-n:i
 for(let k=0;k<idx.length;k+=3)for(let c=0;c<3;c++){
   const a=weld(idx[k+c]),b=weld(idx[k+(c+1)%3])
   const key=Math.min(a,b)*p.count+Math.max(a,b)
   edges.set(key,(edges.get(key)||0)+1)
 }
 for(const count of edges.values())assert.equal(count,2)
 g.dispose();thin.dispose()
})
