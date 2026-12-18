import {items,part} from './collection.js'
import {profile,presets,fields,ranges,stances,finishes} from './tailor.js'

const slots=['Top','Bottom','Shoes','Socks','Hat','Bag','Watch']
const price=ids=>'$'+ids.reduce((n,i)=>n+items[i].price,0).toLocaleString('en-US')
const same=(a,b)=>a.length===b.length&&a.every(i=>b.includes(i))
const unique=ids=>ids.every(i=>Number.isInteger(i)&&items[i])&&new Set(ids.map(i=>part(items[i]))).size===ids.length
const preview=ids=>ids.map(i=>'<img src="'+items[i].src+'" alt="'+items[i].name+'">').join('')
const equals=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fitIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>'
const windIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h9a3 3 0 1 0-3-3M2 12h16a3 3 0 1 0-3-3M4 16h8a3 3 0 1 1-3 3"/></svg>'

export function outfitStudio({rail,icon,read,showPanel,openProduct,go}){
 const frame=document.querySelector('#outfits'),drawer=document.querySelector('#drawer')
 const $=selector=>frame.querySelector(selector)
 const all=selector=>[...frame.querySelectorAll(selector)]
 const history=read('lookFits')
 const looks=read('looks').map((ids,n)=>({ids,fit:profile(history[n])}))
   .filter(l=>Array.isArray(l.ids)&&l.ids.length&&unique(l.ids))
 const current=read('fitting')
 let ids=Array.isArray(current)&&current.length&&unique(current)?current:[2,37,40,24]
 let fit=profile(read('body')),slot='Top',editing=-1,notice='',adjusting=false
 const is3D=!!rail.tailor
 let shown='',lastLook='',lastFit=''
 const scroll=new Map()
 function store(){
   try{
     localStorage.setItem('forma.1.looks',JSON.stringify(looks.map(l=>l.ids)))
     localStorage.setItem('forma.1.lookFits',JSON.stringify(looks.map(l=>l.fit)))
     localStorage.setItem('forma.1.fitting',JSON.stringify(ids))
     localStorage.setItem('forma.1.body',JSON.stringify(fit))
   }catch{notice='Saved for this visit only'}
 }
 function put(i,toggle=false){
   const p=items[i]
   slot=part(p);adjusting=false
   if(toggle&&ids.includes(i)){ids=ids.filter(k=>k!==i);return}
   ids=ids.filter(k=>part(items[k])!==slot)
   if(p.category==='Dresses')ids=ids.filter(k=>part(items[k])!=='Bottom')
   if(slot==='Bottom')ids=ids.filter(k=>items[k].category!=='Dresses')
   ids.push(i)
 }
 // Create the panel once. A selection never remounts the sheet, creates a
 // camera, replays the entrance transition or replaces the focused slider.
 function mount(){
   const chips=(list,key)=>list.map(s=>'<button data-'+key+'="'+s+'">'+s+'</button>').join('')
   const motion=matchMedia('(prefers-reduced-motion: reduce)').matches
   frame.innerHTML=(is3D&&!motion?'<span class="touchHint">Drag to rotate · Hold to pull fabric</span>':'')+'<div class="inspectBar outfit-tools">'+
     '<button data-fit="turn" class="playPiece">'+icon('rotate')+'Rotate</button>'+
     (is3D&&!motion?'<button data-fit="walk" class="playPiece">'+icon('play')+'Walk</button><button data-fit="wind" class="playPiece">'+windIcon+'Breeze</button>':'')+
     '<button class="round" data-action="zoom" aria-label="Zoom in">'+icon('expand')+'</button>'+
     (is3D?'<button class="round" data-fit="front" aria-label="Front view" title="Front view">'+icon('shrink')+'</button>':'')+'</div>'+
     '<div class="detail fitting"><div class="fit-title row"><h1>Outfits</h1><button class="inline" data-fit="saved">Saved</button></div>'+
     (is3D?'<button data-fit="adjust" aria-controls="modelPanel" aria-expanded="false">'+fitIcon+'<strong>Adjust mannequin</strong><span></span>'+icon('next')+'</button>':'')+
     '<div class="fit-tabs" role="group" aria-label="Choose clothing or accessories">'+chips(slots,'slot')+'</div>'+
     '<div class="row fit-info"></div><div class="choices"></div>'+
     '<section id="modelPanel" aria-label="Adjust mannequin" hidden>'+
      '<div class="row model-head"><strong>Proportions</strong><button class="inline" data-fit="reset">Reset</button></div>'+
      '<div class="model-chips">'+chips(Object.keys(presets),'preset')+'</div>'+
      '<div class="measures">'+fields.map((field,n)=>'<label><span>'+field+'</span><input type="range" min="'+ranges[n][0]+'" max="'+ranges[n][1]+'" step="1" data-measure="'+n+'" aria-label="'+field+'"><output></output></label>').join('')+'</div>'+
      '<div class="model-row"><strong>Pose</strong><div class="model-chips">'+chips(stances,'pose')+'</div></div>'+
      '<div class="model-row"><strong>Finish</strong><div class="model-chips">'+chips(finishes,'finish')+'</div></div>'+
      '<p class="fit-note">Proportions are relative to the regular mannequin. Fit is illustrative.</p>'+
     '</section>'+
     '<div class="fit-total"><div class="row"><span aria-live="polite"></span><strong></strong></div>'+
     '<div class="row"><button class="inline" data-fit="new">Clear</button><button class="primary" data-fit="save"></button><button class="primary" data-fit="done" hidden>Back to clothing</button></div></div></div>'
   rail.selectWorn?.(i=>{
     if(!ids.includes(i))return
     slot=part(items[i]);adjusting=false
     update()
     const active=$('.choices [aria-pressed=true]')
     if(active){
       const grid=$('.choices')
       grid.scrollTop=active.offsetTop;grid.scrollLeft=active.offsetLeft
     }
   })
 }
 function measures(){
   if(!is3D)return
   const button=$('[data-fit=adjust]')
   button.setAttribute('aria-expanded',String(adjusting))
   button.querySelector('span').textContent=fit.values[0]+' cm · '+fit.pose
   all('[data-measure]').forEach((el,i)=>{
     const v=fit.values[i],label=v+(i?'%':' cm')
     if(+el.value!==v)el.value=v
     el.setAttribute('aria-valuetext',label)
     el.nextElementSibling.textContent=label
     el.style.setProperty('--ratio',100*(v-el.min)/(el.max-el.min)+'%')
   })
   all('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',equals(fit.values,presets[b.dataset.preset])))
   for(const attr of ['pose','finish'])all('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===fit[attr]))
   const next=JSON.stringify(fit)
   if(lastFit!==next){rail.tailor(fit);lastFit=next}
 }
 function update(){
   if(!frame.children.length)mount()
   const wanted=ids.find(i=>part(items[i])===slot),item=items[wanted]
   const saved=looks.some(l=>same(l.ids,ids)&&equals(l.fit,fit))
   const grid=$('.choices')
   const info=$('.fit-info')
   grid.hidden=info.hidden=adjusting
   $('.fit-tabs').hidden=adjusting
   $('#modelPanel').hidden=!adjusting
   $('[data-fit=saved]').textContent='Saved ('+looks.length+')'
   for(const b of all('[data-slot]')){
     b.classList.toggle('dressed',ids.some(i=>part(items[i])===b.dataset.slot))
     b.setAttribute('aria-pressed',b.dataset.slot===slot)
   }
   if(slot!==shown&&!adjusting){
     if(shown)scroll.set(shown,[grid.scrollTop,grid.scrollLeft])
     shown=slot
     grid.innerHTML=items.filter(p=>part(p)===slot).map(p=>'<button data-wear="'+p.i+'" aria-label="'+p.brand+' '+p.name+'"><img src="'+p.src+'" alt=""><strong>'+p.brand+'</strong><span>'+price([p.i])+'</span></button>').join('')
     const [top,left]=scroll.get(slot)||[0,0]
     grid.scrollTop=top;grid.scrollLeft=left
     const tab=$('[data-slot="'+slot+'"]'),bar=$('.fit-tabs')
     if(tab.offsetLeft<bar.scrollLeft||tab.offsetLeft+tab.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=tab.offsetLeft
   }
   if(info.dataset.chosen!==String(wanted)){
     info.dataset.chosen=String(wanted)
     info.innerHTML=item?'<button data-detail="'+wanted+'"><strong>'+item.brand+'</strong> '+item.name+'</button><button data-wear="'+wanted+'" aria-label="Remove '+item.name+'">'+icon('close')+'</button>':'<span>Choose a piece</span>'
   }
   for(const b of all('.choices [data-wear]'))b.setAttribute('aria-pressed',+b.dataset.wear===wanted)
   $('.fit-total span').textContent=notice||ids.length+(ids.length===1?' piece':' pieces')
   $('.fit-total strong').textContent=price(ids)
   const save=$('[data-fit=save]')
   save.disabled=!ids.length||saved
   save.innerHTML=(saved?'Look saved':editing>=0?'Update look':'Save look')+icon(saved?'check':'plus')
   save.hidden=adjusting
   $('[data-fit=new]').hidden=adjusting
   $('[data-fit=done]').hidden=!adjusting
   notice=''
   const signature=ids.join(',')+'!'
   if(signature!==lastLook){rail.look(ids);lastLook=signature}
   measures()
 }
 function savedPanel(){
   const content=looks.length?'<div class="lines">'+looks.map(({ids,fit},n)=>
     '<div class="savedLine"><button data-restore="'+n+'"><span>'+preview(ids)+'</span><strong>Look '+String(n+1).padStart(2,'0')+'</strong> · '+price(ids)+' · '+fit.values[0]+' cm</button>'+
     '<button class="icon" aria-label="Delete look '+(n+1)+'" data-delete="'+n+'">'+icon('close')+'</button></div>').join('')+'</div>':
     '<div class="empty">'+icon('heart')+'<p>Save an outfit to find it here.</p></div>'
   showPanel('looks','Saved outfits',content+'<button class="primary moreLooks" data-page="outfits">Build an outfit</button>')
 }
 function enter(){
   if(frame.hidden)go()
   else update()
 }
 drawer.addEventListener('click',event=>{
   const btn=event.target.closest('button')
   if(!btn)return
   if(btn.dataset.restore!=null){
     editing=+btn.dataset.restore
     ids=[...looks[editing].ids];fit=profile(looks[editing].fit)
     slot=part(items[ids[0]]);adjusting=false
     drawer.close();store();enter()
   }
   if(btn.dataset.delete!=null){
     const n=+btn.dataset.delete
     looks.splice(n,1)
     if(editing===n)editing=-1
     else if(editing>n)editing--
     store();savedPanel()
     if(!frame.hidden)update()
   }
 })
 frame.addEventListener('input',e=>{
   const n=e.target.dataset.measure
   if(n==null)return
   fit.values[+n]=+e.target.value
   measures()
 })
 frame.addEventListener('change',e=>{if(e.target.dataset.measure!=null){store();update()}})
 frame.addEventListener('click',event=>{
   const btn=event.target.closest('button')
   if(!btn)return
   const d=btn.dataset
   if(d.detail!=null)return openProduct(+d.detail)
   if(d.fit==='saved')return savedPanel()
   if(d.fit==='turn')return rail.revolve?rail.revolve():rail.spin(Math.PI)
   if(d.fit==='front')return rail.front()
   if(d.fit==='wind')return rail.breeze()
   if(d.fit==='walk')return rail.walk()
   if(d.fit==='adjust'||d.fit==='done')adjusting=!adjusting
   else if(d.preset)fit.values=[...presets[d.preset]]
   else if(d.pose)fit.pose=d.pose
   else if(d.finish)fit.finish=d.finish
   else if(d.fit==='reset')fit=profile()
   else if(d.fit==='new'){editing=-1;ids=[];slot='Top'}
   else if(d.fit==='save'){
     if(!ids.length||looks.some(l=>same(l.ids,ids)&&equals(l.fit,fit)))return
     const entry={ids:[...ids],fit:profile(fit)}
     if(editing>=0)looks[editing]=entry
     else looks.unshift(entry)
     editing=-1
   }else if(d.slot)slot=d.slot
   else if(d.wear!=null)put(+d.wear,true)
   else return
   store();update()
   if(d.fit==='done')$('[data-fit=adjust]').focus({preventScroll:true})
 })
 return {render(){lastLook='';lastFit='';update()},savedPanel,style(i){editing=-1;put(i);store();enter()}}
}
