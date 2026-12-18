import * as T from './vendor/three.module.min.js'

// Height is a visual reference. The rest are proportions, expressed as
// percentages of the standard cut. They are not clothing size predictions.
export const presets={
 Short:[155,96,98,100,103],Slim:[172,84,94,90,97],Regular:[175,100,100,100,100],
 Broad:[181,120,110,106,103],Tall:[193,102,100,100,100]
}
export const fields=['Height','Build','Shoulders','Waist','Hips']
export const ranges=[[145,205],[77,135],[84,118],[78,132],[83,125]]
export const stances=['Neutral','Relaxed','Stride']
export const finishes=['Porcelain','Graphite','Bronze']
export function profile(input={}){
 const values=ranges.map(([lo,hi],j)=>Math.min(hi,Math.max(lo,Math.round(+input?.values?.[j]||presets.Regular[j]))))
 return {values,pose:stances.includes(input?.pose)?input.pose:'Neutral',finish:finishes.includes(input?.finish)?input.finish:'Porcelain'}
}
export const clamp=t=>Math.max(0,Math.min(1,t))
export const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const mix=(a,b,t)=>a+(b-a)*t
export const bell=(t,w)=>Math.exp(-((t/w)**2))
export const dimensions=p=>{
 const [h,b,s,w,k]=p.values
 return [h/175,(b/100)**.78,s/100,w/100,k/100,Number(p.pose==='Relaxed'),Number(p.pose==='Stride')]
}

// All body, fabric and accessory coordinates are deformed in this same
// reference space. Ground the feet, then allocate height to legs and torso.
export function proportions(values){
 const [h,b,shoulder,waist,hips,lean,step]=values
 const breadth=b*shoulder,mid=b*waist,seat=b*hips
 const rise=y=>y+(h-1)*(y<.13?1.12*(y+3.07):3.584+.925*Math.min(2.22,y-.13))
 const across=y=>y>.2?mix(mid,breadth,smooth((y-.2)/1.22)):mix(mid,seat,smooth((.2-y)/.56))
 const axis=y=>lean*(.142*bell(y+.15,1.17)-.074*smooth((y-.22)/1.22))
 const leanZ=y=>.097*lean*smooth((1.4-y)/1.8)
 const footScale=.86+h*.14+(b-1)*.17
 const stance=(d,y)=>d*(.286*(1+(seat-1)*.65)+.036*smooth(-y/2.5)+step*.032+lean*.037)
 const stride=(d,y)=>d*step*(.432*smooth(-y/2.8)+.057*bell(y+1.65,.56))
 const lift=(d,y)=>Math.max(0,d*(values[7]||0))*.18*smooth((-y-.33)/2.35)
 const arm=(d,y)=>d*(.653*breadth+(.246*b+.061*lean*d)*smooth((1.61-y)/1.75)+.078*bell(y-.61,.47)
   +Math.max(0,seat-breadth)*.49*smooth((1.16-y)/1.17))
 const reach=(d,y)=>.036+(.093-.315*step*d+.096*lean*d)*smooth((1.51-y)/1.47)
 return {h,b,breadth,mid,seat,lean,step,axis,rise,across,leanZ,footScale,stance,stride,arm,reach,lift}
}

const cuffWidth=[2.14,2.14,2.14,2.06,2.02,1.98,2.09,2.16,2.07,2.06,2.18,2.21,
 2.10,2.11,1.62,2.13,1.39,2.04,2.07,2.04,2.06,2.08,1.9,2.14]
const hem=[.92,.94,.93,1,.92,1,.89,.98,1,.94,1,.94,.74,.77,1,.8,1,1,1,.9,1,.74,1,.75]
const length=[1.98,1.96,1.98,2.04,1.97,1.99,1.99,1.99,2.16,1.98,3.59,2.08,
 1.87,1.89,4.5,1.91,4.16,2.02,1.98,1.89,3.84,1.89,3.86,2.04]
const dresses=[14,16,22]
export const sleeveless=id=>dresses.includes(id)
export const cuffY=id=>[10,20].includes(id)?-.19:1.793-(length[id]||1.99)

// A garment has its own copy of the buffers. Direct manipulation of one
// fitting can never mutate the source on the rack or the next saved look.
export function tailored(source,id,height,width){
 const group=new T.Group(),layers=[]
 const pants=id>=36,slip=sleeveless(id)
 for(const [j,layer] of source.layers.entries()){
   const material=layer.material.clone()
   material.uniforms.tex.value=layer.material.uniforms.tex.value
   const geometry=layer.geometry.clone()
   const m=new T.Mesh(geometry,material)
   m.userData.index=source.i
   m.frustumCulled=false
   group.add(m)
   const pos=geometry.attributes.position
   const basis=pos.array.slice()
   const sign=j===0?1:-1
   // Precompute normalized points, contact weights and sleeve regions.
   const ref=new Float32Array(pos.count*7)
   for(let k=0;k<pos.count;k++){
     const x0=basis[3*k]/width,v=-basis[3*k+1]/height
     const y=pants?.215-v*2.984:1.793-v*length[id]
     const ax=Math.abs(x0),d=x0<0?-1:1
     const sleeve=slip||pants?0:smooth((ax-.246)/.095)*smooth((v-.074)/.21)
     const x=pants?x0*1.216*(1+.10*bell(v,.12)):x0*cuffWidth[id]
     const depth=Math.max(0,basis[3*k+2]*sign)
     const contact=pants?0:smooth((v-.3)/.38)*smooth((v-hem[id]+.22)/.15)
     ref.set([x,y,v,d,depth,sleeve,contact],7*k)
   }
   layers.push({m,sign,pos,ref})
 }
 function fit(a,top){
   for(const {m,sign,pos,ref} of layers){
     for(let k=0;k<pos.count;k++){
       const n=k*7,x=ref[n],y=ref[n+1],v=ref[n+2],d=ref[n+3],depth=ref[n+4],sleeve=ref[n+5],contact=ref[n+6]
       let X,Y,Z
       if(pants){
         // Taper the waistband inside the overlying jacket. Separate the
         // lower legs progressively so the inseams remain connected.
         const covered=top!=null?smooth((y+.58)/.63):0
         const leg=smooth((.19-v)*-7)
         const scalar=mix(a.across(y),.84+.16*a.b,leg)
         X=x*scalar+(a.stance(d,y)-d*.286*scalar)*leg
         X*=1-.09*covered
         const highWaist=[12,13,15,21,23].includes(top)?.326:.072
         Y=y+highWaist*(1-smooth(v/.52))+a.lift(d,y)
         Z=a.stride(d,y)*leg+sign*depth*(1.04+.16*a.b)*(1-.47*covered)
         if(top===10||top===20){
           // Cloth completely inside a long coat ends at the lining.
           // Continue the legs into the opening just above the bottom edge.
           const lining=1.793-length[top]
           const visible=1-smooth((y-lining+.086)/.247)
           X*=visible;Z*=visible
           Y=Math.min(Y,lining+.155)
         }
       }else{
         const leg=smooth((-y-.16)/1.68)
         const waist=smooth((1.39-y)/1.22)
         const width=mix(a.across(y),a.seat,leg)
         const outer=mix(a.breadth,a.b,waist)
         X=mix(x*width,x*outer+(a.arm(d,y)-d*.888*outer)*smooth((1.7-y)/1.56),sleeve)
         Y=y+.043*a.lean*d*bell(y-1.53,.67)
         const thickness=mix(.76+.24*width,.83+.17*a.b,sleeve)
         // The cut edge is open at the waist. Its front and back follow
         // separate elliptical arcs around the trouser seat, even at the hem.
         const radius=slip?.7:.683
         const oval=Math.sqrt(Math.max(0,1-(x/radius)**2))
         const clearance=contact*oval*.336*thickness
         const fullness=depth*(slip?1.62:1.24)*thickness
         let wrap=Math.max(fullness,clearance)+Math.min(fullness,clearance)*.075
         if(id===16){
           // Keep fine silk straps on the sloping shoulder, in front of
           // the chest when viewed from the side.
           const strap=1-smooth((v-.113)/.088)
           Y-=.168*(1-smooth(v/.159))
           wrap+=strap*.206*smooth(v/.052)
         }
         Z=sign*wrap+a.stride(d,y)*leg*.59+sleeve*a.reach(d,y)
       }
       pos.setXYZ(k,X+a.axis(Y),a.rise(Y),Z+a.leanZ(Y))
     }
     pos.needsUpdate=true
     m.geometry.computeVertexNormals()
     m.geometry.computeBoundingSphere()
   }
 }
 return {group,fit,layers,dispose(){
   for(const {m} of layers){m.geometry.dispose();m.material.dispose()}
 }}
}
