import * as T from './vendor/three.module.min.js'

// The crown is hollow. A continuous cross section goes from the inner
// lining, around the hems and up to the top of the hat.
const tau=2*Math.PI
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.min(1,Math.max(0,x))
const V=(x,y,z)=>new T.Vector3(x,y,z)
const materials=new Map()

// Repeatable fibre tiles, in fabric coordinates. Both the colour and the
// normal map repeat at the back seam, even for the finest stitches.
function grain(kind){
 const n=128, count=n*n
 let seed=71
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5
 const a=Float32Array.from({length:count},random)
 const at=(x,y)=>(x&127)+(y&127)*n
 const noise=(x,y,s)=>{
   const i=Math.floor(x/s),j=Math.floor(y/s),u=x/s-i,v=y/s-j
   const b=(dx,dy)=>a[at((i+dx)*s,(j+dy)*s)]
   return mix(mix(b(0,0),b(1,0),u),mix(b(0,1),b(1,1),u),v)
 }
 const height=new Float32Array(count),color=new Uint8Array(count*4),normal=new Uint8Array(count*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=at(x,y),fine=a[i],grain=noise(x,y,4),soft=noise(x,y,8)
   let light
   if(kind==='knit'){
     const rib=tau*4*x/n
     const loop=Math.cos(10*tau*y/n-1.4*Math.abs(Math.sin(rib))+.4*grain)
     const yarn=.5-.5*Math.cos(2*rib)
     height[i]=.41*loop+.62*yarn+.27*fine
     light=.69+.2*yarn+.17*loop+.22*fine
   }else if(kind==='denim'||kind==='twill'){
     const thread=Math.sin(tau*(23*x-18*y)/n+grain*1.2)
     const weft=Math.cos(tau*(22*x+30*y)/n)
     height[i]=.22*thread+.1*weft+.18*fine
     light=.75+.17*thread+.063*weft+.28*fine
     if(kind==='denim'&&thread>.44&&fine>.21)light=1.38
   }else{
     const fur=kind==='fleece'
     const curls=Math.sin(18*grain+7*soft+fine)
     height[i]=fur?.28*fine+.59*grain+.7*soft+.14*curls:.22*fine+.12*grain
     light=.79+.27*fine+.17*grain+.12*soft+(fur?.105*curls:0)
   }
   const c=Math.round(255*clamp(light))
   color.set([c,c,c,255],i*4)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=height[at(x-1,y)]-height[at(x+1,y)]
   const dy=height[at(x,y-1)]-height[at(x,y+1)]
   const k=127/Math.hypot(dx,dy,1)
   normal.set([128+k*dx,128+k*dy,128+k,255],at(x,y)*4)
 }
 const texture=data=>{
   const tex=new T.DataTexture(data,n,n)
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
   tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
   return tex
 }
 return {map:texture(color),normalMap:texture(normal)}
}
function fabric(kind,color,strength=1){
 const key=kind+color
 if(!materials.has(key)){
   const mat=new T.MeshStandardMaterial({
     color,roughness:.89,side:T.DoubleSide,vertexColors:true,
     ...(kind?grain(kind):{}),normalScale:new T.Vector2(strength,strength)
   })
   mat.name=kind||'thread'
   materials.set(key,mat)
 }
 return materials.get(key)
}

function grid(group,name,mat,n,m,point,wrap=true){
 const xyz=[],uv=[],shade=[],faces=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [p,u,v,ao=1]=point(i/n,j/m,j)
   xyz.push(p.x,p.y,p.z);uv.push(u,v);shade.push(ao,ao,ao)
   if(i<n&&j<m){
     const a=j*(n+1)+i,b=a+n+1
     faces.push(a,a+1,b,b,a+1,b+1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 g.setIndex(faces);g.computeVertexNormals()
 // A duplicate column carries the second UV. Share the physical normal
 // across the join to prevent a moving vertical highlight during rotation.
 if(wrap){
   const normal=g.attributes.normal
   for(let j=0;j<=m;j++){
     const a=j*(n+1),b=a+n
     const merged=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
     normal.setXYZ(a,merged.x,merged.y,merged.z);normal.setXYZ(b,merged.x,merged.y,merged.z)
   }
 }
 const mesh=new T.Mesh(g,mat);mesh.name=name;group.add(mesh)
}

function shell(group,name,material,profile,shape,tiles=10,n=128){
 const arc=[0]
 for(let j=1;j<profile.length;j++){
   const [r,y]=profile[j],[pr,py]=profile[j-1]
   arc.push(arc[j-1]+Math.hypot(r-pr,y-py))
 }
 grid(group,name,material,n,profile.length-1,(u,v,j)=>{
   const [r,y,ao=1]=profile[j],theta=tau*(u-.5)
   const [p,tone=1]=shape(theta,r,y)
   return [p,u*tiles,arc[j]*tiles/tau,ao*tone]
 })
}

// A batch of short tapered stitches wraps around real curves. One draw
// call covers the whole set of rows including the vertical panel darts.
function stitching(group,color){
 const vertices=[],indices=[]
 function row(fn,count,radius=.0026,duty=.78){
   for(let i=0;i<count;i++){
     const a=fn(i/count),b=fn((i+duty)/count)
     const tangent=b.clone().sub(a).normalize()
     const side=tangent.clone().cross(Math.abs(tangent.y)>.88?V(0,0,1):V(0,1,0)).normalize()
     const up=tangent.clone().cross(side)
     const start=vertices.length/3
     for(let j=0;j<3;j++){
       const center=a.clone().lerp(b,j/2),rad=radius*(j===1?1:.42)
       for(let k=0;k<3;k++){
         const q=center.clone().addScaledVector(side,rad*Math.cos(k*tau/3)).addScaledVector(up,rad*Math.sin(k*tau/3))
         vertices.push(q.x,q.y,q.z)
         const x=start+3*j+k,y=start+3*j+(k+1)%3
         if(j<2)indices.push(x,y,x+3,x+3,y,y+3)
       }
     }
   }
 }
 function finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   g.setIndex(indices);g.computeVertexNormals()
   const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.72,side:T.DoubleSide}))
   m.name='Topstitching';group.add(m)
 }
 return {row,finish}
}

function bucket(group,fur){
 const main=fur?fabric('suede',0xc88e58):fabric('denim',0x2c4163,.83)
 const stitch=stitching(group,fur?0xe3bc87:0xe2b47e)
 const point=(theta,r,y)=>{
   const low=clamp((.485-y)*2.17)
   const dart=clamp((y-.385)*9)*clamp((1.16-y)*12)
   const seam=(.5+.5*Math.cos((theta+(fur?0:Math.PI/4))*4))**350
   const crease=.009*Math.sin(theta*5+y*4)+.006*Math.cos(theta*8-y*6)
   const w=r*(1+crease*dart+.007*Math.sin(theta*3+y)*low-.009*seam*dart)
   const lip=.021*Math.sin(3*theta+.4)+.014*Math.cos(2*theta)+.008*Math.cos(5*theta)
   const h=y+lip*low+.007*Math.sin(2*theta+.2)*r
   return [V(w*Math.sin(theta),h,w*1.068*Math.cos(theta)),1-.32*seam*dart+.035*crease]
 }
 // From inside the crown, through the sweatband, to the lower brim.
 shell(group,'Lining',fur?fabric('fleece',0xe5c292):fabric('twill',0x181d2a),[
   [0,1.093,.19],[.46,1.093,.13],[.525,1.07,.12],[.559,1.015,.23],
   [.62,.522,.36],[.626,.442,.30],[.625,.329,.35],[.636,.313,.30],
   [.655,.326,.54],[.658,.40,.43],[.71,.354,.49],[.825,.184,.64],[.965,-.03,.75]
 ],point)
 const brim=(t,theta,offset=0)=>point(theta,.986-.298*t+offset,.405*t)[0]
 const profile=[[.965,-.03,.78],[.981,-.028,.81],[.991,-.014],[.986,0]]
 for(let i=1;i<=16;i++)profile.push([.986-.298*i/16,.405*i/16,i===16?.74:1])
 profile.push([.689,.418,.65],[.699,.43,.88],[.696,.444],[.687,.45,.72])
 for(let j=1;j<=14;j++)profile.push([.687-.116*j/14,.45+.596*j/14])
 profile.push([.565,1.07],[.554,1.084],[.55,1.088,.69],[.548,1.098],
   [.532,1.12],[.498,1.133],[.46,1.138])
 shell(group,'Crown and sloped brim',main,profile,point,11,160)
 // Project the top panel in the flat, avoiding a concentration of thread
 // or a pinched point where the vertical panels meet the top seam.
 grid(group,'Crown panel',main,96,8,(u,v)=>{
   const r=.46*(1-v),[p]=point(tau*(u-.5),r,1.138+v*(2-v)*.012)
   return [p,p.x*1.8,p.z*1.8]
 })
 if(fur){
   const trim=Array.from({length:22},(_,i)=>{
     const t=-Math.PI/2+.24+i*tau/21
     return [.949+.077*Math.sin(t),.026+.101*Math.cos(t)]
   })
   const nap=(a,r,y)=>{
     const fleece=.004*Math.sin(a*61+y*64+4*Math.sin(a*19-y*37))
       +.003*Math.cos(127*a-133*y)+.004*Math.cos(a*17+y*83)
     return point(a,r+fleece,y+fleece*.59)
   }
   shell(group,'Rolled shearling edge',fabric('fleece',0xffebc9),trim,nap,12,256)
 }
 for(const t of fur?[.937]:[.051,.19,.336,.482,.628,.774,.92]){
   stitch.row(u=>brim(t,tau*u,.0037),Math.round(168-53*t),.0039)
 }
 for(const y of [.466,1.038,1.065]){
   stitch.row(u=>point(tau*u,.692-(y-.45)*.116/.596,y)[0],113,.0034)
 }
 for(let i=0;i<4;i++)for(const d of [-1,1]){
   const theta=tau*i/4+(fur?0:-Math.PI/4)+d*.024
   stitch.row(t=>point(theta,.688-.113*t,.46+.574*t)[0],17,.0033)
 }
 stitch.finish()
}

function beanie(group){
 const knit=fabric('knit',0xd60925,.84)
 const shape=(theta,r,y)=>{
   const phase=theta*48+.33*Math.sin(theta*4+y*6)
   const rib=.5+.5*Math.cos(phase)
   const gather=clamp((y-.68)/.79)
   const fold=Math.pow(.5+.5*Math.cos(theta*6+.31*y),12)
   const w=r*(.986+.015*Math.cos(phase)+.006*Math.cos(5*theta+y)-.053*fold*gather)
   return [V(w*Math.sin(theta),y-.032*gather*fold*r,w*1.043*Math.cos(theta)),.59+.48*rib-.14*fold*gather]
 }
 shell(group,'Rib-knit crown',knit,[
   [.836,.094,.5],[.847,.493,.7],[.853,.561,.58],[.856,.607,.89],
   [.851,.67],[.84,.733],[.819,.81],[.786,.911],[.754,.99],[.711,1.067],
   [.666,1.14],[.606,1.22],[.53,1.304],[.44,1.383],[.338,1.449],[.215,1.494],
   [.1,1.517],[.046,1.517],[.019,1.509],[0,1.487,.45]
 ],shape,12,336)
 shell(group,'Folded cuff',knit,[
   [0,1.39,.04],[.49,1.204,.095],[.68,.89,.14],[.75,.49,.24],[.785,.061,.61],
   [.799,.008,.67],[.847,-.027,.79],[.901,-.027,.94],[.949,-.005],
   [.977,.031],[.987,.1],[.986,.221],[.979,.398],[.974,.49],
   [.961,.551],[.936,.588],[.895,.598],[.856,.59,.79],[.833,.565,.53]
 ],shape,12,336)
}

function cap(group){
 const twill=fabric('twill',0x252428,.59)
 const seam=fabric('twill',0x16161a,.48)
 const stitch=stitching(group,0x4a4748)
 const point=(theta,r,y)=>{
   const panel=Math.cos(6*theta)
   const dart=(.5+.5*panel)**127
   const w=r*(1-.009*panel-.012*dart)
   const rise=Math.cos(theta)*.059*clamp(1-y)
   // The edge curves up at the nape to expose the adjustable tab.
   const arch=.29*Math.pow(clamp(.5-.5*Math.cos(theta)),31)*clamp(1-y*1.57)
   return [V(w*Math.sin(theta),y+rise+arch,1.1*w*Math.cos(theta)),1-.37*dart-.07*panel]
 }
 const rows=[[.962,.024],[.98,.012],[.992,.016],[1,.035],[1,.047],[.993,.063,.67]]
 for(let i=0;i<=21;i++){
   const a=i*Math.PI/42
   rows.push([.994*Math.cos(a),.072+1.121*Math.sin(a)])
 }
 shell(group,'Six-panel crown',twill,rows,point,12,144)
 shell(group,'Sweatband',seam,[
   [0,1.135,.39],[.56,.938,.42],[.86,.597,.61],[.94,.27,.62],
   [.952,.212,.53],[.941,.192,.63],[.941,.042,.7],[.962,.024,.89]
 ],point,9)
 // The visor is a thick rolled surface. Its edge curves down over the
 // temples, while the crescent where it attaches follows the crown.
 function bill(u,t,y=0){
   const s=2*u-1
   const x=s*(.91-.058*t+.037*Math.sin(t*Math.PI))
   const front=Math.sqrt(1-.91*.91*s*s)
   const corner=1-Math.sqrt(1-s**16)
   const z=1.051*front+t*(.76-.047*s**4-.14*corner)
   const seamY=.097+.038*front
   const thickness=.33+.67*clamp(t*3.9)
   return V(x,seamY-.226*t-.113*s*s*t+.036*corner*t+y*thickness,z)
 }
 const lip=[[0,-.062],[.26,-.06],[.55,-.06],[.935,-.06],[.985,-.051],
   [1,-.033],[.997,-.014],[.988,-.003],[.957,0],[.74,0],[.457,0],[.157,0],[0,0]]
 grid(group,'Curved visor',twill,88,lip.length-1,(u,v,j)=>{
   const [t,y]=lip[j],p=bill(u,t,y)
   return [p,p.x*2.21,(p.z+y)*2.21,y<-.049?.57:1]
 },false)
 for(const u of [0,1])grid(group,'Visor binding',seam,lip.length-1,1,(v,y,i)=>{
   const [t,h]=lip[i],p=bill(u,t,h)
   if(y)p.copy(bill(u,.5,-.03))
   return [p,p.z,p.y]
 },false)
 for(let j=0;j<6;j++)stitch.row(u=>bill(.04+.92*u,.929-j*.074,.002),76,.0032)
 for(let i=0;i<6;i++){
   const theta=i*tau/6
   for(const d of [-1,1])stitch.row(t=>{
     const a=t*1.46,angle=theta+d*.021/Math.max(.31,Math.cos(a))
     return point(angle,.996*Math.cos(a),.072+1.121*Math.sin(a))[0]
   },41,.0028)
 }
 stitch.row(t=>point(t*tau,.994,.079)[0],137,.0036)
 // A single cut strap spans the opening behind the crown.
 grid(group,'Back strap',twill,38,4,(u,v)=>{
   const a=Math.PI+(u-.5)*.98
   return [V(.976*Math.sin(a),-.016+.131*v,1.067*Math.cos(a)),2*u,.31*v]
 },false)
 stitch.finish()
 const black=new T.MeshStandardMaterial({color:0x141316,roughness:.87})
 const button=new T.Mesh(new T.SphereGeometry(.093,32,12),black)
 button.name='Covered button';button.scale.y=.54;button.position.y=1.203;group.add(button)
 const eyelet=new T.TorusGeometry(.029,.009,6,20)
 const dark=new T.CircleGeometry(.024,20)
 const hole=new T.MeshStandardMaterial({color:0x070707,roughness:.91})
 for(let i=0;i<6;i++){
   const angle=tau*(i+.5)/6
   const [p]=point(angle,.995*Math.cos(.82),.072+1.121*Math.sin(.82))
   for(const [g,material] of [[eyelet,black],[dark,hole]]){
     const m=new T.Mesh(g,material)
     m.name='Embroidered eyelet'
     m.position.copy(p)
     m.lookAt(p.clone().add(V(Math.sin(angle),1,Math.cos(angle))))
     group.add(m)
   }
 }
}

// Bake the display dimensions below a neutral root. The same object can
// be cloned onto the mannequin without changing the crown-to-brim ratio.
export function hat(id,width,height){
 const group=new T.Group()
 if(id===32)beanie(group)
 else if(id===33)cap(group)
 else if(id===34||id===35)bucket(group,id===34)
 else throw new RangeError('Unsupported hat')
 const box=new T.Box3().setFromObject(group,true),size=box.getSize(V())
 const k=width/size.x,y=height/size.y
 const scale=new T.Group()
 scale.position.y=-(box.min.y+box.max.y)*.5*y
 scale.position.x=-(box.min.x+box.max.x)*.5*k
 scale.position.z=-(box.min.z+box.max.z)*.5*k
 scale.scale.set(k,y,k)
 scale.add(...group.children.slice())
 group.add(scale)
 return group
}
