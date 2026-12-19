import {personalGallery} from './personal.js'
import {allPieces,visitStudioPage} from './pieces.js'
import {scanGallery} from './scans.js?v=7'
import {createRail} from './rail.js?v=7'
import {effects,introduction} from './effects.js?v=7'
import {outfitStudio} from './outfits.js?v=7'
import {items,wardrobeItems,registerPiece,img,rooms,groups,zipper,part} from './collection.js?v=7'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const money=p=>'$'+p.toLocaleString('en-US')
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const pad=n=>String(n).padStart(2,'0')
const wrap=(n,len=groups[room].length)=>(n%len+len)%len
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let selected=0,room=-1,rail,page='wardrobe',tour=null,spinTimer
const memory=groups.map(g=>g[0].i)
const fx=effects(icon,reduce)
const detailActions=p=>zipper(p.id)?['Unzip','Zip up']:p.category==='Bags'?['Open bag','Close bag']:p.room===3?['Separate','Pair up']:null
function change(i){
 if(i!==selected)fx.chime(405,.083)
 selected=i
 const p=items[i]
 memory[p.room]=i
 if(room!==p.room){
  room=p.room
  document.body.dataset.room=room
  $$('.switch button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.room===room))
  const active=$('.switch [aria-pressed="true"]')
  $('.switch span').style.cssText='width:'+active.offsetWidth+'px;transform:translateX('+active.offsetLeft+'px)'
  $('#progress span:last-child').textContent=pad(groups[room].length)
  $('#ticks').innerHTML=groups[room].map(t=>'<button data-step="'+t.i+'" aria-label="Show '+t.brand+' '+t.name+'"></button>').join('')
 }

 $('#current').innerHTML='<h1>'+p.brand+'</h1><p>'+p.name+' <i></i> '+money(p.price)+'</p>'
 $('#progress span').textContent=pad(p.slot+1)
 $$('#ticks button').forEach((el,n)=>el.classList.toggle('active',p.slot===n))
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#current').animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300})
}
document.body.dataset.page=page
change(0)
const drawer=$('#drawer'), listing=$('#listing'),product=$('#product')

let department=-1,designer="",quick=false
const read=k=>{try{return JSON.parse(localStorage.getItem('forma.1.'+k))||[]}catch{return []}}
let favorites=read('hearts'),bag=read('bag'),category='All',sort='edit',size='',zoomed=false,lastPage='wardrobe',scroll=0
function update(){
 try{localStorage.setItem('forma.1.hearts',JSON.stringify(favorites));localStorage.setItem('forma.1.bag',JSON.stringify(bag))}catch{}
 $('#count').textContent=bag.reduce((n,b)=>n+b.qty,0)
 $('#hasSaved').hidden=!favorites.length
 $$('[data-like]').forEach(btn=>{
  const on=favorites.includes(+btn.dataset.like)
  btn.setAttribute('aria-pressed',on)
  btn.setAttribute('aria-label',(on?'Remove from wishlist, ':'Save to wishlist, ')+items[+btn.dataset.like].brand)
 })
}
function like(i){return '<button class="icon like" data-like="'+i+'">'+icon('heart')+'</button>'}
function renderPage(next){
 setTour(false);clearTimeout(spinTimer)
 if(drawer.open)drawer.close()
 const was=page
 if(next==='outfits'&&was==='outfits')return
 if(was==='store'||was==='designers')scroll=listing.scrollTop
 page=next
 document.body.dataset.page=next
 const grid=next==='store'||next==='designers'
 listing.hidden=!grid;product.hidden=next!=='product'
 $('#wardrobe').hidden=next!=='wardrobe'
 $('#outfits').hidden=page!=='outfits'
 if(was==='outfits'&&page!=='outfits')rail.look(null)
 if(page==='outfits'){
   zoomed=false
   builder.render()
 }
 $('#studio').hidden=grid
 rail.pause(grid)
 if(page!=='product')rail.inspect(false)
 if(page!=='product')product.replaceChildren()
 $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===(next==='product'?lastPage:page)))
 if(grid){
  drawListing()
  listing.scrollTop=was==='product'&&page===lastPage?scroll:0
 }
 if(!grid&&was!=='product')window.dispatchEvent(new Event('resize'))
 if(page==='wardrobe')alignSwitch()
 if(page==='wardrobe'&&was==='product')$('#current').focus({preventScroll:true})
 document.title='FORMA® — '+(page==='wardrobe'?'The Wardrobe':page==='product'?items[selected].brand+' '+items[selected].name:page[0].toUpperCase()+page.slice(1))
}
function showStore(label=''){
 category='All';sort='edit';department=-1;designer=label;renderPage('store')
}
function drawListing(){
 if(page==='designers'){
  const brands=[...new Set(items.map(p=>p.brand))].sort((a,b)=>a.localeCompare(b))
  listing.innerHTML='<div class="listHeading"><h1>Designers</h1><span>'+brands.length+' designers</span></div><div class="names">'+brands.map(brand=>{
   const looks=items.filter(p=>p.brand===brand)
   return '<button data-designer="'+brand+'"><img alt="" src="'+looks[0].src+'"><strong>'+brand+'</strong><span>'+looks.length+(looks.length===1?' piece':' pieces')+'</span>'+icon('plus')+'</button>'
  }).join('')+'</div>'
 }else{
  const source=items.filter(p=>(!designer||designer===p.brand)&&(department<0||department===p.room))
  const cats=['All',...new Set(source.map(p=>p.category))]
  const departments=designer?'<button class="inline" data-page="store">All designers</button>':['All pieces',...rooms].map((r,i)=>'<button data-department="'+(i-1)+'" aria-pressed="'+(department===i-1)+'">'+r+'</button>').join('')
  listing.innerHTML='<div class="listHeading"><h1>'+(designer||'Store')+'</h1><button class="quick-toggle" data-action="quick" aria-pressed="'+quick+'">Quick shop</button><label class="sort"><select aria-label="Sort by"><option value="edit">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="name">Designer A–Z</option></select>'+icon('next')+'</label></div><div class="departments">'+departments+'</div><div class="filters">'+cats.map(c=>'<button data-filter="'+c+'" aria-pressed="'+(category===c)+'">'+c+'</button>').join('')+'</div><div class="grid"></div>'
  listing.dataset.quick=quick
  $('.sort select').value=sort
  $('.sort select').onchange=e=>{sort=e.target.value;drawCards()}
  drawCards()
 }
 listing.insertAdjacentHTML('beforeend','<div class="disclaimer">FORMA is an independent concept store. Garments and prices are illustrative.</div>')
}
function drawCards(){
 let pieces=items.filter(p=>(department<0||p.room===department)&&(!designer||designer===p.brand)&&(category==='All'||p.category===category))
 if(sort==='low')pieces.sort((a,b)=>a.price-b.price)
 if(sort==='high')pieces.sort((a,b)=>b.price-a.price)
 if(sort==='name')pieces.sort((a,b)=>a.brand.localeCompare(b.brand))
 $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',category===b.dataset.filter))
 $('.grid').innerHTML=pieces.map((p,i)=>'<article style="--delay:'+Math.min(i,7)*47+'ms"><button class="card" data-item="'+p.i+'"><div class="photo"><img loading="lazy" decoding="async" src="'+p.src+'" alt="'+p.color+' '+p.name+'"><img loading="lazy" decoding="async" src="'+img(p.id,'b')+'" alt=""></div><div class="cardlabel"><strong>'+p.brand+'</strong><span>'+money(p.price)+'</span></div><p>'+p.name+'</p></button>'+like(p.i)+'<div class="quick-bar"><select aria-label="Size for '+p.name+'">'+p.sizes.map((v,n)=>'<option'+(n===Math.floor(p.sizes.length/2)?' selected':'')+'>'+v+'</option>').join('')+'</select><button data-try="'+p.i+'">Try on</button><button data-add-now="'+p.i+'">Add +</button></div></article>').join('')
 update()
}
function quickBuy(btn){
 const i=+btn.dataset.addNow,p=items[i],size=btn.parentNode.querySelector('select').value
 if(!p.sizes.includes(size))return
 const entry=bag.find(e=>e.i===i&&e.size===size)
 if(entry)entry.qty++
 else bag.push({i,size,qty:1})
 update()
 fx.parcel(p,center(btn.closest('article').querySelector('img')),center($('header [data-action="bag"]')))
 btn.textContent='Added ✓'
 clearTimeout(btn.timer)
 btn.timer=setTimeout(()=>btn.textContent='Add +',1200)
}
function openProduct(i,prior){
 const p=items[i]
 if(page!=='product')lastPage=page
 const special=rail.feature&&detailActions(p)
 const wind=rail.breeze&&!reduce.matches&&['Top','Bottom','Socks'].includes(part(p))&&!special
 const sizes=p.sizes,one=sizes.length===1
 size=one?sizes[0]:sizes.includes(prior)?prior:'';zoomed=false
 renderPage('product')
 rail.inspect(true,i)
 document.title='FORMA® — '+p.brand+' '+p.name
 product.innerHTML='<div class="inspectBar"><button class="playPiece" data-action="motion" aria-pressed="false">'+icon('play')+'<span>'+motionLabel(p)+'</span></button>'+(special?'<button class="playPiece feature" data-action="feature" aria-pressed="false">'+special[0]+'</button>':wind?'<button class="playPiece feature" data-action="wind">Breeze</button>':'')+'<button class="round" data-action="spin" aria-label="Turn garment around">'+icon('rotate')+'</button><button class="round" data-action="zoom" aria-label="Zoom in">'+icon('expand')+'</button></div>'+
 '<div class="detail"><div class="detailHead"><button data-action="back" class="icon" aria-label="Close details">'+icon('close')+'</button>'+like(i)+'</div>'+
 '<div class="detailBody"><h1>'+p.brand+'</h1><div class="row titleRow"><span>'+p.name+'</span><span>'+money(p.price)+'</span></div><p class="desc">'+p.description+'</p><div class="spec row"><span>'+p.color+'</span><span>'+p.fabric+'</span></div>'+
 (one?'<div class="oneSize">One size</div>':'<div class="row sizeHeader"><span id="sizeLabel">'+(p.category==='Socks'||p.room===3?'Select EU size':p.id>=36?'Waist (in)':'Select size')+'</span><button data-action="guide" class="inline">Size guide</button></div><div class="sizes" style="grid-template-columns:repeat('+Math.min(sizes.length,6)+',1fr)">'+sizes.map(s=>'<button data-size="'+s+'" aria-pressed="false">'+s+'</button>').join('')+'</div>')+
 (p.room===4&&rail.strap?'<label class="strap">Wrist <input type="range" min="140" max="210" step="5" aria-label="Wrist circumference" value="'+rail.strap(i)+'"><output>'+rail.strap(i)+' mm</output></label>':'')+
 '<button data-action="add" class="primary wide">Add to bag '+icon('plus')+'</button><button class="style-piece wide" data-action="style">Style this piece '+icon('next')+'</button><p class="note">'+(one?rooms[p.room]:p.fit+' fit')+' · Concept piece</p>'+(p.room===3?'<button class="style-piece wide" data-action="scan">Explore real shoe scans · Online '+icon('expand')+'</button>':'')+'</div></div>'
 if(p.room===3)product.querySelector('.spec').after(product.querySelector('[data-action=scan]'))
 if(!one&&size)product.querySelector('[data-size="'+size+'"]').click()
 if($('.strap input'))$('.strap input').oninput=e=>{
   rail.strap(i,+e.target.value)
   $('.strap output').textContent=e.target.value+' mm'
 }
 update();$('[data-action="back"]').focus({preventScroll:true})
}
function showPanel(type,title,content){
 setTour(false)
 drawer.dataset.kind=type
 drawer.innerHTML='<div class="drawerHead row"><h2 id="drawerTitle">'+title+'</h2><button class="icon" data-action="dismiss" aria-label="Close">'+icon('close')+'</button></div>'+content
 if(!drawer.open)drawer.showModal()
 update()
}
function empty(text,ico){
 return '<div class="empty">'+icon(ico)+'<p>'+text+'</p><button data-page="store" class="primary">Explore store</button></div>'
}
function line(p,custom='',controls=''){
 return '<div class="line"><button class="mini" data-item="'+p.i+'"><img src="'+p.src+'" alt="'+p.name+'"></button><div class="info"><button data-item="'+p.i+'"><strong>'+p.brand+'</strong><span>'+p.name+'</span></button>'+custom+'<span>'+money(p.price)+'</span></div>'+controls+'</div>'
}
function wishlist(){
 showPanel('saved','Wishlist','<button class="row openLooks" data-action="looks">Saved outfits '+icon('next')+'</button>'+(favorites.length?'<div class="lines">'+favorites.map(i=>line(items[i],'',like(i))).join('')+'</div>':empty('Your wishlist is empty.','heart')))
}
function search(){
 showPanel('search','Search','<label class="input">'+icon('search')+'<input type="search" aria-label="Search by designer, piece or color" placeholder="Designer, piece or color" autocomplete="off"></label><div id="matches" class="lines"></div>')
 const field=$('dialog input')
 function results(){
  const terms=field.value.toLowerCase().trim().split(/\s+/)
  const found=items.filter(p=>terms.every(t=>t==='men'||t==='women'?rooms[p.room].toLowerCase()===t:[rooms[p.room],p.category,p.name,p.brand,p.fabric,p.color].join(' ').toLowerCase().includes(t)))
  $('#matches').innerHTML=found.length?found.map(p=>line(p,'',like(p.i))).join(''):'<p class="noresults">No pieces found. Try a different designer, fabric or color.</p>'
  $('#matches').scrollTop=0
  update()
 }
 field.oninput=results;field.focus();results()
}
function cart(review=false){
 const total=bag.reduce((n,b)=>n+b.qty*items[b.i].price,0)
 const lines=bag.map(({i,qty,size},idx)=>line(items[i],'<span>'+(size==='One size'?size:'Size '+size)+(review?' · Qty '+qty:'')+'</span>',review?'':'<div class="quantity"><button class="icon" data-remove="'+idx+'" aria-label="Remove '+items[i].name+'">'+icon('close')+'</button><div><button data-adjust="-1" data-id="'+idx+'" aria-label="Decrease quantity">'+icon('minus')+'</button>'+qty+'<button data-adjust="1" data-id="'+idx+'" aria-label="Increase quantity">'+icon('plus')+'</button></div></div>')).join('')
 const scrollBefore=drawer.open&&drawer.dataset.kind==='bag'?$('.lines')?.scrollTop:0
 showPanel(review?'review':'bag',review?'Review bag':'Shopping bag',bag.length?
  '<div class="lines">'+lines+'</div><div class="summary"><div class="row"><strong>Subtotal</strong><strong>'+money(total)+'</strong></div><p class="note">'+(review?'This is a demo checkout. No payment will be taken and no order will be shipped.':'Concept store · Prices in USD')+'</p><button class="primary wide" data-action="'+(review?'confirm':'review')+'">'+(review?'Complete demo order':'Review bag')+'</button><button class="inline" data-action="'+(review?'bag':'dismiss')+'">'+(review?'Edit bag':'Continue browsing')+'</button></div>':empty('Your bag is empty.','bag'))
 if(scrollBefore&&$('.lines'))$('.lines').scrollTop=scrollBefore
}
function focusPoint(){
 const portrait=innerWidth<760&&innerHeight>540
 return {x:page==='product'&&!portrait?(innerWidth-$('.detail').offsetWidth)*.5:innerWidth*.5,y:innerHeight*(portrait?.29:.44)}
}
function center(el){
 const r=el.getBoundingClientRect()
 return {x:r.left+r.width*.5,y:r.top+r.height*.5}
}
function removeItem(n){
 const p=items[bag[n].i],start=center($('[data-remove="'+n+'"]').closest('.line').querySelector('img'))
 bag.splice(n,1);cart()
 if(page==='wardrobe')rail.step(p.i)
 rail.pack?.(p.i,true)
 fx.parcel(p,start,focusPoint(),true)
}
function add(){
 if(!size){
  const label=$('#sizeLabel')
  label.textContent='Please choose a size';label.style.color='#a24729'
  $('.sizes button').focus()
  return
 }
 let entry=bag.find(b=>b.i===selected&&b.size===size)
 if(entry)entry.qty++
 else bag.push({i:selected,size,qty:1})
 cart()
 rail.pack?.(selected)
 fx.parcel(items[selected],focusPoint(),center($('header [data-action="bag"]')))
}
function guide(){
 const p=items[selected],sock=p.category==='Socks',women=p.room===1
 const shoe=p.room===3,waist=p.id>=36&&p.id<=39
 const heads=waist?['Waist (in)','Waist (cm)']:sock||shoe?['EU size','Foot length (cm)'] : ['Size',women?'Bust (in)':'Chest (in)',women?'Bust (cm)':'Chest (cm)']
 const rows=p.sizes.map((s,i)=>{
  if(shoe)return [s,((Number(s)-1.5)*2/3).toFixed(1)]
  if(waist)return [s,Math.round(+s*2.54)]
  if(sock)return [s,['22–24','24.5–26.5','27–29'][i]]
  const low=women?30+2*i:32+3*i,high=low+(women?2:3)
  return [s,low+'–'+high,Math.round(low*2.54)+'–'+Math.round(high*2.54)]
 })
 const intro=waist?'Measure around your natural waist. Sizes are approximate.':sock||shoe?'Choose your usual European shoe size. To check the length, measure from heel to longest toe.':'Approximate measurements for this collection. Measure around the fullest part of your '+(women?'bust.':'chest.')
 showPanel('guide','Size guide','<div class="guide"><p>'+intro+'</p><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>If you fall between sizes, choose the larger one.</p></div>')
}
function menu(){
 showPanel('menu','Menu','<div class="menuLinks"><button data-page="wardrobe">Wardrobe</button><button data-page="store">Store</button><button data-page="designers">Designers</button><button data-page="outfits">Outfits</button><button data-action="pieces">My pieces</button><button data-action="photo">Photo Studio ↗</button><button data-action="looks">Saved outfits</button><button data-action="saved">Wishlist ('+favorites.length+')</button></div>')
}
function advance(delta){rail.step(groups[room][wrap(items[selected].slot+delta)].i)}
function alignSwitch(){
 const active=$('.switch [aria-pressed="true"]')
 if(!active||page!=='wardrobe')return
 $('.switch span').style.cssText='width:'+active.offsetWidth+'px;transform:translateX('+active.offsetLeft+'px)'
}
window.addEventListener('resize',alignSwitch)
function switchRoom(r){
 if(r===room){rail.replay();return}
 rail.switchRoom(r,memory[r])
}
function setTour(on){
 if(Boolean(tour)===on)return
 if(tour)clearInterval(tour)
 const button=$('.auto')
 button.innerHTML=icon(on?'pause':'play')
 button.setAttribute('aria-pressed',on)
 button.title=on?'Pause tour':'Play wardrobe tour'
 button.setAttribute('aria-label',button.title)
 tour=on?setInterval(()=>{
  if(document.hidden||page!=='wardrobe'||drawer.open)return
  if(items[selected].slot===groups[room].length-1){const next=wrap(room+1,rooms.length);rail.switchRoom(next,groups[next][0].i)}
  else advance(1)
 },2450):null
}
function motionLabel(p){
 return ({Sneakers:'Sole flip',Watches:'Movement',Jeans:'Denim swing',Trousers:'Leg swing',Socks:'Pair dance',Hats:'Hat toss',Bags:'Bag swing',Dresses:'Twirl'})[p.category]||'Runway spin'
}
function motion(){
 const b=$('[data-action=motion]')
 if(!b)return
 clearTimeout(spinTimer)
 const start=b.getAttribute('aria-pressed')!=='true'
 rail.motion(start)
 const label=on=>{b.setAttribute('aria-pressed',on);b.innerHTML=icon(on?'pause':'play')+'<span>'+(on?'Stop':motionLabel(items[selected]))+'</span>'}
 label(start)
 if(start)spinTimer=setTimeout(()=>label(false),reduce.matches?350:2600)
}
function setZoom(z){
 zoomed=z>1.01
 const b=$('#'+page+' [data-action="zoom"]')
 if(!b)return
 b.setAttribute('aria-label',zoomed?'Zoom out':'Zoom in')
 b.innerHTML=icon(zoomed?'minus':'expand')
}
function feature(){
 const b=$('[data-action="feature"]')
 if(!b){rail.spin(Math.PI);return}
 const open=b.getAttribute('aria-pressed')!=='true'
 b.setAttribute('aria-pressed',open)
 b.textContent=detailActions(items[selected])[Number(open)]
 rail.feature(open)
}
const actions={
 pieces:()=>gallery.show(),photo:()=>visitStudioPage(true),
 scan:()=>scanGallery(drawer,showPanel),
 quick:()=>{quick=!quick;listing.dataset.quick=quick;$('.quick-toggle').setAttribute('aria-pressed',quick)},
 feature,wind:()=>rail.breeze(),style:()=>builder.style(selected,size),looks:()=>builder.savedPanel(),
 sound:fx.toggleAudio,fullscreen:fx.fullscreen,skip:()=>intro.skip(),
 autoplay:()=>setTour(!tour),motion,
 next:()=>advance(1),prev:()=>advance(-1),view:()=>openProduct(selected),
 saved:wishlist,search,guide,menu,add,bag:()=>cart(),review:()=>cart(true),
 confirm:()=>{bag=[];showPanel('complete','Demo complete','<div class="empty">'+icon('check')+'<p>Your demo is complete.</p><div class="note">No order was placed or payment taken.</div><button class="primary" data-page="wardrobe">Return to wardrobe</button></div>')},
 dismiss:()=>drawer.close(),back:()=>renderPage(lastPage),
 spin:()=>rail.spin(Math.PI),zoom:()=>{
  const z=zoomed?1:1.76
  rail.zoom(z);setZoom(z)
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const d=btn.dataset
 if(d.action!=='autoplay')setTour(false)
 if(d.addNow!=null)quickBuy(btn)
 else if(d.try!=null)builder.style(+d.try,btn.parentNode.querySelector('select').value)
 else if(d.room!=null)switchRoom(+d.room)
 else if(d.designer)showStore(d.designer)
 else if(d.department!=null){department=+d.department;category='All';drawListing()}
 else if(d.page)d.page==='store'?showStore():renderPage(d.page)
 else if(d.action)actions[d.action]?.()
 else if(d.step!=null)rail.step(+d.step)
 else if(d.item!=null)openProduct(+d.item)
 else if(d.like!=null){
  const i=+d.like
  favorites=favorites.includes(i)?favorites.filter(x=>x!==i):[i,...favorites]
  if(drawer.open&&drawer.dataset.kind==='saved')wishlist()
  else update()
 }else if(d.filter){category=d.filter;drawCards()}
 else if(d.size){
  size=d.size
  $$('.sizes button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
  $('#sizeLabel').textContent='Size '+size;$('#sizeLabel').style.color=''
 }else if(d.adjust){
  if(bag[d.id].qty+Number(d.adjust)===0)removeItem(+d.id)
  else{bag[d.id].qty+=+d.adjust;cart()}
 }else if(d.remove!=null){removeItem(+d.remove)}
})
drawer.addEventListener('click',e=>{
 if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()
})
document.addEventListener('keydown',e=>{
 if($('#personal')?.open||drawer.open||e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey||e.target.type==='range')return
 if(page==='wardrobe'){
  if(e.key===' '&&e.target===document.body){e.preventDefault();setTour(!tour);return}
  setTour(false)
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();switchRoom(wrap(room+(e.key==='ArrowUp'?-1:1),rooms.length));return}

 }
 if(e.key==='Escape'&&page!=='wardrobe'){renderPage(page==='product'?lastPage:'wardrobe');return}
 if(e.key==='/'&&e.target.tagName!=='INPUT'){e.preventDefault();search();return}
 if(page==='wardrobe'&&e.key==='Enter'&&e.target===document.body){openProduct(selected);return}
 if((page==='wardrobe'||page==='product'||page==='outfits')&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1
   if(page==='wardrobe')advance(delta)
   else rail.spin(delta*Math.PI/4)
 }
})
// A lightweight carousel keeps the full catalog available without WebGL2.
function fallback(){
 const stage=document.createElement('div')
 stage.className='fallback';$('#rail').replaceWith(stage)
 const images=items.map(p=>{
  let b=document.createElement('button');b.ariaLabel=p.brand+' '+p.name
  b.innerHTML='<img src="'+p.src+'" alt="">'
  b.onclick=()=>{if(!moved){if(detail)api.spin(Math.PI);else if(p.i===selected)openProduct(p.i);else api.step(p.i)}}
  stage.append(b);return b
 })
 let detail=false,back=false,zoom=1,startX,startY,moved=false
 function draw(){
  stage.classList.toggle('solo',detail)
  images.forEach((b,i)=>{
   const half=groups[room].length/2
   let n=wrap(items[i].slot-items[selected].slot+half)-half;if(items[i].room!==room)n=10
   b.style.setProperty('--x',n);b.style.setProperty('--k',detail?zoom:1-.145*Math.abs(n))
   b.style.zIndex=String(3-Math.abs(n))
   b.style.opacity=Math.abs(n)>(detail?0:2)?0:1
   b.inert=b.style.opacity==='0'
   b.querySelector('img').src=img(items[i].id,back&&n===0?'b':'f')
  })
 }
 const board=document.createElement('div')
 board.className='flatLook';board.hidden=true
 $('#studio').append(board)
 let looking=false
 const api={pause(){},look(ids){
   looking=!!ids
   board.hidden=!looking;stage.hidden=looking
   board.innerHTML=ids?ids.map(i=>'<img class="flat'+part(wardrobeItems[i])+'" src="'+wardrobeItems[i].src+'" alt="'+wardrobeItems[i].name+'">').join(''):''
   if(!ids)board.style.setProperty('--k',1)
 },intro(on){if(on)api.replay()},step(i){change(i);draw()},switchRoom(r,i){api.step(i);api.replay()},replay(){if(!reduce.matches)stage.animate([{transform:'translateY(-70%) scale(.82)',opacity:0},{transform:'none',opacity:1}],{duration:720,easing:'cubic-bezier(.2,.9,.3,1)'})},motion(on){if(!on||reduce.matches)return;images[selected].querySelector('img').animate([{transform:'rotateY(0)'},{transform:'translateY(-14%) rotateY(180deg)'},{transform:'rotateY(360deg)'}],{duration:2300})},inspect(open,i=selected){detail=open;zoom=1;back=false;api.step(i)},spin(){back=!back;if(looking)board.classList.toggle('reversed');else draw()},zoom(z){zoom=z;if(looking)board.style.setProperty('--k',z);else draw()}}
 stage.onpointerdown=e=>{startX=e.clientX;startY=e.clientY;moved=false}
 stage.onpointerup=e=>{
  const dy=startY-e.clientY,dx=startX-e.clientX
  if(!detail&&Math.abs(dy)>Math.max(42,Math.abs(dx))){
    moved=true;switchRoom(wrap(room+Math.sign(dy),rooms.length))
  }else if(Math.abs(dx)>26){moved=true;detail?api.spin():advance(Math.sign(dx))}
 }
 draw();return api
}
try{rail=createRail($('#rail'),change,openProduct,dir=>switchRoom(wrap(room+dir,rooms.length)),feature,setZoom)}catch(error){
 console.warn('Using the illustrated wardrobe',error);rail=fallback()
}
drawer.addEventListener('close',()=>{if(!drawer.open&&drawer.dataset.kind==='scan')drawer.replaceChildren()})
const records=await allPieces().catch(()=>[])
for(const record of records)registerPiece(record)
const builder=outfitStudio({rail,icon,read,showPanel,openProduct:(i,size)=>i>=100?gallery.show(i-100):openProduct(i,size),go:()=>renderPage('outfits')})
const gallery=personalGallery({records,
 onWear:i=>builder.style(i),
 onShow(){if(drawer.open)drawer.close();rail.pause(true)},
 onClose(){
   rail.pause(page==='store'||page==='designers')
   if(/^#piece/.test(location.hash))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 },
 onChange(record,added){
   if(added)registerPiece(record)
   else delete wardrobeItems[100+record.key]
   builder.refreshPersonal(added?null:100+record.key)
 }
})
const intro=introduction(rail,reduce)
$('.logo').addEventListener('dblclick',()=>intro.replay())
$('#studio').addEventListener('pointerdown',()=>setTour(false))
$('#studio').addEventListener('wheel',()=>setTour(false),{passive:true})
update()

function loadShared(){
 if(/^#(?:pieces|piece=\d+)$/.test(location.hash)){
   intro.skip();gallery.show(Number(location.hash.slice(7)));return
 }
 if(!window.location.hash.startsWith('#look='))return
 if(builder.importLook(window.location.hash))intro.skip()
}
window.addEventListener('hashchange',loadShared)
loadShared()
