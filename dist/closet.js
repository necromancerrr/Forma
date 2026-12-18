import * as T from './vendor/three.module.min.js'
import {softShadow} from './studio.js'

// Finishes are shared by all five rooms. The geometry stays in place while
// the material palette and the architectural lights change together.
const palettes=[
 // plaster, stone, timber, inset, joints, hardware, cove
 [0xeeeae3,0xeeeae4,0xbfad98,0xd6cbb9,0x796c5f,0xd1b893,0xfff6da],
 [0xf6ede4,0xf4e9df,0xb78968,0xd6b79e,0x835942,0xe2b779,0xffefce],
 [0xe9eff2,0xe3eaed,0x96a6ae,0xb6c6ce,0x516673,0xb1c3cd,0xf7fdff],
 [0x343b43,0x23272d,0x2d343a,0x424a54,0x101419,0x8c969c,0xe6f5ff],
 [0x41332f,0x211d20,0x48332b,0x62473b,0x191617,0xc0996b,0xffeac6]
]
const clamp=v=>Math.max(0,Math.min(1,v))
const eased=v=>clamp(v)**2*(3-2*clamp(v))
const pi=Math.PI
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const mat4=()=>new T.Matrix4()

// Bake the many small shelves, inlays and accessories into indexed batches.
// Only the two doors, tray and moving portal need independent transforms.
function batch(parent){
  const buffers=new Map()
  const unit=new T.BoxGeometry()
  let pose=mat4()
  function place(x,y,z,fn,ry=0,rz=0,rx=0){
    const previous=pose
    pose=mat4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z).premultiply(previous)
    fn()
    pose=previous
  }
  function put(geo,mat,x,y,z,w,h,d,shade=1){
    if(!buffers.has(mat))buffers.set(mat,{p:[],n:[],s:[],idx:[]})
    const b=buffers.get(mat),offset=b.p.length/3
    const transform=mat4().makeScale(w,h,d).setPosition(x,y,z).premultiply(pose)
    const normal=new T.Matrix3().getNormalMatrix(transform)
    const vert=geo.attributes.position,norm=geo.attributes.normal
    const v=vec(0,0,0),n=vec(0,0,0)
    for(let i=0;i<vert.count;i++){
      n.fromBufferAttribute(norm,i).applyMatrix3(normal).normalize()
      v.fromBufferAttribute(vert,i).applyMatrix4(transform)
      b.p.push(v.x,v.y,v.z)
      b.n.push(n.x,n.y,n.z)
      const ambient=typeof shade==='function'?shade(v,n):shade
      const light=mat.isMeshBasicMaterial?1-.19*Math.abs(n.x)-.29*Math.max(0,-n.y)+.03*n.y:1
      const s=Math.max(.005,light*ambient)
      b.s.push(s,s,s)
    }
    if(geo.index)for(const id of geo.index.array)b.idx.push(offset+id)
    else for(let i=0;i<vert.count;i++)b.idx.push(offset+i)
    if(geo!==unit)geo.dispose()
  }
  function box(m,x,y,z,w,h,d,s){put(unit,m,x,y,z,w,h,d,s)}
  function rod(m,x,y,z,r,h,s=1,n=18){put(new T.CylinderGeometry(r,r,h,n),m,x,y,z,1,1,1,s)}
  function plane(m,x,y,z,w,h,s,nx=1,ny=1){
    put(new T.PlaneGeometry(w,h,nx,ny),m,x,y,z,1,1,1,s)
  }
  function finish(){
    for(const [mat,b] of buffers){
      const geo=new T.BufferGeometry()
      for(const [key,data] of [['position',b.p],['normal',b.n],['color',b.s]]){
        geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
      }
      geo.setIndex(b.idx)
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,mat)
      mesh.name=mat.name
      if(mat.transparent)mesh.renderOrder=5
      parent.add(mesh)
    }
    unit.dispose()
    buffers.clear()
  }
  return {place,put,plane,rod,box,finish}
}

// Fine texture stays in object space so sliding doors and the travelling
// camera can never make it slide across the cabinetry.
function surface(name,fragment){
  const mat=new T.MeshBasicMaterial({vertexColors:true})
  mat.name=name
  if(!fragment)return mat
  mat.customProgramCacheKey=()=>name
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 cell;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncell=position;')
    shader.fragmentShader='varying vec3 cell;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',fragment+'\n#include <opaque_fragment>')
  }
  return mat
}

function finishes(){
  const stone=surface('Limestone',`
    vec2 point=cell.xz;
    float f=point.x*.54+point.y*.33;
    float v=sin(11.*f+2.3*sin(f*2.8+point.y*.9)+.25*sin(7.*point.x));
    float pore=fract(sin(dot(floor(89.*point),vec2(31.23,41.53)))*45928.31);
    outgoingLight*=.994+.012*pore-.017*pow(abs(v),17.);
    vec2 tile=abs(fract((point+vec2(1.9,.1))/vec2(3.8,2.8))-.5);
    vec2 seam=1.-smoothstep(vec2(.0),max(fwidth(tile),vec2(.002)),.5-tile);
    outgoingLight*=1.-.046*max(seam.x,seam.y);
    float light=exp(-.5*pow(abs(abs(point.x)-5.1),2.))*exp(-.064*point.y*point.y);
    float window=1.-smoothstep(.01,.42,abs(sin(point.x*1.6+.13*point.y)));
    float film=exp(-.39*abs(point.y-2.1))*(.36+.64*window);
    outgoingLight+=vec3(.047,.041,.038)*light+vec3(.023,.02,.02)*film;
    outgoingLight*=1.-.075*smoothstep(.04,.18,sin(2.1*point.x-point.y*.58))*light;
  `)
  const timber=surface('Veneer',`
    float t=cell.x+cell.z*.56+.009*sin(cell.y*2.1+cell.x*6.2);
    float ripple=sin(t*113.+sin(t*31.)*4.+cell.y*.75);
    outgoingLight*=1.+.025*ripple+.024*sin(t*31.+.45*sin(5.*cell.y));
  `)
  const glass=surface('Smoked glass',`
    float u=cell.x-.32*cell.y+.1;
    float strip=1.-smoothstep(.06,.89,abs(u+.95));
    float hair=1.-smoothstep(.007,.057,abs(u+.46));
    float reflection=.37*strip+.29*hair+.16*smoothstep(.12,.92,cos(1.8*u+.34));
    outgoingLight=mix(outgoingLight,vec3(.86,.91,.94),reflection);
  `)
  glass.transparent=true
  glass.depthWrite=false
  glass.opacity=.29
  glass.color.set(0x303333)
  const metal=new T.MeshStandardMaterial({metalness:.73,roughness:.28,vertexColors:true})
  metal.name='Satin metal'
  const fixed=(name,color)=>{
    const mat=surface(name)
    mat.color.set(color)
    return mat
  }
  const wall=surface('Plaster',`
    float spill=exp(-.76*abs(cell.y-.7));
    float lamp=pow(max(0.,cos(cell.x*2.856)),3.);
    outgoingLight+=vec3(.04,.033,.026)*lamp*spill;
    float dim=1.-.18*smoothstep(3.,5.32,abs(cell.x))*smoothstep(-5.,-3.55,-cell.z);
    outgoingLight*=dim;
  `)
  return {wall,stone,timber,lining:surface('Suede'),dark:surface('Reveal'),
    metal,led:surface('Cove lighting'),glass,
    linen:fixed('Flax',0xeae0cd),leather:fixed('Saddle',0x81563c),ink:fixed('Ebony',0x26252a)}
}

function shell(group,m){
  const b=batch(group),{box,place,rod,plane}=b
  // Baked diffuse bounce, with broad light pools under the ceiling wash.
  const pools=x=>.13*Math.cos(x*1.42)+.08*Math.cos(x*.54)
  const wallLight=({x,y})=>.97+.22*Math.exp(-.08*x*x)
    +(.14+pools(x))*Math.exp(-.29*(y-1.05)**2)
    -.36*Math.exp(-3*(y+4.21)**2)-.21*Math.exp(-5*(y-1.72)**2)
  plane(m.wall,0,-1.28,-5.09,31,7.6,wallLight,60,24)
  for(const x of [-8.5,-6.5,-4.5,-2.35,2.35,4.5,6.5,8.5]){
    box(m.lining,x,-1.18,-5.077,.016,5.96,.012,1.02)
    box(m.wall,x+.014,-1.18,-5.072,.014,5.96,.013,1.13)
  }
  box(m.dark,0,-4.08,-5,36,.18,.14,.63)
  box(m.led,0,-3.989,-4.92,36,.016,.031,.65)
  place(0,-4.41,0,()=>{
    plane(m.stone,0,0,0,40,34,({x,z})=>.99-.33*Math.exp(-.045*(z+.48)**2-.014*x*x)
      +.19*Math.exp(-.39*(Math.abs(x)-5.15)**2-.071*z*z),56,42)
  },0,0,-pi/2)
  // Diffused ceiling raft with deeply inset downlights. Its uninterrupted
  // centre leaves a quiet background behind the top navigation.
  box(m.wall,0,1.99,0,39,.42,13,1.09)
  box(m.wall,0,1.835,-4.38,38,.41,1.42,.97)
  box(m.led,0,1.625,-3.703,37,.023,.055,1.6)
  for(const x of [-8.8,-6.6,-4.4,-2.2,0,2.2,4.4,6.6,8.8]){
    rod(m.metal,x,1.619,-4.14,.21,.036)
    rod(m.dark,x,1.602,-4.14,.18,.017)
    rod(m.led,x,1.591,-4.14,.138,.01,1.36)
  }
  // Rear storage continues beyond the side cabinets on ultrawide screens.
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const x=s*(6.2+j*1.625)
      box(m.timber,x,-1.29,-3.84,1.61,6.06,1.62,.92)
      box(m.dark,x+s*.805,-1.32,-3.02,.024,6.13,.024,.63)
      box(m.metal,x+s*.68,-1.1,-2.971,.025,1.51,.046)
    }
    box(m.wall,s*10.4,1.41,-1.4,10.2,.71,7.6,.99)
    box(m.led,s*5.335,1.049,-1.35,.042,.03,7.6,1.53)
    box(m.timber,s*5.42,-1.57,-2.46,.18,5.24,5.04,.73)
    for(let j=0;j<14;j++){
      box(m.timber,s*5.316,-1.54,-4.85+j*.336,.04,5.17,.076,1.05)
    }
    // Integrated floor-to-ceiling display bays, slightly turned toward
    // the central rail. Shelf falls and undercuts cast a soft baked shadow.
    place(s*6.32,-.06,-.339,()=>{
      const width=2.39
      box(m.timber,0,-1.57,-.727,width,5.72,1.52,.79)
      for(const side of [-1,1]){
        box(m.timber,side*1.15,-1.57,.445,.123,5.65,.99,.94)
        box(m.metal,side*1.116,-1.55,.951,.018,5.63,.018)
        box(m.led,side*1.078,-1.12,.79,.022,4.32,.022,1.24)
      }
      for(const [yb,yt] of [[-2.53,-1.31],[-1.31,-.11],[-.11,1.1]]){
        plane(m.lining,0,(yt+yb)/2,.05,2.21,yt-yb,({y})=>{
          const t=clamp((y+.06-yb)/(yt-yb))
          return .69+.73*Math.exp(-6*(t-.83)**2)-.58*Math.exp(-16*(t-1)**2)
        },2,12)
        box(m.timber,0,yb,.477,2.19,.089,.918,1)
        box(m.metal,0,yb+.027,.936,2.19,.013,.017)
        box(m.dark,0,yb-.052,.922,2.19,.013,.018)
        box(m.led,0,yt-.065,.749,2.12,.028,.024,1.6)
      }
      box(m.timber,0,1.18,.47,2.22,.19,1.01,.83)
      for(let j=0;j<3;j++){
        const y=-2.835-j*.516
        box(m.dark,0,y,.28,2.16,.517,1.2,.59)
        box(m.timber,0,y,.46,2.156,.493,.93,1.06-j*.042)
        box(m.dark,0,y+.088,.93,.68,.047,.053,.82)
        box(m.metal,0,y+.069,.974,.69,.032,.055)
      }
      box(m.dark,0,-4.19,.32,2.24,.12,.93,.8)
      box(m.led,0,-4.122,.794,2.22,.025,.032,1.3)
      props(b,m,s)
    },-.19*s)
  }
  b.finish()
}

function props(b,m,side){
  const {box,place,put}=b
  function caseBox(x,y,z,w,h,d,mat){
    box(mat,x,y+h/2,z,w,h,d,.85)
    box(mat,x,y+h*.88,z,w+.024,h*.24,d+.026,1.05)
    box(m.metal,x,y+h*.45,z+d/2+.008,.162,.062,.02)
    box(m.dark,x,y+h*.45,z+d/2+.021,.122,.024,.01)
  }
  function stack(y,mats){
    mats.forEach((mat,i)=>{
      const w=1.16-i*.03,h=.185
      place((i%2*.065-.05)*side,y+i*.163,.38,()=>{
        const s=new T.Shape()
        s.moveTo(-w*.5,0)
        s.lineTo(w*.5,0)
        s.bezierCurveTo(w*.61,0,w*.59,h,w*.5,h)
        s.lineTo(-w*.5,h)
        s.bezierCurveTo(-w*.59,h,-w*.61,0,-w*.5,0)
        put(new T.ExtrudeGeometry(s,{depth:.44,bevelSize:.022,bevelThickness:.02,bevelSegments:2,curveSegments:4}),
          mat,0,0,-.16,1,1,1,.87)
      },.045*Math.sin(i+5))
    })
  }
  function vase(x,y,scale,material){
    const profile=[[0,0],[.171,0],[.212,.038],[.257,.19],[.25,.34],[.206,.456],[.107,.563],[.09,.628],[.09,.767],[.076,.767],[.073,.681]]
    put(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),24),material,x,y,.505,scale,scale,scale,
      (p,n)=>.68+.24*n.z-.36*n.x)
  }
  if(side<0){
    caseBox(0,-.056,.486,1.413,.464,.593,m.ink)
    caseBox(-.007,.41,.475,1.17,.338,.58,m.linen)
    stack(-1.237,[m.lining,m.linen,m.dark,m.linen])
    vase(-.25,-2.486,.93,m.linen)
    vase(.32,-2.486,.66,m.leather)
  }else{
    vase(.219,-.054,1.13,m.linen)
    vase(-.37,-.054,.74,m.ink)
    caseBox(-.015,-1.262,.48,1.55,.432,.664,m.leather)
    caseBox(-.02,-.83,.468,1.236,.303,.685,m.linen)
    stack(-2.466,[m.linen,m.ink,m.lining])
  }
}

function sill(parent,m){
  const b=batch(parent),{box,plane,place}=b
  // Flush illuminated riser, with a central opening for the valet tray.
  place(0,-4.095,-.328,()=>{
    plane(m.stone,0,0,0,10.82,9.28,({x,z})=>{
      const radius=x*x/29+z*z/22
      return .86+.18*Math.exp(-.04*x*x)-.2*Math.exp(-2.8*radius)
    },26,22)
  },0,0,-pi/2)
  for(const d of [-1,1]){
    box(m.stone,3.657*d,-4.251,-.331,3.507,.30,9.28,.99)
    box(m.led,3.657*d,-4.37,4.315,3.507,.014,.022,1.14)
  }
  box(m.dark,0,-4.247,4.239,3.805,.29,.125,.54)
  b.finish()
}

function valet(parent,m){
  const b=batch(parent),{box,rod,plane,place,put}=b
  const pad=(x,y,z,w,d,material)=>{
    box(material,x,y,z,w,.04,d,.95)
    box(m.dark,x,y+.019,z,w-.044,.012,d-.048,.91)
  }
  box(m.stone,0,0,.988,3.786,.29,.123,.99)
  box(m.metal,0,.133,.964,.83,.052,.055)
  box(m.led,0,-.12,1.055,3.778,.014,.022,1.14)
  box(m.timber,0,-.104,-.042,3.706,.092,1.951)
  place(0,-.04,-.041,()=>{
    plane(m.lining,0,0,0,3.598,1.896,({x,z})=>{
      const edgeX=Math.min(Math.abs(Math.abs(x)-.595),1.8-Math.abs(x))
      const edgeZ=.965-Math.abs(z+.041)
      const fromEdge=Math.min(edgeX,edgeZ)
      const belt=Math.hypot(x+1.19,z+.154)
      const wallet=Math.max(Math.abs(x)-.33,Math.abs(z-.484)-.21)
      const clip=Math.max(Math.abs(x-1.206)-.46,Math.abs(z+.063)-.625)
      const glasses=Math.hypot(Math.abs(x)-.215,z+.461)
      const near=Math.min(belt-.447,wallet,clip,glasses-.12)
      return .85-.25*Math.exp(-24*fromEdge)-.29*Math.exp(-13*Math.max(0,near))
    },47,25)
  },0,0,-pi/2)
  for(const d of [-1,1]){
    // The lifting shoe remains inside its floor channel when closed.
    box(m.dark,d*1.327,-.297,-.111,.216,.308,1.668,.57)
    box(m.metal,d*1.327,-.362,.722,.14,.033,.021)
    box(m.timber,d*1.838,-.008,-.04,.063,.225,1.953,.93)
    box(m.metal,d*1.838,.104,-.04,.04,.009,1.943)
  }
  box(m.timber,0,-.006,-.995,3.662,.229,.066,.97)
  for(const x of [-.589,.608]){
    box(m.timber,x,0,-.042,.031,.143,1.882)
    box(m.metal,x,.073,-.042,.028,.012,1.882)
  }
  box(m.timber,0,0,.036,1.14,.128,.029)
  // Rolled leather belt, keeper and open brass buckle.
  place(-1.19,-.012,-.154,()=>{
    for(let i=0;i<6;i++){
      const r=.466-i*.057,h=.104-i*.003
      const shape=[[r-.033,-.018],[r,-.018],[r,h-.011],[r-.005,h],[r-.028,h],[r-.033,h-.011],[r-.033,-.018]]
      put(new T.LatheGeometry(shape.map(([x,y])=>new T.Vector2(x,y)),44),m.leather,0,0,0,1,1,1,
        (v,n)=>.92-.36*n.x+.23*n.y-i*.054)
    }
    for(const s of [-1,1]){
      box(m.metal,s*.208,.117,.397,.04,.041,.255)
      box(m.metal,0,.117,.397+s*.111,.416,.041,.033)
    }
    box(m.metal,0,.123,.426,.017,.019,.195)
    box(m.leather,.019,.051,.541,.404,.105,.073)
    for(const sign of [-1,1])for(let j=0;j<8;j++){
      box(m.linen,(j-3.5)*.047,.104,.541+.02*sign,.026,.006,.005)
    }
  },-.19)
  // Smoked lenses with real rims and folded temples.
  place(.014,.063,-.461,()=>{
    for(const d of [-1,1]){
      put(new T.TorusGeometry(.181,.013,9,36).rotateX(-pi*.5),m.metal,d*.218,.019,0,1,.96,.82)
      put(new T.CylinderGeometry(.175,.175,.018,36),m.ink,d*.218,.009,0,1,1,.81)
      box(m.metal,d*.401,0,.111,.014,.027,.235)
      box(m.ink,d*.141,-.01,.217,.52,.022,.031)
      box(m.metal,d*.392,.005,.206,.047,.04,.044)
      box(m.metal,d*.073,.014,.058,.015,.018,.051)
    }
    box(m.metal,0,.027,-.018,.101,.021,.018)
  },-.13)
  // Small leather card case and stitched pocket.
  place(.018,.034,.485,()=>{
    pad(0,0,0,.79,.51,m.leather)
    box(m.leather,0,.037,.084,.787,.017,.302,.84)
    box(m.metal,0,.05,.112,.095,.011,.048)
    box(m.linen,0,.039,-.112,.69,.009,.12)
    box(m.leather,0,.047,-.061,.784,.012,.111,.65)
    for(const d of [-1,1])for(let i=0;i<12;i++){
      box(m.linen,d*.369,.05,-.215+i*.039,.006,.004,.023)
    }
  },-.071)
  // Pair of cuff bracelets on a dark suede cushion.
  pad(1.207,.004,-.063,1.01,1.357,m.lining)
  for(const [z,r,material] of [[-.319,.326,m.metal],[.23,.267,m.linen]]){
    put(new T.TorusGeometry(r,.03,10,44).rotateX(-pi/2),material,1.21,.079,z,1,1,.83)
    rod(m.metal,1.21,.088,z+r*.83,.06,.093)
    rod(m.ink,1.21,.124,z+r*.83,.044,.019)
  }
  b.finish()
}

function door(parent,m,side){
  const b=batch(parent),{box,rod,plane,place}=b
  // The glass sits behind its rail and handles, so depth writes by opaque
  // objects are preserved and both panels can pass over the carousel.
  plane(m.glass,0,0,-.004,5.98,6.48,1)
  for(const d of [-1,1]){
    box(m.dark,d*2.977,0,0,.055,6.49,.069,.48)
    box(m.metal,d*2.953,0,.032,.019,6.49,.018)
    box(m.metal,0,d*3.213,.003,5.976,.051,.082)
  }
  const x=-side*2.849
  rod(m.metal,x,-.271,.143,.026,1.647,1,14)
  for(const d of [-1,1]){
    place(x,-.271+d*.709,.082,()=>rod(m.metal,0,0,0,.021,.121),0,0,pi/2)
  }
  b.finish()
}

// The overhead joinery changes with the collections, while the suspended
// display rail remains independent and can continue rotating underneath.
function canopy(parent,m,kind){
  const b=batch(parent),{box,put,rod}=b
  const halo=(w,d,y,z,r,mat)=>{
    put(new T.TorusGeometry(w,r,8,80).rotateX(-pi/2),mat,0,y,z,1,1,d/w)
  }
  if(kind===1){
    // Elliptical brass light, with a warm diffuser facing the carousel.
    halo(4.23,2.28,1.524,-.29,.053,m.lining)
    halo(4.22,2.27,1.477,-.29,.032,m.led)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      rod(m.metal,sx*2.991,1.645,sz*1.612-.29,.011,.242,1,10)
    }
  }else if(kind===2){
    halo(1.49,1.49,1.546,0,.026,m.led)
    halo(1.55,1.55,1.56,0,.029,m.lining)
    for(const d of [-1,1]){
      box(m.lining,d*3.02,1.715,-.44,.068,.11,6.23)
      box(m.led,d*3.02,1.644,-.44,.039,.036,6.09)
    }
  }else if(kind===3){
    // Recessed side tracks match the shoe turntables.
    for(const d of [-1,1])for(let i=0;i<4;i++){
      const x=d*(3.88+i*.234)
      box(m.dark,x,-1.171,-5.04,.087,5.47,.074)
      box(m.metal,x,-1.171,-4.995,.049,5.47,.032)
    }
  }else if(kind===4){
    for(const d of [-1,1]){
      const x=d*2.43
      box(m.timber,x,-1.19,-5.008,.192,5.58,.116,.77)
      box(m.metal,x,-1.19,-4.944,.029,5.58,.023)
      box(m.led,x-d*.102,-1.19,-4.955,.014,5.58,.022,.88)
    }
  }else{
    for(const sx of [-1,1]){
      box(m.lining,sx*3.738,1.738,-.99,.098,.075,5.239)
      box(m.led,sx*3.738,1.696,-.99,.048,.013,5.225,1.24)
    }
  }
  b.finish()
}

function portal(parent,m){
  const b=batch(parent),{box}=b
  // A broad veneered pier and its reveal pass in front of the lens as
  // the camera crosses the join between adjacent wardrobe bays.
  box(m.timber,0,0,0,12.1,17,.228,.78)
  for(const side of [-1,1]){
    box(m.dark,side*5.99,0,.112,.102,17,.09,.58)
    box(m.led,side*5.83,0,.135,.043,17,.057,1.42)
    box(m.metal,side*5.77,0,.137,.033,17,.061)
    for(let i=0;i<12;i++){
      box(m.timber,side*(5.53-i*.093),0,.128,.049,17,.043,.95)
    }
  }
  for(const x of [-3.1,0,3.1])box(m.metal,x,0,.122,.022,17,.022)
  b.finish()
}

export function createCloset(){
  const root=new T.Group(),m=finishes()
  root.name='Walk-in wardrobe'
  function holder(name){
    const group=new T.Group()
    group.name=name
    root.add(group)
    return group
  }
  const roomSet=holder('Cabinetry')
  const platform=holder('Stone riser')
  const ceiling=palettes.map((_,i)=>{
    const support=holder('Lighting '+i)
    canopy(support,m,i)
    return support
  })
  const shadow=softShadow(root,7.38,3.86,.36)
  const under=softShadow(root,5.93,3.89,.4)
  const left=softShadow(root,4.58,3.11,.27)
  const right=softShadow(root,4.58,3.11,.27)
  left.position.set(-3.6,-4.071,.64)
  right.position.set(3.6,-4.071,.64)
  under.position.set(0,-4.073,3.47)
  const tray=holder('Valet drawer')
  const sliding=[holder('Left door'),holder('Right door')]
  const divider=holder('Passage')
  shell(roomSet,m)
  sill(platform,m)
  valet(tray,m)
  const contents=tray.children.filter(mesh=>![m.stone,m.led,m.metal].includes(mesh.material))
  sliding.forEach((p,i)=>door(p,m,2*i-1))
  portal(divider,m)
  const finishesByRole=[m.wall,m.stone,m.timber,m.lining,m.dark,m.metal,m.led]
  let previous=-1,lastLight='',lastTravel=0,across=false
  function draw({room=0,doors=0,drawer=0,travel=0,lighting='Daylight',compact=false,detail=0}={}){
    root.visible=detail<.998
    if(!root.visible)return
    if(previous!==room||lastLight!==lighting){
      const palette=palettes[room]||palettes[0]
      const sunset=lighting==='Sunset',night=lighting==='Night'
      const tint=new T.Color(night?0xb6c7ec:sunset?0xffd5b0:0xffffff)
      const gain=night?(room<3?.84:.66):1
      finishesByRole.forEach((mat,i)=>{
        mat.color.set(palette[i])
        if(i===6){
          if(sunset)mat.color.set(0xffd19e)
          if(night)mat.color.set(0xffedcf)
        }else mat.color.multiply(tint).multiplyScalar(gain)
      })
      m.glass.opacity=night?.38:room>2?.235:.29
      previous=room
      lastLight=lighting
    }
    ceiling.forEach((support,i)=>support.visible=i===room)
    const pull=clamp(drawer)
    contents.forEach(mesh=>mesh.visible=pull>.001)
    shadow.visible=pull>.002
    shadow.position.set(0,-4.395,3.33+2.3*pull)
    shadow.material.uniforms.density.value=.42*pull
    left.visible=right.visible=under.visible=room>2
    const size=room===3?1.52:1
    under.scale.set(size,size,1)
    left.scale.set(size,size,1)
    right.scale.set(size,size,1)
    tray.position.set(0,-4.25+.495*eased((pull-.36)/.64),3.308+2.061*pull)
    tray.rotation.x=.118*eased((pull-.48)/.52)
    const closure=clamp(doors)
    sliding.forEach((p,i)=>{
      const offset=compact?3.925:4.46
      p.position.set((2*i-1)*(3+offset*(1-closure)),-1.145,6.53+i*.078)
    })
    // Travel rises to one then falls to zero. Continue past the jamb on the
    // second half instead of rewinding it over the incoming room.
    if(travel<=.001)across=false
    else if(travel<lastTravel-.00001)across=true
    lastTravel=travel
    divider.visible=travel>.012
    divider.position.set((across?-1:1)*(compact?8.65:12.65)*(1-eased(travel/.85)),-1.72,8.48)
  }
  draw()
  return {root,draw}
}
