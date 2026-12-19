import {wardrobeItems as items,part} from './collection.js?v=7'
import {suggest,shareCode,parseLook,draggable} from './stylist.js?v=7'
import {profile,forms,presets,fields,ranges,stances,finishes,fitNote} from './tailor.js?v=7'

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
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const looks=read('looks').map((ids,n)=>({ids,fit:profile(history[n])}))
   .filter(l=>Array.isArray(l.ids)&&l.ids.length&&unique(l.ids))
 const current=read('fitting')
 let ids=Array.isArray(current)&&current.length&&unique(current)?current:[2,37,40,24]
 let fit=profile(read('body')),slot='Top',editing=-1,notice='',adjusting=false
 const is3D=!!rail.tailor
 if(read('body')?.idle==null)fit.idle=!reduced&&document.hidden===false
 let reference=null,bodyOnly=false,tracking=null
 const past=[],future=[]
 const snapshot=()=>({ids:[...ids],fit:profile(fit),slot,editing})
 function record(before){
   if(!before||equals(before,snapshot()))return
   past.push(before)
   if(past.length>60)past.shift()
   future.length=0
 }
 function rewind(from,to){
   if(!from.length)return
   to.push(snapshot())
   const state=from.pop()
   ids=state.ids;fit=state.fit;slot=state.slot;editing=state.editing
   store();update()
 }
 function style(i,size){
   const before=snapshot()
   editing=-1;put(i)
   if(items[i].sizes.includes(size))fit.sizes[i]=size
   record(before);store();enter()
 }
 function compare(ref){
   reference=ref
   rail.compare?.(ref)
   frame.dataset.pair=ref?'compare':''
   update()
 }
 function importLook(code){
   const shared=parseLook(code)
   if(!shared)return false
   const before=snapshot()
   ids=shared.ids;fit=profile({...fit,sizes:shared.sizes})
   editing=-1;slot=part(items[ids[0]]);adjusting=false
   record(before);notice='Shared outfit · Undo to return'
   if(drawer.open)drawer.close()
   enter()
   return true
 }
 function share(){
   const local=window.location,web=/^https?:$/.test(local.protocol)
   const link=(web?local.origin+local.pathname:'')+shareCode(ids,fit)
   showPanel('share','Share a look','<div class="share-look"><div>'+preview(ids)+'</div><p>Only pieces and their sizes are shared. Your body measurements stay on this device.</p>'+
    '<label>Look link or code<input spellcheck="false" aria-label="Look link or code"></label><button class="primary wide" data-copy>Copy '+(web?'link':'code')+'</button>'+
    '<p>Paste a friend’s code or link here to try it on. Local addresses work only on the same device.</p><button class="style-piece wide" data-import>Try on a look</button><p role="status"></p></div>')
   const input=drawer.querySelector('input')
   input.value=ids.length?link:''
   drawer.querySelector('[data-copy]').disabled=!ids.length
   drawer.querySelector('[data-copy]').onclick=async()=>{
    input.select()
    try{await window.navigator.clipboard.writeText(input.value);drawer.querySelector('[role=status]').textContent='Copied'}
    catch{drawer.querySelector('[role=status]').textContent='Select Copy to share this look.'}
   }
   drawer.querySelector('[data-import]').onclick=()=>{if(!importLook(input.value))drawer.querySelector('[role=status]').textContent='That look code is invalid.'}
 }
 const selectedSize=p=>fit.sizes[p.i]||p.sizes[Math.floor(p.sizes.length/2)]
 let shown='',lastLook='',lastFit=''
 const scroll=new Map()
 function wornProfile(state){
   const sizes={}
   for(const i of ids){
     const list=items[i].sizes
     if(state.sizes[i]&&state.sizes[i]!==list[Math.floor(list.length/2)])sizes[i]=state.sizes[i]
   }
   return {...state,sizes}
 }
 function isCurrent(look){
   return same(look.ids,ids)&&equals(wornProfile(look.fit),wornProfile(fit))
 }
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
     '<div class="pair-labels"><span>Current</span><span>Reference</span></div>'+
     '<div class="detail fitting"><div class="fit-title row"><h1>Outfits</h1><div class="history"><button data-fit="undo" aria-label="Undo" title="Undo"><svg viewBox="0 0 24 24"><path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 6 6v3"/></svg></button><button data-fit="redo" aria-label="Redo" title="Redo"><svg viewBox="0 0 24 24"><path d="m15 4 6 6-6 6m6-6H10a6 6 0 0 0-6 6v3"/></svg></button></div><button class="inline" data-fit="saved">Saved</button></div>'+
     '<div class="look-tools">'+(is3D?'<button data-fit="compare">Compare</button>':'')+'<button data-fit="complete">Complete look</button><button data-fit="share">Share</button></div>'+
     (is3D?'<div class="fit-preview" hidden><div class="fit-readout" aria-live="polite"></div><button data-fit="body" aria-pressed="false">Body only</button></div>':'')+
     (is3D?'<button data-fit="adjust" aria-controls="modelPanel" aria-expanded="false">'+fitIcon+'<strong>Adjust mannequin</strong><span></span>'+icon('next')+'</button>':'')+
     '<div class="fit-tabs" role="group" aria-label="Choose clothing or accessories">'+chips(slots,'slot')+'</div>'+
     '<div class="row fit-info"></div><div class="choices"></div>'+
     '<section id="modelPanel" aria-label="Adjust mannequin" hidden>'+
      '<div class="model-row body-type"><strong>Form</strong><div class="model-chips">'+chips(forms,'form')+(!motion?'<button data-fit="idle">Breathe</button>':'')+'</div></div>'+
      '<div class="row model-head"><strong>Proportions</strong><button class="inline" data-fit="reset">Reset</button></div>'+
      '<div class="model-chips">'+chips(Object.keys(presets),'preset')+'</div>'+
      '<div class="measures">'+fields.map((field,n)=>'<label><span>'+field+'</span><input type="range" min="'+ranges[n][0]+'" max="'+ranges[n][1]+'" step="1" data-measure="'+n+'" aria-label="'+field+'"><output></output></label>').join('')+'</div>'+
      '<div class="model-row"><strong>Pose</strong><div class="model-chips">'+chips(stances,'pose')+'</div></div>'+
      '<div class="model-row"><strong>Finish</strong><div class="model-chips">'+chips(finishes,'finish')+'</div></div>'+
      '<p class="fit-note">Changing the body keeps your clothing sizes fixed. Fit notes are estimates.</p>'+
     '</section>'+
     '<div class="fit-total"><div class="row"><span aria-live="polite"></span><strong></strong></div>'+
     '<div class="row"><button class="inline" data-fit="new">Clear</button><button class="primary" data-fit="save"></button><button class="primary" data-fit="done" hidden>Back to clothing</button></div></div></div>'
   draggable(frame,style)
   rail.selectWorn?.(i=>{
     if(bodyOnly||!ids.includes(i))return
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
   button.querySelector('span').textContent=fit.values[0]+' cm · '+fit.form
   all('[data-measure]').forEach((el,i)=>{
     const v=fit.values[i],label=v+(i?'%':' cm')
     if(+el.value!==v)el.value=v
     el.setAttribute('aria-valuetext',label)
     el.nextElementSibling.textContent=label
     el.style.setProperty('--ratio',100*(v-el.min)/(el.max-el.min)+'%')
   })
   all('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',equals(fit.values,presets[b.dataset.preset])))
   $('[data-fit=idle]')?.setAttribute('aria-pressed',fit.idle)
   for(const attr of ['pose','finish','form'])all('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===fit[attr]))
   if(!adjusting||!ids.length)bodyOnly=false
   $('.fit-preview').hidden=!adjusting
   const toggle=$('[data-fit=body]')
   toggle.disabled=!ids.length
   toggle.setAttribute('aria-pressed',bodyOnly)
   toggle.textContent=bodyOnly?'Show outfit':'Body only'
   if(adjusting){
     const readout=$('.fit-readout')
     const pieces=['Top','Bottom'].map(name=>items[ids.find(i=>part(items[i])===name)]).filter(Boolean)
     const notes=pieces.map(p=>[(p.category==='Dresses'?'Dress':part(p))+' '+selectedSize(p),p.record?p.record.length+' cm · Photo model':fitNote(p,fit)])
     if(!notes.length)notes.push(['No clothing','Add a top or bottom'])
     const key=JSON.stringify(notes)
     if(key!==readout.dataset.notes){
       readout.dataset.notes=key
       readout.replaceChildren(...notes.map(([label,note])=>{
         const row=document.createElement('div'),name=document.createElement('strong')
         name.textContent=label
         row.append(name,note)
         return row
       }))
     }
   }
   const state={...fit,bodyOnly}
   const next=JSON.stringify(state)
   if(lastFit!==next){rail.tailor(state);lastFit=next}
 }
 function update(){
   if(!frame.children.length)mount()
   const wanted=ids.find(i=>part(items[i])===slot),item=items[wanted]
   const saved=looks.some(isCurrent)
   const grid=$('.choices')
   const info=$('.fit-info')
   $('[data-fit=undo]').disabled=!past.length
   $('[data-fit=redo]').disabled=!future.length
   $('[data-fit=complete]').disabled=!suggest(ids,fit.form).length
   const share=$('[data-fit=share]')
   share.disabled=ids.some(i=>items[i].record)
   share.title=share.disabled?'Personal pieces stay on this device':'Share this look'
   if(is3D)$('[data-fit=compare]').setAttribute('aria-pressed',!!reference)
   $('.look-tools').hidden=adjusting
   $('.fit-total .row').hidden=adjusting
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
     grid.innerHTML=items.filter(p=>part(p)===slot).sort((a,b)=>Number(!!b.record)-Number(!!a.record)).map(p=>'<button data-wear="'+p.i+'" title="Drag onto the mannequin or select to try on" aria-label="'+p.brand+' '+p.name+'"><img src="'+p.src+'" draggable="false" alt=""><strong>'+p.brand+'</strong><span>'+(p.record?p.name:price([p.i]))+'</span></button>').join('')
     const [top,left]=scroll.get(slot)||[0,0]
     grid.scrollTop=top;grid.scrollLeft=left
     const tab=$('[data-slot="'+slot+'"]'),bar=$('.fit-tabs')
     if(tab.offsetLeft<bar.scrollLeft||tab.offsetLeft+tab.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=tab.offsetLeft
   }
   if(info.dataset.chosen!==String(wanted)){
     info.dataset.chosen=String(wanted)
     info.innerHTML=item?'<button data-detail="'+wanted+'"><strong>'+item.brand+'</strong> '+item.name+'</button>'+(item.sizes.length>1?'<select aria-label="Garment size" class="fit-size">'+item.sizes.map(x=>'<option>'+x+'</option>').join('')+'</select>':'')+'<button data-wear="'+wanted+'" aria-label="Remove '+item.name+'">'+icon('close')+'</button>':'<span>Choose a piece</span>'
   }
   if($('.fit-size'))$('.fit-size').value=selectedSize(item)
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
     const before=snapshot()
     editing=+btn.dataset.restore
     ids=[...looks[editing].ids];fit=profile(looks[editing].fit)
     slot=part(items[ids[0]]);adjusting=false
     record(before);drawer.close();store();enter()
   }
   if(btn.dataset.delete!=null){
     const n=+btn.dataset.delete
     looks.splice(n,1)
     for(const it of [...past,...future])it.editing=-1
     if(editing===n)editing=-1
     else if(editing>n)editing--
     store();savedPanel()
     if(!frame.hidden)update()
   }
 })
 frame.addEventListener('input',e=>{
   const n=e.target.dataset.measure
   if(n==null)return
   tracking??=snapshot()
   fit.values[+n]=+e.target.value
   measures()
 })
 frame.addEventListener('change',e=>{
   if(e.target.dataset.measure!=null){record(tracking);tracking=null;store();update()}
   if(e.target.matches('.fit-size')){
     const before=snapshot()
     fit.sizes[+$('.fit-info').dataset.chosen]=e.target.value
     record(before);store();update()
   }
 })
 document.addEventListener('keydown',e=>{
   if(frame.hidden||drawer.open||document.querySelector('#personal')?.open||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return
   e.preventDefault();e.shiftKey?rewind(future,past):rewind(past,future)
 })
 frame.addEventListener('click',event=>{
   const btn=event.target.closest('button')
   if(!btn)return
   const d=btn.dataset
   const before=snapshot()
   if(d.detail!=null)return openProduct(+d.detail,selectedSize(items[+d.detail]))
   if(d.fit==='undo')return rewind(past,future)
   if(d.fit==='redo')return rewind(future,past)
   if(d.fit==='share')return share()
   if(d.fit==='body'){bodyOnly=!bodyOnly;measures();return}
   if(d.fit==='compare'){
     if(reference)return compare(null)
     const other=looks.find(l=>!isCurrent(l))
     notice=other?'Comparing with saved look':'Change the left look to compare'
     return compare(other||before)
   }
   if(d.fit==='saved')return savedPanel()
   if(d.fit==='turn')return rail.revolve?rail.revolve():rail.spin(Math.PI)
   if(d.fit==='front')return rail.front()
   if(d.fit==='wind')return rail.breeze()
   if(d.fit==='walk')return rail.walk()
   if(d.fit==='adjust'||d.fit==='done')adjusting=!adjusting
   else if(d.fit==='complete'){
     const additions=suggest(ids,fit.form)
     for(const i of additions)put(i)
     slot=before.slot;notice=additions.length+' suggested · Undo to remove'
   }
   else if(d.form)fit.form=d.form
   else if(d.fit==='idle')fit.idle=!fit.idle
   else if(d.preset)fit.values=[...presets[d.preset]]
   else if(d.pose)fit.pose=d.pose
   else if(d.finish)fit.finish=d.finish
   else if(d.fit==='reset')fit=profile({form:fit.form,sizes:fit.sizes,idle:fit.idle})
   else if(d.fit==='new'){editing=-1;ids=[];slot='Top'}
   else if(d.fit==='save'){
     if(!ids.length||looks.some(isCurrent))return
     const entry={ids:[...ids],fit:wornProfile(profile(fit))}
     if(editing>=0)looks[editing]=entry
     else looks.unshift(entry)
     editing=-1
     for(const it of [...past,...future])it.editing=-1
   }else if(d.slot)slot=d.slot
   else if(d.wear!=null)put(+d.wear,true)
   else return
   if(!d.slot&&d.fit!=='save')record(before)
   store();update()
   if(d.fit==='done')$('[data-fit=adjust]').focus({preventScroll:true})
 })
 function refreshPersonal(removed){
   shown=''
   if(removed!=null){
     const forget=list=>list.filter(i=>i!==removed)
     ids=forget(ids)
     for(let j=looks.length-1;j>=0;j--){
       looks[j].ids=forget(looks[j].ids)
       if(!looks[j].ids.length)looks.splice(j,1)
     }
     if(reference?.ids.includes(removed)){
       reference=null;rail.compare?.(null);frame.dataset.pair=''
     }
     past.length=future.length=0;editing=-1
     store()
   }
   if(!frame.hidden)update()
 }
 return {refreshPersonal,render(){lastLook='';lastFit='';update();if(reference)rail.compare?.(reference)},savedPanel,style,importLook}
}
