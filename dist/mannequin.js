import * as T from './vendor/three.module.min.js'
import {sleeveless,smooth,mix,bell} from './tailor.js?v=7'

// Measurements follow the tailor space. Profiles run from bottom to top.
// Adjacent sections share a tangent so the calf, elbow, jaw and knuckles
// read as continuous forms in silhouette at both overview and detail scale.
function sculpt(parent,material,sections,place,detail=32,reverse=false){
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
 if(reverse)faces.reverse()
 const geometry=new T.BufferGeometry(),position=new T.Float32BufferAttribute(verts,3)
 geometry.setAttribute('position',position);geometry.setIndex(faces)
 position.setUsage(T.DynamicDrawUsage)
 const mesh=new T.Mesh(geometry,material)
 mesh.frustumCulled=false
 parent.add(mesh)
 return (p,wear)=>{
   if(!parent.visible)return
   for(let i=0;i<rings.length;i++){
     const [[y,w,d,z=0,x=0],sin,cos]=rings[i]
     const [X,Y,Z]=place(p,x+sin*w,y,z+cos*d,wear)
     position.setXYZ(i,p.axis(Y)+X,p.rise(Y),p.leanZ(Y)+Z)
   }
   position.needsUpdate=true
   geometry.computeVertexNormals()
   geometry.computeBoundingSphere()
 }
}

export function mannequin(body){
 const ceramic=new T.MeshStandardMaterial({color:0xc4b8a6,roughness:.364,metalness:.04})
 const accent=new T.MeshStandardMaterial({color:0xbd9768,roughness:.27,metalness:.73})
 const head=new T.Group(),torso=new T.Group(),legs=new T.Group(),feet=new T.Group()
 const limbs=new T.Group(),hands=new T.Group(),neck=new T.Group(),pelvis=new T.Group()
 body.add(head,torso,limbs,hands,legs,feet,neck,pelvis)
 const forms=[]
 const add=(...args)=>forms.push(sculpt(...args))
 const headTurn=a=>.162*a.lean-.11*a.step+.106*a.shift+.032*a.breath
 function rotateHead(a,x,y,z){
   const angle=headTurn(a),co=Math.cos(angle),si=Math.sin(angle)
   return [x*co+z*si,y-.042*a.lean*x+.025*a.breath*z,z*co-x*si]
 }
 add(head,ceramic,[
  [1.968,.012,.024,.197],[1.989,.104,.107,.16],[2.051,.185,.204,.079],
  [2.157,.246,.294,.011],[2.275,.289,.324,.012],[2.414,.303,.35,-.008],
  [2.548,.296,.341,-.022],[2.666,.25,.286,-.028],[2.758,.169,.182,-.027],[2.802,.005,.006,-.025]
 ],(a,x,y,z,wear)=>{
    const hat=wear.Hat!=null?smooth((y-2.32)/.224):0
    const w=(1-.17*hat)*(.937+.063*a.b-.034*a.f)
    const jaw=1+(.068-.185*a.f)*bell(y-2.142,.107)
    const front=smooth(z/.25),ax=Math.abs(x)
    const cheek=.017*bell(ax-.129,.064)*bell(y-2.278,.077)
    const bridge=(.027*bell(y-2.303,.095)+.032*bell(y-2.242,.053))*bell(x,.051)
    const chin=(.028*bell(y-2.05,.075)+.01*bell(y-2.149,.028))*bell(x,.129)
    const brow=.013*bell(y-2.414,.039)*bell(ax-.106,.084)
    const temple=.011*bell(ax-.118,.068)*bell(y-2.35,.044)
    return rotateHead(a,w*x*jaw,y-.096*hat,w*z+front*(chin+bridge+cheek+brow-temple))
 },56)
 for(const d of [-1,1]){
    add(head,ceramic,[[2.182,.008,.01,-.027],[2.212,.027,.041,-.025],
      [2.274,.041,.049,-.028],[2.341,.031,.041,-.047],[2.365,.008,.013,-.048]],
      (a,x,y,z)=>rotateHead(a,d*(.271+x)*(.946+.054*a.b-.034*a.f),y,z),16,d<0)
 }
 const upper=(a,x,y,z)=>[x*(.817+.22*a.b-.137*a.f),y,z*(.817+.22*a.b-.116*a.f)]
 add(neck,ceramic,[[1.42,.278,.194,-.05],[1.612,.276,.188,-.032],[1.747,.181,.162,-.038],
    [1.879,.155,.155,-.043],[1.979,.16,.162,-.035],[2.151,.192,.181,-.034]],upper)
 add(neck,accent,[[1.814,.159,.159,-.04],[1.818,.166,.166,-.04],
    [1.838,.164,.164,-.041],[1.846,.156,.156,-.041]],upper)
 const bib=new T.Group()
 body.add(bib)
 add(bib,ceramic,[[1.088,.329,.173],[1.272,.47,.235],[1.454,.585,.218],
    [1.531,.597,.181,-.021],[1.641,.398,.171,-.029],[1.741,.157,.126,-.039]],
    (a,x,y,z)=>[x*a.breadth,y,z*(.83+.17*a.b)])
 const trunk=(a,x,y,z,wear)=>{
    const front=smooth(z/.14),ax=Math.abs(x)
    const chest=bell(y-1.111,.261)
    const breathe=(.013*a.breath+.031)*chest
    const clavicle=.019*bell(y-1.563+.174*ax,.031)*bell(ax-.279,.218)
    const sternum=.015*bell(y-1.191,.376)*bell(x,.057)
    const bust=a.f*.063*bell(ax-.185,.174)*bell(y-1.114,.19)
    const scapula=.042*bell(y-1.28,.28)*bell(ax-.265,.129)
    const spine=.018*bell(x,.049)*bell(y-.893,.726)
    const lower=wear.Bottom!=null?.72+.28*smooth((y-.21)/.27):1
    const shoulder=1+.026*bell(y-1.49,.24)*(1-a.f)
    const depth=z*(.63+.37*a.across(y))+
       front*(bust+breathe+clavicle-sternum)-(1-front)*(scapula-spine)
    return [x*a.across(y)*shoulder*lower,
       y+.041*(a.lean+a.shift*.33)*x*bell(y-1.51,.493),
       depth*lower+.034*a.step*x*bell(y-1.28,.612)]
 }
 add(torso,ceramic,[
   [-.434,.254,.125],[-.318,.432,.208],[-.171,.495,.25],[.061,.499,.244],
   [.301,.448,.238],[.483,.429,.243],[.594,.435,.254],[.801,.487,.265],
   [1.028,.533,.291],[1.258,.56,.287],[1.396,.611,.239,-.01],
   [1.485,.646,.204,-.015],[1.554,.568,.184,-.019],
   [1.635,.405,.177,-.043],[1.702,.237,.158,-.045],[1.74,.133,.104,-.04]
 ],trunk,52)
 // This narrow section is revealed when a shorter jacket ends above the
 // waistband. Keep the rest of the body inside the opaque cloth.
 const midriff=new T.Group()
 body.add(midriff)
 add(midriff,ceramic,[[.042,.422,.217],[.207,.425,.212],[.352,.407,.198],[.556,.42,.216],[.751,.41,.21],[.886,.338,.149]],
   (a,x,y,z)=>[x*Math.min(1.04,a.across(y)),y,z*.85],36)
 add(pelvis,ceramic,[[-.532,.118,.163,-.012],[-.453,.376,.227,-.037],[-.351,.47,.267,-.044],
   [-.226,.507,.279,-.025],[.029,.489,.239],[.259,.432,.216],[.491,.402,.188]],trunk,40)
 for(const side of [-1,1]){
   const arm=(a,x,y,z,wear)=>{
     const sleeve=wear.Top===14
     const socket=wear.Top===16?.071:sleeve?.084:.055
     const top=smooth((y-1.088)/.443)
     const exposed=a.cuffEdge==null?1:smooth((a.cuffEdge-a.rise(y)+.167)/.105)
     const scale=a.b*(1.054-.15*a.f)*exposed
     const X=a.arm(side,y)+side*(x*scale-socket*top)
     return [X,y+(sleeve?.026:0)*top,a.reach(side,y)+z*scale-(sleeve?.009:.043)*top]
   }
   add(limbs,ceramic,[
    [-.231,.071,.084],[-.123,.084,.096],[.012,.088,.11],[.156,.107,.119],
    [.331,.136,.145],[.47,.136,.144],[.578,.12,.124],[.653,.118,.123,-.012],
    [.817,.143,.144],[1.046,.148,.171,.013],[1.209,.15,.163],
    [1.336,.18,.181],[1.43,.177,.179],[1.521,.139,.131],[1.565,.086,.071],[1.578,.019,.016]
   ],arm,32,side<0)
   const hand=(a,x,y,z,wear)=>{
     const size=1.014-.072*a.f
     const turn=.24*side+.21*a.step
     const curl=smooth((-y-.23)/.28)
     const px=(x*Math.cos(turn)-z*Math.sin(turn)*.47)*size-.016*curl
     const pz=(z*Math.cos(turn)+x*Math.sin(turn))*size
     const taper=(wear.Top==null||sleeveless(wear.Top))?1-.58*smooth((y+.137)/.104):1
     return arm(a,px*taper,y,pz*taper,wear)
   }
   add(hands,ceramic,[[-.496,.036,.068,.021],[-.436,.06,.105,.018],[-.319,.075,.117],[ -.199,.075,.086],[-.054,.084,.09],[.023,.087,.094],[.174,.089,.094],[.246,.094,.099],[.34,.115,.128],[.404,.093,.108]],hand,24,side<0)
   for(let i=0;i<4;i++){
     const z=(i-1.42)*.049+.018
     const y=-.639+[.064,.016,0,.019][i]
     add(hands,ceramic,[[y,.004,.005,z+.024,-.053],[y+.025,.021,.019,z+.013,-.047],[y+.081,.024,.022,z,-.02],[-.441,.026,.026,z,.001],[-.39,.021,.021,z]],hand,12,side<0)
   }
   add(hands,ceramic,[[-.46,.011,.013,.144,-.051],[-.416,.031,.031,.146,-.044],[-.346,.043,.047,.118,-.023],[-.25,.026,.04,.074]],hand,16,side<0)
   const leg=(a,x,y,z,wear)=>{
     // Keep the ankle visible below a shorter trouser or skirt. The mesh
     // tapers under the actual hem, which stays fixed to the chosen cut.
     const hem=wear.Bottom!=null?a.trouserEdge:[10,20,22,16,14].includes(wear.Top)?a.topEdge:null
     const offset=hem==null?1:smooth((hem-a.rise(y)+.11)/.092)
     const upperLeg=smooth((y+1.88)/1.453)
     const scale=mix(.83+.17*a.b-.05*a.f,a.seat,upperLeg)*offset
     const knee=bell(y+1.592,.102)*smooth(z/.13)
     z+=.034*knee-.031*bell(y+2.126,.273)
     x+=side*(.021*bell(y+2.054,.31)-.023*bell(y+1.56,.217))
     if(y< -2.746){
       const foot=a.footScale*smooth((-y-2.746)/.23)
       x+=.098*side*z*foot
       z*=1+(a.footScale-1)*smooth((-y-2.746)/.239)
     }
     return [a.stance(side,y)+x*scale,y+a.lift(side,y),z*scale+a.stride(side,y)]
   }
   add(legs,ceramic,[
    [-2.914,.111,.123],[-2.732,.106,.113],[-2.469,.111,.113],[-2.174,.158,.175,-.032],
    [-1.968,.169,.171,-.024],[-1.684,.147,.158,.037],[-1.558,.163,.17,.042],
    [-1.299,.187,.2,.013],[-1.015,.223,.244,.018],[-.764,.242,.254],[-.508,.255,.268],[-.304,.249,.237],[-.107,.188,.157]
   ],leg)
   add(feet,ceramic,[
    [-3.065,.119,.255,.14],[-3.029,.157,.371,.196],[-2.963,.155,.368,.193],
    [-2.897,.142,.26,.099],[-2.77,.108,.123,.002],[-2.544,.106,.105]
   ],leg)
 }
 return {fit(a,wear,finish){
   ceramic.color.set(({Porcelain:0xc6bba9,Graphite:0x383736,Bronze:0x977356})[finish])
   ceramic.metalness=finish==='Bronze'?.59:.047
   torso.visible=wear.Top==null
   midriff.visible=wear.Top!=null&&![10,20,14,16,22].includes(wear.Top)
   bib.visible=sleeveless(wear.Top)
   limbs.visible=wear.Top==null||sleeveless(wear.Top)||a.cuffEdge!=null
   pelvis.visible=wear.Bottom==null&&!sleeveless(wear.Top)&&wear.Top!==22
   legs.visible=wear.Bottom==null||a.trouserEdge> -2.87
   feet.visible=wear.Shoes==null&&wear.Socks==null
   for(const fit of forms)fit(a,wear)
 }}
}
