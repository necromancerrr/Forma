import * as T from './vendor/three.module.min.js'

export const shoes = [
  {brand:'Saint Laurent', name:'Court Low', price:790, color:'Porcelain and navy', fabric:'Calfskin', description:'An ivory court shoe with a navy heel tab and a perforated toe. Flat cotton laces sit above a fine line of saddle stitching.'},
  {brand:'Prada', name:'Relay Runner', price:1120, color:'Silver and vermilion', fabric:'Mesh and metallic leather', description:'Silver panels wrap a graphite mesh upper. Vermilion piping follows the arch down to a split rubber tread.'},
  {brand:'Dries Van Noten', name:'Sprint Trainer', price:675, color:'Oxblood', fabric:'Suede and calfskin', description:'A low, narrow racing profile in oxblood suede. Cream leather ribbons cross the sides and a fine gum sole curves up at the toe.'},
  {brand:'Celine', name:'Studio High', price:1090, color:'Chalk and black', fabric:'Grained leather', description:'A padded ankle and a striped cupsole give this high-top its silhouette. Black eyelet panels frame the chalk laces.'},
  {brand:'Balenciaga', name:'Ridge Trail', price:1320, color:'Black and citron', fabric:'Ripstop and rubber', description:'A caged upper and a deep lug sole form the body of this trail shoe. Citron cord and a woven heel loop add bright accents.'},
  {brand:'Loro Piana', name:'Port Slip-On', price:985, color:'Cognac', fabric:'Calf suede', description:'A soft cognac upper with a hand-stitched apron, tonal elastic gussets and a low ivory sole. Smooth leather lines the collar.'}
]

// Upper, overlay, heel, accents, laces, midsole, tread, lining and stitching.
const swatches = [
  [0xf1ede2,0xe1dccc,0x162035,0xba9055,0xfffcef,0xf5f2e9,0xbfb8a8,0xbdb3a3,0xc8beab],
  [0x47525f,0xbfcbdb,0x1a2130,0xf53519,0xdbe3e7,0xf1efdf,0x222329,0x121723,0xe7ecf0],
  [0x741f30,0x501122,0xeddac0,0xdab57a,0xe8d9c7,0xd39b66,0x8b4a25,0x471b25,0xa65d55],
  [0xece5d8,0x242324,0x181819,0x98784d,0xfaf2e0,0xf2eadb,0x303034,0x847e75,0xbdafa0],
  [0x303135,0x15161a,0x535653,0xc5ed3a,0xdef666,0x454646,0x16181a,0x111216,0x777a72],
  [0xb87345,0xa56035,0x81421e,0xa46036,0xd7ae80,0xf1e7d1,0xc6b189,0x64361f,0xe5c195]
]
const V=(x,y,z)=>new T.Vector3(x,y,z)
const mix=(a,b,u)=>a+(b-a)*u
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const smooth=t=>t*t*(3-2*t)
const ramp=(a,b,t)=>smooth(clamp((t-a)/(b-a)))
const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2))
const tau=2*Math.PI

// Bake all surfaces with the same finish together to keep draw calls low.
class Parts {
  constructor(){this.batches=new Map()}
  batch(material){
    if(!this.batches.has(material))this.batches.set(material,{p:[],uv:[],n:[],faces:[]})
    return this.batches.get(material)
  }
  append(geo,material,transform){
    if(transform)geo.applyMatrix4(transform)
    const a=this.batch(material),base=a.p.length/3
    for(const v of geo.attributes.position.array)a.p.push(v)
    for(const v of geo.attributes.uv.array)a.uv.push(v)
    for(const v of geo.attributes.normal.array)a.n.push(v)
    if(geo.index)for(const i of geo.index.array)a.faces.push(base+i)
    else for(let i=0;i<geo.attributes.position.count;i++)a.faces.push(base+i)
    geo.dispose()
  }
  // Vertex order is chosen from the local outside normal at the surface midpoint.
  surface(mat,nu,nv,sample,normal){
    const mid=sample(.5,.5)
    const across=sample(.501,.5).sub(mid)
    const down=sample(.5,.501).sub(mid)
    const invert=across.cross(down).dot(normal)<0
    const p=[],uv=[],idx=[]
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const u=i/nu,v=j/nv
      const a=sample(u,v)
      p.push(a.x,a.y,a.z);uv.push(u,v)
      if(!i||!j)continue
      const d=i*(nv+1)+j,c=d-1,b=d-nv-1,a0=b-1
      if(invert)idx.push(a0,b,c,b,d,c)
      else idx.push(a0,c,b,b,c,d)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    this.append(g,mat)
  }
  welt(points,r,material,n=points.length*2,sides=6,closed=false){
    const curve=new T.CatmullRomCurve3(points,closed)
    this.append(new T.TubeGeometry(curve,n,r,sides,closed),material)
  }
  oval(center,radii,material,n=V(0,1,0),resolution=8){
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),n.clone().normalize())
    this.append(new T.SphereGeometry(1,resolution,5),material,new T.Matrix4().compose(center,q,radii))
  }
  finish(name){
    const shoe=new T.Group()
    shoe.name=name
    for(const [mat,a] of this.batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(a.p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2))
      g.setIndex(a.faces)
      const object=new T.Mesh(g,mat)
      object.castShadow=true
      object.receiveShadow=true
      object.name=mat.name
      shoe.add(object)
    }
    return shoe
  }
}

export function sneaker(variant=0) {
  const k=clamp(Math.round(variant),0,5)
  const sprint=k===2, high=k===3, trail=k===4, slip=k===5, tech=k===1||trail
  const part=new Parts()
  const material=(name,color,roughness=.64,metalness=0)=>{
    const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
    m.name=name
    return m
  }
  const palette=swatches[k]
  const upper=material('Upper',palette[0],slip||tech||sprint?.92:.58)
  const panel=material('Quarter',palette[1],k===1?.34:.72,k===1?.40:0)
  const heel=material('Heel counter',palette[2],.49)
  const trim=material('Piping',palette[3],.43,tech?0:.25)
  const lace=material('Cotton',palette[4],.89)
  const sole=material('Rubber',palette[5],.75)
  const outsole=material('Tread',palette[6],.89)
  const lining=material('Lining',palette[7],.93)
  const thread=material('Stitching',palette[8],.91)
  const shadow=material('Eyelet interior',0x171418,.91)
  const eye=material('Eyelet',k===3?0xc8c1b7:0x83848b,.37,.52)

  const thickness=[.191,.228,.132,.224,.265,.167][k]
  const treadDepth=tech?.062:.023
  const girth=[.437,.456,.405,.442,.465,.419][k]
  const toeRise=tech?.164:sprint?.105:.082
  const lift=s=>toeRise*(1-ramp(-.026,.193,s))+(tech?.09:.036)*ramp(.86,1.04,s)
  const floor=s=>treadDepth+lift(s)+(tech?.047*bell(s,.548,.113):0)
  const top=s=>thickness+.71*lift(s)+(tech?.111*ramp(.21,.82,s):.026*ramp(.36,.83,s))
  // Half-width and the slight inward curve of the arch follow a shoe last.
  const width=s=>girth*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(2*s-1),4.7)))*
    (1+.044*bell(s,.241,.115)-.167*bell(s,.614,.175)-.071*ramp(.63,.90,s))
  const drift=s=>-.024*bell(s,.15,.16)+.023*bell(s,.65,.15)
  const vecX=s=>-1.263+2.522*s
  const rocker=s=>Math.pow(Math.max(0,1-Math.pow(Math.abs(2*s-1),12)),.32)
  const height=s=>{
    const base=slip?.255:.243
    const ankle=high?.56*ramp(.40,.68,s):0
    const rise=(slip?.268:tech?.404:.33)*ramp(.20,.645,s)
    return rocker(s)*(base-.072*(1-ramp(.013,.201,s))+rise+(sprint?-.06:.015)+ankle+
      (tech?.162:.106)*bell(s,.60,.112)-.058*bell(s,.795,.094)+.066*bell(s,.931,.063))
  }
  const start=high?.595:slip?.533:.584,end=.962
  function opening(s){
    const z=(2*s-start-end)/(end-start)
    return Math.abs(z)>1?0:Math.sqrt(1-z*z)*(slip?.76:.729)
  }

  // s runs toe to heel and t runs from the sole towards the tongue.
  function last(s,t,side,d=0){
    const arc=opening(s)
    const tilt=ramp(.186,.51,s)*(1-ramp(.80,.97,s))
    const a=1.571*t
    const w=width(s)*(.967-.165*tilt*(1-arc)*t)
    const z=w*(1-(1-arc)*Math.pow(t,2.42)+.021*Math.sin(t*Math.PI))
    const y=height(s)*(1-Math.pow(1-t,1.57))
    const startY=top(s)-.023
    return V(vecX(s)+(2*s-1)*d*.22,startY+y+d*Math.sin(a),drift(s)+side*(z+d*Math.cos(a)))
  }
  function base(s,t,side,scale=1){
    const v=width(s)*(scale+.052+.016*Math.sin(t*Math.PI))
    return V(-1.318+2.636*s,mix(floor(s),top(s),t),drift(s)+side*v)
  }
  const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
  function seam(mat,fn,r=.005,steps=18) {
    part.welt(samples(steps,fn),r,mat,steps,5)
  }
  function dash(mat,fn,count,r=.0035){
    const indices=[[0,1,2,0,2,3],[3,2,1,3,1,0]]
    const a=part.batch(mat)
    for(let i=0;i<count;i++){
      const p=fn((i+.16)/count),q=fn((i+.79)/count)
      const line=q.clone().sub(p).normalize()
      const tangent=line.clone().cross(Math.abs(line.y)<.85?V(0,1,0):V(1,0,0)).normalize()
      for(const normal of [tangent,line.clone().cross(tangent)]){
        const edge=normal.clone().multiplyScalar(r)
        const n=line.clone().cross(normal)
        const start=a.p.length/3
        for(const point of [p.clone().sub(edge),q.clone().sub(edge),q.clone().add(edge),p.clone().add(edge)]){
          a.p.push(point.x,point.y,point.z);a.n.push(n.x,n.y,n.z);a.uv.push(0,0)
        }
        for(const face of indices)for(const idx of face)a.faces.push(start+idx)
      }
    }
  }
  // Sidewalls with chamfered rims and a rounded, asymmetrical toe.
  for(const sign of [-1,1]){
    const side=V(0,0,sign)
    const ring=(u,t,a,b,sa,sb)=>base(.5-.5*Math.cos(Math.PI*u),mix(a,b,t),sign,mix(sa,sb,t))
    function band(mat,low,high,s0,s1){
      part.surface(mat,50,2,(u,t)=>ring(u,t,low,high,s0,s1),side)
    }
    band(outsole,0,.16,.945,.99)
    band(sole,.16,.31,.99,1)
    band(sole,.31,.895,1,.988)
    band(sole,.895,1,.988,.96)
    part.surface(sole,52,2,(u,v)=>{
      const s=.5-.5*Math.cos(Math.PI*u),p=base(s,1,sign,.96)
      p.z=mix(p.z,drift(s),v)
      return p
    },V(0,1,0))
    part.surface(outsole,52,3,(u,v)=>{
      const s=.5-.5*Math.cos(Math.PI*u),p=base(s,0,sign,.945)
      p.z=mix(p.z,drift(s),v)
      return p
    },V(0,-1,0))
    // Sculpted heel wedge and channels on the trail and mesh styles.
    if(tech){
      part.surface(heel,36,4,(u,v)=>{
        const s=.38+.619*u,cut=.95-(.27+.15*Math.sin(.7+u*6))*ramp(0,.205,u)
        return base(s,mix(.95,cut,v)+.03*Math.sin(u*6),sign,.997)
      },side)
      part.surface(trim,28,4,(u,v)=>{
        const s=.615+.31*u
        return base(s,.42+.125*Math.sin(u*Math.PI)+.125*v*Math.sin(u*Math.PI),sign,1.013)
      },side)
      for(let j=0;j<7;j++){
        const s=.075+j*.052
        seam(outsole,u=>base(s+u*.017,mix(.15,.465,u),sign,1.003),.009,4)
      }
    }else{
      seam(high?panel:outsole,u=>base(mix(.001,.999,u),.74,sign,.992),.006,38)
      dash(sprint?thread:outsole,u=>base(mix(.015,.985,u),.58,sign,1.001),63)
    }
    part.surface(upper,88,18,(u,v)=>last(.5-.5*Math.cos(Math.PI*u),v,sign),side)
    // Side overlays are cut along the same curved last as the upper.
    function patch(mat,fn,across=18,depth=6){
      part.surface(mat,across,depth,fn,side)
      seam(mat,u=>fn(u,0),.006,across)
      seam(mat,u=>fn(u,1),.006,across)
    }
    const toe=(u,v)=>{
      const lo=0, hi=(sprint?.28:.236)-(slip?.12:.103)*v+.035*Math.sin(v*4)
      return last(mix(lo,hi,u),mix(.035,1,v),sign,.012)
    }
    if(!slip){
      patch(k===0?upper:panel,toe,17,16)
      dash(thread,u=>toe(.94,u),17,.0045)
    }
    const quarter=(u,v)=>{
      const lo=(tech?.255:.34)+.107*v+(sprint?.04:.016)*Math.sin(5*v)
      return last(mix(lo,.965,u),mix(.038,.72+.16*u,v),sign,.009)
    }
    if(!tech&&!slip) {
      patch(upper,quarter)
      dash(thread,u=>quarter(.012,u),18)
      dash(thread,u=>quarter(u,.954),33)
    }
    if(tech){
      // Curved rails over a darker mesh sidewall.
      for(let layer=0;layer<3;layer++){
        const arc=(u,v)=>{
          const s=.115+.06*layer+u*(.87-.067*layer)
          const t=.16+.135*layer+.105*Math.sin(u*7.6-1.2*layer)+.07*Math.sin(u*14+.6*layer)
          return last(s,t+v*(.087-.054*Math.cos(6*u+layer)),sign,.021+.006*layer)
        }
        patch((layer===1&&k===1)?heel:panel,arc,32,3)
        if(layer===0)seam(trim,u=>arc(u,1),.007,32)
      }
      for(let i=0;i<4;i++){
        const strip=(u,v)=>{
          const foot=.372+i*.087
          return last(foot+.048*v-.091*u+.031*Math.sin(4*u+i*.7),.091+u*.695,sign,.034)
        }
        patch(i%2?heel:panel,strip,12,3)
        dash(thread,t=>strip(t,.194),12)
      }
    }else if(sprint){
      for(let i=0;i<2;i++){
        const ribbon=(u,v)=>last(.327+.11*i+.244*u+.072*v,.047+.72*u-.045*Math.sin(4*u),sign,.026)
        patch(heel,ribbon)
        dash(lace,u=>ribbon(u,.16),17)
      }
    }else if(slip){
      const gusset=(u,v)=>last(.398+.1*v+.077*u,.32+.486*u,sign,.017)
      patch(heel,gusset)
      for(let j=1;j<10;j++)seam(panel,u=>gusset(j*.1,u),.005,6)
      const apron=u=>last(.085+.346*u,.99-.43*Math.sqrt(u),sign,.019)
      seam(panel,apron,.022)
      dash(thread,u=>apron(u).add(V(0,.021,sign*.009)),25,.006)
    }else{
      if(high){
        const highBand=(u,v)=>last(.53+.461*u+.043*(1-u)*v,.39+.20*v+.05*Math.sin(5*u),sign,.026)
        patch(panel,highBand,24)
        dash(thread,u=>highBand(u,.84),24)
      }else{
        for(let row=0;row<2;row++)for(let j=0;j<7;j++){
          const s=.447+.0315*j+.012*row
          part.oval(last(s,.30+.081*row+.068*Math.sin(j*.64),sign,.011),V(.011,.003,.011),lining,V(0,.24,sign),6)
        }
      }
    }
    // Heel leather, rear piping and top cuff.
    const counter=(u,v)=>{
      const lo=.784+.091*v-.027*Math.sin(Math.PI*v)
      return last(mix(lo,.998,u),.025+v*(high?.93:slip?.58:.71),sign,.024)
    }
    patch(k===0?upper:panel,counter,17,8)
    dash(thread,u=>counter(.064,u),17)
    const cuff=(u,v)=>last(.777+.219*u+.05*(1-v)*(1-u),mix(.625+.027*Math.sin(6*u),.995,v),sign,.038)
    patch(heel,cuff,15,7)
    dash(slip?thread:lining,u=>cuff(u,.11),17)
    if(!slip){
      const low=sprint?.25:.224
      const stay=(u,v)=>last(low+.365*u+(.029+.033*u)*(1-v),mix(.5+.026*Math.cos(u*5),.772,v),sign,.043)
      patch((high||tech||sprint)?panel:upper,stay,19,5)
      dash(thread,u=>stay(u,.133),26)
    }
    if(high){
      for(let n=0;n<3;n++){
        const s=.583+n*.058
        part.oval(last(s,.268+.026*n,sign,.014),V(.022,.004,.023),eye,V(0,.22,sign))
        part.oval(last(s,.268+.026*n,sign,.019),V(.014,.004,.015),shadow,V(0,.22,sign))
      }
      const overlay=(u,v)=>last(.617+u*.344,.774+.161*v-.075*Math.sin(u*Math.PI),sign,.022)
      patch(upper,overlay,18,5)
      dash(thread,u=>overlay(u,.126),22)
    }
    if(k===0||high||tech){
      for(let row=0;row<3;row++)for(let j=0;j<4;j++){
        const p=last(.165+.028*row+.012*Math.cos(.6*j),.69+.087*j,sign,.004)
        part.oval(p,V(.009,.004,.009),tech?shadow:lining,V(-.13,.91,sign*.49),6)
      }
    }
  }
  // Sections underneath the sole are broken apart for a flexing tread.
  const count=trail?14:tech?17:24
  for(let j=0;j<count;j++){
    const center=(j+.5)/count
    const w=width(center)*.953
    for(const sign of [-1,1]){
      const tread=(u,v,y)=>{
        const s=center+(u-.5)*(tech?.64:.72)/count+Math.sin(v*3)*.007
        return V((s-.5)*2.636,floor(s)-y*treadDepth,drift(s)+sign*mix(.016,w,v))
      }
      part.surface(outsole,2,4,(u,v)=>tread(u,v,1),V(0,-1,0))
      for(const edge of [0,1]){
        part.surface(outsole,4,1,(u,v)=>tread(edge,u,1-v*1.18),V(edge*2-1,0,0))
        part.surface(outsole,2,1,(u,v)=>tread(u,edge,1-v*1.18),V(0,0,sign*(edge*2-1)))
      }
    }
  }
  // A rolled and recessed oval lining leaves the ankle opening hollow.
  const rim=(a,t)=>{
    const s=mix(start,end,.5-.5*Math.cos(a))
    const z=Math.sin(a)>0?1:-1
    const p=last(s,1,z,.003)
    p.x=mix(p.x,vecX(.79),t*.164)
    p.z=mix(p.z,drift(s),t*.23)
    p.y-=t*(high?.58:.31)
    return p
  }
  const loop=samples(43,i=>rim(i*tau,0)).slice(0,-1)
  part.welt(loop,high?.052:tech?.043:.028,tech?heel:upper,52,8,true)
  part.welt(loop.map((_,i)=>rim(tau*i/43,.092)),.022,lining,52,7,true)
  for(const sign of [-1,1]){
    part.surface(lining,28,3,(u,t)=>rim(sign*Math.PI*u,t),V(0,0,-sign))
    part.surface(shadow,28,3,(u,v)=>{
      const p=rim(sign*Math.PI*u,1)
      p.z*=1-v
      return p
    },V(0,1,0))
  }
  if(tech||high){
    const p=last(.986,.81,1,.02)
    for(const side of [-1,1]){
      const y=p.y+.089
      const shape=[V(1.245,y-.225,side*.05),V(1.266,y+.04,side*.05),V(1.228,y+.196,side*.05),V(1.168,y+.202,side*.05),V(1.123,y+.066,side*.05)]
      part.welt(shape,.011,trail?trim:heel,16)
    }
    const loop=new T.CatmullRomCurve3([V(1.245,p.y-.136,0),V(1.266,p.y+.129,0),V(1.228,p.y+.285,0),V(1.168,p.y+.291,0),V(1.123,p.y+.155,0)])
    part.surface(heel,16,2,(u,v)=>loop.getPoint(u).add(V(0,0,(v-.5)*.105)),V(1,1,0))
  }
  if(!slip){
    const tongue=(u,v)=>{
      const s=.218+.422*u
      const t=Math.abs(v-.5)*2
      const p=last(Math.min(.591,s),1-t*.345,v>.5?1:-1,.024)
      p.x=vecX(s)
      p.y+=.031*u+.063*ramp(.78,1,u)-.059*t*t
      p.z=drift(s)+(v-.5)*(.403+.072*u)
      return p
    }
    part.surface(tech?heel:upper,27,12,tongue,V(0,1,0))
    seam(tech?panel:upper,u=>tongue(1,u),.021,16)
    part.surface(high?panel:tech?trim:heel,4,4,(u,v)=>tongue(.858+.114*u,.279+.442*v).add(V(0,.014,0)),V(0,1,0))
    const pairs=high?8:tech?6:7
    function eyelet(i,side){
      const s=.254+.331*i/(pairs-1)
      return last(s,.676,side,.054)
    }
    for(let i=0;i<pairs;i++)for(const side of [-1,1]){
      const pos=eyelet(i,side)
      const n=V(-.29,.72,.64*side).normalize()
      part.oval(pos,V(.036,.012,.036),trail?heel:eye,n)
      part.oval(pos.clone().addScaledVector(n,.009),V(.026,.008,.026),shadow,n)
    }
    function cord(i,j,side,level){
      const line=samples(12,u=>{
        const p=eyelet(i,side).lerp(eyelet(j,-side),u)
        const s=(p.x+1.263)/2.522
        const q=clamp((s-.218)/.422)
        const y=tongue(q,.5).y+.012+level
        p.y=mix(p.y+.017,y,Math.pow(Math.max(0,Math.sin(Math.PI*u)),.77))
        return p
      })
      part.welt(line,trail?.0172:.0223,lace,12,7)
    }
    cord(0,0,1,.004)
    for(let i=1;i<pairs;i++){
      cord(i-1,i,1,.009)
      cord(i-1,i,-1,.042)
    }
  }
  return part.finish(shoes[k].name)
}
