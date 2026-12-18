import * as T from './vendor/three.module.min.js'

// A distributed spring chain anchored at the neckline or waistband. Different
// cuts resist bending, absorb movement and transmit a twist at different rates.
// Entries give areal mass, bending stiffness, damping and hem travel.
function properties(id){
 if([14,16,18,22,38].includes(id))return [.76,67,10.6,.063] // silk
 if([0,4,12,21,39].includes(id))return [1.89,176,21,.031] // leather
 if([6,19,37].includes(id))return [1.68,147,18.5,.036] // denim
 if([5,8,10,13,17,20,36].includes(id))return [1.46,118,18,.043] // tailored wool
 if([1,9,15,23,24,25,26,27].includes(id))return [.97,76,13.8,.047] // knitted
 return [1.06,108,15.7,.05]
}
export function drape(id){
 const [mass,stiffness,damping,limit]=properties(id)
 const chain=Array.from({length:8},()=>new T.Vector2())
 const speed=chain.map(()=>new T.Vector2())
 function advance(dt,drive,twist=0,instant=false){
   if(instant){
     for(let j=1;j<8;j++){chain[j].set(0,0);speed[j].set(0,0)}
     return false
   }
   dt=Math.max(0,Math.min(dt,.12))
   const steps=Math.max(1,Math.ceil(dt/.009)),h=dt/steps
   for(let s=0;s<steps;s++){
     for(let j=1;j<8;j++){
       const pt=chain[j],v=speed[j],prev=chain[j-1],t=j/7
       const transfer=.388+.16*t
       const load=t*t*(.74+.26*t)/mass
       const k=stiffness*(1.19-.23*t)
       v.x+=((drive*load+transfer*prev.x-pt.x)*k-damping*v.x)*h
       v.y+=((twist*load+.45*prev.y-pt.y)*k*.91-damping*v.y)*h
       pt.addScaledVector(v,h)
       const len=pt.distanceTo(prev)
       if(len>limit){pt.lerp(prev,1-limit/len);v.multiplyScalar(.83)}
       if(Math.abs(drive)+Math.abs(twist)<.0003&&pt.lengthSq()+.05*v.lengthSq()<.000002){
         pt.set(0,0);v.set(0,0)
       }
     }
   }
   return chain.some((p,i)=>p.lengthSq()+speed[i].lengthSq()>0)
 }
 return {chain,advance}
}
