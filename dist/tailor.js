import * as T from './vendor/three.module.min.js'

// Measurements are visual references in a common fitting space. Garment
// grades change garment ease and length independently of body proportions.
export const presets={
 Short:[155,96,98,100,103],Slim:[172,84,94,90,97],Regular:[175,100,100,100,100],
 Broad:[181,120,110,106,103],Tall:[193,102,100,100,100]
}
export const fields=['Height','Build','Shoulders','Waist','Hips']
export const ranges=[[145,205],[77,135],[84,118],[78,132],[83,125]]
export const stances=['Neutral','Relaxed','Stride']
export const finishes=['Porcelain','Graphite','Bronze']
export const forms=['Male','Female']
const topSizes=['XS','S','M','L','XL']
const sockSizes=['35–38','39–42','43–46']
const isSock=i=>[24,27,30,33].includes(i)
function sizeFor(i,raw){
 if(typeof raw!=='string'&&typeof raw!=='number')return
 const value=String(raw).trim()
 if(i<24)return topSizes.includes(value.toUpperCase())?value.toUpperCase():undefined
 if(isSock(i))return sockSizes.find(size=>size===value.replace('-','–'))
 if(i>=36&&i<46){
   const n=+value,base=i<38?28:i<40?24:36
   if(Number.isInteger(n)&&n>=base&&n<=base+(i<40?8:10)&&(i>=40||n%2===0))return String(n)
 }else if(value==='One size')return value
}
export function profile(input={}){
 const values=ranges.map(([lo,hi],j)=>{
   const value=Number(input?.values?.[j])
   return Math.min(hi,Math.max(lo,Number.isFinite(value)&&value?Math.round(value):presets.Regular[j]))
 })
 const sizes={}
 for(let i=0;i<52;i++){
   const size=sizeFor(i,input?.sizes?.[i])
   if(size)sizes[i]=size
 }
 return {values,pose:stances.includes(input?.pose)?input.pose:'Neutral',
   finish:finishes.includes(input?.finish)?input.finish:'Porcelain',
   form:forms.includes(input?.form)?input.form:'Male',sizes,idle:input?.idle===true}
}
export const clamp=t=>Math.max(0,Math.min(1,t))
export const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const mix=(a,b,t)=>a+(b-a)*t
export const bell=(t,w)=>Math.exp(-((t/w)**2))
export const dimensions=p=>{
 const [h,b,s,w,k]=p.values
 return [h/175,(b/100)**.78,s/100,w/100,k/100,Number(p.pose==='Relaxed'),Number(p.pose==='Stride'),0,Number(p.form==='Female')]
}
export function grade(i,sizes){
 const size=sizes[i]
 if(size==null)return 0
 if(i<24)return topSizes.indexOf(size)-2
 if(i>=40&&i<46)return +size-41
 if(i>=36&&i<40)return (+size-(i<38?32:28))/2
 if(isSock(i))return sockSizes.indexOf(size)-1
 return 0
}

// A single set of shoulder, elbow, seat, knee and ankle landmarks drives the
// porcelain surface and the inside of the fitted garment. A walking leg bends
// at the knee while the planted foot and its contact shadow stay on the floor.
export function proportions(values){
 const [h,b,shoulder,waist,hips,lean,step,swing=0,f=0,breath=0,shift=0,bob=0]=values
 const breadth=b*shoulder*(1.034-.126*f),mid=b*waist*(1.037-.174*f),seat=b*hips*(.982+.148*f)
 const rise=y=>y+(h-1)*(y<.13?1.12*(y+3.07):3.584+.925*Math.min(2.22,y-.13))
   +(bob*.052+.012*breath*smooth((y-.6)/1.21))*smooth((y+2.8)/2.6)
 const across=y=>y>.2?mix(mid,breadth,smooth((y-.2)/1.22)):mix(mid,seat,smooth((.2-y)/.56))
 const axis=y=>(lean+.43*shift)*(.132*bell(y+.15,1.17)-.073*smooth((y-.22)/1.22))
 const leanZ=y=>.076*lean*smooth((1.4-y)/1.8)+.021*breath*bell(y-1.26,.69)
 const footScale=.86+h*.14+(b-1)*.13-.052*f
 const stance=(d,y)=>d*(.278+.055*smooth(-y/2.5)+Math.abs(step)*.024+lean*.032)
   +.027*shift*bell(y+1.42,.81)
 const stride=(d,y)=>d*step*(.469*smooth(-y/2.79)+.049*bell(y+1.65,.56))
   +Math.max(0,swing*d)*(.142*bell(y+1.56,.58)-.062*smooth((-y-1.6)/1.14))
 const lift=(d,y)=>Math.max(0,d*swing)*.178*smooth((-y-.33)/2.35)
 const arm=(d,y)=>d*(.647*breadth+(.23*b+.041*lean*d)*smooth((1.53-y)/1.64)
   +.051*bell(y-.59,.46)+Math.max(0,seat-breadth)*.476*smooth((1.16-y)/1.17))
 const reach=(d,y)=>.002+(.138-.335*step*d+.098*lean*d)*smooth((1.39-y)/1.49)
   -.046*bell(y-.62,.36)+.035*breath*smooth((y-.6)/.94)
 return {h,b,breadth,mid,seat,lean,step,swing,f,breath,shift,bob,axis,rise,across,leanZ,footScale,stance,stride,arm,reach,lift}
}

const cuffWidth=[2.14,2.14,2.14,2.06,2.02,1.98,2.09,2.16,2.07,2.06,2.18,2.21,
 2.10,2.11,1.62,2.13,1.39,2.04,2.07,2.04,2.06,2.08,1.9,2.14]
const length=[1.98,1.96,1.98,2.04,1.97,1.99,1.99,1.99,2.16,1.98,3.59,2.08,
 1.87,1.89,4.5,1.91,4.16,2.02,1.98,1.89,3.84,1.89,3.86,2.04]
export const sleeveless=id=>id===14||id===16
export const wrist=-.148
const curve=t=>Math.sqrt(Math.max(0,1-t*t))
const longTop=id=>[10,14,16,20,22].includes(id)
const neckline=1.793

// Patterns are properties of the SKU and grade alone. Y is measured down
// from the neck seam or waistband, in world units, never as a fraction of
// the wearer's height. Both the fit readout and the renderer use this cut.
export function pattern(id,size=0){
 const pants=id>=36&&id<=39
 const womensCut=id>=12&&id<24||id===38||id===39
 const width=1+size*(pants?.061:.056)
 const seat=(womensCut?1.11:.99)*width
 const waist=(womensCut?.908:1.035)*width
 const shoulders=(womensCut?.925:1.034)*width
 const origin=pants?(womensCut?.473:.333):neckline
 const drop=(pants?origin+2.769:length[id])+size*(pants?.042:.055)
 return {width,seat,waist,shoulders,origin,drop}
}

export function fitNote(item,fit){
 const {i,id}=item
 const size=grade(i,fit.sizes),cut=pattern(id,size)
 const body=proportions(dimensions(fit))
 const checks=id>=36?[[body.mid/cut.waist,'waist'],[body.seat/cut.seat,'hips']]:
   [[body.breadth/cut.shoulders,'shoulders'],[body.mid/cut.waist,'waist']]
 if(longTop(id))checks.push([body.seat/cut.seat,'hips'])
 const [load,where]=checks.sort((a,b)=>b[0]-a[0])[0]
 const allowance=['Relaxed','Oversized','Loose','Wide'].includes(item.fit) ? .075 : 0
 const edge=body.rise(cut.origin)-cut.drop
 if(load>1.12+allowance)return 'Tight at '+where
 if(id>=36){
   if(edge> -2.52)return 'Above ankle'
   if(edge< -2.99)return 'Stacks at ankle'
 }else if(sleeveless(id)){
   if(edge< -2.988)return 'Pools at hem'
   if(edge> -2.42)return 'Above ankle'
 }else{
   const cuff=body.rise(neckline)-(longTop(id)?1.983+size*.055:cut.drop)
   if(cuff>body.rise(wrist)+.12)return 'Short sleeves'
   if(cuff<body.rise(wrist)-.23)return 'Long sleeves'
 }
 if(load>1.043+allowance)return 'Close at '+where
 if(load<.92+allowance)return 'Roomy'
 return 'Regular'
}

// Excess length forms folds above the shoe or ground. The unsquashed upper
// part stays in place. The derivative stays positive even at minimum height.
function gather(y,edge,floor,zone){
 const extra=Math.max(0,floor-edge)
 if(!extra)return 0
 return extra*smooth(1-(y-edge)/Math.max(zone,1.61*extra))
}

// Find only the open edges of the pattern. The photos on the front and
// reverse share topology, so the bridge stays closed through pose changes.
function border(geo){
 const edges=new Map(),faces=geo.index.array
 for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
   const a=faces[i+j],b=faces[i+(j+1)%3],key=Math.min(a,b)*65536+Math.max(a,b)
   if(edges.has(key))edges.delete(key)
   else edges.set(key,[a,b])
 }
 return [...edges.values()]
}

export function tailored(source,id,height,width){
 const group=new T.Group(),layers=[]
 const pants=id>=36,slip=sleeveless(id),coat=id===10||id===20||id===22
 const cutLength=length[id]||1.98
 const fabric=[14,16,18,22,38].includes(id)?.021:[0,4,12,21,39].includes(id)?.006:.012
 const attach=(geo,material)=>{
   const m=new T.Mesh(geo,material)
   m.userData.index=source.i
   m.frustumCulled=false
   group.add(m)
   return m
 }
 const clone=layer=>{
   const mat=layer.material.clone()
   for(const key of ['tex','opposite'])mat.uniforms[key].value=layer.material.uniforms[key].value
   return mat
 }
 const panels=source.layers.slice(0,2)
 for(const [j,layer] of panels.entries()){
   const mat=clone(layer)
   const geo=layer.geometry.clone(),m=attach(geo,mat)
   const pos=geo.attributes.position,sign=j===0?1:-1
   const ref=new Float32Array(pos.count*11)
   for(let k=0;k<pos.count;k++){
     const u=pos.getX(k)/width,v=-pos.getY(k)/height,ax=Math.abs(u),d=u<0?-1:1
     const y=pants?.215-v*2.984:1.793-v*cutLength
     const armEnd=coat?1-smooth((v-.502)/.058):1
     const torsoEdge=id===22?.241:id===17?.289:id===19?.299:id>=12?.238:.258
     const sleeve=slip||pants?0:armEnd*smooth((ax-torsoEdge)/.081)*smooth((1.71-y)/.51)
     const x=pants?u*1.208*(1+.137*bell(v,.147)):u*cuffWidth[id]
     const depth=Math.abs(panels[0].geometry.attributes.position.getZ(k)-panels[1].geometry.attributes.position.getZ(k))*.5
     const fold=fabric*(.53*Math.sin(x*18+v*8)+.47*Math.sin(x*37-v*3))*smooth(v/.31)
     const sleeveCenter=.301+(id===22?.134:.099)*smooth((1.5-y)/1.61)
     const cuff=smooth((1.45-y)/1.574)
     const skirt=slip||coat?smooth((-y-.12)/1.46):0
     // Keep cuffs close to the moving wrist. The same weight is copied
     // into the seam and lining so all three surfaces flex together.
     geo.attributes.drop?.setX(k,v*(1-.333*sleeve*cuff))
     ref.set([x,y,v,d,depth,sleeve,fold,sleeveCenter,cuff,skirt,ax],11*k)
   }
   layers.push({m,sign,pos,ref})
 }
 const front=layers[0],back=layers[1]
 const outline=border(front.m.geometry)
 const edgeIds=[...new Set(outline.flat())]
 const offset=new Map(edgeIds.map((i,j)=>[i,j*3]))
 const rim=new T.BufferGeometry(),rimIndex=[]
 const n=edgeIds.length*3
 const pair=new T.BufferAttribute(new Float32Array(n*3),3)
 const edgePos=new T.BufferAttribute(new Float32Array(n*3),3)
 const uv=new T.BufferAttribute(new Float32Array(n*2),2)
 const drop=new T.BufferAttribute(new Float32Array(n),1)
 const attr=front.m.geometry.attributes
 for(const i of edgeIds)for(let j=0;j<3;j++){
   const k=offset.get(i)+j
   uv.setXY(k,attr.uv.getX(i),attr.uv.getY(i))
   pair.setXYZ(k,attr.selvedge.getX(i),attr.selvedge.getY(i),0)
   drop.setX(k,attr.drop?.getX(i)??front.ref[i*11+2])
 }
 for(const [i,j] of outline)for(let k=0;k<2;k++){
   const a=offset.get(i)+k,b=offset.get(j)+k
   rimIndex.push(b,a,a+1,b,a+1,b+1)
 }
 rim.setAttribute('selvedge',pair)
 rim.setAttribute('position',edgePos);rim.setAttribute('uv',uv);rim.setAttribute('drop',drop);rim.setIndex(rimIndex)
 const seamMat=clone(panels[0])
 seamMat.side=T.DoubleSide
 const seam=attach(rim,seamMat)
 layers.push({m:seam})
 // Separate inner faces with their own normals and dimmed textile. They
 // share the same vertex weights and wind chain as the outer shell.
 const inside=layers.slice(0,2).map(({m,pos,sign})=>{
   const g=m.geometry.clone(),idx=g.index.array
   for(let k=0;k<idx.length;k+=3)[idx[k+1],idx[k+2]]=[idx[k+2],idx[k+1]]
   const mat=clone(m)
   mat.uniforms.brightness.value=.47
   const lining=attach(g,mat)
   lining.userData.lining=true
   layers.push({m:lining})
   return {g,pos,sign,to:g.attributes.position,normal:m.geometry.attributes.normal}
 })
 function fit(a,top){
   const size=pants?a.bottomSize||0:a.topSize||0
   const cut=pattern(id,size),ease=cut.width
   const anchor=a.rise(cut.origin),edge=anchor-cut.drop
   const topCut=pants&&top!=null?pattern(top,a.topSize):null
   const topHem=topCut?(a.topEdge??a.rise(neckline)-topCut.drop):-Infinity
   const load=(pants?a.seat/cut.seat:a.breadth/cut.shoulders)
   const slack=clamp((1.14-load)/.37)
   for(const {m,sign,pos,ref} of [front,back]){
     for(let k=0;k<pos.count;k++){
       const n=k*11,x=ref[n],y=ref[n+1],v=ref[n+2],d=ref[n+3],depth=ref[n+4],sleeve=ref[n+5]
       const fold=ref[n+6],center=ref[n+7],cuff=ref[n+8],skirt=ref[n+9],ax=ref[n+10]
       let X,Y,Z
       if(pants){
         const leg=smooth((v-.152)/.213),ankle=smooth((v-.68)/.32)
         const rawY=anchor-cut.drop*v
         const stack=gather(rawY,edge,-2.848,.76)
         Y=rawY+stack+a.lift(d,y)
         const covered=topCut?smooth((Y-topHem+.025)/.185):0
         const scalar=mix(cut.seat,ease,leg)
         const target=id===38?.246+.021*ankle:.278+.062*ankle
         // Spacing between trouser legs follows the pose. Each individual
         // leg retains its own circumference as the wearer moves.
         X=x*scalar+(a.stance(d,y)-d*target*scalar)*leg
         const legCurve=curve((ax-(.233+(id===38?.019:.054)*ankle))/(id===38?.214:.208))
         const contour=mix(.284*curve(ax/.457),.24*legCurve,leg)
         const wrap=Math.max(depth*1.12,contour)*ease*(1-.32*covered)
         const crease=(.015*Math.sin(31*v+7*x)+fold)*bell(y+1.63,.31)*(.4+Math.abs(a.step))
         const wrinkle=.032*clamp(stack*4)*Math.sin(v*82+ax*7)
         Z=a.stride(d,y)*leg+sign*(wrap+crease+fold*(.22+.5*slack)+wrinkle)
         if(top===10||top===20){
           const visible=1-smooth((Y-topHem+.087)/.249)
           X*=visible;Z*=visible
           Y=Math.min(Y,topHem+.155)
         }
       }else{
         const across=y>.2?mix(cut.waist,cut.shoulders,smooth((y-.2)/1.22)):
           mix(cut.waist,cut.seat,smooth((.2-y)/.56))
         const hipSpring=id===17||id===19?.119*smooth((.476-y)/.56):0
         const shape=mix(across,cut.seat,skirt)*(1-hipSpring)
         const sleeveAxis=d*(.647*cut.shoulders+(.23*ease+.041*a.lean*d)*smooth((1.53-y)/1.64)
           +.051*bell(y-.59,.46)+Math.max(0,cut.seat-cut.shoulders)*.476*smooth((1.16-y)/1.17))
         const armX=sleeveAxis+(x-d*center*cuffWidth[id])*ease
         const blend=sleeve*smooth((1.59-y)/.798)
         X=mix(x*shape,armX,blend)
         const rawY=anchor-v*cutLength-size*mix(.055*v,.055*cuff,sleeve)
         const stack=slip?gather(rawY,edge,-2.988,.91):0
         Y=rawY+stack+.043*(a.lean+.43*a.shift)*d*bell(y-1.53,.67)
         const chest=bell(y-1.154,.419)
         // A fuller body takes up the slack in the fabric. Only local
         // curvature and creases change, never the cut or distance to hem.
         const tension=clamp((a.across(y)/across-1)/.22)
         const volume=.287+.056*chest+.036*bell(y+.19,.51)+.035*skirt+.013*a.breath*chest
         const bust=sign>0?.043*a.f*chest*bell(Math.abs(x)-.194,.151):0
         const oval=curve(x/(slip?.681:.668))
         const wrap=(volume+bust+.021*tension)*oval
         const sleeveRound=curve((ax-center)/.108)*(.198+.032*bell(y-.68,.44))
         const armDepth=Math.max(sleeveRound,depth*.983)
         const cap=smooth(v/.106)
         const fullness=depth*(slip?1.39:1.107)
         let z=mix(Math.max(fullness,wrap*cap),armDepth,blend)*ease
         if(id===14){
           const band=smooth(v/.033)*(1-smooth((v-.066)/.042))
           z=Math.max(z,.29*band)
         }
         if(id===16){
           const strap=1-smooth((v-.116)/.085)
           Y-=.136*(1-smooth(v/.159))
           z+=strap*.104*smooth(v/.043)
         }
         const bend=bell(y-.596,.212)*sleeve
         z+=fold*(.28+.59*slack+.66*skirt)+bend*.017*Math.sin(y*39+ax*13)
         z+=.037*clamp(stack*4)*Math.sin(87*v+8*x)
         const swing=a.stride(d,y)*skirt*clamp(Math.abs(x)/.31)
         Z=sign*z+swing*.574+sleeve*a.reach(d,y)+.021*chest*a.step*x
       }
       pos.setXYZ(k,X+a.axis(y),Y,Z+a.leanZ(y))
     }
     pos.needsUpdate=true
     m.geometry.computeVertexNormals()
     m.geometry.computeBoundingSphere()
   }
   for(let j=0;j<edgeIds.length;j++){
     const i=edgeIds[j],k=j*3
     const x=front.pos.getX(i),y=front.pos.getY(i),z1=front.pos.getZ(i),z2=back.pos.getZ(i)
     edgePos.setXYZ(k,x,y,z1)
     // Keep the rolled seam allowance independent of wearer measurements.
     const normal=panels[0].geometry.attributes.normal
     const bevel=.012
     edgePos.setXYZ(k+1,x+bevel*normal.getX(i),y+bevel*normal.getY(i),(z1+z2)*.5)
     edgePos.setXYZ(k+2,x,y,z2)
   }
   edgePos.needsUpdate=true;rim.computeVertexNormals();rim.computeBoundingSphere()
   // Stitch the outer normals into the gusset, keeping both UV islands.
   const sideNormal=rim.attributes.normal
   for(let j=0;j<edgeIds.length;j++)for(const f of [0,1]){
     const norm=layers[f].m.geometry.attributes.normal,k=j*3+2*f,i=edgeIds[j]
     const x=norm.getX(i)+sideNormal.getX(k),y=norm.getY(i)+sideNormal.getY(k),z=norm.getZ(i)+sideNormal.getZ(k)
     const len=Math.hypot(x,y,z)||1
     norm.setXYZ(i,x/len,y/len,z/len);sideNormal.setXYZ(k,x/len,y/len,z/len)
   }
   for(const {g,pos,sign,to,normal} of inside){
     for(let k=0;k<pos.count;k++){
       to.setXYZ(k,pos.getX(k)-.009*normal.getX(k),pos.getY(k)-.009*normal.getY(k),pos.getZ(k)-.009*normal.getZ(k)-.002*sign)
     }
     to.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
   }
 }
 return {group,fit,layers,dispose(){
   for(const {m} of layers){m.geometry.dispose();m.material.dispose()}
 }}
}
