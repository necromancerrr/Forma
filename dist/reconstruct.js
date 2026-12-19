import * as T from './vendor/three.module.min.js'

// Photos and masks stay local. A packed side is a portable transparent PNG.
// All editing coordinates are in cut.source pixels, including on HiDPI displays.
const limit=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>limit(x)**2*(3-2*limit(x))
const lerp=(a,b,t)=>a+(b-a)*t
const pulse=(x,w)=>Math.exp(-((x/w)**2))
const maxSide=1280
function canvas(width,height){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 return c
}

async function read(source){
 let url
 try{
   if(typeof source==='string'||source instanceof Blob){
     const image=new Image()
     image.src=typeof source==='string'?source:(url=URL.createObjectURL(source))
     try{await image.decode()}catch{throw Error('Choose a readable photo such as a JPEG, PNG or WebP.')}
     source=image
   }
   const w=source?.naturalWidth||source?.width,h=source?.naturalHeight||source?.height
   if(!w||!h)throw Error('Choose a photo to begin.')
   const scale=Math.max(w,h)<=maxSide+2?1:maxSide/Math.max(w,h)
   const c=canvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
   const ctx=c.getContext('2d',{willReadFrequently:true})
   ctx.imageSmoothingEnabled=scale!==1
   if(scale!==1)ctx.imageSmoothingQuality='high'
   ctx.drawImage(source,0,0,c.width,c.height)
   return c
 }finally{if(url)URL.revokeObjectURL(url)}
}

// Label four-connected components in a single reusable queue. Small stray
// objects (floor marks, labels) disappear but handle and leg openings remain.
function clean(mask,w,h){
 const n=w*h,labels=new Int32Array(n),q=new Int32Array(n)
 const sizes=[0],touch=[false]
 let largest=0
 for(let i=0;i<n;i++){
   if(labels[i])continue
   const fg=mask[i]>=128,id=sizes.length
   let end=1,border=false
   q[0]=i;labels[i]=id
   function visit(j){
     if(!labels[j]&&(mask[j]>=128)===fg){labels[j]=id;q[end++]=j}
   }
   for(let p=0;p<end;p++){
     const j=q[p],x=j%w
     if(!x||x===w-1||j<w||j>=n-w)border=true
     if(x)visit(j-1)
     if(x<w-1)visit(j+1)
     if(j>=w)visit(j-w)
     if(j<n-w)visit(j+w)
   }
   sizes.push(fg?end:-end);touch.push(border)
   if(fg)largest=Math.max(largest,end)
 }
 for(let i=0;i<n;i++){
   const id=labels[i],area=sizes[id]
   if(area>0&&area<Math.max(4,largest*.012))mask[i]=0
   if(area<0&&!touch[id]&&-area<Math.max(3,n*.00028))mask[i]=255
 }
}

// Tolerance is 0–100. Zero keeps the whole frame. A transparent cutout
// already has a matte, so it survives repeated import/export without erosion.
export function photoMask({data,width:w,height:h},tolerance=30){
 const n=w*h,mask=new Uint8Array(n)
 let clear=0
 for(let i=0;i<n;i++)if((mask[i]=data[4*i+3])<32)clear++
 if(clear>=Math.min(8,w+h)||!tolerance)return mask
 function median(samples){
   return [0,1,2].map(c=>{
     const a=samples.map(i=>data[i+c]).sort((a,b)=>a-b)
     return a[a.length>>1]
   })
 }
 const edge=[]
 for(let x=0;x<w;x++)edge.push(x*4,4*(n-w+x))
 for(let y=0;y<h;y++)edge.push(4*y*w,4*(y*w+w-1))
 const base=median(edge)
 const radius=Math.max(1,Math.round(Math.min(w,h)*.055))
 const corners=[0,1,2,3].map(k=>{
   const pts=[]
   for(let y=0;y<radius;y++)for(let x=0;x<radius;x++){
     pts.push(4*((k&2?h-1-y:y)*w+(k&1?w-1-x:x)))
   }
   const c=median(pts)
   return Math.hypot(...c.map((v,i)=>v-base[i]))>104?base:c
 })
 const low=limit(tolerance,1,100)*1.19,band=Math.max(5,.44*low)
 for(let y=0;y<h;y++){
   const v=y/Math.max(h-1,1)
   const a=corners[0].map((x,i)=>lerp(x,corners[2][i],v))
   const b=corners[1].map((x,i)=>lerp(x,corners[3][i],v))
   for(let x=0;x<w;x++){
     const i=x+y*w,u=x/Math.max(w-1,1),k=i*4
     const dr=data[k]-lerp(a[0],b[0],u),dg=data[k+1]-lerp(a[1],b[1],u),db=data[k+2]-lerp(a[2],b[2],u)
     // Shadows are mostly neutral. Give colour differences extra weight.
     const light=.24*dr+.61*dg+.15*db
     const chroma=Math.max(dr,dg,db)-Math.min(dr,dg,db)
     const strength=Math.sqrt(light*light+chroma*chroma*1.3)
     mask[i]=Math.round(mask[i]*smooth((strength-low)/band+.5))
   }
 }
 clean(mask,w,h)
 return mask
}

export async function segment(source,{tolerance=30}={}){
 const c=await read(source),{width,height}=c
 const mask=photoMask(c.getContext('2d').getImageData(0,0,width,height),tolerance)
 return {width,height,source:c,mask}
}

export function brush(cut,x,y,radius,keep=true){
 const {mask,width:w,height:h}=cut
 if(!Number.isFinite(x+y+radius)||radius<=0)return cut
 const x0=Math.max(0,Math.floor(x-radius)),x1=Math.min(w,Math.ceil(x+radius))
 const y0=Math.max(0,Math.floor(y-radius)),y1=Math.min(h,Math.ceil(y+radius))
 for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const d=Math.hypot(i+.5-x,j+.5-y)
   const a=limit(radius-d+.5)
   const k=j*w+i
   mask[k]=Math.round(keep?Math.max(mask[k],255*a):Math.min(mask[k],255*(1-a)))
 }
 return cut
}

export function cutout({source,mask,width,height}){
 const out=canvas(width,height)
 const pixels=source.getContext('2d').getImageData(0,0,width,height)
 for(let i=0;i<mask.length;i++)pixels.data[i*4+3]=Math.min(mask[i],pixels.data[i*4+3])
 out.getContext('2d').putImageData(pixels,0,0)
 return out
}

function bounds(alpha,w,h,stride=1){
 let x0=w,y0=h,x1=-1,y1=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(alpha[(y*w+x)*stride+stride-1]<128)continue
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 const width=x1-x0+1,height=y1-y0+1
 if(Math.min(width,height)<3)throw Error('No subject found. Reduce the background removal or restore the edges.')
 return [x0,y0,width,height]
}

export function pack(cut){
 const src=cutout(cut)
 const pixels=src.getContext('2d').getImageData(0,0,src.width,src.height)
 const [x,y,w,h]=bounds(pixels.data,src.width,src.height,4)
 // Retain a one-pixel transparent safety margin even on tightly cropped photos.
 const out=canvas(w+2,h+2)
 out.getContext('2d').putImageData(pixels,1-x,1-y,x,y,w,h)
 return out.toDataURL('image/png')
}

// Chamfer distance with propagated nearest texel (two linear passes).
function distance(mask,w,h,threshold=128){
 const n=w*h,d=new Float32Array(n),near=new Int32Array(n)
 for(let i=0;i<n;i++){d[i]=mask[i]<threshold?0:w+h;near[i]=i}
 function relax(i,j,cost){
   if(d[i]>d[j]+cost){d[i]=d[j]+cost;near[i]=near[j]}
 }
 for(const s of [1,-1])for(let i=s===1?0:n-1;i>=0&&i<n;i+=s){
   const x=i%w,Y=i-s*w
   if(x-s>=0&&x-s<w)relax(i,i-s,1)
   if(Y<0||Y>=n)continue
   relax(i,Y,1)
   if(x>0)relax(i,Y-1,Math.SQRT2)
   if(x<w-1)relax(i,Y+1,Math.SQRT2)
 }
 return {d,near}
}

function blur(field,w,h,passes){
 const temp=new Float32Array(field)
 const out=new Float32Array(field)
 for(let t=0;t<passes;t++){
   for(let y=0;y<h;y++)for(let x=1;x<w-1;x++){
     const i=y*w+x
     temp[i]=(out[i-1]+2*out[i]+out[i+1])*.25
   }
   for(let i=w;i<w*(h-1);i++)out[i]=(temp[i-w]+2*temp[i]+temp[i+w])*.25
 }
 return out
}

const pad=12

// Clip a shared triangular grid against the opacity contour. The front and
// reverse then have identical seam topology, including around every opening.
export function photoGeometry({mask,width,height},{kind='other',depth=1,folds=1}={}){
 if(!Number.isFinite(depth)||!Number.isFinite(folds))throw Error('Choose valid depth and fold settings.')
 depth=limit(depth,.2,2.5);folds=limit(folds,0,2)
 const scale=144/Math.max(width,height)
 const cols=Math.max(8,Math.round(width*scale)),rows=Math.max(8,Math.round(height*scale))
 const w=cols+4,h=rows+4,n=w*h
 const coverage=new Float32Array(n)
 // Area sampling, including for tiny images and narrow shoulder straps.
 const samples=Math.max(4,Math.ceil(1/scale))
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   let a=0
   for(let j=0;j<samples;j++)for(let i=0;i<samples;i++){
     const u=Math.floor((x+(i+.5)/samples)*width/cols),v=Math.floor((y+(j+.5)/samples)*height/rows)
     a+=mask[v*width+u]
   }
   coverage[(y+2)*w+x+2]=a/(samples*samples)
 }
 const field=blur(coverage,w,h,1)
 const {d}=distance(field,w,h,127.5)
 const soft=blur(d,w,h,4),gradient=blur(d,w,h,11)
 const id=new Int32Array(n).fill(-1),edges=new Map()
 const x=[],y=[],raw=[],index=[]
 function vertex(i){
   if(id[i]!==-1)return id[i]
   raw.push(i);x.push(i%w);y.push(Math.floor(i/w))
   return id[i]=x.length-1
 }
 function border(i,j){
   const key=Math.min(i,j)*n+Math.max(i,j)
   if(edges.has(key))return edges.get(key)
   const t=limit((127.5-field[i])/(field[j]-field[i]),.06,.94)
   raw.push(-1);x.push(lerp(i%w,j%w,t));y.push(lerp(Math.floor(i/w),Math.floor(j/w),t))
   edges.set(key,x.length-1)
   return x.length-1
 }
 function tri(a,b,c){
   const av=field[a]>=127.5,bv=field[b]>=127.5,cv=field[c]>=127.5
   if(!av&&!bv&&!cv)return
   if(av&&bv&&cv){index.push(vertex(a),vertex(b),vertex(c));return}
   if(!av){if(bv)[a,b,c]=[b,c,a];else [a,b,c]=[c,a,b]}
   const start=vertex(a),m=field[b]>=127.5?vertex(b):border(a,b),last=field[c]>=127.5?vertex(c):border(c,a)
   if(field[b]>=127.5||field[c]>=127.5){
     const edge=border(b,c)
     index.push(start,m,edge,start,edge,last)
   }else index.push(start,m,last)
 }
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
   const a=j*w+i,b=a+w,c=b+1,e=a+1
   if((i+j)%2){tri(a,b,c);tri(a,c,e)}
   else{tri(a,b,e);tri(b,c,e)}
 }
 const count=x.length
 if(!count)throw Error('No solid silhouette found. Use a larger, clearer outline.')
 const pos=new Float32Array(count*6),uv=new Float32Array(count*4)
 const aspect=width/height,body=kind==='top'||kind==='dress'||kind==='bottom'
 const thickness=({top:.235,dress:.169,bottom:.176,bag:.335,other:.285})[kind]||.285
 const radius=Math.min(.47*aspect,thickness*1.26)
 const ww=width+2*pad,hh=height+2*pad
 let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity
 for(let k=0;k<count;k++){
   const i=raw[k],u=(x[k]-1.5)/cols,v=(y[k]-1.5)/rows
   const X=(u-.5)*2*aspect,Y=1-v*2,A=Math.abs(2*u-1)
   const dist=i<0?0:Math.max(.04,d[i]*.34+soft[i]*.66-.51)*2/rows
   const r=limit(dist/radius),round=Math.sqrt(r*(2-r))
   const sleeve=kind==='top'?pulse(A-.76,.16)*smooth(v*4):0
   const volume=kind==='bag'?.32+.68*smooth((v-.12)*3.1):kind==='top'?1-.36*sleeve-.22*pulse(A-.59,.09)*smooth(v*5):1
   const t=thickness*volume*round*depth
   const grain=Math.sin(X*18+1.2*Math.sin(v*4))+.37*Math.sin(X*32-4*v)
   const bend=body?folds*(.016*grain*(.22+.78*v)+.014*Math.sin(v*11+X*4)*pulse(v-.55,.45)):0
   const skew=kind==='top'?.061*sleeve-.039*A*A:kind==='dress'?.033*v*grain:0
   const center=skew+bend
   pos[3*k]=pos[3*(count+k)]=X
   pos[3*k+1]=pos[3*(count+k)+1]=Y
   pos[3*k+2]=center+t
   pos[3*(count+k)+2]=center-t
   xMin=Math.min(xMin,X);xMax=Math.max(xMax,X);yMin=Math.min(yMin,Y);yMax=Math.max(yMax,Y)
   // Compensate for the extra fabric arc near a rounded edge. A regularised
   // gradient avoids jumps across sleeve and collar centre lines.
   const inset=(2/Math.PI*Math.acos(1-r)-r)*radius*.65
   const du=i<0?0:(gradient[i+1]-gradient[i-1])*.25*inset/aspect
   const dv=i<0?0:(gradient[i+w]-gradient[i-w])*.25*inset
   uv[k*2]=((u+du)*width+pad)/(ww*2)
   uv[(count+k)*2]=uv[k*2]+.5
   uv[k*2+1]=uv[(count+k)*2+1]=1-((v+dv)*height+pad)/hh
 }
 if(yMax<=yMin)throw Error('The photo needs a taller silhouette.')
 const size=2/(yMax-yMin)
 for(let k=0;k<count*2;k++){
   pos[3*k]=(pos[3*k]-(xMax+xMin)*.5)*size
   pos[3*k+1]=(pos[3*k+1]-(yMax+yMin)*.5)*size
   pos[3*k+2]*=size
 }
 for(let i=0,end=index.length;i<end;i+=3)index.push(count+index[i+2],count+index[i+1],count+index[i])
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.computeVertexNormals()
 // UV islands need separate vertices, but their normals must meet smoothly.
 const normals=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
 for(let k=0;k<count;k++)if(raw[k]===-1){
   a.fromBufferAttribute(normals,k).add(b.fromBufferAttribute(normals,k+count)).normalize()
   normals.setXYZ(k,a.x,a.y,a.z);normals.setXYZ(k+count,a.x,a.y,a.z)
 }
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

// Cut both sides to the same frame. A photograph taken from behind is
// mirrored into the space of the front, so it reads correctly from the rear.
function panel(src,w,h,reverse){
 const raw=src.getContext('2d').getImageData(0,0,src.width,src.height)
 const box=bounds(raw.data,src.width,src.height,4)
 const c=canvas(w+2,h+2),ctx=c.getContext('2d')
 if(reverse){ctx.translate(w+2,0);ctx.scale(-1,1)}
 ctx.imageSmoothingEnabled=box[2]!==w||box[3]!==h
 ctx.drawImage(src,...box,1,1,w,h)
 const pixels=ctx.getImageData(0,0,w+2,h+2).data
 const alpha=new Uint8Array((w+2)*(h+2))
 for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3]
 const {d}=distance(alpha,w+2,h+2)
 // Extend clean fabric colour under the cut edge. This also prevents white
 // halos from the background when the renderer selects a smaller mip.
 const edge=new Uint8Array(alpha.length)
 const inset=Math.max(1,Math.min(w,h)*.003)
 for(let i=0;i<alpha.length;i++)edge[i]=alpha[i]>=182&&d[i]>=inset?0:255
 if(!edge.includes(0))for(let i=0;i<edge.length;i++)edge[i]=alpha[i]>=128?0:255
 const {near}=distance(edge,w+2,h+2)
 const mask=new Uint8Array(w*h),rgb=new Uint8ClampedArray(w*h*3),dist=new Float32Array(w*h)
 const left=new Float32Array(h),right=new Float32Array(h)
 for(let y=0;y<h;y++){
   let l=w,r=-1
   for(let x=0;x<w;x++){
     const k=y*w+x,i=k+2*y+w+3,j=near[i]*4
     mask[k]=alpha[i];dist[k]=d[i]
     for(let t=0;t<3;t++)rgb[3*k+t]=pixels[j+t]
     if(mask[k]>=128){l=Math.min(x,l);r=Math.max(x,r)}
   }
   left[y]=l>r?0:l;right[y]=l>r?w-1:r
 }
 // Slowly varying width registration between photographs, including when a
 // sleeve or strap starts one or two rows higher on the other side.
 const smoothRows=Math.max(1,Math.round(h*.018))
 for(const data of [left,right]){
   const orig=data.slice()
   for(let y=0;y<h;y++){
     let sum=0,weight=0
     for(let j=Math.max(0,y-smoothRows);j<=Math.min(h-1,y+smoothRows);j++){
       const a=1-Math.abs(j-y)/(smoothRows+1)
       sum+=orig[j]*a;weight+=a
     }
     data[y]=sum/weight
   }
 }
 return {width:w,height:h,rgb,mask,dist,left,right}
}

// With one view there is no evidence for the back. Use a broad fabric colour
// field from the flanks and a low-contrast repeat of the same nap. This keeps
// front artwork, buttons and zippers from being duplicated on the back.
function clothTones(front){
 const {width:w,height:h,left,right,rgb}=front
 const tone=new Float32Array(h*6)
 for(let y=0;y<h;y++){
   const span=right[y]-left[y]
   for(let j=0;j<2;j++)for(let c=0;c<3;c++){
     const values=[]
     for(let i=0;i<13;i++){
       const u=.135+.014*i
       const x=Math.round(left[y]+span*(j?1-u:u))
       values.push(rgb[(y*w+x)*3+c])
     }
     tone[y*6+j*3+c]=values.sort((a,b)=>a-b)[6]
   }
 }
 const smoothTone=new Float32Array(h*6)
 const range=Math.max(2,Math.round(h*.041))
 for(let y=0;y<h;y++){
   let weight=0
   for(let j=Math.max(0,y-range);j<=Math.min(h-1,y+range);j++){
     const a=1-Math.abs(j-y)/(range+1)
     for(let c=0;c<6;c++)smoothTone[y*6+c]+=tone[j*6+c]*a
     weight+=a
   }
   for(let c=0;c<6;c++)smoothTone[y*6+c]/=weight
 }
 return smoothTone
}

function atlas(front,back){
 const {width:w,height:h,rgb,dist}=front,ww=w+2*pad,hh=h+2*pad
 const texture=canvas(ww*2,hh),ctx=texture.getContext('2d')
 const img=ctx.createImageData(ww*2,hh),data=img.data
 const tone=clothTones(front)
 const feather=Math.max(2,Math.min(w,h)*(back?.033:.059))
 const bleed=Math.max(1,Math.max(w,h)*.005)
 const roll=Math.max(2,Math.min(w,h)*.025)
 const step=Math.max(1,Math.round(roll*.53))
 for(let row=0;row<hh;row++){
   const y=limit(row-pad,0,h-1)
   const l=front.left[y],span=Math.max(1,front.right[y]-l)
   for(let col=0;col<ww;col++){
     const x=limit(col-pad,0,w-1),k=y*w+x,u=limit((x-l)/span)
     const a=(row*2*ww+col)*4,b=a+4*ww
     const weight=smooth((dist[k]-bleed)/feather)
     const seam=1-smooth((dist[k]-bleed)/roll)
     const speck=(((x*73856093)^(y*19349663))>>>0)%101/100-.5
     let bx
     if(back)bx=lerp(back.left[y],back.right[y],u)
     else{
       const jitter=(((x*73856093)^(y*19349663))%127)/127
       const repeat=Math.abs(((u+.04+.022*jitter)%.28)-.14)
       bx=l+span*(u<.5?.14+repeat:.86-repeat)
     }
     const j=3*(y*w+limit(Math.round(bx),0,w-1))
     const fold=back?0:Math.sin(22*u+1.3*Math.cos(4*y/h))+.43*Math.sin(48*u-3*y/h)
     for(let c=0;c<3;c++){
       let colour
       if(back)colour=back.rgb[j+c]
       else{
         const left=tone[y*6+c],right=tone[y*6+3+c]
         // Transfer high frequencies only. Large contrast features such
         // as lapels or pockets should not repeat across the inferred side.
         const p=j+c,e=6*w,last=rgb.length-1
         const avg=(rgb[Math.max(p-6,0)]+rgb[Math.min(p+6,last)]+rgb[Math.max(p-e,0)]+rgb[Math.min(p+e,last)])*.25
         const grain=limit(rgb[p]-avg,-11,11)
         colour=lerp(left,right,smooth(u))*(1+.044*fold)+grain
       }
       // Continue the texture through the turn. Averaging the two edges
       // independently of UV direction keeps folds from reflecting back
       // onto themselves at the sleeve. Restore fine grain on the roll.
       const center=rgb[3*k+c]
       let join=center
       if(seam>0){
         const sample=dy=>rgb[3*(limit(y+dy,0,h-1)*w+x)+c]
         const local=(sample(-step)+sample(step)+center*2)*.25
         const base=lerp(tone[y*6+c],tone[y*6+3+c],u)
         join=lerp(lerp(local,colour,.42),base,.23)+speck*5
       }
       data[a+c]=lerp(center,join,seam)
       data[b+c]=lerp(join,colour,weight)
     }
     data[a+3]=data[b+3]=255
   }
 }
 ctx.putImageData(img,0,0)
 return texture
}

// The output has one opaque texture and indexed geometry, ready for GLB.
// Change depth or folds by rebuilding the geometry. No hidden GPU state or
// shader deformation is needed to see the volume outside FORMA.
export async function reconstruct({front,back=null,kind='other',depth=1,folds=1}={}){
 const [face,rear]=await Promise.all([read(front),back?read(back):null])
 const raw=face.getContext('2d').getImageData(0,0,face.width,face.height)
 const [,,w,h]=bounds(raw.data,face.width,face.height,4)
 const f=panel(face,w,h,false),b=rear?panel(rear,w,h,true):null
 const geo=photoGeometry(f,{kind,depth,folds})
 const map=new T.CanvasTexture(atlas(f,b))
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 const mat=new T.MeshStandardMaterial({map,roughness:kind==='bag'?.52:.84,metalness:0})
 const result=new T.Mesh(geo,mat)
 result.name='Forma photo model'
 return result
}
