// Single-mesh glTF 2.0 writer for the photo studio. Preserve the original
// atlas pixels, face winding and local frame, independent of preview zoom.
const pad4=n=>(4-n%4)%4
function words(...values){
 const view=new DataView(new ArrayBuffer(4*values.length))
 values.forEach((value,i)=>view.setUint32(i*4,value,true))
 return view.buffer
}

export async function toGLB(mesh,{name='FORMA',length=100}={}){
 const {geometry,material}=mesh
 const {position,normal,uv}=geometry.attributes
 const texture=material.map,canvas=texture?.image
 const count=position?.count
 if(!count||normal?.count!==count||uv?.count!==count||!geometry.index?.count||!canvas)
   throw Error('Build a textured model before exporting.')
 const metres=Number(length)/100
 if(!Number.isFinite(metres)||metres<=0)throw Error('Choose a positive length in centimeters.')

 // Photo geometry is two units tall. Bake the physical size into positions
 // so a viewer can measure it directly, even if it ignores node transforms.
 const xyz=new Float32Array(count*3),normals=new Float32Array(count*3),st=new Float32Array(count*2)
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
 for(let i=0;i<count;i++){
   const j=i*3
   xyz[j]=position.getX(i)*metres/2
   xyz[j+1]=position.getY(i)*metres/2
   xyz[j+2]=position.getZ(i)*metres/2
   for(let c=0;c<3;c++){
     min[c]=Math.min(min[c],xyz[j+c])
     max[c]=Math.max(max[c],xyz[j+c])
   }
   const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i)
   const n=Math.hypot(x,y,z)
   if(n>0){
     normals[j]=x/n;normals[j+1]=y/n;normals[j+2]=z/n
   }else normals[j+2]=i<count/2?1:-1
   // glTF starts at the upper left of a PNG. Three.js normally flips the
   // uploaded canvas, so apply that flip to V exactly once on export.
   st[i*2]=uv.getX(i)
   st[i*2+1]=texture.flipY?1-uv.getY(i):uv.getY(i)
 }
 const indices=geometry.index.array
 const elementType=indices instanceof Uint32Array?5125:indices instanceof Uint16Array?5123:5121
 const png=await new Promise((resolve,reject)=>canvas.toBlob(
   blob=>blob?resolve(blob):reject(Error('Could not encode the fabric texture.')),'image/png'))

 // Each bufferView excludes its own padding. The surrounding BIN chunk
 // includes it so all offsets land on four-byte boundaries.
 const bufferViews=[],parts=[]
 let binLength=0
 function view(data,target){
   const byteLength=data.byteLength??data.size
   const index=bufferViews.push({buffer:0,byteOffset:binLength,byteLength,target})-1
   parts.push(data,new Uint8Array(pad4(byteLength)))
   binLength+=byteLength+pad4(byteLength)
   return index
 }
 const accessors=[
   {bufferView:view(xyz,34962),componentType:5126,count,type:'VEC3',min,max},
   {bufferView:view(normals,34962),componentType:5126,count,type:'VEC3'},
   {bufferView:view(st,34962),componentType:5126,count,type:'VEC2'},
   {bufferView:view(indices,34963),componentType:elementType,count:indices.length,type:'SCALAR'}
 ]
 const image=view(png)
 const json={
   asset:{version:'2.0',generator:'FORMA Photo Studio'},
   scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
   meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
   materials:[{doubleSided:material.side===2,pbrMetallicRoughness:{
     baseColorFactor:[...material.color.toArray(),1],baseColorTexture:{index:0},
     metallicFactor:material.metalness,roughnessFactor:material.roughness
   }}],
   samplers:[{wrapS:33071,wrapT:33071,magFilter:9729,minFilter:9987}],
   textures:[{sampler:0,source:0}],images:[{bufferView:image,mimeType:'image/png'}],
   buffers:[{byteLength:binLength}],bufferViews,accessors
 }
 const text=new TextEncoder().encode(JSON.stringify(json))
 const padding=new Uint8Array(pad4(text.length)).fill(32)
 const jsonLength=text.length+padding.length
 const header=words(0x46546c67,2,28+jsonLength+binLength,jsonLength,0x4e4f534a)
 return new Blob([header,text,padding,words(binLength,0x004e4942),...parts],{type:'model/gltf-binary'})
}
