import {items,part} from './collection.js'

const slots=['Top','Bottom','Shoes','Socks','Hat','Bag','Watch']
const price=ids=>'$'+ids.reduce((n,i)=>n+items[i].price,0).toLocaleString('en-US')
const same=(a,b)=>a.length===b.length&&a.every(i=>b.includes(i))
const unique=ids=>ids.every(i=>Number.isInteger(i)&&items[i])&&new Set(ids.map(i=>part(items[i]))).size===ids.length
const preview=ids=>ids.map(i=>'<img src="'+items[i].src+'" alt="'+items[i].name+'">').join('')

export function outfitStudio({rail,icon,read,showPanel,openProduct,go}){
 const frame=document.querySelector('#outfits'),drawer=document.querySelector('#drawer')
 let looks=read('looks').filter(ids=>Array.isArray(ids)&&ids.length&&unique(ids))
 let current=read('fitting')
 let ids=current.length&&unique(current)?current:[0,36,40,24]
 let slot='Top',editing=-1,notice=''
 function store(){
  try{
    localStorage.setItem('forma.1.looks',JSON.stringify(looks))
    localStorage.setItem('forma.1.fitting',JSON.stringify(ids))
  }catch{notice='Saved for this visit only'}
 }
 function put(i,toggle=false){
  const p=items[i]
  slot=part(p)
  if(toggle&&ids.includes(i)){
    ids=ids.filter(k=>k!==i)
    return
  }
  ids=ids.filter(k=>part(items[k])!==slot)
  if(p.category==='Dresses')ids=ids.filter(k=>part(items[k])!=='Bottom')
  if(slot==='Bottom')ids=ids.filter(k=>items[k].category!=='Dresses')
  ids.push(i)
 }
 function render(){
  const chosen=ids.find(i=>part(items[i])===slot)
  const current=items[chosen]
  const old=frame.querySelector('.choices')
  const pos=old?.scrollTop||0,horizontal=old?.scrollLeft||0
  const zoom=frame.querySelector('[data-action="zoom"]')?.getAttribute('aria-label')==='Zoom out'
  const choices=items.filter(p=>part(p)===slot)
  const saved=looks.some(a=>same(a,ids))
  frame.innerHTML='<div class="inspectBar"><button data-action="spin" class="playPiece">'+icon('rotate')+' Rotate</button><button class="round" data-action="zoom" aria-label="'+(zoom?'Zoom out':'Zoom in')+'">'+icon(zoom?'minus':'expand')+'</button></div>'+
   '<div class="detail fitting"><div class="fit-title row"><h1>Outfits</h1><button class="inline" data-fit="saved">Saved ('+looks.length+')</button></div>'+
   '<div class="fit-tabs">'+slots.map(s=>'<button data-slot="'+s+'" aria-pressed="'+(slot===s)+'" class="'+(ids.some(i=>part(items[i])===s)?'dressed':'')+'">'+s+'</button>').join('')+'</div>'+
   '<div class="row fit-info">'+(current?'<button data-detail="'+chosen+'"><strong>'+current.brand+'</strong> '+current.name+'</button><button data-wear="'+chosen+'" aria-label="Remove '+current.name+'">'+icon('close')+'</button>':'<span>Choose a piece</span>')+'</div>'+
   '<div class="choices">'+choices.map(p=>'<button data-wear="'+p.i+'" aria-pressed="'+(p.i===chosen)+'" aria-label="'+p.brand+' '+p.name+'"><img src="'+p.src+'" alt=""><strong>'+p.brand+'</strong><span>'+price([p.i])+'</span></button>').join('')+'</div>'+
   '<div class="fit-total"><div class="row"><span aria-live="polite">'+(notice||ids.length+(ids.length===1?' piece':' pieces'))+'</span><strong>'+price(ids)+'</strong></div>'+
   '<div class="row"><button class="inline" data-fit="new">Clear</button><button class="primary" data-fit="save" '+(!ids.length||saved?'disabled':'')+'>'+(saved?'Look saved':editing>=0?'Update look':'Save look')+icon(saved?'check':'plus')+'</button></div></div></div>'
  frame.querySelector('.choices').scrollTop=pos
  frame.querySelector('.choices').scrollLeft=horizontal
  frame.querySelector('.fit-tabs [aria-pressed=true]').scrollIntoView?.({block:'nearest',inline:'nearest'})
  notice=''
  rail.look(ids)
 }
 function savedPanel(){
  const content=looks.length?'<div class="lines">'+looks.map((set,n)=>
   '<div class="savedLine"><button data-restore="'+n+'"><span>'+preview(set)+'</span><strong>Look '+String(n+1).padStart(2,'0')+'</strong> · '+price(set)+'</button>'+
   '<button class="icon" aria-label="Delete look '+(n+1)+'" data-delete="'+n+'">'+icon('close')+'</button></div>').join('')+'</div>':
   '<div class="empty">'+icon('heart')+'<p>Save an outfit to find it here.</p></div>'
  showPanel('looks','Saved outfits',content+'<button class="primary moreLooks" data-page="outfits">Build an outfit</button>')
 }
 function restore(n){
   editing=n;ids=[...looks[n]];slot=part(items[ids[0]])
   drawer.close();store();go()
 }
 drawer.addEventListener('click',event=>{
   const btn=event.target.closest('button')
   if(!btn)return
   if(btn.dataset.restore!=null)restore(+btn.dataset.restore)
   if(btn.dataset.delete!=null){
    const n=+btn.dataset.delete
    looks.splice(n,1)
    if(editing===n)editing=-1
    else if(editing>n)editing--
    store();savedPanel()
    if(!frame.hidden)render()
   }
 })
 frame.addEventListener('click',event=>{
   const btn=event.target.closest('button')
   if(!btn)return
   const d=btn.dataset
   if(d.detail!=null)return openProduct(+d.detail)
   if(d.fit==='saved')return savedPanel()
   if(d.fit==='new'){editing=-1;ids=[];slot='Top'}
   else if(d.fit==='save'){
     if(!ids.length||looks.some(a=>same(a,ids)))return
     if(editing>=0)looks[editing]=[...ids]
     else looks.unshift([...ids])
     editing=-1
   }else if(d.slot){slot=d.slot;frame.querySelector('.choices').scrollTop=frame.querySelector('.choices').scrollLeft=0}
   else if(d.wear!=null)put(+d.wear,true)
   else return
   store();render()
   const target=d.slot?'[data-slot="'+slot+'"]':d.wear?' .choices [data-wear="'+d.wear+'"]':'[data-fit="saved"]'
   frame.querySelector(target)?.focus({preventScroll:true})
 })
 return {render,savedPanel,style(i){editing=-1;put(i);store();go()}}
}
