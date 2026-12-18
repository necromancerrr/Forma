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


// 26 mm swatches. Keep the grain in object space at the same scale on the
// tongue, overlays and vamp. The paired height derivatives are tangent-space
// normals, so they respond to directional and studio lighting during rotation.
const textiles=new Map()
function swatch(kind) {
  if(textiles.has(kind)) return textiles.get(kind)
  const n=128, size=n*n
  const light=new Uint8Array(size*4),normal=new Uint8Array(size*4)
  const h=new Float32Array(size)
  let seed=58911
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  // A seeded tileable grain field for leather pebbling and suede nap.
  const field=Float32Array.from({length:size},()=>rand()-.5)
  const at=(x,y)=>(x&127)+((y&127)<<7)
  const noise=(u,v)=>{
    const x=Math.floor(u),y=Math.floor(v),a=smooth(u-x),b=smooth(v-y)
    return mix(mix(field[at(x,y)],field[at(x+1,y)],a),
      mix(field[at(x,y+1)],field[at(x+1,y+1)],a),b)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=at(x,y),a=tau*x/n,b=tau*y/n
    const fine=field[i],grain=noise(x/3.99,y/3.99),cloud=noise(x/16,y/16)
    let value
    if(kind==='mesh'){
      const row=y/10.6667
      const hole=Math.pow(Math.max(0,Math.cos(16*a+Math.PI*Math.round(row)))*
        Math.max(0,Math.cos(12*b)),.45)
      const yarn=Math.cos(32*a+1.8*Math.sin(12*b))*Math.sin(24*b)
      value=.90+.085*yarn-.68*hole+.065*fine
      h[i]=.25*yarn-.62*hole+.08*fine
    }else if(kind==='weave'){
      const braid=Math.sin(18*b)*Math.cos(28*a+2.4*Math.sin(18*b))
      value=.907+.077*braid+.086*fine
      h[i]=.168*braid+.084*fine
    }else if(kind==='ripstop'){
      const grid=Math.max(Math.cos(6*a),Math.cos(6*b))**16
      const twill=Math.sin(32*b)*Math.sin(32*a)
      value=.829+.12*grid+.087*twill+.06*fine
      h[i]=.28*grid+.16*twill+.036*fine
    }else if(kind==='suede'){
      value=.882+.186*fine+.141*grain+.112*cloud
      h[i]=.26*fine+.19*grain+.26*cloud
    }else if(kind==='rubber'){
      const stipple=Math.cos(a*24)*Math.cos(b*24)
      const pinhole=Math.max(0,grain-.315)*3.2
      value=.961+.055*fine+.034*grain+.022*stipple-.155*pinhole
      h[i]=.12*fine+.084*grain+.059*stipple-.127*pinhole
    }else{
      const pebble=Math.sqrt(Math.abs(grain+.22*cloud))
      value=.921+.101*pebble+.037*fine
      h[i]=.073*fine+.31*pebble+.107*grain
    }
    const lum=clamp(Math.round(value*255),0,255)
    light.set([lum,lum,lum,255],4*i)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=h[at(x-1,y)]-h[at(x+1,y)]
    const dy=h[at(x,y-1)]-h[at(x,y+1)]
    const scale=127/Math.hypot(dx,dy,1)
    normal.set([128+scale*dx,128+scale*dy,128+scale,255],at(x,y)*4)
  }
  const tile=data=>{
    const texture=new T.DataTexture(data,n,n)
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.magFilter=T.LinearFilter
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.generateMipmaps=true
    texture.anisotropy=4
    texture.needsUpdate=true
    return texture
  }
  const result={map:tile(light),normalMap:tile(normal)}
  textiles.set(kind,result)
  return result
}
const tinted=(p,a)=>{p.ao=a;return p}
const forward=V(1,0,0),up=V(0,1,0)

const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// Bake all surfaces with the same finish together to keep draw calls low.
class Parts {
  constructor(){this.batches=new Map()}
  batch(material){
    if(!this.batches.has(material))this.batches.set(material,{p:[],uv:[],n:[],rgb:[],faces:[]})
    return this.batches.get(material)
  }
  append(geo,material,transform){
    if(transform)geo.applyMatrix4(transform)
    const a=this.batch(material),base=a.p.length/3
    for(const v of geo.attributes.position.array)a.p.push(v)
    for(const v of geo.attributes.uv.array)a.uv.push(v)
    if(geo.attributes.color)for(const v of geo.attributes.color.array)a.rgb.push(v)
    else for(let j=0;j<geo.attributes.position.count;j++)a.rgb.push(1,1,1)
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
    const p=[],uv=[],idx=[],rgb=[]
    const scaleX=4*(sample(0,.5).distanceTo(mid)+sample(1,.5).distanceTo(mid))
    const scaleY=4*(sample(.5,0).distanceTo(mid)+sample(.5,1).distanceTo(mid))
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const u=i/nu,v=j/nv
      const a=sample(u,v)
      p.push(a.x,a.y,a.z);uv.push(u*scaleX,v*scaleY)
      const ao=a.ao??1
      rgb.push(ao,ao,ao)
      if(!i||!j)continue
      const d=i*(nv+1)+j,c=d-1,b=d-nv-1,a0=b-1
      if(invert)idx.push(a0,b,c,b,d,c)
      else idx.push(a0,c,b,b,c,d)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(idx);g.computeVertexNormals()
    // Pole vertices may touch a single collapsed quad on the heel or toe.
    const normals=g.attributes.normal
    for(let i=0;i<normals.count;i++){
      const p=3*i,a=normals.array
      if(!a[p]&&!a[p+1]&&!a[p+2])normals.setXYZ(i,normal.x,normal.y,normal.z)
    }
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
  // Half-elliptic cross section for a woven strap or flat shoelace.
  ribbon(mat,fn,width,depth,n=18,roll=0){
    const line=new T.CatmullRomCurve3(samples(n,fn))
    const points=line.getPoints(n)
    const sides=12,verts=this.batch(mat)
    let distance=0
    for(let i=0;i<=n;i++){
      const u=i/n,p=points[i],tangent=line.getTangent(u)
      const wide=tangent.clone().cross(up).normalize()
      wide.applyAxisAngle(tangent,typeof roll==='function'?roll(u):roll)
      const thin=wide.clone().cross(tangent).normalize()
      const w=typeof width==='function'?width(u):width
      if(i)distance+=p.distanceTo(points[i-1])
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides,x=Math.cos(a),y=Math.sin(a)
        const pos=p.clone().addScaledVector(wide,w*x).addScaledVector(thin,depth*y)
        const normal=wide.clone().multiplyScalar(depth*x).addScaledVector(thin,w*y).normalize()
        const ao=.65+.34*Math.max(0,y)
        const d=verts.p.length/3,c=d-1,b=d-sides-1
        verts.p.push(pos.x,pos.y,pos.z)
        verts.n.push(normal.x,normal.y,normal.z)
        verts.rgb.push(ao,ao,ao)
        verts.uv.push(distance*4,(j/sides)*(w*2+depth*2)*8)
        if(i&&j)verts.faces.push(b-1,c,b,b,c,d)
      }
    }
  }
  finish(name){
    const shoe=new T.Group()
    shoe.name=name
    for(const [mat,a] of this.batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(a.p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2))
      g.setAttribute('color',new T.Float32BufferAttribute(a.rgb,3))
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
  const material=(name,color,roughness,kind,metalness=0)=>{
    const m=new T.MeshStandardMaterial({
      color,roughness,metalness,side:T.DoubleSide,vertexColors:true,
      ...(kind?swatch(kind):{})
    })
    if(kind==='rubber')m.normalScale.setScalar(.67)
    if(kind==='weave')m.normalScale.setScalar(.73)
    m.name=name
    return m
  }
  const palette=swatches[k]
  const upper=material('Upper',palette[0],slip||tech||sprint?.92:.49,
    slip||sprint?'suede':trail?'ripstop':tech?'mesh':'leather')
  const panel=material('Quarter',palette[1],k===1?.32:.58,trail?'rubber':'leather',k===1?.49:0)
  const heel=material('Heel counter',palette[2],.48,tech?'rubber':'leather')
  const trim=material('Piping',palette[3],.44,null,tech?0:.36)
  const lace=material('Cotton',palette[4],.88,'weave')
  const sole=material('Rubber',palette[5],.74,'rubber')
  const outsole=material('Tread',palette[6],.82,'rubber')
  const lining=material('Lining',palette[7],.84,tech?'mesh':'weave')
  const thread=material('Stitching',palette[8],.87,'weave')
  const shadow=material('Eyelet interior',0x121115,.9)
  const eye=material('Eyelet',high?0xd0c9c0:0x918677,.29,null,.64)

  // About 110 mm per scene unit. Forefoot spring, waist and heel pitch
  // differ between the dinner slipper, the track shoe and the cupsoles.
  const thickness=[.204,.235,.130,.218,.262,.153][k]
  const treadDepth=trail?.044:tech?.032:.011
  const girth=[.437,.454,.405,.443,.468,.412][k]
  const toeRise=tech?.173:sprint?.123:high?.097:.079
  const lift=s=>toeRise*(1-ramp(-.05,.23,s))+(tech?.086:.038)*ramp(.864,1.034,s)
  const floor=s=>treadDepth+lift(s)+(tech?.068:.016)*bell(s,.577,.113)
  const top=s=>thickness+.74*lift(s)+(tech?.133:.038)*ramp(.27,.839,s)+
    (tech?.018*bell(s,.591,.09):.008*bell(s,.68,.16))
  const width=s=>girth*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(2*s-1),4.55)))*
    (1+.044*bell(s,.254,.125)-.168*bell(s,.614,.169)-.092*ramp(.63,.9,s))
  const drift=s=>-.043*bell(s,.168,.17)+.045*bell(s,.629,.145)
  const vecX=s=>-1.279+2.543*s
  const rocker=s=>Math.pow(Math.max(0,1-Math.pow(Math.max(0,1-2*s),11)),.27)
  const height=s=>{
    const ankle=high?.535*ramp(.412,.646,s):0
    const rise=(slip?.236:tech?.365:.301)*ramp(.255,.645,s)
    return rocker(s)*(.272+.027*bell(s,.195,.082)-.068*(1-ramp(.021,.18,s))
      +rise+(sprint?-.048:slip?-.025:.002)+ankle+(tech?.136:.069)*bell(s,.591,.117)
      -(high?.029:.076)*bell(s,.778,.091)+.096*bell(s,.94,.063))
  }
  const start=high?.608:slip?.549:.588,end=.961
  function opening(s){
    const z=(2*s-start-end)/(end-start)
    return Math.abs(z)>1?0:Math.sqrt(1-z*z)*(slip?.751:high?.765:.734)
  }

  // s runs toe to heel. t follows the rounded last up from the lasting margin.
  // The small diagonal compression folds move with all patches and stitches.
  function last(s,t,side,d=0){
    t=clamp(t)
    const arc=opening(s)
    const instep=ramp(.185,.51,s)*(1-ramp(.787,.972,s))
    const a=Math.PI*t*.5
    const w=width(s)*(.985-.159*instep*(1-arc)*t-.045*bell(s,.756,.125)*t)
    const heelSweep=ramp(.875,.998,s)
    const fold=(.014*bell(s,.281+.032*t,.013)+.009*bell(s,.324-.028*t,.01))*
      (.34+.66*Math.sin(t*Math.PI))*(tech?.62:1)
    const crease=.009*bell(s,.709+.037*t,.042)*Math.sin(27*t)
    const soft=.009*Math.sin(15*s+side)*Math.sin(11*t)*Math.sin(Math.PI*t)*instep
    const offset=d-fold+crease+soft
    const z=w*(1-(1-arc)*Math.pow(t,2.29)+.043*Math.sin(t*Math.PI))
    const y=height(s)*(1-Math.pow(1-t,1.71))
    const x=vecX(s)+(2*s-1)*offset*.3+(.027*Math.sin(t*Math.PI)-.054*t*t)*heelSweep+
      .018*t*(1-ramp(0,.055,s))
    const p=V(x,top(s)-.022+y+offset*Math.sin(a),
      drift(s)+side*(z+offset*Math.cos(a)*ramp(0,.005,Math.min(s,1-s))))
    const foot=.38+.62*ramp(0,.148,t)
    const tongueShadow=slip?0:ramp(.197,.256,s)*(1-ramp(.579,.624,s))*ramp(.525,.888,t)
    return tinted(p,foot*(1-fold*12)*(1-.48*tongueShadow*(d>.035?.25:1))*(.98+.02*Math.sin(41*s+7*t)))
  }
  // A small bevel along both ends keeps the toe and heel from reading as
  // vertical slabs. The waist is tucked in, the heel flares below the cup.
  function base(s,t,side,scale=1){
    const edge=Math.min(s,1-s)
    const curl=ramp(.892,1,s)
    const rim=tech?.046*bell(s,.844,.14)-.023*bell(s,.511,.182):0
    const v=width(s)*(scale+.032+rim*(1-t)+.005*Math.sin(t*Math.PI))
    const x=(s-.5)*(2.635-2*(.993-scale)*.31)
      +.048*(1-ramp(0,.12,s))*(1-t)**2-.069*curl*t*t
    const crease=tech?.028*Math.sin(11*s+.33)*Math.sin(Math.PI*t)*ramp(0,.17,edge):0
    return V(x,mix(floor(s),top(s),t)+crease,drift(s)+side*v)
  }
  const eased=u=>.5-.5*Math.cos(Math.PI*u)
  function seam(mat,fn,r=.005,steps=18) {
    part.welt(samples(steps,fn),r,mat,steps,5)
  }
  // Slightly recessed and alternating saddle stitches. Tiny rounded triangular
  // prisms catch a highlight without alpha-blended textures at grazing angles.
  function dash(mat,fn,count,r=.0034) {
    const a=part.batch(mat)
    for(let i=0;i<count;i++){
      const p=fn((i+.108)/count),q=fn((i+.852)/count)
      const line=q.clone().sub(p).normalize()
      if(!line.lengthSq())continue
      const tangent=line.clone().cross(Math.abs(line.y)<.87?up:forward).normalize()
      const bitangent=line.clone().cross(tangent)
      const start=a.p.length/3
      for(let j=0;j<4;j++){
        const angle=j*Math.PI*.5+i*.09
        const n=tangent.clone().multiplyScalar(Math.cos(angle)).addScaledVector(bitangent,Math.sin(angle))
        for(const point of [p,q]){
          const v=point.clone().addScaledVector(n,r)
          a.p.push(v.x,v.y,v.z);a.n.push(n.x,n.y,n.z)
          a.uv.push(point===p?0:.26,j/10);a.rgb.push(.97,.97,.97)
        }
        const b=start+2*j,c=start+2*((j+1)%4)
        a.faces.push(b,c,b+1,b+1,c,c+1)
      }
    }
  }
  for(const sign of [-1,1]){
    const side=V(0,0,sign)
    function band(mat,low,high,s0,s1,lo=1,hi=1){
      part.surface(mat,54,1,(u,t)=>tinted(base(eased(u),mix(low,high,t),sign,mix(s0,s1,t)),mix(lo,hi,t)),side)
    }
    band(outsole,0,.082,.922,.982,.47,.83)
    band(outsole,.082,.174,.982,.997,.83,.86)
    band(sole,.174,.244,.997,1.01,.69,1)
    band(sole,.244,.712,1.01,1.0)
    band(sole,.712,.754,1.0,.985,.99,.61)
    band(sole,.754,.797,.985,.998,.58,.92)
    band(sole,.797,.938,.998,.994,.98,1)
    band(sole,.938,1,.994,.961,1,.85)
    part.surface(sole,54,3,(u,v)=>{
      const s=eased(u),p=base(s,1,sign,.961)
      p.z=mix(p.z,drift(s),v)
      return tinted(p,.83-.52*ramp(0,.22,v))
    },up)
    part.surface(outsole,54,3,(u,v)=>{
      const s=eased(u),p=base(s,0,sign,.922)
      p.z=mix(p.z,drift(s),v)
      return tinted(p,.59)
    },V(0,-1,0))
    if(tech){
      const wedge=(u,v)=>{
        const s=.316+.684*eased(u)
        const width=(.22+.104*Math.sin(u*8))*ramp(.012,.308,u)
        return base(s,.87+.05*Math.sin(8*u)-width*v,sign,1.008+.012*Math.sin(Math.PI*v))
      }
      part.surface(heel,36,5,wedge,side)
      seam(heel,u=>wedge(u,1),.008,36)
      part.surface(trim,28,4,(u,v)=>{
        const s=.596+.359*u
        return base(s,.35+.112*Math.sin(u*Math.PI)+.123*v*Math.sin(u*Math.PI),
          sign,1.017+.011*Math.sin(v*Math.PI))
      },side)
      for(let j=0;j<6;j++){
        const s=.079+j*.053
        seam(outsole,u=>base(s+u*.013,mix(.115,.394,u),sign,1.009),.007,4)
      }
      for(let j=0;j<8;j++)seam(sole,u=>base(.773+.021*j+.019*u,.21+.193*u,sign,1.011),.005,4)
    }else{
      if(high||sprint)band(high?panel:outsole,.788,.89,1.001,1.001)
      dash(sprint?thread:outsole,u=>base(eased(u),.61,sign,1.007),83,.0036)
      if(high||k===0){
        const bumper=(u,v)=>base(.171*eased(u),.179+v*(.65-.21*u),sign,1.016)
        part.surface(sole,18,6,bumper,side)
        for(let j=1;j<31;j++){
          const step=j/31
          seam(sole,u=>bumper(step+.011*Math.sin(u*Math.PI),u),.004,3)
        }
      }
    }
    part.surface(upper,104,21,(u,v)=>last(eased(u),v,sign),side)
    // Return each leather cut down to the layer below it, including the
    // short ends. Darkened edge paint makes the thickness legible in profile.
    function patch(mat,fn,across=18,depth=6,thick=.016){
      part.surface(mat,across,depth,fn,side)
      for(const end of [0,1]) {
        for(const axis of [0,1]){
          part.surface(mat,axis?depth:across,1,(u,v)=>{
            const p=axis?fn(end,u,-thick*v):fn(u,end,-thick*v)
            return tinted(p,v?.33:.71)
          },side)
        }
      }
    }
    const toe=(u,v,d=0)=>{
      const hi=(sprint?.269:tech?.20:.225)-.123*v+.032*Math.sin(v*4.54)
      return last(hi*u*u,.021+.979*v,sign,.014+d)
    }
    if(!slip){
      const leather=k===0?upper:panel
      patch(leather,toe,17,14)
      seam(leather,u=>toe(1,u),.0045,19)
      dash(thread,u=>toe(.973,u,.004),19,.0038)
      if(high||sprint)dash(thread,u=>toe(.943,u,.004),18,.003)
    }
    const quarter=(u,v,d=0)=>{
      const lo=(tech?.255:.338)+.107*v+(sprint?.04:.023)*Math.sin(5*v)
      return last(mix(lo,.965,u),mix(.018,.712+.154*u,v),sign,.012+d)
    }
    if(!tech&&!slip) {
      patch(upper,quarter,24,10)
      seam(upper,u=>quarter(0,u),.006,18)
      dash(thread,u=>quarter(.013,u,.004),18)
      dash(thread,u=>quarter(.029,u,.004),19,.0027)
      dash(thread,u=>quarter(u,.943,.004),34)
    }
    if(tech){
      // Follow the vent openings with piping, a swept toe guard and
      // continuous tension straps from the flex joints to the eyestay.
      for(let layer=0;layer<2;layer++){
        const arc=(u,v,d=0)=>{
          const s=.072+.09*layer+u*(.913-.094*layer)
          const t=.072+.175*layer+.042*Math.sin(u*8.2-1.2*layer)+.018*Math.sin(u*14+.6*layer)
          return last(s,t+v*(.137-.047*Math.cos(6*u+layer)),sign,.02+.009*layer+d)
        }
        patch(layer?heel:panel,arc,36,4,.027)
        if(layer===0)seam(trim,u=>arc(u,1,.004),.007,36)
        else dash(thread,u=>arc(u,.27,.004),52,.003)
      }
      for(let i=0;i<4;i++){
        const strip=(u,v,d=0)=>{
          const foot=.397+i*.091
          return last(foot+(.049+.012*Math.cos(6*u))*v-.124*u+.028*Math.sin(4*u+i*.7),
            .046+u*.676,sign,.039+d)
        }
        patch(i%2?heel:panel,strip,14,3,.03)
        dash(thread,t=>strip(t,.19,.004),15)
        if(i%2)seam(panel,u=>strip(u,.78,.002),.0065,12)
      }
    }else if(sprint){
      for(let i=0;i<2;i++){
        const ribbon=(u,v,d=0)=>last(.317+.102*i+.205*u+.072*v,
          .032+.663*u-.045*Math.sin(4*u),sign,.026+d)
        patch(heel,ribbon)
        dash(lace,u=>ribbon(u,.141,.003),17)
        dash(lace,u=>ribbon(u,.866,.003),17)
      }
    }else if(slip){
      const gusset=(u,v,d=0)=>last(.409+.106*v+.069*u,.286+.518*u,sign,.017+d)
      patch(heel,gusset)
      for(let j=1;j<14;j++)seam(panel,u=>gusset(j/14,u,.004),.0045,6)
      const apron=(u,v,d=0)=>last(.081+.368*u+.011*v,1-.445*Math.sqrt(u)*(1-v),sign,.018+d)
      patch(upper,apron,27,8,.021)
      seam(panel,u=>apron(u,0),.018,25)
      dash(thread,u=>apron(u,.028,.018),28,.0054)
      dash(heel,u=>gusset(u,.042,.005),13,.0042)
    }else if(high){
      const highBand=(u,v,d=0)=>last(.531+.449*u+.043*(1-u)*v,
        .376+.191*v+.05*Math.sin(5*u),sign,.027+d)
      patch(panel,highBand,24)
      dash(thread,u=>highBand(u,.84,.004),28)
    }else{
      for(let row=0;row<2;row++)for(let j=0;j<7;j++){
        const s=.466+.028*j+.012*row
        part.oval(last(s,.264+.086*row+.053*Math.sin(j*.64),sign,.015),
          V(.011,.003,.011),lining,V(0,.24,sign),6)
      }
    }
    const counter=(u,v,d=0)=>{
      const lo=.768+.107*v-.042*Math.sin(Math.PI*v)
      return last(mix(lo,1,1-(1-u)**2),.017+v*(high?.91:slip?.63:.735),sign,.026+d)
    }
    patch(k===0?upper:panel,counter,20,11,.021)
    dash(thread,u=>counter(.023,u,.004),19)
    dash(thread,u=>counter(.047,u,.004),19,.003)
    const cuff=(u,v,d=0)=>last(1-(.213-.054*(1-v))*(1-u)**2,
      mix(.629+.037*Math.sin(6*u),.979,v),sign,.039+d)
    patch(heel,cuff,23,8,.026)
    dash(slip?thread:lining,u=>cuff(u,.094,.003),19)
    if(!slip){
      const low=sprint?.231:.214
      const stay=(u,v,d=0)=>{
        const s=low+(.586-low)*u+(.019+.023*u)*(1-v)+.009*Math.cos(v*Math.PI)
        const t=mix(.474+.032*Math.cos(u*5),.808+.019*Math.sin(u*5),v)
        return last(s,t,sign,(tech?.047:.034)+d)
      }
      const leather=high||tech||sprint?panel:upper
      patch(leather,stay,27,7,tech?.039:.027)
      seam(leather,u=>stay(u,.995),.007,24)
      dash(thread,u=>stay(u,.101,.004),28,.0038)
      dash(thread,u=>stay(u,.906,.004),27)
    }
    if(high){
      for(let n=0;n<3;n++){
        const s=.583+n*.058
        part.oval(last(s,.268+.026*n,sign,.014),V(.022,.004,.023),eye,V(0,.22,sign))
        part.oval(last(s,.268+.026*n,sign,.019),V(.014,.004,.015),shadow,V(0,.22,sign))
      }
      const overlay=(u,v,d=0)=>last(.617+u*.344,.774+.161*v-.075*Math.sin(u*Math.PI),sign,.022+d)
      patch(upper,overlay,22,5)
      dash(thread,u=>overlay(u,.126,.004),22)
    }
    if(k===0||high){
      for(let row=0;row<4;row++)for(let j=0;j<4;j++){
        const s=.118+.026*row+.016*Math.cos(.69*j)
        const t=.718+.078*j+.015*(row%2)
        const n=V(-.13,.91,sign*.49)
        part.oval(last(s,t,sign,.001),V(.013,.005,.013),panel,n,6)
        part.oval(last(s,t,sign,.005),V(.008,.004,.008),lining,n,6)
      }
    }
  }
  // Inset herringbone flex grooves and bevelled rubber blocks. Each lug
  // samples its own contour so the terminal lugs follow the rounded toe.
  const count=trail?16:tech?21:33
  for(let j=0;j<count;j++){
    const center=(j+.5)/count
    for(const sign of [-1,1]){
      const tread=(u,v,y)=>{
        const groove=tech?.39:.418
        const widthScale=groove*(1-.083*y)
        const zig=1-Math.abs(2*v-1)
        const lean=(tech?.43:.34)*Math.sin(Math.PI*center)**.44
        const s=center+((u-.5)*2*widthScale+(zig-.5)*lean)/count
        const p=base(s,0,sign,.916-.021*y)
        p.z=mix(drift(s),p.z,mix(.034,1,v))
        p.y+=treadDepth*(-y)
        return tinted(p,mix(.43,1,y)*(tech&&j%4===0?.73:1))
      }
      part.surface(outsole,2,4,(u,v)=>tread(u,v,1),V(0,-1,0))
      for(const edge of [0,1]){
        part.surface(outsole,4,1,(u,v)=>tread(edge,u,1-v*1.1),V(edge*2-1,0,0))
        part.surface(outsole,2,1,(u,v)=>tread(u,edge,1-v*1.1),V(0,0,sign*(edge*2-1)))
      }
    }
  }
  // A fully turned-in padded collar with a tapered insole, stitching and
  // shading into the ankle cavity. The back seam leans inward above the heel.
  const cushion=high?.063:tech?.058:slip?.026:.036
  function collar(angle,t){
    const s=mix(start,end,.5-.5*Math.cos(angle))
    const p=last(s,1,Math.sin(angle)>0?1:-1,.006)
    const out=V(-Math.cos(angle),0,Math.sin(angle)).normalize()
    const a=t*Math.PI
    p.addScaledVector(out,cushion*(Math.cos(a)-.67))
    p.y+=Math.sin(a)*cushion+.003
    return tinted(p,.96-.27*t*t)
  }
  function liner(angle,t){
    const p=collar(angle,1)
    p.z*=1-.164*t
    p.x=mix(p.x,vecX(.768),t*.189)
    p.y=mix(p.y,top(.814)+.123,t)
    return tinted(p,.052+.687*(1-t)**2.7)
  }
  for(const sign of [-1,1]){
    const arc=u=>sign*Math.PI*u
    part.surface(tech?heel:upper,32,6,(u,v)=>collar(arc(u),.65*v),up)
    part.surface(lining,32,4,(u,v)=>collar(arc(u),.65+.35*v),up)
    part.surface(lining,32,6,(u,v)=>liner(arc(u),v),V(0,0,-sign))
    part.surface(lining,32,5,(u,v)=>{
      const p=liner(arc(u),1)
      p.z*=1-v
      return tinted(p,.092+.134*v)
    },up)
    if(!tech)dash(thread,u=>collar(arc(u),.314),36,.0033)
    seam(lining,u=>collar(arc(u),.688),.0045,32)
  }
  if(tech||high){
    const rise=top(.942)+height(.942)+(high?.039:.072)
    const tab=new T.CatmullRomCurve3([
      V(1.217,rise-.462,0),V(1.258,rise-.197,0),V(1.225,rise-.008,0),
      V(1.166,rise+.035,0),V(1.132,rise-.012,0),V(1.098,rise-.183,0)])
    const pull=(u,v)=>tab.getPoint(u).add(V(0,0,.127*(v-.5)))
    part.surface(heel,26,3,pull,V(1,1,0))
    for(const edge of [0,1])seam(trail?trim:panel,u=>pull(u,edge),.009,22)
    dash(tech?trim:thread,u=>pull(u,.23).add(V(.004,0,0)),14,.003)
    dash(tech?trim:thread,u=>pull(u,.77).add(V(.004,0,0)),14,.003)
  }
  if(!slip){
    // Form a separate padded tongue, rolled top binding and woven label.
    const tongueMat=tech?heel:upper
    const tongue=(u,v,d=0)=>{
      const t=(v-.5)*2
      const s=.214+.429*u-.019*t*t*ramp(.844,1,u)
      const p=last(Math.min(start,s),1,1)
      const lip=ramp(.763,1,u)
      const sag=.007*Math.sin(21*u+1.3*t)+.013*t*t*u
      p.x=vecX(s)-.017*lip-.31*d
      p.y+=.018+.026*u+.078*lip-.055*t*t+sag+d
      p.z=drift(s)+t*(.207+.026*u)+.006*Math.sin(7*u)
      return tinted(p,(.69+.24*lip)*(.99-.276*t*t))
    }
    part.surface(tongueMat,32,14,tongue,up)
    part.surface(lining,16,6,(u,v)=>tongue(u,v,-.039),V(0,-1,0))
    for(const edge of [0,1]){
      part.surface(tongueMat,27,2,(u,v)=>tongue(u,edge,-.039*v),V(0,0,edge*2-1))
      seam(tongueMat,u=>tongue(u,edge,-.004),.011,25)
      dash(thread,u=>tongue(u,.047+.906*edge,.003),28)
    }
    part.surface(tongueMat,14,3,(u,v)=>tongue(1,u,-.039*v),V(1,1,0))
    seam(tongueMat,u=>tongue(1,u,-.012),.019,16)
    const label=(u,v)=>tongue(.829+.129*u,.241+.518*v,.009)
    part.surface(high?panel:tech?trim:heel,7,6,label,up)
    dash(thread,u=>label(.913,u).add(V(0,.003,0)),10,.0029)
    const pairs=high?8:tech?6:7
    function eyelet(i,side){
      const s=.252+.315*i/(pairs-1)
      return last(s,.684,side,tech?.053:.04)
    }
    function eyeNormal(i,side){
      const s=.252+.315*i/(pairs-1)
      const a=last(s+.002,.684,side,.056).sub(last(s-.002,.684,side,.056))
      const b=last(s,.686,side,.056).sub(last(s,.682,side,.056))
      return a.cross(b).normalize().multiplyScalar(side)
    }
    for(let i=0;i<pairs;i++)for(const side of [-1,1]){
      const pos=eyelet(i,side),n=eyeNormal(i,side)
      const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n)
      const rim=new T.TorusGeometry(.0295,.0061,5,12)
      const mat=trail?heel:k===0?panel:eye
      part.append(rim,mat,new T.Matrix4().compose(pos,q,V(1,1,1)))
      part.oval(pos,V(.027,.005,.027),shadow,n,10)
    }
    // Laces press against the crown. At each eye one strand goes under
    // the facing and the other turns outwards, alternating the crossover.
    const laceWidth=tech?.0225:sprint?.0305:.034
    const laceHeight=trail?.015:.0105
    function cord(i,j,side,over){
      const a=eyelet(i,side),b=eyelet(j,-side)
      const path=u=>{
        const p=a.clone().lerp(b,u)
        const s=(p.x+1.279)/2.543
        const q=clamp((s-.214)/.429)
        const bow=Math.sin(Math.PI*u)
        const lift=(over?.032:.005)*bow+.003*Math.sin(9*u+i)
        const y=tongue(q,.5).y
        p.y=mix(p.y,y+.021+lift,Math.max(0,bow)**.78)
        p.y+=.013*ramp(0,.114,Math.min(u,1-u))-.003
        p.x+=(over?.012:-.012)*Math.sin(tau*u)+.005*bow*Math.sin(i+.831)
        return p
      }
      const twist=u=>.11*Math.sin(i+tau*u)+.39*Math.cos(Math.PI*u)
      part.ribbon(lace,path,u=>laceWidth*(.615+.385*ramp(0,.19,Math.min(u,1-u))),
        laceHeight,18,twist)
    }
    cord(0,0,1,false)
    for(let i=1;i<pairs;i++){
      cord(i-1,i,1,i%2===1)
      cord(i-1,i,-1,i%2===0)
    }
    // Tuck trail and high-top laces behind the tongue. The low styles use
    // a dressed bow with flattened loops and short, crimped lace tips.
    const tucked=trail||high
    const knot=tongue(.801,.5).add(V(.012,.064,.004))
    for(const side of [-1,1]){
      const end=eyelet(pairs-1,side)
      const towards=tucked?tongue(.916,.5+side*.412,-.072):knot
      const loop=new T.CatmullRomCurve3([
        end,end.clone().add(V(.036,.037,-.021*side)),
        end.clone().lerp(towards,.47).add(V(.017,.046,0)),towards])
      part.ribbon(lace,u=>loop.getPoint(u),laceWidth*.864,laceHeight,14,.34*side)
      if(tucked)continue
      const offset=(x,y,z)=>knot.clone().add(V(x,y,z*side))
      const bow=new T.CatmullRomCurve3([
        offset(.006,0,0),offset(.042,.017,.123),offset(.033,.018,.264),
        offset(-.031,-.012,.298+.023*side),offset(-.053,-.022,.193),
        offset(-.024,-.023,.062),offset(.008,-.006,0)])
      part.ribbon(lace,u=>bow.getPoint(u),laceWidth*.93,laceHeight,27,
        u=>side*(.21+.66*Math.sin(u*Math.PI)))
      const tip=new T.CatmullRomCurve3([offset(-.014,.002,.003),offset(-.061,.016,.126),
        offset(-.098,-.049,.25),offset(-.114,-.132,.314),
        offset(-.138+.026*side,-.241+.021*side,.328)])
      part.ribbon(lace,u=>tip.getPoint(u),u=>laceWidth*(1-.48*ramp(.737,1,u)),laceHeight,19,
        u=>side*(.056+1.08*u))
      const a=tip.getPoint(1),b=tip.getPoint(.877)
      const q=new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize())
      part.append(new T.CylinderGeometry(.015,.014,a.distanceTo(b),8),
        k===0?trim:heel,new T.Matrix4().compose(a.clone().lerp(b,.5),q,V(1,1,1)))
    }
    if(!tucked){
      part.oval(knot,V(.052,.039,.049),lace,up,12)
      part.ribbon(lace,u=>knot.clone().add(V(.049*Math.cos(tau*u),.039*Math.sin(tau*u),.013*u)),
        .024,.009,18,.09)
    }
  }
  return part.finish(shoes[k].name)
}

// Bend the sole and upper together at the ball of each foot. Each free
// instance owns one uniform, leaving shared turntable geometry untouched.
export function walkingShoe(group){
 const flex={value:0},materials=[]
 group.traverse(m=>{
   if(!m.isMesh)return
   const mat=m.material=m.material.clone()
   materials.push(mat)
   mat.customProgramCacheKey=()=> 'forma-moving-shoe'
   mat.onBeforeCompile=shader=>{
     shader.uniforms.shoeBend=flex
     shader.vertexShader='uniform float shoeBend;\n'+shader.vertexShader
       .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
         float bend=shoeBend*(1.-smoothstep(-.94,-.39,position.x));
         mat2 flexRot=mat2(cos(bend),sin(bend),-sin(bend),cos(bend));
         objectNormal.xy=flexRot*objectNormal.xy;`)
       .replace('#include <begin_vertex>',`#include <begin_vertex>
         vec2 ball=vec2(-.57,.16);
         transformed.xy=flexRot*(transformed.xy-ball)+ball;`)
   }
 })
 return {set(value){flex.value=value},dispose(){for(const m of materials)m.dispose()}}
}
