import {wardrobeItems as items,part} from './collection.js?v=7'

// Curated pairings, ordered by garment cut. The first matching look supplies
// only missing categories, preserving every piece the wearer already chose.
const pairs=[
 [2,36,40,30,47],[11,37,45,27,50],[0,37,41,24,49],[4,37,43,34,51],
 [9,36,40,30,46],[1,36,45,27,48],[10,36,40,26,50],[5,37,44,34,24],
 [13,38,40,25,47],[14,45,25,50],[16,40,35,47],[22,45,28,50],
 [12,39,42,31,48],[15,38,40,28,47],[17,38,45,25,50],[21,39,43,35,49],
 [23,38,44,32,31],[19,39,41,29,24],[20,38,40,31,47],[18,38,45,25,47]
]
export function suggest(ids,form){
 const has=s=>ids.some(i=>part(items[i])===s)
 const top=ids.find(i=>part(items[i])==='Top')
 const woman=top!=null?items[top].room===1:has('Bottom')?ids.some(i=>i===38||i===39):form==='Female'
 const score=a=>Number(items[a[0]].room===1===woman)*5+a.reduce((n,i)=>n+(ids.includes(i)?i===top?20:i>=36&&i<=39?7:3:0),0)
 const best=pairs.reduce((a,b)=>score(b)>score(a)?b:a)
 return best.filter(i=>!has(part(items[i]))&&!(part(items[i])==='Bottom'&&items[top]?.category==='Dresses')&&!(items[i].category==='Dresses'&&has('Bottom')))
}
export function shareCode(ids,fit){
 if(ids.some(i=>items[i]?.record))return ""
 return '#look='+ids.map(i=>i+'-'+Math.max(0,items[i].sizes.indexOf(fit.sizes[i]??items[i].sizes[Math.floor(items[i].sizes.length/2)]))).join('.')
}
export function parseLook(s){
 const token=s.trim().split('#look=').pop()
 if(!/^\d{1,2}-\d{1,2}(\.\d{1,2}-\d{1,2}){0,6}$/.test(token))return
 const ids=[],sizes={},slots=new Set()
 for(const pair of token.split('.')){
   const [i,n]=pair.split('-').map(Number),p=items[i]
   if(!p||!p.sizes[n]||slots.has(part(p)))return
   slots.add(part(p));ids.push(i);sizes[i]=p.sizes[n]
 }
 if(slots.has('Bottom')&&ids.some(i=>items[i].category==='Dresses'))return
 return {ids,sizes}
}

export function draggable(frame,wear){
 let drag,block=0
 const hit=(x,y)=>{
   const rect=frame.querySelector('.fitting').getBoundingClientRect()
   return x>=0&&y>=0&&(x<rect.left||y<rect.top)&&x<innerWidth&&y<innerHeight
 }
 frame.addEventListener('pointerdown',e=>{
   const card=e.target.closest('.choices [data-wear]')
   if(!card||e.button!==0||!e.isPrimary)return
   const img=card.querySelector('img')
   drag={id:e.pointerId,card,i:+card.dataset.wear,x:e.clientX,y:e.clientY,img}
   card.setPointerCapture(e.pointerId)
 })
 frame.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return
   const {clientX:x,clientY:y}=e
   if(!drag.ghost){
     if(Math.hypot(x-drag.x,y-drag.y)<9)return
     const ghost=drag.img.cloneNode()
     ghost.className='flying-piece'
     document.body.append(ghost);drag.ghost=ghost
   }
   drag.ghost.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate(-6deg)'
   frame.classList.toggle('drop-ready',hit(x,y))
 })
 function finish(e){
   if(!drag||e.pointerId!==drag.id)return
   const d=drag;drag=null
   frame.classList.remove('drop-ready')
   if(!d.ghost)return
   d.ghost.remove();block=performance.now()+250
   if(e.type==='pointerup'&&hit(e.clientX,e.clientY))wear(d.i)
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(type,finish)
 frame.addEventListener('click',e=>{
   if(e.target.closest('.choices button')&&performance.now()<block){e.preventDefault();e.stopImmediatePropagation()}
 },true)
}
