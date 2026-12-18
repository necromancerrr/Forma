import * as T from './vendor/three.module.min.js'
import {items,img} from './collection.js'
import {shapes} from './shapes.js'

const TAU=Math.PI*2, N=items.length, STEP=TAU/N, R=4.53, Z=3.56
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
const heights=[2.9,2.85,2.88,3,2.87,3.12,2.77,2.8,3.08,2.78,3.13,2.83]

// The two skins share a continuous silhouette. Profile sampling follows the
// cuffs and the collar, and the surface rounds into individual sleeve lobes.
function skin(id,front) {
 const h=heights[id],f=shapes['f'+id],b=shapes['b'+id]
 const w=h*f.w/f.h, sign=front?1:-1,cols=120,rows=48
 const g=new T.BufferGeometry(),p=[],uv=[],indices=[]
 const loft=[.32,.275,.21,.14,.20,.18,.21,.34,.265,.235,.17,.295][id]
 for(let i=0;i<=cols;i++){
   const u=i/cols,x=u*2-1,ax=Math.abs(x),other=cols-i
   const [ft,fb]=f.profile[i].map(n=>n*.001),[bt,bb]=b.profile[other].map(n=>n*.001)
   const top=(ft+bt)*.5,bottom=(fb+bb)*.5
   for(let j=0;j<=rows;j++){
     const v=.5-.5*Math.cos(Math.PI*j/rows),y=mix(top,bottom,v)
     const edge=Math.min((1-ax)*.45,(bottom-top)*Math.min(v,1-v))
     const round=Math.sqrt(clamp(1-(1-clamp(edge/.105))**2))
     const cuff=.58+.28*y
     const sleeve=bell(ax-cuff,.135)
     const volume=(.64+.34*bell(x,.5)+.22*sleeve-.28*bell(ax-(cuff-.19),.059))
     const folds=.014*Math.sin(x*23+y*7)+.012*Math.sin(x*45+y*3)+sleeve*.023*Math.sin(y*48+x*7)
     const body=round*(loft*volume+folds)*(.69+.31*Math.sin(Math.PI*Math.pow(y,.73)))
     const drape=(.085*Math.sin(7*x+1.3)*y*y-.09*ax*ax+.13*bell(ax-.78,.19)*y)
     p.push(x*w*.5,-y*h,sign*body+drape)
     const ty=front?mix(ft,fb,v):mix(bt,bb,v)
     uv.push(.5+((front?u:1-u)-.5)*.989,1-(.5+(ty-.5)*.989))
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
   uniforms:{tex:{value:map},brightness:{value:1},gloss:{value:[0,4,7].includes(id)?.14:.04}},
   vertexShader:vert,fragmentShader:`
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
function steel(){
 return new T.ShaderMaterial({
 vertexShader:vert,fragmentShader:`
 varying vec3 n; varying vec3 v;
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
  gl_FragColor=vec4(vec3(.985,.994,1.)*clamp(tone,.065,1.),1.);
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
 plank.scale.x=id===10?.53:.71;plank.scale.y=1.42;plank.geometry.translate(0,.088,0)
 return hook
}
function shadeTex(){
 const c=document.createElement('canvas');c.width=256;c.height=256
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128)
 for(const t of [0,.16,.3,.45,.6,.75,.91,1]) grad.addColorStop(t,'rgba(33,28,22,'+(Math.max(0,Math.exp(-5*t*t)-.007))+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
 return new T.CanvasTexture(c)
}
export function createRail(canvas,onChange,onOpen) {
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.1,60)
 const assembly=new T.Group(),metal=steel(),wire=new T.MeshBasicMaterial({color:0xb2b2b0})
 scene.add(assembly)
 const black=new T.MeshStandardMaterial({color:0x211e1c,roughness:.46})
 scene.add(new T.HemisphereLight(0xffffff,0x8d8a86,2))
 const key=new T.DirectionalLight(0xffffff,2.8);key.position.set(-2,4,3);scene.add(key)
 const rail=mesh(new T.TorusGeometry(R,.072,32,240),metal,assembly)
 rail.rotation.x=Math.PI/2;rail.scale.y=Z/R
 for(const a of [.92,-.92,Math.PI+.92,Math.PI-.92]){
   const x=R*Math.sin(a),z=Z*Math.cos(a)
   mesh(new T.CylinderGeometry(.0075,.0075,8,10),wire,assembly,x,4,z)
   mesh(new T.CylinderGeometry(.035,.035,.152,20),metal,assembly,x,.137,z)
   mesh(new T.CylinderGeometry(.047,.047,.028,20),metal,assembly,x,.087,z)
 }
 let frame,ready=false,sleeping=false
 function wake(){if(!frame&&!sleeping)frame=requestAnimationFrame(draw)}
 const shade=shadeTex()
 const rack=items.map(({id,i})=>{
   const group=new T.Group(),hook=hanger(group,metal,black,id)
   const cloth=new T.Group();group.add(cloth)
   const layers=[true,false].map(f=>mesh(skin(id,f),fabric(id,f,wake),cloth,0,heights[id]*.5))
   const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),scene)
   shadow.rotation.x=-Math.PI/2
   scene.add(group)
   for(let object of layers)object.userData.index=i
   return {group,hook,cloth,layers,shadow,id,i}
 })
 const cast=new T.Raycaster(),pickables=rack.flatMap(o=>o.layers)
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
   const change=wrap(i-goal+N/2)-N/2
   goal+=change
   if(now || reduce.matches)current=goal
   const next=wrap(goal)
   if(selected!==next){selected=next;onChange(selected)}
   wake()
 }
 function inspect(open,i=selected){
   if(!open&&detail){turn=0;angle=angle-Math.round(angle/TAU)*TAU;targetTilt=0;targetZoom=1}
   if(open){
    if(!detail||selected!==i){turn=0;angle=reduce.matches?0:-.32;tilt=targetTilt=0;zoom=targetZoom=1}
    if(selected!==i || Math.abs(goal-current)>.5)step(i,true)
   }
   detail=open;hover=-1;drag=null;mouse=0;canvas.style.cursor='grab';canvas.classList.remove('moving');wake()
 }
 function draw(time){
   frame=null
   if(sleeping)return
   const dt=clamp((time-last)/1000,.002,.035);last=time
   const glide=k=>reduce.matches?1:1-Math.exp(-dt*k)
   const old=current
   if(!drag||detail)current=mix(current,goal,glide(8.9))
   if(!drag&&Math.abs(current-goal)<.0002)current=goal
   velocity=mix(velocity,(current-old)/dt,glide(10))
   focus=mix(focus,detail?1:0,glide(9.7))
   if(Math.abs(focus-Number(detail))<.0003)focus=Number(detail)
   const f=ease(focus)
   angle=mix(angle,turn,glide(19));tilt=mix(tilt,targetTilt,glide(15))
   zoom=mix(zoom,targetZoom,glide(12));pan=mix(pan,mouse,glide(4))
   const ar=width/height
   const lookY=mix(-1.79,-1.945,f)
   const D=14.5
   const el=mix(-.015,0,f)
   camera.position.set((1-f)*pan*.21,lookY+Math.sin(el)*D,Math.cos(el)*D)
   camera.lookAt(0,lookY,0)
   const span=Math.max(height<570?10.35:8.82,Math.min(compact?11.4:13.3,13.55/ar),5.16/ar)
   const side=compact?0:height<=540?Math.min(365,width*.48):clamp(width*.39,365,535)
   const room=compact?height*.54-126:height-Math.min(116,Math.max(72,height*.112))-102
   const h=heights[items[selected].id]
   const detailSpan=Math.max((h+.25)*height/room,(h+.25)*(shapes['f'+items[selected].id].w/shapes['f'+items[selected].id].h)*height/((width-side)*.77))*D/(D-Z)/zoom
   camera.fov=360/Math.PI*Math.atan(mix(span,detailSpan,f)/(D*2))
   const cy=mix(compact ? .411 : .421,compact?.27+15/height:.5,f)
   camera.setViewOffset(width,height,side*.5*f,(.5-cy)*height,width,height)
   camera.updateProjectionMatrix()
   assembly.visible=f<.996
   assembly.position.y=f*5.2;assembly.position.z=-f*4
   for(const o of rack){
     const {group,cloth,layers,shadow,hook,id,i}=o
     const a=(i-current)*STEP,cos=Math.cos(a),sin=Math.sin(a),here=selected===i
     const weight=bell(Math.acos(clamp(cos,-1,1)),.32)
     group.visible=here||f<.996
     if(!group.visible){shadow.visible=false;continue}
     o.over=mix(o.over||0,hover===i&&!drag?1:0,glide(11))
     const over=o.over
     const shift=here?0:f
     group.position.set(R*sin*(1+shift*1.95),shift*4.9+over*.065,Z*cos-shift*4+over*.18)
     const yaw=Math.atan2(sin*.78,cos)+.052*Math.sin(2*a)
     group.rotation.y=yaw
     group.rotation.z=clamp(velocity*.017,-.12,.12)*cos*(1-f)
     hook.rotation.y=Math.atan2(sin*.8,cos)-yaw
     for(const child of group.children)if(child!==cloth)child.position.y=5.2*f
     cloth.rotation.y=here?angle*f:0;cloth.rotation.x=here?tilt*f:0
     cloth.position.z=(.22*weight)*(1-f)
     cloth.scale.setScalar(1+(-.09+.148*weight+.018*over)*(1-f));cloth.position.y=mix(-.505-heights[id]*.5*cloth.scale.y,-1.945,f)
     const light=mix(.77+.19*cos+.04*weight+over*.06,1,f)
     for(const l of layers)l.material.uniforms.brightness.value=light
     shadow.visible=f<.99
     shadow.position.set(group.position.x+.06,-3.95,group.position.z)
     shadow.scale.set(5.55+weight*.6,3.7+weight*.5,1)
     shadow.material.opacity=(.086+.074*cos+.026*weight)*(1-f)
   }
   renderer.render(scene,camera)
   if(!ready){ready=true;canvas.classList.add('ready')}
   animating=Math.abs(velocity)>.0005||(!drag&&goal!==current)||focus!==Number(detail)||Math.abs(turn-angle)>.0002||Math.abs(tilt-targetTilt)>.0002||Math.abs(targetZoom-zoom)>.001||Math.abs(mouse-pan)>.005||rack.some(o=>o.group.visible&&Math.abs(o.over-Number(hover===o.i&&!drag))>.001)
   if(animating)wake()
 }
 function pick(e){
   if(detail)return selected
   const rect=canvas.getBoundingClientRect()
   cast.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera)
   const hit=cast.intersectObjects(pickables,false)[0]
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
   if(detail){
    turn=drag.turn+dx/Math.min(width,800)*TAU
    targetTilt=clamp(drag.tilt+dy/height*1.55,-.65,.65)
   }else{
    const unit=clamp(width*.16,103,270)
    current=drag.pos-dx/unit
    drag.speed=mix(drag.speed,(drag.last-e.clientX)/Math.max(8,now-drag.t)/unit,.5)
    drag.last=e.clientX;drag.t=now
    step(Math.round(current))
   }
   wake()
 })
 function release(e){
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null;canvas.classList.remove('moving')
   if(d.moved){
     if(!detail){
       const speed=performance.now()-d.t>90?0:d.speed
       step(Math.round(current+clamp(speed*145,-2,2)))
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
  if(!canvas.lastWheel||performance.now()-canvas.lastWheel>380){step(goal+Math.sign(dx));canvas.lastWheel=performance.now()}
 },{passive:false})
 window.addEventListener('resize',size);size()
 return {step,inspect,spin(delta){turn+=delta;targetTilt=0;wake()},zoom(z){targetZoom=z;wake()},pause(v){sleeping=v;if(!v)wake()}}
}
