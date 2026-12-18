// All watch parts are modeled in dial space. The positive Z axis points toward
// the crystal, positive Y toward twelve. One unit is about 32 millimeters.
import * as T from './vendor/three.module.min.js'

export const timepieces = [
  {brand:'Audemars Piguet', name:'Marine Automatic', price:28700, color:'Atlantic blue', fabric:'Brushed steel', description:'A deep blue sunburst dial sits inside an eight-sided bezel. Small exposed screws and polished center links catch the light as the bracelet turns.'},
  {brand:'Cartier', name:'Ivory Rectangle', price:12600, color:'Ivory', fabric:'Gold and leather', description:'Fine Roman numerals follow a rectangular minute track. Blued hands and a sapphire-colored crown offset the warm gold case and hand-stitched chestnut strap.'},
  {brand:'Rolex', name:'Verdant Daylight', price:34800, color:'Malachite', fabric:'Yellow gold', description:'A finely fluted bezel frames a green dial with applied gold markers. The five-row bracelet alternates brushed and polished surfaces.'},
  {brand:'Breitling', name:'Circuit Chronograph', price:9250, color:'Chalk and black', fabric:'Steel and rubber', description:'Three recessed black registers contrast with an opaline dial. An orange central hand echoes the racing stripe on the perforated strap.'},
  {brand:'Jaeger-LeCoultre', name:'Lunar Dress Watch', price:17900, color:'Midnight blue', fabric:'Rose gold and leather', description:'The midnight dial carries a golden moon and a scatter of stars. A slim rose gold case tapers into a navy leather strap with tonal stitching.'},
  {brand:'Omega', name:'Abyss Diver', price:8100, color:'Graphite and orange', fabric:'Titanium and rubber', description:'A matte graphite case surrounds broad luminous markers and a graduated dive bezel. Molded ribs run across a bright orange strap.'}
]

const pi = Math.PI, tau = 2*pi
const styles = [
  [0xc0c8cf,0x77838d,0x143f67,0xe5f4ef,0xf2f9ff,0x244f72],
  [0xe3ae68,0x9f6a3b,0xf9eac9,0x171929,0x154284,0x613628],
  [0xeeb864,0xb07937,0x12634c,0xf1d8a0,0xf5efce,0xc38239],
  [0xc6c8ca,0x656971,0xeae9e3,0x15171a,0xf05b24,0x26292c],
  [0xe9b796,0xbd8564,0x112143,0xf2dfba,0xecc284,0x192a43],
  [0x656974,0x353841,0x10141b,0xd3f4e4,0xff6a20,0xe8501a]
]

// A small analytical studio reflection keeps polished edges visible under a
// simple hemisphere light without loading a cubemap for every product view.
function finish(color,kind='satin'){
  const metallic=kind==='polish'||kind==='brush'
  const mat=new T.MeshStandardMaterial({
    color, metalness:metallic?.44:.08,
    roughness:kind==='polish'?.21:kind==='brush'?.43:kind==='leather'?.72:.52
  })
  mat.name=kind
  if(!metallic&&kind!=='sunburst'&&kind!=='leather')return mat
  mat.customProgramCacheKey=()=> 'forma-watch-'+kind
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 watchLocal;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwatchLocal=position;')
    const metal= `
      vec3 wr=reflect(-normalize(vViewPosition),normal);
      float a=wr.x*.69+wr.y*.57+wr.z*.37;
      float strips=.72*smoothstep(.78,.98,cos(9.2*a+watchLocal.x*2.3))
                  +.58*smoothstep(.67,.98,cos(13.1*wr.y-2.7+watchLocal.y*3.5));
      float soft=.20+.17*cos(wr.x*7.+wr.z*2.+watchLocal.y*4.);
      outgoingLight=outgoingLight*.83+diffuseColor.rgb*(soft+strips*${kind==='polish'?'1.2':'.48'});
    `
    const burst=`
      float a=atan(watchLocal.y,watchLocal.x+.00001);
      vec3 wr=reflect(-normalize(vViewPosition),normal);
      float sweep=cos(a*2.-wr.x*3.2+wr.y*2.8);
      outgoingLight*=.84+.32*sweep+.04*sin(186.*a)+.06*cos(121.*a);
      outgoingLight+=vec3(.09)*pow(max(0.,sweep),6.);
    `
    const grain=`
      vec2 cell=floor(watchLocal.xy*295.);
      outgoingLight*=.88+.22*fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.54);
    `
    shader.fragmentShader='varying vec3 watchLocal;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',(metallic?metal:kind==='leather'?grain:burst)+'\n#include <opaque_fragment>')
  }
  return mat
}

function circle(r,n=48,start=0){
  return Array.from({length:n},(_,i)=>{
    const a=start+tau*i/n
    return [Math.cos(a)*r,Math.sin(a)*r]
  })
}

function rect(w,h,r=0,n=2){
  const a=w*.5,b=h*.5
  if(!r)return [[a,b],[-a,b],[-a,-b],[a,-b]]
  const p=[]
  r=Math.min(r,a,b)
  for(let i=0;i<4;i++){
    for(let j=0;j<=n;j++){
      const u=pi*.5*(i+j/n)
      p.push([(i===1||i===2?r-a:a-r)+r*Math.cos(u),(i>=2?r-b:b-r)+r*Math.sin(u)])
    }
  }
  return p
}

// Static details sharing a finish are written into one indexed geometry.
// The local transform stack is baked in, leaving only five live pivots.
function atelier(root){
  const buckets=new Map()
  let transform=new T.Matrix4(),owner=root
  function at(x,y,z,rz,fn,rx=0,ry=0){
    const prev=transform
    transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX'))
    transform.setPosition(x,y,z)
    transform.premultiply(prev)
    fn()
    transform=prev
  }
  function pivot(key,fn){
    const prev=owner
    owner=new T.Group()
    owner.name=key
    // Keep off-axis pivots local when the whole movement faces the rear.
    const center=new T.Vector3().setFromMatrixPosition(transform)
    owner.position.copy(center)
    const matrix=transform
    transform=matrix.clone().setPosition(0,0,0)
    root.add(owner)
    fn()
    transform=matrix
    owner=prev
  }
  function buffer(mat){
    if(!buckets.has(owner))buckets.set(owner,new Map())
    const parts=buckets.get(owner)
    if(!parts.has(mat))parts.set(mat,{p:[],idx:[]})
    return parts.get(mat)
  }
  function vertex(buf,x,y,z){
    const q=transform.elements
    buf.p.push(q[0]*x+q[4]*y+q[8]*z+q[12],q[1]*x+q[5]*y+q[9]*z+q[13],q[2]*x+q[6]*y+q[10]*z+q[14])
  }
  function cap(mat,pts,z,flip=false){
    const out=buffer(mat),base=out.p.length/3
    for(const [x,y] of pts)vertex(out,x,y,z)
    for(let i=1;i<pts.length-1;i++){
      if(flip)out.idx.push(base,base+i+1,base+i)
      else out.idx.push(base,base+i,base+i+1)
    }
  }
  function strip(mat,lo,z0,hi,z1,smooth=false,closed=true){
    const out=buffer(mat),base=out.p.length/3,n=lo.length
    if(smooth)for(let i=0;i<n;i++){
      vertex(out,...lo[i],z0)
      vertex(out,...hi[i],z1)
    }
    for(let i=0;i<(closed?n:n-1);i++){
      const j=(i+1)%n
      const a=smooth?base+i*2:out.p.length/3,b=smooth?base+j*2:a+2
      if(!smooth){
        vertex(out,...lo[i],z0);vertex(out,...hi[i],z1)
        vertex(out,...lo[j],z0);vertex(out,...hi[j],z1)
      }
      out.idx.push(a,b,b+1,a,b+1,a+1)
    }
  }
  function solid(mat,pts,z,h,round=false){
    const z0=z-h*.5,z1=z+h*.5
    strip(mat,pts,z0,pts,z1,round)
    cap(mat,pts,z0,true);cap(mat,pts,z1)
  }
  function block(mat,w,h,d,z=0,bevel=.005){
    const b=Math.min(w*.18,h*.18,d*.28,bevel)
    if(b<=0)return solid(mat,rect(w,h),z,d)
    const full=rect(w,h,b,1),inset=rect(w-b*2,h-b*2,b*.5,1)
    const low=z-d/2,high=z+d/2
    cap(mat,full,low,true)
    strip(mat,full,low,full,high-b)
    strip(mat,full,high-b,inset,high)
    cap(mat,inset,high)
  }
  function cyl(mat,r,h,z=0,n=32){
    solid(mat,circle(r,n),z,h,true)
  }
  function rim(mat,outer,inner,z,z1=z,n=64){
    strip(mat,circle(outer,n),z,circle(inner,n),z1,true)
  }
  function radial(n,fn){
    for(let i=0;i<n;i++)at(0,0,0,-tau*i/n,()=>fn(i))
  }
  function finishModel(){
    for(const [node,parts] of buckets)for(const [material,b] of parts){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
      geo.setIndex(b.idx)
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      const part=new T.Mesh(geo,material)
      part.name=node.name+' '+material.name
      node.add(part)
    }
  }
  return {at,pivot,cap,strip,solid,block,cyl,rim,radial,finishModel}
}

function band(g,style,m){
  const {at,strip,block,cap,cyl}=g
  const linked=style===0||style===2
  const start=style===1?.693:.555
  const length=1.49-start
  const width=t=>(style===1?.545:style===0?.74:.624)-t*(style===0?.185:.09)
  const back=t=>-.017-.24*t*t
  for(const direction of [0,pi])at(0,0,0,direction,()=>{
    if(linked){
      const rows=style===0?6:7
      for(let i=0;i<rows;i++){
        const t=(i+.5)/rows,w=width(t),y=start+t*length
        const h=length/rows*Math.hypot(1,.48*t/length)-.009
        const widths=style===0?[.30,.40,.30]:[.239,.107,.308,.107,.239]
        at(0,y,back(t),0,()=>{
          block(m.shade,w-.052,h+.032,.077,-.009,0)
          let left=-w*.5
          for(const [j,f] of widths.entries()){
            const span=w*f,polished=style===0?j===1:j%2
            at(left+span*.5,0,polished?.009:0,0,
              ()=>block(polished?m.metal:m.brushed,span-.006,h,.125,0,.018))
            left+=span
          }
          for(const s of [-1,1]){
            at(s*w*.5,0,0,0,()=>cyl(m.shade,.022,.007,0,10),0,pi*.5)
          }
        },-Math.atan(.48*t/length))
      }
      return
    }
    // Padded, tapered strap in transverse sections around the wrist.
    const cross=(t,r=0)=>{
      const w=width(t)-r
      return rect(w,.122-r,.033,3).map(([x,z])=>[x,z+back(t)])
    }
    at(0,0,0,0,()=>{
      let last=cross(0)
      cap(m.band,last,-start)
      for(let i=1;i<=15;i++){
        const cur=cross(i/15,i===15?.018:0)
        strip(m.band,cur,-start-length*i/15,last,-start-length*(i-1)/15,true)
        last=cur
      }
      cap(m.band,last,-1.49,true)
    },pi/2)
    const rubber=style===3||style===5
    for(const s of [-1,1]){
      for(let j=0;j<(rubber?12:17);j++){
        const t=(j+.5)/(rubber?12:17)
        at(s*(width(t)*.5-.048),start+t*length,back(t)+.061,0,()=>{
          block(rubber?m.band:m.thread,rubber?.024:.009,rubber?.077:.031,.006,0,0)
        },-Math.atan(.48*t/length))
      }
    }
    if(style===3||style===5)for(let i=0;i<9;i++){
      const t=(i+.5)/9
      at(0,start+t*length,back(t)+.062,0,()=>{
        if(style===5){
          block(m.band,width(t)-.17,.061,.029,0,.008)
        }else{
          for(const s of [-1,1]){
            at(.094*s,0,0,0,()=>cyl(m.ink,.029,.004,0,12))
          }
          block(m.accent,.032,.107,.006,0,0)
        }
      },-Math.atan(.48*t/length))
    }
  })
}

function casework(g,id,m){
  const {at,solid,cyl,block,cap,strip,radial,rim}=g
  const oblong=id===1,oct=id===0,dive=id===5,race=id===3
  const shell=oblong?rect(.954,1.406,.092,4):oct?circle(.657,8,pi/8):circle(.617,72)
  const edge=oblong?rect(.925,1.38,.088,4):oct?circle(.643,8,pi/8):circle(.608,72)
  solid(m.brushed,shell,-.018,.207,!oblong&&!oct)
  strip(m.metal,shell,.0855,edge,.116,!oblong&&!oct)
  cap(m.shade,edge,.116)
  if(oblong){
    const inner=rect(.775,1.142,.035,4)
    strip(m.metal,edge,.116,inner,.176)
    strip(m.brushed,inner,.176,rect(.734,1.10,.03,4),.126)
    solid(m.dial,rect(.755,1.122,.032,4),.122,.011)
    for(const s of [-1,1])at(s*.419,0,.148,0,()=>block(m.metal,.112,1.427,.092,0,.025))
  }else{
    const r=oct?.482:race||dive?.469:.508
    if(oct){
      const outside=circle(.641,8,pi/8),mid=circle(.606,8,pi/8)
      strip(m.metal,edge,.116,outside,.159)
      strip(m.metal,outside,.159,mid,.199)
      cap(m.brushed,mid,.199)
      radial(8,()=>at(0,.529,.199,0,()=>{
        cyl(m.ink,.028,.004,0,12)
        cyl(m.metal,.024,.005,.003,6)
        block(m.ink,.036,.004,.002,.006,0)
      }))
      cyl(m.shade,.485,.005,.201,64)
    }else if(id===2){
      const n=112
      const flutes=circle(.6,n).map(([x,y],i)=>i%2?[x*.969,y*.969]:[x,y])
      strip(m.metal,circle(.608,n),.116,flutes,.145)
      strip(m.metal,flutes,.145,circle(.523,n),.195)
    }else{
      const outside=race||dive?.627:.603
      rim(m.brushed,.608,outside,.116,.154)
      rim(m.metal,outside,outside-.022,.154,.183)
      rim(race||dive?m.ink:m.metal,outside-.022,r+.019,.183,.185)
      if(race||dive){
        radial(60,i=>{
          if(i%5===0){
            at(0,.543,.187,0,()=>{
              if(i===0)solid(m.accent,[[-.036,.033],[0,-.035],[.036,.033]],0,.005)
              else if(i%10===0)digits(g,String(i),m.white,.052)
              else block(m.white,.012,.045,.004,0,0)
            })
          }else if(race||i<16){
            at(0,.586,.187,0,()=>block(m.white,.005,.018,.003,0,0))
          }
          if(dive)at(0,.629,.143,0,()=>block(m.shade,.031,.014,.055,0,0))
        })
      }
    }
    const face=oct?.207:.13,depth=oct?.205:.19
    rim(m.metal,r+.019,r+.006,depth-.005,depth)
    rim(m.shade,r+.006,r-.004,depth,face)
    cyl(m.dial,r,.012,face-.006,72)
    if(!oct)for(const sy of [-1,1])for(const sx of [-1,1]){
      at(sx*.336,sy*.53,0,sx*sy*.12,()=>block(m.brushed,.105,.32,.196,0,.026))
    }
  }
  // Crown, winding grooves, cabochon and chronograph pushers.
  const x=oblong?.512:.659
  at(x,0,-.008,0,()=>{
    cyl(m.shade,.067,.118,0,24)
    cyl(m.metal,.09,.083,.011,24)
    radial(18,()=>at(0,.09,.011,0,()=>block(m.brushed,.009,.01,.073,0,0)))
    cyl(m.brushed,.072,.009,.056)
    cyl(oblong?m.accent:m.metal,.048,.015,.066)
    cyl(oblong?m.accent:m.shade,.025,.005,.076)
  },0,pi/2)
  if(race||dive)for(const s of [-1,1]){
    at(.60,s*(race?.263:.138),0,s*.25,()=>{
      if(dive)block(m.brushed,.135,.081,.186,0,.014)
      else {
        cyl(m.shade,.05,.139,0,16)
        cyl(m.metal,.071,.064,.056,24)
        cyl(m.accent,.052,.009,.091,24)
      }
    },0,pi/2)
  }
}

function line(g,m,x0,y0,x1,y1,w,z=0){
  g.at((x0+x1)*.5,(y0+y1)*.5,z,Math.atan2(y1-y0,x1-x0),
    ()=>g.block(m,Math.hypot(x1-x0,y1-y0),w,.002,0,0))
}

const numerals=[
 [[0,0],[1,0],[1,2],[0,2],[0,0]],[[.2,1.7],[.6,2],[.6,0]],
 [[0,2],[1,2],[1,1],[0,1],[0,0],[1,0]],
 [[0,2],[1,2],[1,0],[0,0],null,[0,1],[1,1]],
 [[0,2],[0,1],[1,1],null,[1,2],[1,0]],
 [[1,2],[0,2],[0,1],[1,1],[1,0],[0,0]],
 [[1,2],[0,2],[0,0],[1,0],[1,1],[0,1]],
 [[0,2],[1,2],[.25,0]],[[0,1],[0,2],[1,2],[1,0],[0,0],[0,1],[1,1]],
 [[1,0],[1,2],[0,2],[0,1],[1,1]]
]
function digits(g,str,m,h){
  for(let i=0;i<str.length;i++){
    let prev
    const off=(i-(str.length-1)/2)*h*.77
    for(const point of numerals[+str[i]]){
      if(!point){prev=null;continue}
      const xy=[(point[0]-.5)*h*.54+off,(point[1]-1)*h*.5]
      if(prev)line(g,m,...prev,...xy,h*.115)
      prev=xy
    }
  }
}

function roman(g,m){
  const {at,block}=g
  const names=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=Math.sin(a),y=Math.cos(a),word=names[i]
    const px=[0,.164,.284,.294][Math.min(i%6,6-i%6)]
    const py=[.454,.443,.235,0][Math.min(i%6,6-i%6)]
    at(Math.sign(x)*px,Math.sign(y)*py,0,-a,()=>{
      for(let j=0;j<word.length;j++){
        at((j-(word.length-1)*.5)*.035,0,0,0,()=>{
          const c=word[j]
          if(c==='I'){
            block(m,.011,.089,.004,0,0)
            for(const d of [-1,1])at(0,d*.044,0,0,()=>block(m,.027,.006,.004,0,0))
          }else{
            line(g,m,-.015,.045,c==='V'?0:.015,-.045,.011)
            line(g,m,.015,.045,c==='V'?0:-.015,-.045,.006)
          }
        })
      }
    })
  }
  for(const y of [-1,1])at(0,0,0,y<0?pi:0,()=>{
    for(const n of [0,1]){
      at(0,.335+n*.031,0,0,()=>block(m,.388+n*.053,.005,.004,0,0))
      at(.194+n*.026,0,0,0,()=>block(m,.005,.671+n*.063,.004,0,0))
    }
    for(let i=-6;i<=6;i++)at(i*.0323,.351,0,0,()=>block(m,i%3?.003:.009,.032,.003,0,0))
    for(let i=-9;i<=9;i++)at(.207,i*.037,0,0,()=>block(m,.028,i%3?.003:.009,.003,0,0))
  })
}

function dial(g,id,m){
  const {at,block,cyl,rim,solid,radial}=g
  if(id===1){roman(g,m.ink);return}
  const radius=id===0?.466:id===3||id===5?.453:.492
  rim(m.shade,radius+.005,radius,.002)
  radial(60,i=>{
    const hour=i%5===0
    at(0,radius-.017,.004,0,()=>block(m.mark,hour?.009:.005,hour?.027:.016,.004,0,0))
    if(!hour||((id===0||id===2)&&i===15))return
    at(0,radius-.092,.007,0,()=>{
      if(id===5){
        if(i===0){
          solid(m.white,[[-.048,.048],[0,-.058],[.048,.048]],0,.01)
        }else if(i%15){
          cyl(m.metal,.043,.012,0,18)
          cyl(m.mark,.034,.005,.008,18)
        }else block(m.mark,.042,.109,.013,0,.009)
      }else if(id===4){
        solid(m.metal,[[0,-.07],[.018,.026],[0,.067],[-.018,.026]],0,.008)
      }else{
        const w=id===3?.025:.042,h=id===3?.064:.103
        for(const x of i===0?[-.027,.027]:[0])at(x,0,0,0,()=>{
          block(id===3?m.ink:m.metal,w,h,.012,0,0)
          block(id===3?m.ink:m.white,w*.46,h*.81,.004,.008,0)
        })
      }
    })
  })
  if(id===0||id===2){
    at(radius-.097,0,.006,0,()=>{
      block(m.metal,.131,.087,.008,0,0)
      block(m.white,.115,.067,.004,.005,0)
      at(0,0,.009,0,()=>digits(g,'18',m.ink,.048))
    })
  }
  if(id===3){
    for(const [x,y,a] of [[.215,0,.33],[-.215,0,-.83],[0,-.215,1.8]]){
      at(x,y,.004,0,()=>{
        cyl(m.shade,.124,.005)
        cyl(m.ink,.115,.005,.004)
        radial(20,i=>at(0,.102,.008,0,()=>block(m.white,.003,i%5?.008:.019,.002,0,0)))
        at(0,0,.011,a,()=>at(0,.032,0,0,()=>block(m.accent,.008,.116,.003,0,0)))
        cyl(m.metal,.011,.006,.012,12)
      })
    }
  }
  if(id===4){
    at(0,-.215,.006,0,()=>{
      cyl(m.metal,.157,.004)
      cyl(m.ink,.149,.005,.004)
      cyl(m.dial,.139,.005,.008)
      at(-.028,.006,.013,0,()=>cyl(m.mark,.089,.004))
      at(.012,.025,.016,0,()=>cyl(m.dial,.081,.004))
      for(const [x,y] of [[.08,-.04],[.068,.07],[-.017,.11],[-.003,-.105],[.032,.012]]){
        at(x,y,.022,pi/4,()=>block(m.white,.016,.016,.004,0,0))
      }
    })
  }
}

function hands(g,id,m,z){
  const {at,pivot,solid,cyl,block}=g
  const short=id===1,wide=id===5
  for(const [key,len,w,level] of [
    ['hours',short?.21:.254,wide?.061:.047,z+.028],
    ['minutes',short?.319:.397,wide?.045:.032,z+.043]
  ])pivot(key,()=>{
    const metal=short?m.accent:id===3?m.ink:m.metal
    solid(metal,[[0,-.047],[w*.49,0],[w*.5,len*.76],[0,len],[-w*.5,len*.76],[-w*.49,0]],level,.009)
    at(0,len*.465,level+.006,0,()=>{
      block(short?m.dial:id===3?m.accent:m.white,w*.3,len*.61,.002,0,0)
    })
    cyl(metal,.037,.012,level,20)
  })
  pivot('seconds',()=>{
    const len=short?.332:.426
    at(0,(len-.108)*.5,z+.056,0,()=>block(m.accent,.009,len+.108,.004,0,0))
    at(0,-.103,z+.056,0,()=>cyl(m.accent,.016,.006,0,12))
    cyl(m.accent,.026,.008,z+.058,20)
    cyl(m.ink,.011,.006,z+.064,16)
  })
}

// An exposed movement is visible through the reverse. The gear and eccentric
// oscillating weight have independent pivots so neither requires rebuilding.
function movement(g,id,m){
  const {at,cyl,block,strip,radial,rim,pivot}=g
  const r=id===1?.421:.502
  at(0,0,-.123,0,()=>{
    cyl(m.metal,r,.022,0,56)
    rim(m.brushed,r,r-.037,.012,.024)
    cyl(m.ink,r-.053,.02,.015,56)
    radial(8,()=>at(0,r-.041,.025,.5,()=>{
      cyl(m.shade,.015,.005,0,10)
      block(m.ink,.018,.004,.003,.004,0)
    }))
    const cog=(size,n)=>{
      rim(m.accent,size,size*.77,.005,.005,36)
      radial(n,()=>at(0,size,.006,0,()=>block(m.accent,.016,.029,.009,0,0)))
      radial(5,()=>at(0,size*.45,.005,0,()=>block(m.brushed,.018,size*.84,.007,0,0)))
      cyl(m.brushed,.034,.013,.008,14)
      cyl(m.mark,.015,.007,.018,12)
    }
    at(.19,-.082,.024,0,()=>cog(.112,14))
    at(.019,.143,.024,0,()=>cog(.121,16))
    at(-.145,-.145,.024,0,()=>pivot('balance',()=>cog(.133,17)))
    pivot('rotor',()=>{
      const arc=length=>Array.from({length:33},(_,j)=>{
        const a=.17+(pi-.34)*j/32
        return [length*Math.cos(a),length*Math.sin(a)]
      })
      const outer=arc(r-.072),inner=arc(r-.205)
      strip(m.metal,outer,.064,inner,.064,false,false)
      strip(m.brushed,outer,.044,outer,.064,false,false)
      strip(m.brushed,inner,.064,inner,.044,false,false)
      for(const d of [-1,1])at(0,0,.06,d*.74,()=>{
        at(0,.159,0,0,()=>block(m.metal,.066,.32,.012,0,.004))
      })
      cyl(m.metal,.071,.019,.063,24)
      cyl(m.ink,.036,.006,.076,18)
      block(m.white,.05,.006,.002,.081,0)
    })
  },pi)
}

export function watch(variant=0){
  const id=styles[variant]?Number(variant):0
  const [base,shade,dialColor,marks,accent,bandColor]=styles[id]
  const root=new T.Group()
  root.name=timepieces[id].name
  const m={
    metal:finish(base,'polish'),brushed:finish(base,'brush'),shade:finish(shade,'brush'),
    dial:finish(dialColor,[0,2,4].includes(id)?'sunburst':'satin'),
    mark:finish(marks),accent:finish(accent),ink:finish(0x12161c),white:finish(0xfaf6e8),
    band:finish(bandColor,id===1||id===4?'leather':'satin'),
    thread:finish(id===1?0xb18258:0x667897)
  }
  const g=atelier(root)
  band(g,id,m)
  casework(g,id,m)
  const level=id===0?.207:id===1?.128:.13
  g.at(0,0,level,0,()=>dial(g,id,m))
  hands(g,id,m,level)
  movement(g,id,m)
  g.finishModel()
  tickWatch(root,0)
  return root
}

export function tickWatch(group,timeSeconds=0){
  const t=10*3600+9*60+36+timeSeconds
  for(const node of group.children){
    switch(node.name){
      case 'hours': node.rotation.z=-tau*(t%43200)/43200;break
      case 'minutes': node.rotation.z=-tau*(t%3600)/3600;break
      case 'seconds': node.rotation.z=-tau*(t%60)/60;break
      case 'balance': node.rotation.z=.38*Math.sin(timeSeconds*7*pi);break
      case 'rotor': node.rotation.z=.95*Math.sin(timeSeconds*1.4+.4);break
    }
  }
}
