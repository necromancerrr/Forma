import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.module.min.js'
import {photoGeometry} from '../dist/reconstruct.js'
import {toGLB} from '../dist/glb.js'

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
function fixture(){
 const width=32,height=40,mask=new Uint8Array(width*height).fill(255)
 const geometry=photoGeometry({width,height,mask},{kind:'top'})
 const map=new T.CanvasTexture({toBlob(cb,type){cb(new Blob([png],{type}))}})
 return new T.Mesh(geometry,new T.MeshStandardMaterial({map,roughness:.83,side:T.DoubleSide}))
}

async function decode(blob){
 assert.equal(blob.type,'model/gltf-binary')
 const data=Buffer.from(await blob.arrayBuffer())
 assert.equal(data.toString('ascii',0,4),'glTF')
 assert.equal(data.readUInt32LE(4),2)
 assert.equal(data.readUInt32LE(8),data.length)
 const end=20+data.readUInt32LE(12)
 assert.equal(end%4,0)
 assert.equal(data.toString('ascii',16,20),'JSON')
 const doc=JSON.parse(data.toString('utf8',20,end))
 const bin=data.subarray(end+8)
 assert.equal(data.readUInt32LE(end),bin.length)
 assert.equal(data.toString('ascii',end+4,end+8),'BIN\0')
 assert.equal(doc.buffers[0].byteLength,bin.length)
 for(const v of doc.bufferViews){
   assert.equal(v.byteOffset%4,0)
   assert.ok(v.byteOffset+v.byteLength<=bin.length)
 }
 const view=i=>{
   const v=doc.bufferViews[i]
   return bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)
 }
 return {doc,view}
}

test('GLB preserves the photograph, topology and physical size without mutating the preview',async()=>{
 const mesh=fixture()
 const {geometry:g,material:m}=mesh
 const previous=g.attributes.uv.array.slice()
 const name='Manteau — Écru'
 const {doc,view}=await decode(await toGLB(mesh,{name,length:75}))
 const primitive=doc.meshes[0].primitives[0]
 assert.equal(doc.nodes[0].name,name)
 assert.equal(doc.materials[0].pbrMetallicRoughness.roughnessFactor,m.roughness)
 assert.ok(doc.materials[0].doubleSided)
 assert.deepEqual(view(doc.images[0].bufferView),png)
 const coords=doc.accessors[primitive.attributes.POSITION]
 assert.equal(coords.max[1]-coords.min[1],.75)
 assert.equal(coords.count,g.attributes.position.count)
 const indices=doc.accessors[primitive.indices]
 assert.deepEqual(view(indices.bufferView),Buffer.from(g.index.array.buffer))
 assert.equal(indices.count,g.index.count)
 const uv=view(doc.accessors[primitive.attributes.TEXCOORD_0].bufferView)
 for(let i=0;i<g.attributes.uv.count;i++){
   assert.equal(uv.readFloatLE(i*8),g.attributes.uv.getX(i))
   assert.equal(uv.readFloatLE(i*8+4),Math.fround(1-g.attributes.uv.getY(i)))
 }
 assert.deepEqual(g.attributes.uv.array,previous)
})

test('GLB handles 32-bit indices and an atlas already oriented for glTF',async()=>{
 const mesh=fixture(),g=mesh.geometry
 mesh.material.map.flipY=false
 g.setIndex(new T.Uint32BufferAttribute(g.index.array,1))
 const {doc,view}=await decode(await toGLB(mesh))
 assert.equal(doc.accessors[3].componentType,5125)
 assert.deepEqual(view(doc.accessors[2].bufferView),Buffer.from(g.attributes.uv.array.buffer))
 await assert.rejects(toGLB(mesh,{length:0}),/length/)
})
