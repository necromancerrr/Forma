import * as T from './vendor/three.module.min.js'

// A single photographic lighting set shared by the garment fittings, watches,
// display stands and footwear. Only its filtered reflections are visible.
export function lightStudio(scene,renderer){
 const canFilter=renderer.extensions?.has('EXT_color_buffer_float')
 const hemi=new T.HemisphereLight(0xfffaf5,0xb4b4ba,canFilter?.87:1.43)
 scene.add(hemi)
 const light=(color,strength,x,y,z)=>{
   const source=new T.DirectionalLight(color,strength)
   source.position.set(x,y,z)
   scene.add(source)
 }
 light(0xfff5e8,canFilter?1.63:2.02,-3,5,4)
 light(0xe2efff,1.18,4,2,-3)
 if(!canFilter)return
 const studio=new T.Scene(),generator=new T.PMREMGenerator(renderer)
 studio.background=new T.Color(.064,.066,.077)
 const plane=new T.PlaneGeometry(1,1)
 function panel(x,y,z,w,h,exposure,tint){
   const mat=new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(exposure),side:T.DoubleSide})
   const card=new T.Mesh(plane,mat)
   card.position.set(x,y,z);card.scale.set(w,h,1);card.lookAt(0,0,0)
   studio.add(card)
 }
 panel(-3,2,2,2.3,4.5,3.7,0xffeedc)
 panel(3.5,1.5,1,.66,5,5.2,0xeff7ff)
 panel(1.8,1,-3,2.7,4,2.7,0xe8f1ff)
 panel(0,5,-.5,5,2.6,3.5,0xfffcf9)
 panel(0,-5,0,6,7,.44,0xd9cec2)
 panel(-1,0,4,.32,3,1.22,0xfff7ed)
 const map=generator.fromScene(studio,.018,.1,15)
 scene.environment=map.texture
 scene.environmentIntensity=.66
 generator.dispose();plane.dispose()
 studio.children.forEach(c=>c.material.dispose())
}
export function softShadow(parent,w,d,opacity){
 const geometry=new T.PlaneGeometry(w,d)
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{density:{value:opacity}},
   vertexShader:`varying vec2 planeUV;
   void main(){planeUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 planeUV;uniform float density;
   void main(){
     vec2 p=2.*planeUV-1.;
     float a=max(0.,1.-dot(p,p));
     gl_FragColor=vec4(.015,.012,.018,a*a*density);
   }`
 })
 const m=new T.Mesh(geometry,material)
 m.rotation.x=-Math.PI/2
 parent.add(m)
 return m
}
