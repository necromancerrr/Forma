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
  [0xcbd1d5,0x505b65,0x0d3459,0xe5f4ef,0xf2f9ff,0x244f72],
  [0xffcd8c,0x935221,0xfff6e5,0x171929,0x154284,0x613628],
  [0xf4c175,0x946324,0x104636,0xf1d8a0,0xf5efce,0xc38239],
  [0xc6c8ca,0x656971,0xeae9e3,0x15171a,0xf05b24,0x26292c],
  [0xf8b990,0xb36a45,0x111f37,0xf2dfba,0xecc284,0x192a43],
  [0x656974,0x353841,0x10141b,0xd3f4e4,0xff6a20,0xe8501a]
]

// Let the studio environment illuminate every metal surface. Subtle directional
// grain and grazing highlights are evaluated in model space, with no maps.
function finish(color,kind='satin'){
  const polish=kind==='polish',brush=kind==='brush',metal=polish||brush
  const glass=kind==='sapphire',leather=kind==='leather',burst=kind==='sunburst'
  const Material=glass?T.MeshPhysicalMaterial:T.MeshStandardMaterial
  const mat=new Material({
    color, metalness:polish?.94:brush?.88:burst?.12:.03,
    roughness:polish?.115:brush?.29:glass?.08:leather?.59:burst?.49:.57,
    envMapIntensity:metal?1.23:glass?.92:burst?.42:.63
  })
  mat.name=kind
  if(glass){
    // Model the coating separately. A transmission buffer blurs sub-pixel
    // lettering on small displays. The coated dome only contributes highlights.
    mat.transparent=true
    mat.opacity=.045
    mat.depthWrite=false
    mat.ior=1.52
    mat.clearcoat=.48
    mat.clearcoatRoughness=.05
    mat.color.set(0xa8c1d3)
    mat.metalness=0
  }
  if(!metal&&!glass&&!burst&&!leather)return mat
  mat.customProgramCacheKey=()=> 'forma-watch-'+kind
  mat.onBeforeCompile=shader=>{
    const coordinates=leather?'flatLeather':'position'
    shader.vertexShader=(leather?'attribute vec3 flatLeather;\n':'')+
      'varying vec3 watchLocal;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwatchLocal='+coordinates+';')
    const reflection=`
      vec3 watchV=normalize(vViewPosition);
      vec3 watchR=reflect(-watchV,normal);
      vec3 watchP=watchLocal;
      float watchX=dot(watchR,vec3(.9,-.36,.08))+.24*watchP.x;
    `
    const satin=`
      float streaks=1.-smoothstep(.001,.006,fwidth(watchP.x));
      float filament=sin(1827.*watchP.x+sin(151.*watchP.y)*.3)*.09
                    +sin(3389.*watchP.x+watchP.y*6.)*.065;
      outgoingLight*=1.+filament*streaks;
    `
    const softboxes=`
      float edgeLit=1.-smoothstep(.045,.108,abs(watchX+.26));
      float fill=1.-smoothstep(.03,.31,abs(watchX-.26));
      float top=1.-smoothstep(.03,.2,abs(watchR.y+.57+watchR.x*.4));
      float band=1.-smoothstep(.01,.105,abs(watchX-.055));
      outgoingLight*=.89-.51*band;
      outgoingLight+=diffuseColor.rgb*(.019+.18*fill+.44*edgeLit+.25*top);
    `
    const sun=`
      float radius=length(watchP.xy);
      float ray=atan(watchP.y,watchP.x+.00001);
      float fade=1.-smoothstep(.002,.026,fwidth(ray));
      float sweep=cos(ray*2.-watchR.x*3.2+watchR.y*2.8-.38);
      outgoingLight*=.84+.49*sweep+fade*(.09*sin(ray*268.)+.06*cos(ray*537.));
      outgoingLight+=vec3(.013,.021,.032)*pow(max(0.,sweep),6.);
      outgoingLight*=1.-.41*smoothstep(.392,.504,radius);
    `
    const hide=`
      vec2 cell=floor(watchP.xy*327.);
      float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.54);
      float fold=abs(fract(watchP.y*6.7+.04*sin(watchP.x*28.)+.23)-.5);
      float coverage=1.-smoothstep(.001,.006,length(fwidth(watchP.xy)));
      float crease=1.-smoothstep(.004,.03+6.7*fwidth(watchP.y),fold);
      outgoingLight*=.986+.26*(grain-.5)*coverage-.17*crease;
    `
    const crystal=`
      float glint=1.-smoothstep(.012,.145,abs(watchX+.23+watchP.y*.39));
      float edge=pow(1.-clamp(dot(watchV,normal),0.,1.),3.);
      diffuseColor.a+=.097*glint+.24*edge;
      outgoingLight+=vec3(.69,.83,1.)*(.44*glint+.29*edge);
    `
    const surface=glass?crystal:burst?sun:leather?hide:softboxes+(brush?satin:'')
    shader.fragmentShader='varying vec3 watchLocal;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',reflection+surface+'\n#include <opaque_fragment>')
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
    for(const [x,y,d=0] of pts)vertex(out,x,y,z+d)
    for(let i=1;i<pts.length-1;i++){
      if(flip)out.idx.push(base,base+i+1,base+i)
      else out.idx.push(base,base+i,base+i+1)
    }
  }
  function strip(mat,lo,z0,hi,z1,smooth=false,closed=true){
    const out=buffer(mat),base=out.p.length/3,n=lo.length
    const pair=i=>{
      const [x,y,d=0]=lo[i],[u,v,k=0]=hi[i]
      vertex(out,x,y,z0+d)
      vertex(out,u,v,z1+k)
    }
    if(smooth)for(let i=0;i<n;i++)pair(i)
    for(let i=0;i<(closed?n:n-1);i++){
      const j=(i+1)%n
      const a=smooth?base+i*2:out.p.length/3,b=smooth?base+j*2:a+2
      if(!smooth){pair(i);pair(j)}
      out.idx.push(a,b,b+1,a,b+1,a+1)
    }
  }
  // Sweep a contoured cross section along a curved clasp, link or crystal.
  // Sharing the vertices on adjacent ribs keeps the reflections continuous.
  function sweep(mat,ribs,closed=false){
    const out=buffer(mat),base=out.p.length/3,n=ribs[0].length
    for(const rib of ribs)for(const point of rib)vertex(out,...point)
    for(let i=0;i<ribs.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){
      const a=base+i*n+j,b=base+i*n+(j+1)%n
      out.idx.push(a,b,b+n,a,b+n,a+n)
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
  return {at,pivot,cap,strip,sweep,solid,block,cyl,rim,radial,finishModel}
}

// Build the strap flat first. Every material, including the stitches and
// clasp, uses the same rest coordinate along the band. Reshaping this space
// keeps the ends connected as the wrist control changes the turn radius.
const bendStart=.682, bendRadius=.718
const bendEnd=bendStart+pi*bendRadius
function band(g,style,m){
  const {at,strip,block,cap,cyl,sweep,rim}=g
  const linked=style===0||style===2,rubber=style===3||style===5
  const start=style===1?.672:style===0?.538:.546
  const length=bendEnd+bendStart-.208-start
  const width=t=>(style===1?.545:style===0?.76:.615)-Math.min(t*1.86,1)*(style===0?.203:.094)
  const back=-.031
  const span=width(1)
  // A folding clasp with distinct end links, hinge caps and a release.
  at(0,bendEnd+bendStart,back,0,()=>{
    block(m.shade,span-.034,.61,.067,0,.011)
    block(m.metal,span+.009,.461,.111,0,.021)
    block(m.brushed,span-.022,.43,.033,.057,.014)
    block(m.shade,span-.042,.008,.004,.075,0)
    for(const d of [-1,1]){
      at(0,.202*d,.06,0,()=>block(m.metal,span-.017,.018,.035,0,.007))
      at(.5*span*d,.045,0,0,()=>block(m.brushed,.034,.115,.062,0,.008))
      at(.5*span*d,-.152,0,0,()=>cyl(m.metal,.021,.027,0,16),0,pi/2)
    }
    at(0,-.092,.078,pi,()=>letters(g,'FORMA',m.ink,.042,.115,1.08))
  })
  for(const direction of [0,pi])at(0,0,0,direction,()=>{
    if(linked){
      const broad=style===0,rows=broad?19:22
      const parts=broad?[.228,.115,.314,.115,.228]:[.257,.126,.234,.126,.257]
      // The central links bridge the seams of their neighbours. Each individual
      // piece has a rolled, barrel-shaped top and polished bevels on both ends.
      function link(w,h,polished,outer){
        const mat=polished?m.metal:m.brushed
        const depth=broad?.057:.055,arch=broad?.012:polished?.028:.02
        const section=(x,b)=>{
          const a=h*.5-b,z=depth-b
          return [[a,-z+.016],[a,z-.019],[a-.006,z-.005],
            [a*.82,z+arch*.23],[a*.46,z+arch*.79],[0,z+arch],
            [-a*.46,z+arch*.79],[-a*.82,z+arch*.23],[-a+.006,z-.005],
            [-a,z-.019],[-a,-z+.016],[-a+.012,-z],[a-.012,-z]]
            .map(([y,z])=>[x,y,z])
        }
        const end=w*.5,lo=section(-end,.008),hi=section(end,.008)
        const l=section(-end+.007,0),r=section(end-.007,0)
        sweep(m.metal,[lo,l],true)
        sweep(mat,[l,r],true)
        sweep(m.metal,[r,hi],true)
        for(const sign of [-1,1])at(end*sign,0,0,0,()=>{
          const profile=(sign<0?lo:hi).map(([,y,z])=>[-sign*z,y])
          cap(m.brushed,profile,0,sign<0)
          if(sign!==outer)return
          cyl(m.shade,.021,.002,.001,12)
          cyl(m.metal,.016,.002,.002,12)
          block(m.shade,.021,.003,.001,.0035,0)
        },0,sign*pi*.5)
      }
      let center=-.5
      for(let j=0;j<parts.length;j++){
        const f=parts[j],polished=j%2===1,offset=polished?.5:0
        for(let i=0;i<rows+offset;i++){
          const lo=Math.max(0,i-offset),hi=Math.min(rows,i+1-offset)
          const t=(lo+hi)*.5/rows,w=width(t),y=start+t*length
          const h=(hi-lo)*length/rows-.004
          const x=(center+f*.5)*w
          const lift=polished?(broad?.008:-.006):j===2?.002:-.006
          at(x,y,back+lift,0,()=>{
            link(w*f-.004,h,polished,j===0?-1:j===4?1:0)
          },0,x*.13)
          if(j===2)at(0,y,back-.025,0,()=>{
            block(m.shade,w-.045,h+.012,.025,.014,0)
          })
        }
        center+=f
      }
      return
    }
    // A padded leather spine with recessed stitch channels and turned edges.
    const cross=(t,r=0)=>{
      const a=(width(t)-r)*.5,b=.051-r*.5,z=back
      const shoulder=rubber?0:.023*(1-.33*t)
      const right=[[a,-b+.016],[a,.03],[a-.008,.043],[a-.027,b],
        [a-.048,b-.003],[a-.071,b],[a-.085,b+shoulder*.53],[a-.11,b+shoulder*.91]]
      return [...right,[0,b+shoulder],...right.slice().reverse().map(([x,h])=>[-x,h]),
        [-a+.018,-b],[a-.018,-b]].map(([x,h])=>[x,z+h])
    }
    at(0,0,0,0,()=>{
      const ribs=[]
      for(let i=64;i>=0;i--){
        const t=i/64
        ribs.push(cross(t,i===64?.018:0).map(([x,y])=>[x,y,-start-t*length]))
      }
      sweep(m.band,ribs,true)
      for(const t of [0,1])cap(m.band,cross(t,t?.018:0),-start-length*t,!!t)
    },pi/2)
    for(const s of [-1,1])for(let j=0;j<(rubber?32:51);j++){
      const t=(j+.5)/(rubber?32:51)
      at(s*(width(t)*.5-.049),start+t*length,back+.05,.035*s,()=>{
        if(rubber)block(m.band,.017,.078,.009,0,0)
        else{
          block(m.thread,.007,.031,.006,0,0)
          for(const d of [-1,1])at(0,d*.015,0,0,()=>cap(m.ink,circle(.0045,6),.001))
        }
      })
    }
    if(rubber)for(let i=0;i<30;i++){
      const t=(i+.5)/30
      at(0,start+t*length,back+.052,0,()=>{
        if(style===5){
          const w=width(t)-.166
          block(m.band,w,.064,.027,0,.008)
          block(m.band,w-.037,.027,.013,.012,.004)
        }else{
          for(const s of [-1,1]){
            at(.109*s,0,0,0,()=>{
              rim(m.band,.037,.029,.008,0,16)
              cap(m.ink,circle(.03,16),.001)
            })
            at(.023*s,0,0,0,()=>block(m.accent,.012,.096,.003,0,0))
          }
        }
      })
    }
  })
}

function crystal(g,mat,r,oblong){
  const profile=oblong?rect(.756,1.124,.041,5):circle(r,64)
  const edge=oblong?.176:.191
  const rings=[[1,-.009],[.991,.002],[.976,.007],[.876,.012],[.628,.018],[.35,.023],[.135,.024]]
  g.sweep(mat,rings.map(([scale,h])=>profile.map(([x,y])=>[x*scale,y*scale,edge+h])),true)
  g.cap(mat,profile.map(([x,y])=>[x*.135,y*.135]),edge+.024)
}

function casework(g,id,m){
  const {at,solid,cyl,block,cap,strip,radial,rim,sweep}=g
  const oblong=id===1,oct=id===0,dive=id===5,race=id===3
  const shell=oblong?rect(.954,1.406,.092,4):oct?circle(.657,8,pi/8):circle(.617,80)
  const scale=k=>shell.map(([x,y])=>[x*k,y*k])
  const edge=scale(.984),smooth=!oct&&!oblong
  cap(m.brushed,scale(.961),-.122,true)
  strip(m.metal,scale(.961),-.122,shell,-.098,smooth)
  strip(m.brushed,shell,-.098,shell,.055,smooth)
  strip(m.metal,shell,.055,edge,.081,smooth)
  strip(m.shade,edge,.081,edge,.092,smooth)
  strip(m.metal,edge,.092,shell,.099,smooth)
  strip(m.brushed,shell,.099,edge,.116,smooth)
  cap(m.shade,shell,.063)
  if(oblong){
    const inner=rect(.775,1.142,.035,4),bead=rect(.752,1.121,.028,4)
    strip(m.metal,edge,.116,rect(.89,1.321,.052,4),.157)
    strip(m.brushed,rect(.89,1.321,.052,4),.157,inner,.169)
    strip(m.metal,inner,.169,bead,.177)
    strip(m.shade,bead,.177,rect(.734,1.10,.03,4),.104)
    solid(m.dial,rect(.755,1.122,.032,4),.099,.011)
    for(const s of [-1,1])at(s*.424,0,.148,0,()=>{
      const row=(y,r)=>circle(r,16).map(([x,z])=>[x,y,-z])
      sweep(m.metal,[row(-.719,.036),row(-.703,.05),row(-.645,.053),row(.645,.053),row(.703,.05),row(.719,.036)],true)
      for(const d of [-1,1])at(0,d*.715,0,0,()=>cyl(m.brushed,.038,.011,0,16),pi*.5)
    })
    crystal(g,m.glass,0,true)
  }else{
    const r=oct?.482:race||dive?.469:.508
    if(oct){
      // Tapered end links under the case meet the first moving links.
      for(const d of [0,pi])at(0,0,0,d,()=>{
        const ends=[[.392,.809,-.014],[.5,.804,-.013],[.591,.765,-.025],[.648,.738,-.035]]
        const ribs=ends.map(([y,w,z])=>rect(w,.159,.021,2).map(([x,v])=>[x,y,z-v]))
        sweep(m.brushed,ribs,true)
        for(const [j,flip] of [[0,true],[3,false]]){
          const [y,w,z]=ends[j]
          at(0,y,z,0,()=>cap(m.brushed,rect(w,.159,.021,2),0,flip),-pi/2)
        }
        for(const s of [-1,1]){
          at(s*.37,.594,-.039,0,()=>{
            cyl(m.metal,.028,.041,0,12)
            cyl(m.shade,.016,.003,.021,12)
            block(m.metal,.024,.003,.003,.023,0)
          },0,s*pi*.5)
        }
      })
      const outside=circle(.641,8,pi/8),mid=circle(.607,8,pi/8)
      strip(m.shade,edge,.116,outside,.137)
      strip(m.metal,outside,.137,outside,.156)
      strip(m.metal,outside,.156,mid,.186)
      // A true opening leaves the dial recessed under the lip of the bezel.
      const face=circle(1,64).map(([x,y],i)=>{
        const radius=.607*Math.cos(pi/8)/Math.cos(((i+4)%8-4)*pi/32)
        return [x*radius,y*radius]
      })
      strip(m.brushed,face,.186,circle(.501,64),.186)
      radial(8,()=>at(0,.529,.186,0,()=>{
        cap(m.ink,circle(.028,16),.001)
        cyl(m.shade,.026,.003,.002,6)
        rim(m.metal,.026,.021,.003,.006,6)
        cap(m.metal,circle(.021,6),.006)
        block(m.ink,.038,.004,.001,.007,0)
      }))
    }else if(id===2){
      const n=152
      const flutes=circle(.604,n).map(([x,y],i)=>i%2?[x*.976,y*.976,-.009]:[x,y,0])
      strip(m.metal,circle(.607,n),.116,flutes,.144)
      strip(m.metal,flutes,.144,circle(.527,n),.185)
    }else{
      const outside=race||dive?.627:.603
      rim(m.brushed,.607,outside,.116,.154)
      if(race||dive){
        rim(m.metal,outside,outside-.012,.154,.173)
        rim(m.ink,outside-.012,outside-.022,.173,.181)
        rim(m.ink,outside-.022,r+.019,.181,.185)
        rim(m.shade,.603,.6,.182,.183)
        radial(60,i=>{
          if(dive&&i%5===0){
            at(0,.543,.188,0,()=>{
              if(i===0){
                cap(m.accent,[[-.044,.036],[0,-.041],[.044,.036]],.001)
                cyl(m.white,.013,.003,.003,16)
              }else if(i%10===0)digits(g,String(i),m.white,.054)
              else cap(m.white,rect(.011,.05),0)
            })
          }else if(dive&&i<16||race){
            at(0,.582,.185,0,()=>cap(m.white,rect(i%5?.004:.007,i%5?.013:.025),0))
          }
          if(dive)at(0,.625,.14,0,()=>block(m.shade,.039,.016,.038,0,0))
        })
        if(race){
          for(const [angle,value] of [[0,60],[55,400],[72,300],[90,240],[108,200],[135,160],[154,140],[180,120],[216,100],[240,90],[270,80],[308,70]]){
            at(0,0,.187,-angle*pi/180,()=>at(0,.532,0,0,()=>digits(g,String(value),m.white,.041)))
          }
          at(0,0,.188,-.432,()=>at(0,.535,0,0,()=>letters(g,'TACHYMETER',m.accent,.022)))
        }
      }else{
        const arcs=[[.603,.155],[.597,.166],[.586,.176],[.568,.184],[.549,.188],[r+.019,.185]]
        sweep(m.metal,arcs.map(([radius,z])=>circle(radius,80).map(([x,y])=>[x,y,z])),true)
      }
    }
    rim(m.metal,r+.019,r+.006,.185,.191)
    rim(m.shade,r+.006,r-.002,.191,.184)
    rim(m.brushed,r-.002,r-.006,.184,.125)
    rim(m.shade,r-.006,r-.012,.125,.113)
    cyl(m.dial,r,.012,.105,80)
    crystal(g,m.glass,r+.002,false)
    if(!oct)for(const sy of [-1,1])for(const sx of [-1,1]){
      // Sculpted lugs narrow and descend towards the spring bars.
      at(0,0,0,sy<0?pi:0,()=>{
        const sides=[[.38,.371,.169,.105],[.492,.365,.126,.091],
                     [.595,.35,.097,.064],[.694,.34,.072,.019]]
        const curves=sides.map(([y,x,w,z])=>rect(w,.192,.017,1).map(([u,v])=>[x*sx+u,y,z-.096-v]))
        sweep(m.brushed,curves,true)
        for(const [j,flip] of [[0,false],[3,true]]){
          const [y,x,w,z]=sides[j]
          at(x*sx,y,z-.096,0,()=>cap(m.brushed,rect(w,.192,.017,1),0,flip),pi/2)
        }
        const bevel=sides.map(([y,x,w,z])=>[[(x+w/2-.026)*sx,y,z+.001],[(x+w/2-.006)*sx,y,z-.006]])
        if(sx<0)bevel.forEach(p=>p.reverse())
        sweep(m.metal,bevel)
        at(.382*sx,.617,-.058,0,()=>cyl(m.shade,.014,.012,0,12),0,pi/2)
      })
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

// Small engraved type, in units of one ninth of a cap height. These strokes
// are part of the dial geometry and remain readable on the closest zoom.
const type={
  0:'105061685919080110',1:'173930 1050',2:'08195968670060',3:'095968665525 556461501000',
  4:'5950 590363',5:'690905556461501000',6:'5919080110506164551504',7:'096920',
  8:'195968665515060819 155564615010010315',9:'1050616859190803155566',
  A:'003960 1353',B:'00094958675505 055564615000',C:'68190801105061',
  D:'00094968615000',E:'69090060 0555',F:'690900 0555',G:'681908011050616333',
  H:'0900 6960 0565',I:'193959 3930 1050',J:'196961501001',K:'0900 0269 2460',
  L:'090060',M:'0009346960',N:'00096069',O:'105061685919080110',P:'00095968665505',
  Q:'105061685919080110 4260',R:'00095968665505 3560',S:'69190806155463615000',
  T:'0969 3930',U:'090110506169',V:'093069',W:'0910345069',X:'0960 0069',
  Y:'093469 3430',Z:'09690060','/':'0069'
}
function letters(g,str,m,h,weight=.115,spacing=.88){
  const stroke=h*weight*.5
  for(let i=0;i<str.length;i++){
    const paths=type[str[i]]
    if(!paths)continue
    const offset=(i-(str.length-1)/2)*h*spacing
    for(const path of paths.split(' ')){
      let x,y
      for(let j=0;j<path.length;j+=2){
        const u=(+path[j]-3)*h/9+offset,v=(+path[j+1]-4.5)*h/9
        if(j){
          const len=Math.hypot(u-x,v-y),dx=(u-x)*stroke/len,dy=(v-y)*stroke/len
          const a=x-dx*.56,b=y-dy*.56,c=u+dx*.56,d=v+dy*.56
          g.cap(m,[[a+dy,b-dx],[c+dy,d-dx],[c-dy,d+dx],[a-dy,b+dx]],0)
        }
        x=u;y=v
      }
    }
  }
}
function digits(g,str,m,h){
  letters(g,str,m,h,.131,.91)
}

function roman(g,m){
  const {at,block}=g
  const names=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=Math.sin(a),y=Math.cos(a),word=names[i]
    const px=[0,.164,.292,.294][Math.min(i%6,6-i%6)]
    const py=[.454,.443,.228,0][Math.min(i%6,6-i%6)]
    at(Math.sign(x)*px,Math.sign(y)*py,0,-a,()=>{
      for(let j=0;j<word.length;j++){
        at((j-(word.length-1)*.5)*.032,0,0,0,()=>{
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
  const {at,block,cyl,rim,cap,strip,radial}=g
  const label=(text,y,h,mat=m.mark,z=.008,weight=.118)=>
    at(0,y,z,0,()=>letters(g,text,mat,h,weight,.94))
  if(id===1){
    roman(g,m.ink)
    label('AUTOMATIC',.215,.032,m.ink)
    label('SWISS MADE',-.285,.016,m.ink)
    return
  }
  const race=id===3,dive=id===5
  const radius=id===0?.466:race||dive?.453:.492
  // Engine-turned square facets below the marine dial's applied indices.
  if(!id){
    const lo=rect(.044,.044),top=rect(.038,.038)
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      if(Math.hypot(i,j)>8.43)continue
      at(i*.048,j*.048,0,0,()=>{
        strip(m.dial,lo,0,top,.0025)
        cap(m.dial,top,.0025)
      })
    }
  }
  rim(m.shade,radius+.005,radius,.002)
  rim(m.mark,radius-.034,radius-.036,.004,.004,96)
  radial(60,i=>{
    const hour=i%5===0
    at(0,radius-.017,.005,0,()=>cap(m.mark,rect(hour?.009:.004,hour?.026:.015),0))
    if(!hour||((id===0||id===2)&&i===15))return
    at(0,radius-(race?.08:.094),.009,0,()=>{
      if(dive){
        if(i===0){
          const tri=[[-.05,.05],[0,-.058],[.05,.05]]
          cap(m.metal,tri,.004)
          cap(m.white,tri.map(([x,y])=>[x*.81,y*.81]),.006)
        }else if(i%15){
          rim(m.metal,.044,.036,.001,.007,24)
          cap(m.mark,circle(.036,24),.006)
        }else{
          block(m.metal,.048,.105,.012,.001,.004)
          cap(m.mark,rect(.035,.09),.008)
        }
      }else if(id===4){
        const p=[0,-.066],q=[.017,.026],r=[0,.05],s=[-.017,.026],ridge=[0,.025,.01]
        cap(m.metal,[p,q,ridge],0)
        cap(m.metal,[p,ridge,s],0)
        cap(m.metal,[q,r,s,ridge],0)
      }else{
        const w=race?.023:id===2?.036:.039,h=race?.051:.098
        for(const x of i===0?[-.023,.023]:[0])at(x,0,0,0,()=>{
          block(race?m.ink:m.metal,w,h,.013,0,.004)
          cap(race?m.metal:m.white,rect(w*.45,h*.79),.007)
        })
      }
    })
  })
  if(id===0||id===2){
    at(radius-.097,0,.008,0,()=>{
      block(m.metal,.135,.086,.01,0,.004)
      cap(m.ink,rect(.12,.071),.006)
      cap(m.white,rect(.11,.063),.007)
      at(0,0,.008,0,()=>digits(g,'18',m.ink,.047))
    })
  }
  if(race){
    for(const [x,y,a] of [[.215,0,.33],[-.215,0,-.83],[0,-.215,1.8]]){
      at(x,y,.004,0,()=>{
        rim(m.metal,.126,.116,0,.003,48)
        cap(m.ink,circle(.116,48),.003)
        for(let i=0;i<4;i++)rim(m.shade,.034+i*.011,.033+i*.011,.004,.004,32)
        radial(30,i=>at(0,.103,.006,0,()=>cap(m.white,rect(.003,i%5?.008:.017),0)))
        for(const [j,t] of (y?['60','15','30','45']:x>0?['30','5','15','25']:['12','3','6','9']).entries()){
          at(.072*Math.sin(j*pi*.5),.072*Math.cos(j*pi*.5),.008,0,()=>digits(g,t,m.white,.024))
        }
        at(0,0,.011,a,()=>at(0,.032,0,0,()=>block(m.accent,.008,.116,.003,0,0)))
        cyl(m.metal,.011,.006,.012,12)
      })
    }
    label('CHRONOGRAPH',.215,.024,m.ink)
    label('AUTOMATIC',.174,.014,m.ink)
  }else if(id===4){
    at(0,-.21,.006,0,()=>{
      rim(m.metal,.151,.141,0,.005)
      cap(m.ink,circle(.142,48),.005)
      rim(m.mark,.117,.115,.007,.007)
      radial(30,i=>at(0,.128,.008,0,()=>cap(m.mark,rect(.0025,i%5?.008:.016),0)))
      at(-.024,.004,.011,0,()=>cyl(m.mark,.083,.003))
      at(.012,.024,.015,0,()=>cyl(m.ink,.077,.003))
      for(const [x,y] of [[.071,-.04],[.05,.068],[-.012,.086],[.01,-.089],[.032,.012],[.087,.021]]){
        at(x,y,.018,0,()=>{
          cap(m.mark,rect(.002,.022),0)
          cap(m.mark,rect(.015,.003),0)
        })
      }
    })
    label('PHASE DE LUNE',.188,.022)
  }else if(dive){
    label('DIVER',.202,.04,m.white)
    label('300 M / 1000 FT',-.188,.018,m.accent)
    label('AUTOMATIC',-.222,.017,m.mark)
  }else{
    label(id===0?'AUTOMATIC':'PERPETUAL',.201,.032)
    label(id===0?'MARINE':'CHRONOMETER',-.19,.023)
    label(id===0?'100 M':'AUTOMATIC',-.224,.016)
  }
  // Raised, two-facet lozenge in the space below twelve.
  at(0,race?.273:.267,.009,0,()=>{
    const edge=race?m.ink:m.metal
    cap(edge,[[-.039,0],[0,-.025],[0,.024]],0)
    cap(edge,[[0,-.025],[.039,0],[0,.024]],0)
    for(const d of [-1,1])cap(m.mark,[[0,-.014],[.023*d,0],[0,.014]],.002,d<0)
  })
  for(const d of [-1,1])at(0,0,.006,d*.175,()=>at(0,-radius+.054,0,0,()=>letters(g,d<0?'SWISS':'MADE',m.mark,.014)))
}

function hands(g,id,m,z){
  const {at,pivot,solid,cyl,block,cap,rim}=g
  const short=id===1,wide=id===5,race=id===3,dress=id===4
  for(const [key,len,w,level] of [
    ['hours',short?.20:wide?.265:.271,wide?.064:dress?.043:.045,z+.029],
    ['minutes',short?.266:wide?.388:.414,wide?.043:dress?.032:.031,z+.044]
  ])pivot(key,()=>{
    const hour=key==='hours',metal=short?m.accent:race?m.ink:m.metal
    if(dress||short){
      // A folded ridge gives the two sides of a dauphine hand different values.
      const mid=short?len*.51:.057,span=short?w*.47:w*.57
      const heel=[0,-.052],left=[-span,mid],right=[span,mid],tip=[0,len]
      solid(metal,[heel,right,tip,left],level-.002,.005)
      cap(metal,[heel,right,tip,[0,mid,.009]],level+.001)
      cap(short?metal:m.shade,[heel,[0,mid,.009],tip,left],level+.001)
    }else if(wide){
      const p=hour?.162:.28
      at(0,(p-.025)*.5,level,0,()=>{
        block(m.metal,w*.78,p+.061,.009,0,.003)
        cap(m.mark,rect(w*.39,p+.042),.005)
      })
      const head=[[-w,p],[w,p],[0,len]]
      solid(hour?m.metal:m.accent,head,level,.01)
      cap(m.mark,[[-w*.72,p+.011],[w*.72,p+.011],[0,len-.019]],level+.0055)
    }else{
      const neck=hour?.025:.034,tip=race?.062:.021
      const blade=[[0,-neck],[w*.5,0],[w*.47,len-tip],[0,len],[-w*.47,len-tip],[-w*.5,0]]
      solid(metal,blade,level,.008)
      const raised=blade.map(([x,y])=>[x*.77,y*.966])
      g.strip(metal,blade,level+.004,raised,level+.008)
      cap(metal,raised,level+.008)
      at(0,(len-tip+.04)*.5,level+.009,0,()=>{
        cap(race?m.accent:m.white,rect(w*.44,len-tip-.053),0)
      })
    }
    cyl(metal,.032,.013,level,22)
  })
  pivot('seconds',()=>{
    const len=short?.30:wide||race?.432:.446,heel=short?.076:.119
    const accent=dress?m.metal:m.accent
    at(0,(len-heel)*.5,z+.057,0,()=>block(accent,.0064,len+heel,.003,0,0))
    at(0,-heel+.008,z+.058,0,()=>{
      rim(accent,.019,.011,0,.001,20)
      if(race||wide)cap(m.ink,circle(.011,20),0)
    })
    if(wide||race)at(0,len-.08,z+.058,0,()=>{
      cyl(accent,.021,.004,0,20)
      cap(m.white,circle(.014,20),.003)
    })
    cyl(accent,.024,.008,z+.058,24)
    rim(m.metal,.022,.014,z+.063,z+.065,24)
    cap(m.ink,circle(.014,20),z+.065)
    cyl(m.metal,.007,.002,z+.066,16)
  })
}

// An exposed movement is visible through the reverse. The gear and eccentric
// oscillating weight have independent pivots so neither requires rebuilding.
function movement(g,id,m){
  const {at,cyl,block,cap,strip,radial,rim,pivot}=g
  const r=id===1?.421:.502
  const arc=(radius,a,b,n=40)=>Array.from({length:n+1},(_,i)=>{
    const theta=a+(b-a)*i/n
    return [radius*Math.cos(theta),radius*Math.sin(theta)]
  })
  const inscribe=(str,radius,theta,h,z,ink)=>{
    for(let i=0;i<str.length;i++){
      const a=theta-(i-(str.length-1)*.5)*h*1.18/radius
      at(radius*Math.cos(a),radius*Math.sin(a),z,a-pi/2,()=>letters(g,str[i],ink,h,.13))
    }
  }
  at(0,0,-.123,0,()=>{
    cyl(m.metal,r,.022,0,56)
    rim(m.brushed,r,r-.023,.012,.023)
    rim(m.brushed,r-.023,r-.074,.023,.023)
    rim(m.metal,r-.074,r-.083,.023,.026)
    rim(m.shade,r-.083,r-.097,.026,.021)
    cap(m.shade,circle(r-.096,60),.021)
    inscribe('AUTOMATIC',r-.049,pi*.5,.021,.024,m.ink)
    inscribe('SAPPHIRE',r-.049,-pi*.5,.021,.024,m.ink)
    radial(6,()=>at(r-.047,0,.023,.47,()=>{
      cap(m.ink,circle(.017,12),.001)
      cap(m.metal,circle(.013,12),.002)
      cap(m.shade,rect(.02,.004),.003)
    }))
    const scaled=id===1?.8:1
    for(let k=0;k<8;k++)rim(m.brushed,(.395-.014*k)*scaled,(.391-.014*k)*scaled,.022,.022,48)
    for(const a of [.1,pi+.3]){
      const outer=arc(.372*scaled,a,a+1.7),inner=arc(.249*scaled,a,a+1.7)
      strip(m.brushed,outer,.031,inner,.031,false,false)
      strip(m.metal,inner,.031,inner,.023,false,false)
      for(let i=0;i<3;i++){
        const theta=a+.16+i*.68
        at(.314*scaled*Math.cos(theta),.314*scaled*Math.sin(theta),.032,theta,()=>{
          rim(m.shade,.021,.014,0,.002,16)
          cap(m.ink,circle(.014,12),.001)
          cap(m.metal,rect(.022,.003),.002)
        })
      }
    }
    const cog=(size,n)=>{
      const outer=circle(size,n*4).map(([x,y],i)=>i%4<2?[x,y]:[x*.915,y*.915])
      strip(m.metal,outer,.006,circle(size*.81,n*4),.006)
      strip(m.metal,outer,0,outer,.006)
      radial(6,()=>at(0,size*.47,.005,0,()=>block(m.brushed,.01,size*.75,.006,0,0)))
      rim(m.metal,.034,.017,.009,.012,20)
      cyl(m.shade,.017,.005,.012,16)
      cap(m.metal,rect(.02,.003),.015)
    }
    at(.171*scaled,-.077*scaled,.025,0,()=>cog(.116*scaled,28))
    at(.01,.127*scaled,.025,0,()=>cog(.154*scaled,36))
    at(-.159*scaled,-.118*scaled,.025,0,()=>pivot('balance',()=>{
      cog(.149*scaled,32)
      for(let i=0;i<5;i++)rim(m.brushed,(.049+i*.012)*scaled,(.045+i*.012)*scaled,.009,.009,32)
    }))
    pivot('rotor',()=>{
      const outer=arc(r-.095,.18,pi-.18),inner=arc(r-.218,.18,pi-.18)
      strip(m.brushed,outer,.064,inner,.064,false,false)
      strip(m.metal,outer,.044,outer,.064,false,false)
      strip(m.metal,inner,.064,inner,.044,false,false)
      strip(m.metal,outer,.064,arc(r-.108,.18,pi-.18),.068,false,false)
      strip(m.metal,arc(r-.211,.18,pi-.18),.066,inner,.064,false,false)
      inscribe('CALIBRE  0'+(id+1),r-.158,pi*.5,.026,.065,m.ink)
      for(const d of [-1,1])at(0,0,.056,d*.88,()=>{
        const span=r-.205
        cap(m.metal,[[-.029,0],[.029,0],[.051,span],[-.051,span]],.005)
        at(0,.145,0,0,()=>block(m.metal,.039,.248,.009,0,.003))
      })
      cyl(m.metal,.074,.019,.063,32)
      rim(m.shade,.056,.045,.074,.074,24)
      cyl(m.brushed,.034,.005,.075,20)
      cap(m.ink,rect(.043,.006),.078)
    })
  },pi)
}

export function watch(variant=0){
  const id=styles[variant]?Number(variant):0
  const [base,shade,dialColor,marks,accent,bandColor]=styles[id]
  const root=new T.Group()
  root.name=timepieces[id].name
  const m={
    glass:finish(0xdceefe,'sapphire'),
    metal:finish(base,'polish'),brushed:finish(base,'brush'),shade:finish(shade,'brush'),
    dial:finish(dialColor,[0,2,4].includes(id)?'sunburst':'satin'),
    mark:finish(marks),accent:finish(accent),ink:finish(0x12161c),white:finish(0xfaf6e8),
    band:finish(bandColor,id===1||id===4?'leather':'satin'),
    thread:finish(id===1?0xb18258:0x667897)
  }
  const g=atelier(root)
  g.pivot('bracelet',()=>band(g,id,m))
  casework(g,id,m)
  const level=id===1?.105:.112
  g.at(0,0,level,0,()=>dial(g,id,m))
  hands(g,id,m,level)
  movement(g,id,m)
  g.finishModel()
  sizeBand(root)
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

export function sizeBand(group,mm=175){
  const strap=group.getObjectByName('bracelet')
  if(!strap)return
  // The straight sections by the lugs and across the clasp stay rigid.
  // Only the arc length of the two half-turns varies. Bend from rest
  // positions on each input so adjusting back to 175 is exactly reversible.
  const amount=(Math.min(210,Math.max(140,mm))-175)/35
  const radius=bendRadius+amount*.153
  const bounds=new T.Box3()
  for(const mesh of strap.children){
    const geo=mesh.geometry,p=geo.attributes.position
    // Leather grain follows the original cut through both bends.
    const data=(geo.userData.flatBand??=p.array.slice())
    if(mesh.material.name==='leather'&&!geo.attributes.flatLeather){
      geo.setAttribute('flatLeather',new T.BufferAttribute(data,3))
    }
    for(let k=0;k<p.count;k++){
      const y=data[3*k+1],z=data[3*k+2],d=Math.abs(y)
      if(d<=bendStart)continue
      const a=Math.min(pi,(d-bendStart)/bendRadius)
      const r=radius+z+.031
      const dy=bendStart+r*Math.sin(a)-Math.max(0,d-bendEnd)
      p.setXYZ(k,data[k*3],Math.sign(y)*dy,r*Math.cos(a)-radius-.031)
    }
    p.needsUpdate=true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    geo.computeBoundingBox()
    bounds.union(geo.boundingBox)
  }
  group.userData.restY=-bounds.min.y
  group.userData.wristDepth=radius+.031
}
