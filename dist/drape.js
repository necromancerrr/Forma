import * as T from './vendor/three.module.min.js'

// A short chain down the grain stores inertia. Constrain each segment's
// maximum displacement relative to the one above it. The collar stays fixed.
export function drape(id){
 const soft=[3,14,16,18,22,24,25,26,27,38].includes(id)
 const rigid=[0,2,4,6,7,12,19,21,37,39].includes(id)
 const mass=soft?.83:rigid?1.8:1.1
 const stiffness=soft?71:rigid?168:111
 const damping=soft?12.4:rigid?19:14.7
 const chain=Array.from({length:8},()=>new T.Vector2())
 const speed=chain.map(()=>new T.Vector2())
 function advance(dt,drive,twist=0,instant=false){
   let moving=false
   const steps=Math.ceil(dt/.011),h=dt/steps
   for(let s=0;s<steps;s++){
     for(let j=1;j<8;j++){
       const pt=chain[j],v=speed[j],prev=chain[j-1],t=j/7
       if(instant){pt.set(0,0);v.set(0,0);continue}
       v.x+=((drive*t*t/mass+.46*prev.x-pt.x)*stiffness-damping*v.x)*h
       v.y+=((twist*t/mass+.48*prev.y-pt.y)*stiffness-damping*v.y)*h
       pt.addScaledVector(v,h)
       const len=pt.distanceTo(prev)
       if(len>.052){pt.lerp(prev,1-.052/len);v.multiplyScalar(.86)}
       if(Math.abs(drive)+Math.abs(twist)<.0003&&pt.lengthSq()+.05*v.lengthSq()<.000004){
         pt.set(0,0);v.set(0,0)
       }else moving=true
     }
   }
   return moving
 }
 return {chain,advance}
}
