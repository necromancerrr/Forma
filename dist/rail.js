import {hat} from './hats.js'
import {sizeBand} from './watches.js?v=7'
import {drape} from './drape.js?v=7'
import {lightStudio} from './studio.js'
import * as T from './vendor/three.module.min.js'
import {displayRoom,positionDisplay} from './displays.js?v=7'
import {makeFigure} from './figure.js?v=7'
import {items,wardrobeItems,img,groups,zipper} from './collection.js?v=7'
import {shapes} from './shapes.js'

const TAU=Math.PI*2, N=12, STEP=TAU/N, R=4.53, Z=3.56
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const bell=(x,w)=>Math.exp(-(x*x)/(w*w))
const wrap=(v,N)=>(v%N+N)%N
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
const loader=new T.TextureLoader()
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const mesh=(geo,mat,parent,x=0,y=0,z=0)=>{
 const obj=new T.Mesh(geo,mat)
 obj.position.set(x,y,z);parent.add(obj);return obj
}
const heights=[2.9,2.85,2.88,3,2.87,3.12,2.77,2.8,3.08,2.78,3.13,2.83,
 3.0,2.95,3.26,2.82,3.25,3.08,2.94,2.85,3.24,3.0,3.25,2.91,
 2.42,2.42,2.42,2.42,2.54,2.37,2.35,2.41,1.94,1.9,1.59,1.55,3.17,3.19,3.18,3.16,2,2,2,2.2,2,2,3,3,3,3,3,3]
const isSock=id=>id>=24&&id<=27
const spreadWidth=id=>id>=46?1.57:id>=40?3.88:heights[id]*shapes['f'+id].w/shapes['f'+id].h+(isSock(id)?1.05:0)
const bounce=t=>1+2.2*(t-1)**3+1.2*(t-1)**2
const phase=(value,lo,hi)=>clamp((value-lo)/(hi-lo))

// Both panels use one triangulation fitted to a smooth photographic outline.
// Distances are in units of the original height, independent of the material.
function decode(encoded){
 const raw=atob(encoded),out=new Uint16Array(raw.length/2)
 for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8)
 return out
}
function form(id,front){
 const shape=shapes['f'+id],h=heights[id],w=h*shape.w/shape.h
 const points=decode(shape.vertices),triangles=decode(shape.triangles)
 const count=points.length/7
 const p=new Float32Array(count*3),uv=new Float32Array(count*2),drop=new Float32Array(count)
 const sign=front?1:-1,edge=new Float32Array(count*3)
 const thickness=[.34,.296,.25,.171,.258,.228,.249,.35,.3,.265,.208,.334,
 .267,.218,.161,.215,.16,.19,.185,.20,.19,.23,.18,.29,
 .32,.32,.32,.32,.43,.45,.45,.48,.64,.73,.61,.61,.193,.214,.185,.201][id]

 const radius=id>=36?.248:id>=32?.67:isSock(id)?.35:id>=28?.38:.299
 for(let j=0;j<count;j++){
   const k=j*7,u=points[k]/65535,v=points[k+1]/65535
   drop[j]=v
   const x=(u-.5)*w,ax=Math.abs(2*u-1)
   const dist=clamp(points[k+2]/65535*h/radius)
   const round=Math.sqrt(1-(1-dist)**2)
   // Both registered photos share a narrow band, measured in physical
   // distance from the perimeter. A photo from only one side smears here.
   edge[3*j]=points[k+(front?5:3)]/65535
   edge[3*j+1]=1-points[k+(front?6:4)]/65535
   edge[3*j+2]=dist
   const arm=.57+.29*v
   const fold=id>=24&&id<36?0:.011*Math.sin(x*13+v*6)+.006*Math.cos(x*28-v*7)
   const volume=id>=24?1:.69+.31*bell(ax,.51)+.144*bell(ax-arm,.14)-.232*bell(ax-arm+.19,.076)
   const neck=bell(ax-.225,.103)*bell(v-.125,.093)
   const lapel=bell(ax-.57*Math.abs(.41-v),.068)*bell(v-.261,.172)
   const pocket=bell(ax-(.381+.19*(v-.663)),.056)*bell(v-.652,.109)
   const detail=front&&[0,2,4,5,6,7,8,10,12,13,17,19,20,21].includes(id)?
      .059*neck+.035*lapel+.028*pocket:0
   const depth=id>=28&&id<32?.32+.68*ease(phase(v,.23,.53)):1
   const skew=id<24?.037*Math.sin(u*8+1)*v*v-.04*ax*ax+.054*v*bell(ax-arm,.21):0
   p[j*3]=x;p[j*3+1]=-v*h;p[j*3+2]=skew+sign*round*(thickness*depth*volume+fold+detail)
   uv[j*2]=points[k+(front?3:5)]/65535
   uv[j*2+1]=1-points[k+(front?4:6)]/65535
 }
 if(!front){
   for(let i=0;i<triangles.length;i+=3){
     const a=triangles[i];triangles[i]=triangles[i+2];triangles[i+2]=a
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setAttribute('selvedge',new T.BufferAttribute(edge,3))
 g.setAttribute('drop',new T.BufferAttribute(drop,1))
 g.setIndex(new T.BufferAttribute(triangles,1))
 g.computeVertexNormals()
 return g
}

// One normal on both sides of a sewn edge. The position is duplicated
// because each panel has its own UV island. Keep the zipper edges separate.
function smoothJoin(front,back){
 const a=front.attributes.normal,b=back.attributes.normal
 const edge=front.attributes.selvedge
 for(let j=0;j<a.count;j++){
   if(edge.getZ(j)>0)continue
   const x=a.getX(j)+b.getX(j),y=a.getY(j)+b.getY(j),z=a.getZ(j)+b.getZ(j)
   const n=Math.hypot(x,y,z)
   if(n<.01)continue
   for(const normal of [a,b])normal.setXYZ(j,x/n,y/n,z/n)
 }
 a.needsUpdate=b.needsUpdate=true
}
const vert=`
attribute vec3 selvedge;
varying vec3 otherUV;
varying vec3 fibrePoint;
varying vec3 n;
varying vec3 v;
varying vec2 st;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 n=normalize(normalMatrix*normal);
 v=-p.xyz;st=uv;otherUV=selvedge;fibrePoint=position;
 gl_Position=projectionMatrix*p;
}`
function fabric(id,front,render){
 const map=loader.load(img(id,front?'f':'b'),render)
 map.anisotropy=8
 return new T.ShaderMaterial({
   uniforms:{opposite:{value:null},nap:{value:[1,8,9,13,15,17,23,24,25,26,27,32,34].includes(id)?1:0},pull:{value:new T.Vector3()},pin:{value:new T.Vector3()},chain:{value:drape(id).chain},sway:{value:0},fold:{value:0},tex:{value:map},brightness:{value:1},gloss:{value:[0,4,7,12,16,21,28,29,30,31,39].includes(id)?.21:.04}},
   vertexShader:'uniform vec3 pull; uniform vec3 pin; attribute float drop; uniform vec2 chain[8]; uniform float sway; uniform float fold;\n'+vert.replace('vec4 p=modelViewMatrix*vec4(position,1.);',
     `vec3 cloth=position;
       vec3 offset=position-pin;
       float influence=exp(-dot(offset,offset)*2.28)*smoothstep(.012,.21,drop);
       cloth+=pull*influence;
       float freeEdge=drop*drop;
       float sampleAt=clamp(drop*7.,0.,6.999);
       int bone=int(sampleAt);
       vec2 flex=mix(chain[bone],chain[bone+1],fract(sampleAt));
       cloth.x+=flex.x;
       cloth.y+=abs(flex.x)*.21+freeEdge*flex.y*position.x*.22;
       cloth.z+=flex.y*position.x+flex.x*.36*sin(position.x*6.35+drop*5.);
       cloth.x+=sway*freeEdge*(1.+abs(position.x)*.33);
       cloth.z+=sway*freeEdge*sin(position.x*4.+drop*2.);
       float theta=fold*2.95;
       float panel=max(0.,abs(cloth.x)-.38);
       cloth.x+=sign(cloth.x)*panel*(cos(theta)-1.);
       cloth.z+=panel*sin(theta);
       float hem=max(0.,-cloth.y-1.55);
       cloth.y+=hem*(1.-cos(theta));
       cloth.z-=hem*sin(theta);
       vec4 p=modelViewMatrix*vec4(cloth,1.);`),fragmentShader:`
   varying vec3 n; varying vec3 v; varying vec2 st;
   uniform float nap;
   uniform sampler2D opposite;
   varying vec3 otherUV;
   varying vec3 fibrePoint;
   float grain(vec3 p){
     p=fract(p*vec3(.1031,.1030,.0973));
     p+=dot(p,p.yxz+33.33);
     return fract((p.x+p.y)*p.z);
   }
   uniform sampler2D tex; uniform float brightness; uniform float gloss;
   void main(){
    vec4 c=texture2D(tex,st);
    if(c.a<.88){
      vec2 offset=vec2(sign(.5-st.x)*.014,0.);
      c=texture2D(tex,st+offset);
      if(c.a<.6)c=texture2D(tex,st+offset*2.5);
      if(c.a<.5)c=texture2D(tex,st+offset*4.);
    }
    if(c.a<.35) c=texture2D(tex,mix(st,vec2(.5),.055));
    // Mix low frequencies from both photos around the roll of a
    // sleeve. Use geometric coordinates for fibre detail across the turn.
    float edge=1.-smoothstep(.0,.47,otherUV.z);
    if(edge>.001){
      // Both sides evaluate the same sample pair, including outside
      // the alpha mask. Divide by coverage to avoid a dark outline.
      vec4 own=textureLod(tex,st,1.15+2.1*edge);
      vec4 rear=textureLod(opposite,otherUV.xy,1.15+2.1*edge);
      vec3 tone=(own.rgb+rear.rgb)/max(.12,own.a+rear.a);
      tone=mix(c.rgb,tone,smoothstep(.1,.5,own.a+rear.a));
      float weave=grain(floor(fibrePoint*251.))-.5;
      vec3 thread=tone*(1.+(.089+.12*nap)*weave);
      c.rgb=mix(c.rgb,thread,edge);
    }
    vec3 normal=normalize(n);
    vec3 facet=normalize(cross(dFdx(v),dFdy(v)));
    normal=normalize(mix(normal,facet,.045*(1.-edge)));
    float d=clamp(dot(normal,normalize(v)),0.,1.);
    float light=dot(normal,normalize(vec3(-.65,.5,.9)));
    float fres=pow(1.-d,3.);
    float spec=pow(max(0.,dot(reflect(-normalize(v),normal),normalize(vec3(-.85,.55,.5)))),13.);
    float sheen=smoothstep(.80,1.,dot(normal,normalize(vec3(-.52,.32,.82))));
    float freq=215.;
    float attenuation=1.-smoothstep(.20,.62,fwidth(st.x)*freq);
    float strand=sin(st.x*freq*6.283+1.28*sin(st.y*615.));
    float fiber=nap*(1.-edge)*(.049*fres+attenuation*(.039*strand+.018*strand*strand));
    gl_FragColor=vec4((c.rgb*(1.+fiber)*(.82+.16*light+.075*d)+gloss*(.41*spec+.43*fres+.20*sheen))*brightness,1.);
   }`
 })
}
// Brushed metal shares the product lighting and filtered studio reflections.
function steel(tint=[.985,.994,1]){
 const warm=tint[0]>1
 return new T.MeshStandardMaterial({color:warm?0xe2b579:tint[0]<.9?0x96abb8:0xc1c5ca,
    roughness:warm?.249:.238,metalness:.83})
}
function tube(parent,mat,points,r,steps=28){
 const path=new T.CatmullRomCurve3(points.map(a=>vec(...a)))
 return mesh(new T.TubeGeometry(path,steps,r,12,false),mat,parent)
}
function hanger(group,metal,black,id){
 const hook=new T.Group();group.add(hook)
 const path=[[0,-.405,0],[0,-.215,0],[.016,-.155,0],[.082,-.095,0],[.11,-.027,0],[.097,.05,0],[.053,.092,0],[0,.102,0],[-.061,.085,0],[-.097,.045,0],[-.107,-.016,0],[-.095,-.055,0]]
 tube(hook,metal,path,.022)
 mesh(new T.SphereGeometry(.022,12,8),metal,hook,...path.at(-1))
 mesh(new T.CylinderGeometry(.039,.039,.084,16),metal,hook,0,-.355)
 const shoulder=new T.Shape(),s=shoulder
 s.moveTo(-1,-.81);s.bezierCurveTo(-.88,-.69,-.49,-.57,-.26,-.46);s.quadraticCurveTo(-.14,-.358,0,-.368)
 s.quadraticCurveTo(.14,-.358,.26,-.46);s.bezierCurveTo(.49,-.57,.88,-.69,1,-.81)
 s.lineTo(1,-.905);s.quadraticCurveTo(.14,-.63,0,-.65);s.quadraticCurveTo(-.14,-.63,-1,-.905);s.closePath()
 const plank=mesh(new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.016,bevelThickness:.02,bevelSegments:3}),black,group,0,0,-.105)
 const narrow=[14,16,20,22].includes(id)
 plank.scale.x=Math.min(.625,spreadWidth(id)*(narrow?.152:.223))
 plank.scale.y=narrow?.925:1.1
 plank.position.z=-.06
 plank.geometry.translate(0,.049,0)
 return hook
}
function shadeTex(){
 const c=document.createElement('canvas');c.width=256;c.height=256
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128)
 for(const t of [0,.16,.3,.45,.6,.75,.91,1]) grad.addColorStop(t,'rgba(33,28,22,'+(Math.max(0,Math.exp(-5*t*t)-.007))+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
 return new T.CanvasTexture(c)
}
// Each room owns its ceiling and moving track. Keep only the current and
// outgoing displays attached to the scene during the lift transition.
function ceiling(parent,room,metal,wire){
 const ring=(radius,z,r,y)=>{
   const rail=mesh(new T.TorusGeometry(radius,r,24,208),metal,parent,0,y)
   rail.rotation.x=Math.PI/2;rail.scale.y=z/radius
   return rail
 }
 if(room===2){
   // A mobile with spokes, rotating inside a suspended hub.
   mesh(new T.CylinderGeometry(.066,.066,7,24),metal,parent,0,3.9)
   mesh(new T.CylinderGeometry(.32,.32,.13,48),metal,parent,0,.408)
   mesh(new T.CylinderGeometry(.25,.25,.11,48),metal,parent,0,.316)
   ring(1.2,.94,.033,.33)
   for(let j=0;j<N;j++){
    const a=j*STEP,x=Math.sin(a),z=Math.cos(a)
    tube(parent,metal,[[0,.35,0],[x*1.2,.33,z*.94],[x*3,.27,z*2.37],[x*R,.07,z*Z]],.025,12)
    mesh(new T.SphereGeometry(.065,14,8),metal,parent,x*R,.07,z*Z)
   }
   return
 }
 ring(R,Z,room?.049:.072,0)
 if(room===1){
   ring(R,Z,.02,.105)
   ring(R-.18,Z-.14,.025,.196)
   for(let j=0;j<12;j++){
    const a=j*STEP
    tube(parent,metal,[[R*Math.sin(a),0,Z*Math.cos(a)],[R*Math.sin(a),.105,Z*Math.cos(a)],[(R-.18)*Math.sin(a),.196,(Z-.14)*Math.cos(a)]],.016,8)
   }
 }
 for(const a of [.92,-.92,Math.PI+.92,Math.PI-.92]){
   const x=R*Math.sin(a),z=Z*Math.cos(a)
   mesh(new T.CylinderGeometry(.008,.008,10,10),wire,parent,x,5,z)
   mesh(new T.CylinderGeometry(.035,.035,.152,20),metal,parent,x,.137,z)
   mesh(new T.CylinderGeometry(.047,.047,.028,20),metal,parent,x,.087,z)
 }
}
function clip(mount,metal,id,drop){
 const sock=isSock(id),length=drop-.06
 mesh(new T.CylinderGeometry(.012,.012,length,10),metal,mount,0,.07-length/2)
 if(sock){
  const x=.32
  const bar=mesh(new T.CylinderGeometry(.022,.022,1.01,12),metal,mount,x,-drop+.13)
  bar.rotation.z=Math.PI/2
  for(const d of [-1,1])mesh(new T.BoxGeometry(.127,.275,.096),metal,mount,x+d*.49,-drop-.001)
 }else{
  mesh(new T.SphereGeometry(.06,18,10),metal,mount,0,-drop+.105)
  mesh(new T.CylinderGeometry(.028,.028,.18,12),metal,mount,0,-drop+.025)
 }
}

// The front panels separate along their seam. Lower vertices remain anchored
// until the slider reaches them. The lining is recessed behind the opening.
function fitting(id,cloth,layers,metal){
 const zip=zipper(id),bag=id>=28&&id<32
 if(!zip&&!bag)return
 const h=heights[id],w=spreadWidth(id)
 const front=layers[0].geometry,reverse=layers[1].geometry
 const closed=front.index,open=[]
 const pos=front.attributes.position,raw=pos.array.slice()
 const rear=reverse.attributes.position,original=rear.array.slice()
 const seam=x=>x<0
 let slider,inside,teeth
 const openingAt=[.59,.343,.328,.315][id-28]
 const neck={0:.252,4:.15,7:.18,12:.40,21:.405}[id]
 const bottom=id===12||id===21?.715:.89
 if(zip){
  for(let i=0;i<closed.count;i+=3){
   const a=closed.getX(i),b=closed.getX(i+1),c=closed.getX(i+2)
   if(seam(pos.getX(a))===seam(pos.getX(b))&&seam(pos.getX(b))===seam(pos.getX(c)))open.push(a,b,c)
  }
  // The facing retains the original collar and the inner label. Cut it from
  // the same pattern as the outer shell and keep it behind both lapels.
  const liner=front.clone(),seamIdx=[]
  for(let j=0;j<closed.count;j+=3){
    if(Math.abs(pos.getX(closed.getX(j)))<.243*w&&-pos.getY(closed.getX(j))/h<bottom+.018)
     seamIdx.push(closed.getX(j),closed.getX(j+1),closed.getX(j+2))
  }
  liner.setIndex(seamIdx)
  const silk=new T.MeshStandardMaterial({color:0x191719,side:T.DoubleSide,roughness:.71})
  const lining=liner.attributes.position
  for(let k=0;k<lining.count;k++){
    const x=lining.getX(k),y=lining.getY(k)
    lining.setZ(k,.026*Math.sin(x*33+y*1.3)+.008*Math.cos(y*24-x*4)+.043*bell(x,.23))
  }
  liner.computeVertexNormals()
  inside=mesh(liner,silk,cloth,0,.5*h-.008,-.045)
  const tag=mesh(new T.BoxGeometry(.22,.042,.01),new T.MeshStandardMaterial({color:0x9a8767}),inside,0,-h*.067,.092)
  mesh(new T.BoxGeometry(.138,.009,.007),silk,tag,0,0,.008)
  const alloy=new T.MeshStandardMaterial({color:0xb4a78e,roughness:.32,metalness:.79})
  slider=new T.Group();cloth.add(slider)
  mesh(new T.BoxGeometry(.045,.056,.023),alloy,slider)
  const ring=mesh(new T.TorusGeometry(.018,.005,6,14),metal,slider,0,-.029,.016)
  ring.scale.y=1.6
  mesh(new T.BoxGeometry(.022,.051,.009),alloy,slider,0,-.065,.019)
  teeth=new T.InstancedMesh(new T.BoxGeometry(.014,.008,.009),alloy,144)
  teeth.frustumCulled=false;cloth.add(teeth)
 }else{
  inside=new T.Group();cloth.add(inside)
  const suede=new T.MeshStandardMaterial({color:id===31?0x624733:0x2f2022,roughness:.94,side:T.DoubleSide})
  const seam=new T.MeshStandardMaterial({color:[0x5e232c,0x985431,0x272528,0xbca587][id-28],roughness:.55})
  const width=w*[.237,.385,.37,.348][id-28]
  const depth=id===28?.34:.46
  const lip=(angle,y=0)=>[width*Math.cos(angle),y+(id===28?.11:.035)*Math.cos(angle)**2,depth*Math.sin(angle)]
  const outline=Array.from({length:81},(_,k)=>lip(k*TAU/80))
  tube(inside,seam,outline,.022,90)
  const walls=mesh(new T.CylinderGeometry(1,.78,.42,64,1,true),suede,inside,0,-.2)
  walls.scale.set(width,1,depth)
  const floor=mesh(new T.CylinderGeometry(.81,.81,.015,56),suede,inside,0,-.395)
  floor.scale.set(width,1,depth)
  mesh(new T.BoxGeometry(width*1.81,.368,.043),suede,inside,0,-.203)
  mesh(new T.BoxGeometry(width*1.82,.016,.051),seam,inside,0,-.021)
  mesh(new T.BoxGeometry(width*1.41,.013,.019),metal,inside,0,-.009)
  mesh(new T.BoxGeometry(.114,.017,.047),metal,inside,width*.51,.005,.009)
  const card=mesh(new T.BoxGeometry(width*.69,.25,.03),seam,inside,-width*.16,-.193,-depth*.425)
  card.rotation.x=-.17
 }
 const parted=new T.Uint16BufferAttribute(open,1)
 const matrix=new T.Matrix4()
 let last=-1,previous=0
 return (value,drive=0)=>{
  if(Math.abs(last-value)<.0001&&(!bag||Math.abs(previous-drive)<.001))return
  const t=ease(value),opening=t>.0001
  inside.visible=opening
  if(zip){
   if(front.index!==(opening?parted:closed))front.setIndex(opening?parted:closed)
   slider.visible=teeth.visible=opening
  }else{
   inside.position.set(0,h*(.5-openingAt)-.133,.003)
   inside.scale.set(1,Math.max(.01,t),Math.max(.01,t))
  }
  for(let j=0;j<raw.length;j+=3){
   const x=raw[j],v=-raw[j+1]/h,u=Math.abs(x)/w
   if(zip){
    const edge=bell(u,.155),pull=edge*clamp(.17+t*.8-v)*t*ease(phase(v,.058,neck*.89))
    pos.array[j]=x+Math.sign(x||1)*w*.145*pull
    pos.array[j+2]=raw[j+2]+.32*pull
   }else{
    const lip=bell(v-openingAt,.166)*t*clamp(1-u**3*8)
    const swing=ease(phase(openingAt-v,.008,openingAt))
    const angle=clamp(drive*1.4,-.7,.7)
    const sway=h*swing*openingAt*Math.sin(angle)
    const drop=h*swing*openingAt*(1-Math.cos(angle))
    pos.array[j]=rear.array[j]=x+sway
    pos.array[j+2]=raw[j+2]+.41*lip+.35*t*swing
    pos.array[j+1]=raw[j+1]-.106*lip-drop
    rear.array[j+2]=original[j+2]-.42*lip-.26*t*swing
    rear.array[j+1]=original[j+1]+.025*lip-drop
   }
  }
  if(zip&&opening){
    const end=mix(neck,bottom,t)
    const railDepth={0:.34,4:.258,7:.35,12:.267,21:.23}[id]
    for(let i=0;i<72;i++){
      const v=mix(neck,bottom,i/71)
      const pull=clamp(.17+t*.8-v)*t
      const space=(.008+w*.145*pull)
      const z=railDepth+.32*pull+.012+.035*bell(v-.25,.15)
      for(const d of [-1,1]){
        matrix.makeRotationZ(d*t*.153).setPosition(d*space,(.5-v)*h,z)
        teeth.setMatrixAt(2*i+(d===1?1:0),matrix)
      }
    }
    teeth.instanceMatrix.needsUpdate=true
    slider.position.set(0,(.5-end)*h+.064,railDepth+.32*clamp(.17+t*.8-end)*t+.054)
  }
  pos.needsUpdate=true;front.computeVertexNormals()
  rear.needsUpdate=true;reverse.computeVertexNormals()
  smoothJoin(front,reverse)
  last=value;previous=drive
 }
}
function makeSpring(id){
 const light=[3,14,16,18,22,24,25,26,27,38].includes(id)
 const stiff=zipper(id)||id===39||id>=28&&id<36
 const k=light?36:stiff?91:58,damping=light?7.95:stiff?11.7:8.65
 let x=0,v=0
 return (dt,force)=>{
  if(reduce.matches)return 0
  // Semi-implicit Euler with a bounded timestep for background-tab recovery.
  v+=((force*(light?1.24:stiff?.53:.89)-x)*k-damping*v)*dt
  x+=dt*v
  if(Math.abs(x)+Math.abs(v)<.00045)x=v=0
  return x
 }
}

function railParts(room,wake){
 if(room>=3)return displayRoom(room)
 const root=new T.Group(),rig=new T.Group(),rack=[],pickables=[]
 const metal=steel([[.985,.994,1],[1.12,.831,.528],[.78,.89,1.07]][room])
 const wire=new T.MeshBasicMaterial({color:room===1?0xbd9b72:0xb2b2b0})
 const black=new T.MeshStandardMaterial({color:room===1?0x6b4631:0x211e1c,roughness:.48})
 const shade=shadeTex()
 root.add(rig);ceiling(rig,room,metal,wire)
 for(const {id,i,slot} of groups[room]){
   const group=new T.Group(),mount=new T.Group(),cloth=new T.Group()
   group.add(mount,cloth);root.add(group)
   const drop=room===2?(isSock(id)?.66:id<32?.71:.99):.505
   let hook
   if(room===2)clip(mount,metal,id,drop)
   else if(id>=36){
    hook=hanger(mount,metal,black,id)
    mount.children.at(-1).visible=false
    const width=spreadWidth(id)*.592
    mesh(new T.BoxGeometry(width,.041,.052),metal,mount,0,-.393)
    for(const sign of [-1,1])mesh(new T.BoxGeometry(.092,.256,.085),metal,mount,sign*width*.377,-.489,.079)
   }else hook=hanger(mount,metal,black,id)
   const layers=[],parts=[]
   const isHat=id>=32&&id<=35
   if(isHat){
     const piece=hat(id,spreadWidth(id),heights[id])
     cloth.add(piece);parts.push(piece)
     piece.traverse(o=>{if(o.isMesh){o.userData.index=i;pickables.push(o)}})
   }else{
   const skins=[true,false].map(front=>[form(id,front),fabric(id,front,wake)])
   smoothJoin(skins[0][0],skins[1][0])
   for(const [j,[,mat]] of skins.entries())mat.uniforms.opposite.value=skins[1-j][1].uniforms.tex.value
   for(let n=0;n<(isSock(id)?2:1);n++){
     const piece=new T.Group()
     cloth.add(piece);parts.push(piece)
     for(const [geo,mat] of skins){
      const l=mesh(geo,mat,piece,0,heights[id]*.5)
      l.userData.index=i;layers.push(l);pickables.push(l)
     }
   }
   }
   if(isHat){
    const plate=mesh(new T.CylinderGeometry(1.51,1.51,.045,56),new T.MeshStandardMaterial({color:0x88b5c9,transparent:true,opacity:.24,depthWrite:false,roughness:.1}),mount,0,-drop-heights[id]*1.09-.11)
    const edge=mesh(new T.TorusGeometry(1.501,.012,6,56),metal,mount,0,plate.position.y)
    edge.rotation.x=Math.PI/2
   }
   const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),root)
   shadow.rotation.x=-Math.PI/2
   const motion=drape(id)
   for(const l of layers)l.material.uniforms.chain.value=motion.chain
   rack.push({motion,spring:makeSpring(id),fit:fitting(id,cloth,layers,metal),group,hook,mount,cloth,layers,parts,shadow,id,i,slot,drop,over:0})
 }
 return {room,root,rig,rack,pickables}
}

// Motion is applied to the three-dimensional pivots of the item, including
// the independent ankles of a pair. The user's inspection angle is preserved.
function showcase(o,t){
 const {cloth,parts,id}=o
 const s=Math.sin(Math.PI*t),loop=TAU*t,pulse=s*s
 if(isSock(id)){
   const lift=.27*pulse
   cloth.position.y+=lift
   for(const [j,part] of parts.entries()){
    const d=j?1:-1
    part.position.x+=d*(.18*pulse+.075*s*Math.sin(2*loop))
    part.position.y+=.21*d*s*Math.sin(loop*2)
    part.position.z+=d*.35*pulse
    part.rotation.z+=s*(.22*Math.cos(loop*2)+d*.23*Math.sin(loop*3))
    part.rotation.y+=d*TAU*ease(phase(t,.27,.83))
    part.rotation.x+=d*.18*s*Math.sin(loop*2)
   }
 }else if(id>=36){
   cloth.rotation.y+=TAU*ease(t)
   cloth.rotation.z+=.14*s*Math.sin(3*loop)
   cloth.position.y+=.16*pulse
 }else if(id>=32){
   cloth.position.y+=.45*pulse
   cloth.rotation.z+=.24*s*Math.sin(loop)
   cloth.rotation.y+=TAU*ease(t)
   cloth.rotation.x+=TAU*ease(phase(t,.13,.89))
 }else if(id>=28){
   const swing=.39*s*Math.sin(loop*2)
   cloth.position.x+=Math.sin(swing)*.76
   cloth.position.y+=.19*pulse
   cloth.rotation.z+=swing
   cloth.rotation.y+=TAU*ease(t)
 }else{
   cloth.rotation.y+=TAU*ease(t)
   cloth.rotation.x+=.16*s*Math.cos(loop)
   cloth.rotation.z+=.08*s*Math.sin(2*loop)
   cloth.position.y+=.09*pulse
 }
}
export function createRail(canvas,onChange,onOpen,onVertical,onFeature,onZoom){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.1,60)
 lightStudio(scene,renderer)
 let frame,ready=false,sleeping=false
 function wake(){if(!frame&&!sleeping)frame=requestAnimationFrame(draw)}
 const displays=[]
 let autoScale=1,average=17,samples=0
 const straps=new Map()
 function adapt(delta){
   if((window.devicePixelRatio||1)<=1||delta<4||delta>125||!renderer.isWebGLRenderer)return
   average+=.09*(delta-average)
   if(++samples<50)return
   const next=clamp(autoScale+(average>23?-.13:average<17.8?.055:0),.56,1)
   if(next!==autoScale){autoScale=next;size()}
   samples=0
 }
 let figure,styling=false,feature=false,opened=0,intro=1,clockTimer
 const touches=new Map()
 let tug=null
 let fitSelect,air=0,wasTurn=0,spinTime=0,spinStart=0,fitView
 let pinch=null,parcel=null,aimX=0,aimY=0,lensX=0,lensY=0
 function aim(x,y){
   const w=compact?width:width-(height<=540?Math.min(365,width*.48):clamp(width*.39,365,535))
   const h=compact?height*.54:height
   aimX=clamp((x/w-.5)*1.8,-.65,.65)
   aimY=clamp((y/h-.5)*1.8,-.72,.72)
 }
 function magnify(value){
   targetZoom=clamp(value,1,2.65)
   if(targetZoom===1)aimX=aimY=0
   onZoom?.(targetZoom)
   wake()
 }
 const source=i=>{
       const p=items[i],o=obtain(p.room).rack[p.slot]
       o.fit?.(0)
       o.motion?.advance(.01,0,0,true)
       for(const layer of o.layers||[]){
        layer.material.uniforms.brightness.value=1
        layer.material.uniforms.sway.value=0
        layer.material.uniforms.fold.value=0
        layer.material.uniforms.pull.value.setScalar(0)
       }
       return o
     }
 let other,paired=false
 function compare(ref){
   if(other?.root.parent)scene.remove(other.root)
   paired=!!ref
   if(ref){
     other??=makeFigure(source,heights,spreadWidth,wake)
     other.adjust({...ref.fit,idle:false},true);other.dress(ref.ids,true)
     scene.add(other.root)
   }
   wake()
 }
 function look(ids){
   endPull()
   styling=Boolean(ids)
   if(styling){
     figure??=makeFigure(source,heights,spreadWidth,wake)
     if(!figure.root.parent){
       retire();scene.add(figure.root)
       turn=angle=fitView?.turn??-.115;tilt=targetTilt=fitView?.tilt??0
       zoom=targetZoom=fitView?.zoom??1
       onZoom?.(targetZoom)
     }
     figure.dress(ids,reduce.matches)
   }else if(figure?.root.parent){
     fitView={turn,tilt:targetTilt,zoom:targetZoom}
     spinTime=0
     compare(null)
     scene.remove(figure.root)
     turn=angle=tilt=targetTilt=0;zoom=targetZoom=1
   }
   active.root.visible=!styling
   hover=-1;wake()
 }
 function slotAt(index){
   return active.rack[wrap(index,active.rack.length)].i
 }
 function obtain(n){
   if(!displays[n])displays[n]=railParts(n,wake)
   return displays[n]
 }
 let active=obtain(0),leaving=null,stage=1,motionTime=1,kick=1
 scene.add(active.root)
 const cast=new T.Raycaster()
 let width,height,compact,detail=false,selected=0,focus=0,turn=0,angle=0,tilt=0,targetTilt=0
 let current=reduce.matches?0:-1.2,goal=0,velocity=0,last=0,hover=-1,pan=0,mouse=0
 let drag=null,zoom=1,targetZoom=1,animating=false
 function size(){
   if(!canvas.clientWidth||!canvas.clientHeight)return
   width=canvas.clientWidth;height=canvas.clientHeight;compact=width<760&&height>540
   const pixelRatio=Math.min(window.devicePixelRatio||1,2.15,3240/Math.max(width,height))
   renderer.setPixelRatio(Math.max(1,autoScale*pixelRatio))
   renderer.setSize(width,height,false)
   camera.aspect=width/height;wake()
 }
 function step(i,now=false) {
   const item=items[i]
   if(!item)return
   if(item.room!==active.room){switchRoom(item.room,i,now);return}
   const N=active.rack.length
   goal+=wrap(item.slot-goal+N/2,N)-N/2
   if(now || reduce.matches)current=goal
   if(selected!==i){selected=i;onChange(i);kick=reduce.matches?1:0}
   wake()
 }
 function retire(){
   if(leaving){scene.remove(leaving.root);leaving=null}
 }
 function switchRoom(n,i=groups[n][0].i,instant=false){
   canvas.classList.remove("moving")
   retire()
   if(n!==active.room){
     leaving=active;active=obtain(n);scene.add(active.root)
     if(instant||reduce.matches)retire()
   }
   stage=instant||reduce.matches?1:0
   goal=current=items[i].slot
   kick=1;velocity=0;hover=-1;drag=null;selected=i
   onChange(i);wake()
 }
 function inspect(open,i=selected){
   endPull()
   air=0
   if(styling&&!open){detail=false;focus=0;return}
   if(!open&&detail){turn=0;angle=angle-Math.round(angle/TAU)*TAU;targetTilt=0;targetZoom=1}
   if(open){
    if(!detail||selected!==i){turn=0;angle=reduce.matches?0:-.33;tilt=targetTilt=0;zoom=targetZoom=1}
    step(i,true);retire();stage=1;kick=1
   }
   feature=false;opened=0;aimX=aimY=lensX=lensY=0
   touches.clear();pinch=null;motionTime=1;detail=open;hover=-1;drag=null;mouse=0;canvas.style.cursor='grab';canvas.classList.remove('moving');wake()
 }
 function motion(start){
   if(reduce.matches){if(start)turn+=Math.PI}
   else motionTime=start?0:1
   wake()
 }
 function replay(){
   if(reduce.matches||detail)return
   stage=.26;kick=0;wake()
 }
 function draw(time){
   frame=null
   if(sleeping)return
   if(document.hidden===true&&renderer.isWebGLRenderer)return
   adapt(time-last)
   // The physics timestep is bounded independently of the UI clock.
   // A slow GPU should never stretch a 1.3 s scene change over 30 s.
   const elapsed=clamp((time-last)/1000,.002,.27);last=time
   const dt=Math.min(.038,elapsed)
   const glide=k=>reduce.matches?1:1-Math.exp(-elapsed*k)
   const pulling=settlePull(dt)
   const old=current
   if(!drag||detail)current=mix(current,goal,glide(8.9))
   if(!drag&&Math.abs(current-goal)<.0002)current=goal
   velocity=mix(velocity,(current-old)/dt,glide(10))
   focus=mix(focus,detail?1:0,glide(9.7))
   if(Math.abs(focus-Number(detail))<.0003)focus=Number(detail)
   const f=ease(focus),r=active.room
   stage=reduce.matches?1:Math.min(1,stage+elapsed/1.34)
   motionTime=reduce.matches?1:Math.min(1,motionTime+elapsed/2.55)
   kick=reduce.matches?1:Math.min(1,kick+elapsed/.88)
   if(spinTime>0){
     spinTime=Math.max(0,spinTime-elapsed)
     turn=spinStart+ease(1-spinTime/3.42)*TAU
   }
   const push=clamp((angle-wasTurn)/dt,-7,7)
   wasTurn=angle
   air=Math.max(0,air-dt)
   angle=mix(angle,turn,glide(19));tilt=mix(tilt,targetTilt,glide(15))
   zoom=mix(zoom,targetZoom,glide(12));pan=mix(pan,mouse,glide(4))
   lensX=mix(lensX,aimX,glide(12));lensY=mix(lensY,aimY,glide(12))
   const lensMoving=Math.hypot(aimX-lensX,aimY-lensY)>.0005
   const dx=lensX*(zoom-1)*Math.min(width,height)*.33
   const dy=lensY*(zoom-1)*height*(compact?.18:.34)
   const ar=width/height,D=14.5
   if(styling){
     let moving=figure.draw(dt,angle,tilt,reduce.matches)
     if(paired)moving=other.draw(dt,angle,tilt,reduce.matches)||moving
     // Keep the pedestal anchored while measurements change.
     const center=compact?.315:.19
     camera.position.set(0,center+.58,D)
     camera.lookAt(0,center,0)
     const side=compact?0:height<=540?Math.min(365,width*.48):clamp(width*.39,365,535)
     const span=Math.max(7.21*height/
       (compact?Math.max(147,height*.54-117):Math.max(152,height-222)),(paired?6.45:4.25)*height/(width-side))
     const spacing=paired?Math.min(2.41,span*(width-side)/height*.25):0
     figure.root.position.x=-spacing
     if(paired)other.root.position.x=spacing
     if(!ready){ready=true;canvas.classList.add('ready')}
     camera.fov=360/Math.PI*Math.atan(span/(D*2*zoom))
     camera.setViewOffset(width,height,side*.5+dx,(compact?.23*height-12:0)+dy,width,height)
     camera.updateProjectionMatrix();renderer.render(scene,camera)
     if(moving||pulling||spinTime>0||lensMoving||Math.abs(angle-turn)>.0002||Math.abs(tilt-targetTilt)>.0002||Math.abs(zoom-targetZoom)>.001)wake()
     return
   }
   const lookY=mix(r>=3?-1.945:-1.79,-1.945,f)
   const N=active.rack.length,STEP=TAU/N
   intro=Math.min(1,intro+elapsed/2.03)
   opened=mix(opened,Number(feature),glide(7.5))
   if(Math.abs(opened-Number(feature))<.001)opened=Number(feature)
   const transit=Math.sin(Math.PI*stage)**2
   const el=mix(r===3?.187:r===4?.084:-.015,0,f)+.045*transit+.14*(1-intro)
   camera.position.set((1-f)*pan*.21+transit*(r===1?1.05:-.5),lookY+Math.sin(el)*D,Math.cos(el)*D)
   camera.lookAt(0,lookY,0)
   const span=Math.max(height<570?10.35:8.82,Math.min(compact?11.4:13.3,13.55/ar),5.16/ar)
   const side=compact?0:height<=540?Math.min(365,width*.48):clamp(width*.39,365,535)
   const room=compact?height*.54-126:height-Math.min(116,Math.max(72,height*.112))-102
   const id=items[selected].id,h=heights[id],sw=spreadWidth(id)
   // Reserve the CTA and navigation bands before sizing each display.
   // A strap can extend beyond the dial at the longest bracelet setting.
   const padTop=compact?125:height<=540?53:clamp(height*.112,72,116)
   const caption=compact?(height<691?185:Math.max(194,height*.115+127)):
     height<=540?(width<=746?122:90):height<=690?156:height*.057+159
   const usable=Math.max(140,height-padTop-caption)
   const standSpan=r===4?Math.max(4.55*height/usable*D/(D-Z-.48),3.2/ar*D/(D-Z)):0
   const displayHeight=Math.max(h,id>=32?sw*.88:0)+.25
   const viewWidth=id>=46?2.58:sw
   const detailSpan=Math.max(displayHeight*height/(room*.895),(viewWidth+.25)*height/((width-side)*.77))*D/(D-Z)/zoom
   const lift=1+transit*.14+.27*(1-ease(intro))
   camera.fov=360/Math.PI*Math.atan(mix((standSpan||span)*lift,detailSpan*(1+.17*Math.sin(Math.PI*motionTime)**2),f)/(D*2))
   const cy=mix(r===4?(padTop+usable*.48)/height:r===3?.422:compact?.397:.421,
      compact?.27+10/height:.5,f)
   camera.setViewOffset(width,height,side*.5*f+dx,(.5-cy)*height+dy,width,height)
   camera.updateProjectionMatrix()
   if(leaving){
     const out=ease(phase(stage,0,.43))
     leaving.root.position.set((r===1?-1:1)*out,8.9*out,-2.4*out)
     leaving.root.rotation.set(-out*.15,out*.58,0)
     if(out>=1)retire()
   }
   const {root,rig,rack}=active
   const enter=Math.min(phase(stage,.28,1),ease(phase(intro,0,.84)))
   const fall=1-bounce(enter)
   root.visible=enter>0
   root.position.set(0,r>=3?0:fall*(r===0?8.5:r===1?7.4:7.75),-2.1*(1-enter)**2)
   root.rotation.set(.095*fall,r===1?-.72*fall:0,r===0?.025*fall:0)
   root.scale.setScalar(1-(r===2?.54:.13)*(1-enter)**2)
   rig.visible=f<.996
   rig.position.y=f*5.2;rig.position.z=-f*4
   const spin=r===1?1.9*(1-enter)**2:r===2?-1.18*(1-enter)**2:0
   // Apply rotation before stretching the round mobile into an oval.
   if(r===2){
     const theta=-current*STEP+spin
     const k=Z/R
     rig.matrixAutoUpdate=false
     rig.matrix.makeScale(1,1,k).multiply(new T.Matrix4().makeRotationY(theta)).multiply(new T.Matrix4().makeScale(1,1,1/k))
     rig.matrix.setPosition(rig.position);rig.matrixWorldNeedsUpdate=true
   }
   if(parcel){
     parcel.t+=dt/.69
     if(parcel.t>=1)parcel=null
   }
   // Couple neighbouring hangers using the previous simulation step.
   const neighbours=r<3?rack.map(o=>o.sway||0):[]
   let springing=false
   for(const o of rack){
     const {group,cloth,layers,shadow,hook,mount,id,i,slot,drop,parts}=o
     const a=(slot-current)*STEP+spin,cos=Math.cos(a),sin=Math.sin(a),here=selected===i
     const weight=bell(Math.acos(clamp(cos,-1,1)),.32)
     if(r>=3){
       o.over=mix(o.over,hover===i&&!drag?1:0,glide(11))
       positionDisplay(o,{a,f,here,angle,tilt,enter,motion:here?motionTime:1,open:opened,clock:time/1000})
       continue
     }
     group.visible=here||f<.996
     if(!group.visible){shadow.visible=false;continue}
     o.over=mix(o.over,hover===i&&!drag?1:0,glide(11))
     const over=o.over,shift=here?0:f
     const spring=Math.sin(Math.PI*enter)*Math.sin(enter*Math.PI*3+slot*.6)
     const pop=here?Math.sin(kick*Math.PI)*Math.sin(kick*Math.PI*2):0
     const ripple=r===2?1-bounce(phase(enter,.05+.023*(slot%5),.94)):0
     group.position.set(R*sin*(1+shift*1.95),shift*4.9+over*.055+1.6*ripple,Z*cos-shift*4+over*.21)
     const yaw=Math.atan2(sin*.78,cos)+.052*Math.sin(2*a)
     group.rotation.y=yaw
     const impulse=(neighbours[wrap(slot-1,N)]+neighbours[wrap(slot+1,N)]-2*neighbours[slot])*.21
     const brush=(rack[wrap(slot-1,N)].over-rack[wrap(slot+1,N)].over)*.071
     const inertia=o.sway=o.spring(dt,(impulse+brush+.074*pop)*(1-f)+clamp(velocity*.03,-.21,.21)*cos+spring*.32+over*pan*.15+(here?.19*Math.sin(motionTime*TAU):0))
     if(Math.abs(inertia)>.0002)springing=true
     group.rotation.z=(inertia*.63+spring*.071)*(1-f)
     o.fit?.(here?opened*f:0,inertia+(here?.09*push+.17*Math.sin(motionTime*TAU):0))
     if(hook)hook.rotation.y=Math.atan2(sin*.8,cos)-yaw
     mount.position.y=5.2*f;mount.visible=f<.994
     const accessory=r===2, socks=isSock(id)
     cloth.rotation.set(here?(tilt+(id>=28&&id<=31?.54*opened:0))*f:0,(here?angle*f:0)+spring*(r===1?.64:.27)+over*.068*sin,0)
     cloth.position.set(over*.072*sin,0,(.26*weight+over*.31)*(1-f))
     const scale=1+((accessory?-.12:-.09)+(accessory?.20:.148)*weight+.025*over)*(1-f)
     cloth.scale.setScalar(scale)
     cloth.position.y=mix(-drop-heights[id]*.5*scale,-1.945,f)
     if(accessory){
        cloth.rotation.z+=pop*(socks?.055:.14)
        if(!socks)cloth.rotation.y+=pop*.37
        if(id>=32){cloth.position.y+=pop*.095;cloth.rotation.x+=(id===33?.09:-.078)*(1-f)}
     }
     if(socks){
       for(const [j,part] of parts.entries()){
         const d=j?1:-1,step=.18*pop+.09*over+.25*spring
         part.position.set(d*(.435+.06*f+step*.23),d*step,d*.22)
         part.rotation.set(0,d*.075,d*(.074+step*.57))
       }
     }
     if(here&&motionTime<1)showcase(o,motionTime)
     if(!accessory||socks){
       const wind=here&&air>0?Math.sin(air*5.52)*Math.sin(air*Math.PI/2.62)*.175:0
       const drive=clamp(inertia*.46,-.13,.13)+wind+(here?.014*push:0)
       if(o.motion.advance(dt,drive,.45*drive+.036*pop,reduce.matches))springing=true
     }
     const light=mix(.77+.19*cos+.04*weight+over*.058,1,f)
     let fold=0
     if(parcel?.i===i){
       const u=parcel.back?1-parcel.t:parcel.t
       fold=Math.sin(Math.PI*u)**2
       cloth.rotation.y+=fold*.35
       cloth.rotation.z-=fold*.13
       cloth.position.y+=fold*.21
       cloth.scale.multiplyScalar(1-fold*.109)
     }
     for(const l of layers){
       l.material.uniforms.fold.value=accessory?0:fold
       l.material.uniforms.brightness.value=light
       l.material.uniforms.sway.value=accessory?0:inertia*.61
     }
     shadow.visible=f<.99
     shadow.position.set(group.position.x+.06,-3.95,group.position.z)
     shadow.scale.set(5.55+weight*.6,3.7+weight*.5,1)
     shadow.material.opacity=(.086+.074*cos+.026*weight)*(1-f)*enter
   }
   renderer.render(scene,camera)
   if(!ready){ready=true;canvas.classList.add('ready')}
   animating=pulling||air>0||parcel!==null||lensMoving||springing||intro<1||opened!==Number(feature)||stage<1||kick<1||motionTime<1||Math.abs(velocity)>.0005||(!drag&&goal!==current)||focus!==Number(detail)||Math.abs(turn-angle)>.0002||Math.abs(tilt-targetTilt)>.0002||Math.abs(targetZoom-zoom)>.001||Math.abs(mouse-pan)>.005||rack.some(o=>o.group.visible&&Math.abs(o.over-Number(hover===o.i&&!drag))>.001)
   if(animating)wake()
   else if(r===4&&!reduce.matches&&!clockTimer&&typeof document.hidden==='boolean'){
     clockTimer=setTimeout(()=>{clockTimer=null;if(active.room===4&&!styling&&!document.hidden)wake()},detail?66:1000)
   }
 }
 function pick(e){
   if(detail||styling)return selected
   if(stage<.65)return -1
   const rect=canvas.getBoundingClientRect()
   cast.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera)
   // Include the negative space inside a handbag handle or between two socks.
   const center=active.rack[items[selected].slot]
   if(center&&Math.abs(current-goal)<.2&&(center.id>=24&&center.id<32||center.id>=36)){
      const local=cast.ray.clone().applyMatrix4(center.cloth.matrixWorld.clone().invert())
      const h=heights[center.id],w=spreadWidth(center.id)
      if(local.intersectsBox(new T.Box3(vec(-w*.35,-h*.45,-.16),vec(w*.35,h*.4,.16))))return selected
   }
   const hit=cast.intersectObjects(active.pickables.filter(m=>active.rack[items[m.userData.index].slot].group.visible),false)[0]
   return hit?.object.userData.index??-1
 }
 // Hold the cloth for a moment before dragging to pull a local patch.
 // A normal drag or a second finger retains camera orbit and pinch behavior.
 function endPull(){
   if(tug)for(const u of tug.materials)u.pull.value.setScalar(0)
   tug=null
 }
 function findPin(e){
   if(reduce.matches||!(styling||detail)||(styling&&figure.bodyOnly))return
   const rect=canvas.getBoundingClientRect()
   cast.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera)
   const target=styling?figure.root:active.rack[items[selected].slot].cloth
   const hit=cast.intersectObject(target,true).find(h=>{
     const id=wardrobeItems[h.object.userData.index]?.id
     return (id<24||id>=36&&id<40)&&h.object.material.uniforms?.pull
   })
   if(!hit)return
   endPull()
   const m=hit.object,p=m.worldToLocal(hit.point.clone())
   const materials=m.parent.children.filter(child=>child.material?.uniforms?.pull).map(child=>child.material.uniforms)
   for(const u of materials)u.pin.value.copy(p)
   const rotation=m.getWorldQuaternion(new T.Quaternion()).invert().multiply(camera.quaternion)
   return {materials,rotation,dy:2*Math.tan(camera.fov*Math.PI/360)*hit.distance/height,
    velocity:vec(0,0,0),value:vec(0,0,0),goal:vec(0,0,0)}
 }
 function settlePull(dt){
   if(!tug)return false
   const {goal,value,velocity,materials}=tug
   const h=dt/3
   for(let n=0;n<3;n++){
     velocity.addScaledVector(goal,218*h).addScaledVector(value,-218*h)
     velocity.multiplyScalar(Math.exp(-h*(drag?.tug?19:8)))
     value.addScaledVector(velocity,h)
   }
   for(const u of materials)u.pull.value.copy(value)
   if(value.distanceToSquared(goal)+velocity.lengthSq()*.025<.0000008){
     if(!drag?.tug)endPull()
     return false
   }
   return true
 }
 canvas.addEventListener('webglcontextrestored',wake)
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    spinTime=0
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,e)
    if(drag){
      if((detail||styling)&&touches.size===2){
        const [a,b]=touches.values()
        endPull();pinch={z:targetZoom,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
        drag.moved=true
      }
      return
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:performance.now(),speed:0,pos:current,turn,tilt,moved:false}
    drag.pin=findPin(e)
    canvas.classList.add('moving');hover=-1;wake()
 })
 canvas.addEventListener('pointermove',e=>{
   if(touches.has(e.pointerId))touches.set(e.pointerId,e)
   if(pinch){
    const [a,b]=touches.values()
    if(a&&b){aim((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);magnify(pinch.z*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch.d)}
    return
   }
   if(!drag){
    if(e.pointerType==='mouse'&&targetZoom>1){aim(e.clientX,e.clientY);wake()}
    if(e.pointerType==='mouse'&&!detail&&!styling){
      hover=pick(e);canvas.style.cursor=hover===-1?'grab':'pointer'
      mouse=reduce.matches?0:e.clientX/width*2-1;wake()
    }
    return
   }
   if(drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now()
   if(!drag.moved&&drag.pin&&now-drag.t>=210&&Math.hypot(dx,dy)>5){
     tug=drag.pin;drag.tug=true
   }
   drag.moved ||= Math.hypot(dx,dy)>5
   if(drag.tug&&tug){
     tug.goal.set(dx*tug.dy,-dy*tug.dy,.14).clampLength(0,.60).applyQuaternion(tug.rotation)
     wake();return
   }
   if(!drag.moved)return
   if(!detail&&!styling&&!drag.axis)drag.axis=Math.abs(dy)>Math.abs(dx)*1.25?'y':'x'
   if(drag.axis==='y')return
   if(detail||styling){
    turn=drag.turn+dx/Math.min(width,800)*TAU
    targetTilt=clamp(drag.tilt+dy/height*1.55,-.65,.65)
   }else{
    const unit=clamp(width*.16,103,270)
    current=drag.pos-dx/unit
    drag.speed=mix(drag.speed,(drag.last-e.clientX)/Math.max(8,now-drag.t)/unit,.5)
    drag.last=e.clientX;drag.t=now
    step(slotAt(Math.round(current)))
   }
   wake()
 })
 function release(e){
   touches.delete(e.pointerId)
   if(pinch){pinch=drag=null;canvas.classList.remove("moving");wake();return}
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null;canvas.classList.remove('moving')
   if(tug)tug.goal.setScalar(0)
   if(d.axis==='y'){
     const delta=d.y-e.clientY
     if(e.type==='pointerup'&&Math.abs(delta)>48)onVertical?.(Math.sign(delta))
   }else if(d.moved){
     if(!detail&&!styling){
       const speed=performance.now()-d.t>90?0:d.speed
       step(slotAt(Math.round(current+clamp(speed*145,-2,2))))
     }
   }else if(e.type==='pointerup'&&detail){
     onFeature?.()
   }else if(e.type==='pointerup'&&styling&&!figure.bodyOnly){
     const rect=canvas.getBoundingClientRect()
     cast.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera)
     const hit=cast.intersectObject(figure.root,true).find(h=>h.object.userData.index!=null)
     if(hit)fitSelect?.(hit.object.userData.index)
   }else if(e.type==='pointerup'&&!styling){
     const id=pick(e)
     if(id===selected)onOpen(id)
     else if(id>=0)step(id)
   }
   wake()
 }
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release)
 canvas.addEventListener('pointerleave',()=>{hover=-1;mouse=0;wake()})
 canvas.addEventListener('wheel',e=>{
  if(drag)return
  if(detail||styling){e.preventDefault();aim(e.clientX,e.clientY);magnify(targetZoom*Math.exp(-e.deltaY*.002));return}
  if(e.ctrlKey)return
  const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(Math.abs(dx)<4)return
  e.preventDefault()
  if(!canvas.lastWheel||performance.now()-canvas.lastWheel>380){step(slotAt(goal+Math.sign(dx)));canvas.lastWheel=performance.now()}
 },{passive:false})
 window.addEventListener('resize',size);size()
 document.addEventListener?.('visibilitychange',wake)
 return {step,switchRoom,motion,replay,inspect,look,compare,
 strap(i,mm){
   const p=items[i]
   if(!p||p.room!==4)return
   const model=obtain(4).rack[p.slot].parts[0]
   if(mm==null)return straps.get(i)||175
   straps.set(i,clamp(mm,140,210));sizeBand(model,straps.get(i));wake()
 },
 walk(){if(styling&&!reduce.matches){figure.walk();if(paired)other.walk();wake()}},
 tailor(options){figure?.adjust(options,reduce.matches);wake()},
 selectWorn(fn){fitSelect=fn},
 breeze(){if(reduce.matches)return;if(styling){figure?.breeze();if(paired)other?.breeze()}else air=2.62;wake()},
 revolve(){
   if(reduce.matches){turn+=Math.PI;wake();return}
   if(spinTime>0){spinTime=0;turn=angle}
   else{spinStart=angle;spinTime=3.42}
   wake()
 },
 front(){spinTime=0;turn=Math.round(angle/TAU)*TAU;targetTilt=0;magnify(1)},
 pack(i,back=false){if(!reduce.matches&&selected===i&&!styling){parcel={i,t:0,back};wake()}},
 feature(on){feature=on;wake()},
 intro(start){intro=start&&!reduce.matches?0:1;stage=1;wake()},
 spin(delta){turn+=delta;targetTilt=0;wake()},zoom:magnify,pause(v){sleeping=v;if(!v)wake()}}
}
