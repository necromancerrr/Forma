import * as T from './vendor/three.module.min.js'
import {sleeveless,cuffY,smooth,mix,bell} from './tailor.js'

// Measurements follow the tailor space. Profiles run from bottom to top.
// Adjacent sections share a tangent so the calf, elbow, jaw and knuckles
// read as continuous forms in silhouette at both overview and detail scale.
function sculpt(parent,material,sections,place,detail=32){
 const verts=[],faces=[],rings=[]
 sections=sections.map(([y,w,d,z=0,x=0])=>[y,w,d,z,x])
 const last=sections.length-1
 for(let i=0;i<=last*4;i++){
   const j=Math.min(last-1,Math.floor(i/4)),t=i/4-j
   const row=sections[j].map((p,c)=>{
     const prev=sections[Math.max(0,j-1)][c],end=sections[j+1][c],next=sections[Math.min(last,j+2)][c]
     return mix(p,end,smooth(t))+.5*t*(1-t)*((1-t)*(end-prev)-t*(next-p))
   })
   for(let k=0;k<detail;k++){
     const angle=k*2*Math.PI/detail
     rings.push([row,Math.sin(angle),Math.cos(angle)])
     verts.push(0,0,0)
     if(!i)continue
     const a=(i-1)*detail+k,b=(i-1)*detail+(k+1)%detail
     faces.push(a,b,b+detail,b+detail,a+detail,a)
   }
 }
 const geometry=new T.BufferGeometry(),position=new T.Float32BufferAttribute(verts,3)
 geometry.setAttribute('position',position);geometry.setIndex(faces)
 const mesh=new T.Mesh(geometry,material)
 mesh.frustumCulled=false
 parent.add(mesh)
 return (p,wear)=>{
   for(let i=0;i<rings.length;i++){
     const [[y,w,d,z=0,x=0],sin,cos]=rings[i]
     const [X,Y,Z]=place(p,x+sin*w,y,z+cos*d,wear)
     position.setXYZ(i,p.axis(Y)+X,p.rise(Y),p.leanZ(Y)+Z)
   }
   position.needsUpdate=true
   geometry.computeVertexNormals()
 }
}

export function mannequin(body){
 const ceramic=new T.MeshStandardMaterial({color:0xc4b8a6,roughness:.52,metalness:.09})
 const accent=new T.MeshStandardMaterial({color:0xbd9768,roughness:.27,metalness:.73})
 const head=new T.Group(),torso=new T.Group(),legs=new T.Group(),feet=new T.Group()
 const limbs=new T.Group(),hands=new T.Group(),neck=new T.Group(),pelvis=new T.Group()
 body.add(head,torso,limbs,hands,legs,feet,neck,pelvis)
 const forms=[]
 const add=(...args)=>forms.push(sculpt(...args))
 add(head,ceramic,[
  [1.968,.012,.024,.197],[1.989,.104,.107,.16],[2.051,.185,.204,.079],
  [2.157,.246,.294,.011],[2.275,.289,.324,.012],[2.414,.303,.35,-.008],
  [2.548,.296,.341,-.022],[2.666,.25,.286,-.028],[2.758,.169,.182,-.027],[2.802,.005,.006,-.025]
 ],(a,x,y,z,wear)=>{
    const hat=wear.Hat!=null?smooth((y-2.32)/.224):0
    const w=(1-.19*hat)*(.92+.08*a.b),angle=.24*a.lean-.12*a.step
    const chin=.033*bell(y-2.05,.106)*smooth(z/.28)
    return [w*(x*Math.cos(angle)+z*Math.sin(angle)),y-.105*hat,w*(z*Math.cos(angle)-x*Math.sin(angle))+chin]
 },48)
 const upper=(a,x,y,z)=>[x*(.79+.21*a.b),y,z*(.79+.21*a.b)]
 add(neck,ceramic,[[1.42,.278,.194,-.05],[1.64,.226,.17,-.03],[1.808,.152,.155,-.04],[1.999,.157,.167,-.034],[2.183,.176,.167,-.034]],upper)
 add(neck,accent,[[1.813,.153,.159,-.04],[1.818,.158,.164,-.04],[1.832,.158,.164,-.04],[1.837,.153,.159,-.04]],upper)
 const bib=new T.Group()
 body.add(bib)
 add(bib,ceramic,[[1.265,.336,.148],[1.49,.592,.168],[1.558,.665,.161],[1.637,.434,.17,-.022],[1.728,.157,.119,-.039]],(a,x,y,z)=>[x*a.breadth,y,z])
 const trunk=(a,x,y,z)=>[x*a.across(y),y,z*(.47+.53*a.across(y))]
 add(torso,ceramic,[
  [-.422,.184,.101],[-.321,.44,.215],[-.159,.51,.255],[.055,.462,.222],[.35,.413,.193],
  [.679,.462,.224],[1.03,.536,.272],[1.294,.568,.288],[1.484,.644,.218,-.012],[1.56,.654,.18,-.024],
  [1.625,.458,.16,-.036],[1.71,.209,.146,-.045],[1.732,.133,.104,-.04]
 ],trunk,44)
 add(pelvis,ceramic,[[-.49,.157,.125],[-.391,.44,.194],[-.208,.501,.219],[.03,.482,.203],[.258,.413,.173],[.462,.368,.159]],trunk)
 for(const side of [-1,1]){
   const arm=(a,x,y,z,wear)=>{
     const sleeve=wear.Top===22||wear.Top===14
     const socket=wear.Top===16?.075:wear.Top===22?.109:.063
     const top=smooth((y-1.088)/.443)
     const X=a.arm(side,y)+side*(x*a.b-socket*top)
     return [X,y+(sleeve?.026:0)*top,a.reach(side,y)+z*a.b-(sleeve?.104:.043)*top]
   }
   add(limbs,ceramic,[
    [-.232,.075,.085],[-.12,.089,.092],[.166,.115,.115],[.403,.137,.143],[.58,.118,.119],
    [.662,.119,.128],[.96,.137,.137],[1.22,.155,.165],[1.416,.167,.165],[1.559,.125,.124],[1.595,.048,.056]
   ],arm)
   const hand=(a,x,y,z,wear)=>{
    const id=wear.Top,offset=id==null||sleeveless(id)?0:cuffY(id)+.149
    return arm(a,x,y+offset,z,wear)
   }
   add(hands,ceramic,[[-.496,.036,.068,.021],[-.436,.06,.105,.018],[-.319,.075,.117],[ -.199,.075,.086],[-.059,.084,.09],[.044,.075,.069]],hand,24)
   for(let i=0;i<4;i++){
     const z=(i-1.42)*.049+.018
     const y=-.639+[.064,.016,0,.019][i]
     add(hands,ceramic,[[y,.004,.005,z+.024,-.053],[y+.025,.021,.019,z+.013,-.047],[y+.081,.024,.022,z,-.02],[-.441,.026,.026,z,.001],[-.39,.021,.021,z]],hand,12)
   }
   add(hands,ceramic,[[-.46,.011,.013,.144,-.051],[-.416,.031,.031,.146,-.044],[-.346,.043,.047,.118,-.023],[-.25,.026,.04,.074]],hand,16)
   const leg=(a,x,y,z,wear)=>{
     const cutoff=({10:1.743,20:1.965,22:2.017,16:2.286,14:2.6})[wear.Top]
     const offset=cutoff?smooth((-y-cutoff+.13)/.149):1
     const scale=mix(.83+.17*a.b,a.seat,smooth((y+2.5)/2.22))*offset
     return [a.stance(side,y)*offset+x*scale,y+a.lift(side,y),z*scale+a.stride(side,y)*offset]
   }
   add(legs,ceramic,[
    [-2.914,.111,.123],[-2.732,.106,.113],[-2.469,.111,.113],[-2.174,.158,.175,-.032],
    [-1.968,.169,.171,-.024],[-1.684,.147,.158,.037],[-1.558,.163,.17,.042],
    [-1.299,.193,.2,.013],[-.89,.224,.245],[-.508,.247,.258],[-.214,.231,.216],[-.089,.095,.125]
   ],leg)
   add(feet,ceramic,[
    [-3.065,.119,.255,.14],[-3.029,.157,.371,.196],[-2.963,.155,.368,.193],
    [-2.897,.142,.26,.099],[-2.77,.108,.123,.002],[-2.544,.106,.105]
   ],leg)
 }
 return {fit(a,wear,finish){
   ceramic.color.set(({Porcelain:0xc6bba9,Graphite:0x383736,Bronze:0x977356})[finish])
   ceramic.metalness=finish==='Bronze'?.55:.09
   torso.visible=wear.Top==null
   bib.visible=wear.Top===16||wear.Top===22
   limbs.visible=wear.Top==null||sleeveless(wear.Top)
   pelvis.visible=wear.Bottom==null&&wear.Top!=null&&!sleeveless(wear.Top)
   legs.visible=wear.Bottom==null
   feet.visible=wear.Shoes==null&&wear.Socks==null
   for(const fit of forms)fit(a,wear)
 }}
}
