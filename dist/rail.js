import * as T from './vendor/three.module.min.js'
import {items,img} from './collection.js'
import {shapes} from './shapes.js'

const TAU=Math.PI*2, N=12, STEP=TAU/N, R=4.53, Z=3.56
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const bell=(x,w)=>Math.exp(-(x*x)/(w*w))
const wrap=v=>(v%N+N)%N
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
const loader=new T.TextureLoader()
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const mesh=(geo,mat,parent,x=0,y=0,z=0)=>{
 const obj=new T.Mesh(geo,mat)
 obj.position.set(x,y,z);parent.add(obj);return obj
}
const heights=[2.9,2.85,2.88,3,2.87,3.12,2.77,2.8,3.08,2.78,3.13,2.83,
 3.0,2.95,3.26,2.82,3.25,3.08,2.94,2.85,3.24,3.0,3.25,2.91,
 2.42,2.42,2.42,2.42,2.54,2.37,2.35,2.41,1.94,1.9,1.59,1.55]
const isSock=id=>id>=24&&id<=27
const spreadWidth=id=>heights[id]*shapes['f'+id].w/shapes['f'+id].h+(isSock(id)?1.05:0)
const bounce=t=>1+2.2*(t-1)**3+1.2*(t-1)**2
const phase=(value,lo,hi)=>clamp((value-lo)/(hi-lo))

// The two skins share a continuous silhouette. Profile sampling follows the
// cuffs and the collar, and the surface rounds into individual sleeve lobes.
// The new collection uses a closed volume for each outline, including
// empty space under handles and between sleeves. Both sides meet at the rim.
function form(id,front){
 const shape=shapes['f'+id],reverse=shapes['b'+id]||shape
 const h=heights[id],w=h*shape.w/shape.h
 const rows=shape.rows.length,cols=shape.columns,stride=cols+2,len=(rows+2)*stride
 const distances=new Float32Array(len),index=new Int32Array(len).fill(-1)
 const p=[],uv=[],triangles=[],sign=front?1:-1
 const thickness=[.235,.218,.161,.215,.16,.19,.185,.20,.19,.23,.18,.29,
 .32,.32,.32,.32,.43,.45,.45,.48,.64,.73,.61,.61][id-12]
 const rx=w/cols,ry=h/rows,diagonal=Math.hypot(rx,ry)
 // Distance to the nearest seam along the grain, cross-grain and diagonals.
 for(let y=0;y<rows;y++){
  const intervals=shape.rows[y]
  for(let i=0;i<intervals.length;i+=2){
    distances.fill(10,(y+1)*stride+1+intervals[i],(y+1)*stride+1+intervals[i+1])
  }
 }
 const d=distances
 for(let j=stride+1;j<len-stride-1;j++)if(d[j])d[j]=Math.min(d[j-1]+rx,d[j-stride]+ry,d[j-stride-1]+diagonal,d[j-stride+1]+diagonal)
 for(let j=len-stride-2;j>=stride+1;j--)if(d[j])d[j]=Math.min(d[j],d[j+1]+rx,d[j+stride]+ry,d[j+stride+1]+diagonal,d[j+stride-1]+diagonal)
 function backU(y,x){
  const a=shape.rows[y],b=reverse.rows[y]
  if(!b.length)return (x+.5)/cols
  let match=0,near=Number.MAX_VALUE
  for(let i=0;i<b.length;i+=2){
   const l=Math.max(0,b[i]-x,x-b[i+1])
   if(l<near){near=l;match=i}
  }
  if(a.length===b.length){
    for(let i=0;i<a.length;i+=2)if(x>=a[i]&&x<a[i+1]){
      return mix(b[i]+.45,b[i+1]-.45,(x+.5-a[i])/(a[i+1]-a[i]))/cols
    }
  }
  return clamp(x+.5,b[match]+.52,b[match+1]-.52)/cols
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const j=(y+1)*stride+x+1
   if(!d[j])continue
   const u=(x+.5)/cols,v=(y+.5)/rows
   const rim=!d[j-1]||!d[j+1]||!d[j-stride]||!d[j+stride]
   const width=id>=32?.74:isSock(id)?.4:id>=28?.32:.24
   const dist=rim?0:clamp((d[j]-.68*Math.min(rx,ry))/width)
   const round=Math.sqrt(1-(1-dist)**2)
   const fold=id>=24?0:Math.sin(u*33+v*6)*.012+Math.cos(u*52-v*7)*.009
   const depth=id>=28&&id<32?.32+.68*ease(phase(v,.23,.53)):1
   const skew=id<24?.075*Math.sin(u*8+1)*v*v:0
   index[j]=p.length/3
   p.push((u-.5)*w,-v*h,skew+sign*round*(thickness*depth+fold))
   const t=front||isSock(id)?u:1-backU(y,x)
   uv.push(t,1-v)
 }
 function triangle(a,b,c){
   if(a>=0&&b>=0&&c>=0)front?triangles.push(a,b,c):triangles.push(c,b,a)
 }
 for(let y=1;y<rows;y++)for(let x=1;x<cols;x++){
   const j=(y+1)*stride+x+1,a=index[j-stride-1],b=index[j-1],c=index[j],e=index[j-stride]
   if(a>=0&&c>=0){triangle(a,b,c);triangle(c,e,a)}
   else{triangle(b,c,e);triangle(e,a,b)}
 }
 // Fair the cut edges without shifting either side away from the seam.
 const adj=Array.from({length:p.length/3},()=>[])
 for(let k=0;k<triangles.length;k+=3){
    for(let c=0;c<3;c++)adj[triangles[k+c]].push(triangles[k+(c+1)%3],triangles[k+(c+2)%3])
 }
 for(let it=0;it<3;it++){
   const prev=p.slice()
   for(let k=0;k<adj.length;k++){
    if(adj[k].length===0)continue
    let x=0,y=0
    for(const n of adj[k]){x+=prev[n*3];y+=prev[n*3+1]}
    p[k*3]=mix(prev[k*3],x/adj[k].length,.65)
    p[k*3+1]=mix(prev[k*3+1],y/adj[k].length,.65)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(triangles);g.computeVertexNormals()
 return g
}

function skin(id,front) {
 if(id>=12)return form(id,front)
 const h=heights[id],f=shapes['f'+id],b=isSock(id)?f:shapes['b'+id]
 const w=h*f.w/f.h, sign=front?1:-1,cols=120,rows=48
 const g=new T.BufferGeometry(),p=[],uv=[],indices=[]
 const loft=[.32,.275,.21,.14,.20,.18,.21,.34,.265,.235,.17,.295,.205,.23,.133,.215,.123,.195,.17,.195,.202,.215,.15,.29,
 .24,.24,.24,.24,.44,.46,.48,.42,.55,.68,.61,.66][id]
 for(let i=0;i<=cols;i++){
   const u=i/cols,x=u*2-1,ax=Math.abs(x),other=isSock(id)?i:cols-i
   const [ft,fb]=f.profile[i].map(n=>n*.001),[bt,bb]=b.profile[other].map(n=>n*.001)
   const top=(ft+bt)*.5,bottom=(fb+bb)*.5
   for(let j=0;j<=rows;j++){
     const v=.5-.5*Math.cos(Math.PI*j/rows),y=mix(top,bottom,v)
     const edge=Math.min((1-ax)*.45,(bottom-top)*Math.min(v,1-v))
     const round=Math.sqrt(clamp(1-(1-clamp(edge/.105))**2))
     const cuff=.58+.28*y
     const sleeve=bell(ax-cuff,.135)
     const volume=id>=24?(.85+.15*bell(x,.6)):(.64+.34*bell(x,.5)+.22*sleeve-.28*bell(ax-(cuff-.19),.059))
     const folds=.014*Math.sin(x*23+y*7)+.012*Math.sin(x*45+y*3)+sleeve*.023*Math.sin(y*48+x*7)
     const profile=id>=28&&id<32?(.13+.87*ease(phase(y,.32,.48))):id>=32?(.48+.52*Math.sin(Math.PI*y*.89)):(.69+.31*Math.sin(Math.PI*Math.pow(y,.73)))
     const body=round*(loft*volume+folds*(id>=24?.18:1))*profile
     const drape=id>=24?0:(.085*Math.sin(7*x+1.3)*y*y-.09*ax*ax+.13*bell(ax-.78,.19)*y)
     p.push(x*w*.5,-y*h,sign*body+drape)
     const ty=front?mix(ft,fb,v):mix(bt,bb,v)
     uv.push(.5+(((front||isSock(id))?u:1-u)-.5)*.989,1-(.5+(ty-.5)*.989))
     if(i&&j){
       const a=i*(rows+1)+j,c=a-rows-1
       if(front)indices.push(c-1,c,a,a,a-1,c-1)
       else indices.push(c-1,a,c,c-1,a-1,a)
     }
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
const vert=`
varying vec3 n;
varying vec3 v;
varying vec2 st;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 n=normalize(normalMatrix*normal);
 v=-p.xyz;st=uv;
 gl_Position=projectionMatrix*p;
}`
function fabric(id,front,render){
 const map=loader.load(img(id,front?'f':'b'),render)
 map.anisotropy=4
 return new T.ShaderMaterial({
   uniforms:{sway:{value:0},tex:{value:map},brightness:{value:1},gloss:{value:[0,4,7,12,16,21,28,29,30,31].includes(id)?.14:.04}},
   vertexShader:'uniform float sway;\n'+vert.replace('vec4 p=modelViewMatrix*vec4(position,1.);',
     'vec3 cloth=position; cloth.z+=sway*pow(1.-uv.y,2.)*sin(uv.x*11.+uv.y*2.); vec4 p=modelViewMatrix*vec4(cloth,1.);'),fragmentShader:`
   varying vec3 n; varying vec3 v; varying vec2 st;
   uniform sampler2D tex; uniform float brightness; uniform float gloss;
   void main(){
    vec4 c=texture2D(tex,st);
    if(c.a<.68 && abs(st.x-.5)>.41){
      vec2 offset=vec2(sign(.5-st.x)*.014,0.);
      c=texture2D(tex,st+offset);
      if(c.a<.6)c=texture2D(tex,st+offset*2.5);
      if(c.a<.5)c=texture2D(tex,st+offset*4.);
    }
    if(c.a<.36) discard;
    vec3 normal=normalize(n);
    float d=clamp(dot(normal,normalize(v)),0.,1.);
    float light=dot(normal,normalize(vec3(-.65,.5,.9)));
    float fres=pow(1.-d,3.);
    float spec=pow(max(0.,dot(reflect(-normalize(v),normal),normalize(vec3(-.85,.55,.5)))),13.);
    gl_FragColor=vec4((c.rgb*(.82+.17*light+.095*d)+gloss*(.58*spec+.62*fres))*brightness,1.);
   }`
 })
}
// Analytic studio reflections keep the moving hardware sharp at any scale.
function steel(tint=[.985,.994,1]){
 return new T.ShaderMaterial({
 uniforms:{tint:{value:new T.Vector3(...tint)}},vertexShader:vert,fragmentShader:`
 varying vec3 n; varying vec3 v; uniform vec3 tint;
 float band(float d,float w){return exp(-pow(abs(d/w),2.));}
 void main(){
  vec3 axis=normalize(n);vec3 r=reflect(-normalize(v),axis);
  float a=atan(r.z,r.x);
  float y=r.y+sin(3.*a)*.025;
  float tone=.52+.17*y+.08*cos(a*6.);
  tone-=.54*band(y+.12,.18)+.43*band(y-.57,.13);
  tone+=.58*band(y-.19,.095)+.34*band(y+.46,.15)+.34*band(y-.85,.16);
  tone-=.34*band(sin(a*3.+.6),.21);
  tone+=.59*band(sin(a*4.-.45),.1);
  tone=mix(tone,.13,1.-smoothstep(.0,.125,abs(dot(normalize(v),axis))));
  gl_FragColor=vec4(tint*clamp(tone,.065,1.12),1.);
 }`})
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
 plank.scale.x=Math.min(.71,spreadWidth(id)*.30);plank.scale.y=1.42;plank.geometry.translate(0,.088,0)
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

function railParts(room,wake){
 const root=new T.Group(),rig=new T.Group(),rack=[],pickables=[]
 const metal=steel([[.985,.994,1],[1.12,.831,.528],[.78,.89,1.07]][room])
 const wire=new T.MeshBasicMaterial({color:room===1?0xbd9b72:0xb2b2b0})
 const black=new T.MeshStandardMaterial({color:room===1?0x6b4631:0x211e1c,roughness:.48})
 const shade=shadeTex()
 root.add(rig);ceiling(rig,room,metal,wire)
 for(const {id,i,slot} of items.filter(p=>p.room===room)){
   const group=new T.Group(),mount=new T.Group(),cloth=new T.Group()
   group.add(mount,cloth);root.add(group)
   const drop=room===2?(isSock(id)?.66:id<32?.71:.99):.505
   let hook
   if(room===2)clip(mount,metal,id,drop)
   else hook=hanger(mount,metal,black,id)
   const layers=[],parts=[]
   const skins=[true,false].map(front=>[skin(id,front),fabric(id,front,wake)])
   for(let n=0;n<(isSock(id)?2:1);n++){
     const piece=new T.Group()
     cloth.add(piece);parts.push(piece)
     for(const [geo,mat] of skins){
      const l=mesh(geo,mat,piece,0,heights[id]*.5)
      l.userData.index=i;layers.push(l);pickables.push(l)
     }
   }
   const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),root)
   shadow.rotation.x=-Math.PI/2
   rack.push({group,hook,mount,cloth,layers,parts,shadow,id,i,slot,drop,over:0})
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
export function createRail(canvas,onChange,onOpen,onVertical){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.1,60)
 scene.add(new T.HemisphereLight(0xffffff,0x8d8a86,2))
 const key=new T.DirectionalLight(0xffffff,2.8);key.position.set(-2,4,3);scene.add(key)
 let frame,ready=false,sleeping=false
 function wake(){if(!frame&&!sleeping)frame=requestAnimationFrame(draw)}
 const displays=[]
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
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,2400/Math.max(width,height)))
   renderer.setSize(width,height,false)
   camera.aspect=width/height;wake()
 }
 function step(i,now=false) {
   const item=items[i]
   if(!item)return
   if(item.room!==active.room){switchRoom(item.room,i,now);return}
   goal+=wrap(item.slot-goal+N/2)-N/2
   if(now || reduce.matches)current=goal
   if(selected!==i){selected=i;onChange(i);kick=reduce.matches?1:0}
   wake()
 }
 function retire(){
   if(leaving){scene.remove(leaving.root);leaving=null}
 }
 function switchRoom(n,i=n*N,instant=false){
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
   if(!open&&detail){turn=0;angle=angle-Math.round(angle/TAU)*TAU;targetTilt=0;targetZoom=1}
   if(open){
    if(!detail||selected!==i){turn=0;angle=reduce.matches?0:-.33;tilt=targetTilt=0;zoom=targetZoom=1}
    step(i,true);retire();stage=1;kick=1
   }
   motionTime=1;detail=open;hover=-1;drag=null;mouse=0;canvas.style.cursor='grab';canvas.classList.remove('moving');wake()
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
   const dt=clamp((time-last)/1000,.002,.038);last=time
   const glide=k=>reduce.matches?1:1-Math.exp(-dt*k)
   const old=current
   if(!drag||detail)current=mix(current,goal,glide(8.9))
   if(!drag&&Math.abs(current-goal)<.0002)current=goal
   velocity=mix(velocity,(current-old)/dt,glide(10))
   focus=mix(focus,detail?1:0,glide(9.7))
   if(Math.abs(focus-Number(detail))<.0003)focus=Number(detail)
   const f=ease(focus),r=active.room
   stage=reduce.matches?1:Math.min(1,stage+dt/1.34)
   motionTime=reduce.matches?1:Math.min(1,motionTime+dt/2.55)
   kick=reduce.matches?1:Math.min(1,kick+dt/.88)
   angle=mix(angle,turn,glide(19));tilt=mix(tilt,targetTilt,glide(15))
   zoom=mix(zoom,targetZoom,glide(12));pan=mix(pan,mouse,glide(4))
   const ar=width/height,lookY=mix(-1.79,-1.945,f),D=14.5
   const transit=Math.sin(Math.PI*stage)**2
   const el=mix(-.015,0,f)+.045*transit
   camera.position.set((1-f)*pan*.21+transit*(r===1?1.05:-.5),lookY+Math.sin(el)*D,Math.cos(el)*D)
   camera.lookAt(0,lookY,0)
   const span=Math.max(height<570?10.35:8.82,Math.min(compact?11.4:13.3,13.55/ar),5.16/ar)
   const side=compact?0:height<=540?Math.min(365,width*.48):clamp(width*.39,365,535)
   const room=compact?height*.54-126:height-Math.min(116,Math.max(72,height*.112))-102
   const id=items[selected].id,h=heights[id],sw=spreadWidth(id)
   const displayHeight=Math.max(h,id>=32?sw*.87:0)+.25
   const detailSpan=Math.max(displayHeight*height/room,(sw+.25)*height/((width-side)*.77))*D/(D-Z)/zoom
   const lift=1+transit*.14
   camera.fov=360/Math.PI*Math.atan(mix(span*lift,detailSpan*(1+.17*Math.sin(Math.PI*motionTime)**2),f)/(D*2))
   const cy=mix(compact?.397:.421,compact?.27+15/height:.5,f)
   camera.setViewOffset(width,height,side*.5*f,(.5-cy)*height,width,height)
   camera.updateProjectionMatrix()
   if(leaving){
     const out=ease(phase(stage,0,.43))
     leaving.root.position.set((r===1?-1:1)*out,8.9*out,-2.4*out)
     leaving.root.rotation.set(-out*.15,out*.58,0)
     if(out>=1)retire()
   }
   const {root,rig,rack}=active
   const enter=phase(stage,.28,1)
   const fall=1-bounce(enter)
   root.visible=enter>0
   root.position.set(0,fall*(r===0?8.5:r===1?7.4:7.75),-2.1*(1-enter)**2)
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
   for(const o of rack){
     const {group,cloth,layers,shadow,hook,mount,id,i,slot,drop,parts}=o
     const a=(slot-current)*STEP+spin,cos=Math.cos(a),sin=Math.sin(a),here=selected===i
     const weight=bell(Math.acos(clamp(cos,-1,1)),.32)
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
     group.rotation.z=(clamp(velocity*.017,-.12,.12)*cos+spring*.14)*(1-f)
     if(hook)hook.rotation.y=Math.atan2(sin*.8,cos)-yaw
     mount.position.y=5.2*f;mount.visible=f<.994
     const accessory=r===2, socks=isSock(id)
     cloth.rotation.set(here?tilt*f:0,(here?angle*f:0)+spring*(r===1?.64:.27)+over*.068*sin,0)
     cloth.position.set(0,0,(.2*weight)*(1-f))
     const scale=1+((accessory?-.12:-.09)+(accessory?.20:.148)*weight+.025*over)*(1-f)
     cloth.scale.setScalar(scale)
     cloth.position.y=mix(-drop-heights[id]*.5*scale,-1.945,f)
     if(accessory){
        cloth.rotation.z+=pop*(socks?.055:.14)
        if(!socks)cloth.rotation.y+=pop*.37
        if(id>=32)cloth.position.y+=pop*.095
     }
     if(socks){
       for(const [j,part] of parts.entries()){
         const d=j?1:-1,step=.18*pop+.09*over+.25*spring
         part.position.set(d*(.435+.06*f+step*.23),d*step,d*.22)
         part.rotation.set(0,d*.075,d*(.074+step*.57))
       }
     }
     if(here&&motionTime<1)showcase(o,motionTime)
     const light=mix(.77+.19*cos+.04*weight+over*.058,1,f)
     for(const l of layers){
       l.material.uniforms.brightness.value=light
       l.material.uniforms.sway.value=accessory?0:.06*spring+clamp(velocity*.009,-.085,.085)+.11*Math.sin(motionTime*TAU)*Number(here)
     }
     shadow.visible=f<.99
     shadow.position.set(group.position.x+.06,-3.95,group.position.z)
     shadow.scale.set(5.55+weight*.6,3.7+weight*.5,1)
     shadow.material.opacity=(.086+.074*cos+.026*weight)*(1-f)*enter
   }
   renderer.render(scene,camera)
   if(!ready){ready=true;canvas.classList.add('ready')}
   animating=stage<1||kick<1||motionTime<1||Math.abs(velocity)>.0005||(!drag&&goal!==current)||focus!==Number(detail)||Math.abs(turn-angle)>.0002||Math.abs(tilt-targetTilt)>.0002||Math.abs(targetZoom-zoom)>.001||Math.abs(mouse-pan)>.005||rack.some(o=>o.group.visible&&Math.abs(o.over-Number(hover===o.i&&!drag))>.001)
   if(animating)wake()
 }
 function pick(e){
   if(detail)return selected
   if(stage<.65)return -1
   const rect=canvas.getBoundingClientRect()
   cast.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera)
   // Include the negative space inside a handbag handle or between two socks.
   const center=active.rack[items[selected].slot]
   if(center&&Math.abs(current-goal)<.2&&center.id>=24&&center.id<32){
      const local=cast.ray.clone().applyMatrix4(center.cloth.matrixWorld.clone().invert())
      const h=heights[center.id],w=spreadWidth(center.id)
      if(local.intersectsBox(new T.Box3(vec(-w*.35,-h*.45,-.16),vec(w*.35,h*.4,.16))))return selected
   }
   const hit=cast.intersectObjects(active.pickables,false)[0]
   return hit?.object.userData.index??-1
 }
 canvas.addEventListener('webglcontextrestored',wake)
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:performance.now(),speed:0,pos:current,turn,tilt,moved:false}
    canvas.classList.add('moving');hover=-1;wake()
 })
 canvas.addEventListener('pointermove',e=>{
   if(!drag){
    if(e.pointerType==='mouse'&&!detail){
      hover=pick(e);canvas.style.cursor=hover===-1?'grab':'pointer'
      mouse=reduce.matches?0:e.clientX/width*2-1;wake()
    }
    return
   }
   if(drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now()
   drag.moved ||= Math.hypot(dx,dy)>5
   if(!drag.moved)return
   if(!detail&&!drag.axis)drag.axis=Math.abs(dy)>Math.abs(dx)*1.25?'y':'x'
   if(drag.axis==='y')return
   if(detail){
    turn=drag.turn+dx/Math.min(width,800)*TAU
    targetTilt=clamp(drag.tilt+dy/height*1.55,-.65,.65)
   }else{
    const unit=clamp(width*.16,103,270)
    current=drag.pos-dx/unit
    drag.speed=mix(drag.speed,(drag.last-e.clientX)/Math.max(8,now-drag.t)/unit,.5)
    drag.last=e.clientX;drag.t=now
    step(active.room*N+wrap(Math.round(current)))
   }
   wake()
 })
 function release(e){
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null;canvas.classList.remove('moving')
   if(d.axis==='y'){
     const delta=d.y-e.clientY
     if(e.type==='pointerup'&&Math.abs(delta)>48)onVertical?.(Math.sign(delta))
   }else if(d.moved){
     if(!detail){
       const speed=performance.now()-d.t>90?0:d.speed
       step(active.room*N+wrap(Math.round(current+clamp(speed*145,-2,2))))
     }
   }else if(e.type==='pointerup'&&!detail){
     const id=pick(e)
     if(id===selected)onOpen(id)
     else if(id>=0)step(id)
   }
   wake()
 }
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release)
 canvas.addEventListener('pointerleave',()=>{hover=-1;mouse=0;wake()})
 canvas.addEventListener('wheel',e=>{
  if(detail||drag||e.ctrlKey)return
  const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(Math.abs(dx)<4)return
  e.preventDefault()
  if(!canvas.lastWheel||performance.now()-canvas.lastWheel>380){step(active.room*N+wrap(goal+Math.sign(dx)));canvas.lastWheel=performance.now()}
 },{passive:false})
 window.addEventListener('resize',size);size()
 return {step,switchRoom,motion,replay,inspect,spin(delta){turn+=delta;targetTilt=0;wake()},zoom(z){targetZoom=z;wake()},pause(v){sleeping=v;if(!v)wake()}}
}
