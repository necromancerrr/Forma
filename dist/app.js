import {createRail} from './rail.js'
import {items,img,rooms} from './collection.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const money=p=>'$'+p.toLocaleString('en-US')
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const pad=n=>String(n).padStart(2,'0')
const slots=12,wrap=n=>(n%slots+slots)%slots
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let selected=0,room=-1,rail,page='wardrobe',tour=null,spinTimer
const memory=[0,12,24]
function change(i){
 selected=i
 const p=items[i]
 memory[p.room]=i
 if(room!==p.room){
  room=p.room
  document.body.dataset.room=room
  $$('.switch button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.room===room))
  const active=$('.switch [aria-pressed="true"]')
  $('.switch span').style.cssText='width:'+active.offsetWidth+'px;transform:translateX('+active.offsetLeft+'px)'
  $('#ticks').innerHTML=items.filter(t=>t.room===room).map(t=>'<button data-step="'+t.i+'" aria-label="Show '+t.brand+' '+t.name+'"></button>').join('')
 }

 $('#current').innerHTML='<h1>'+p.brand+'</h1><p>'+p.name+' <i></i> '+money(p.price)+'</p>'
 $('#progress span').textContent=pad(p.slot+1)
 $$('#ticks button').forEach((el,n)=>el.classList.toggle('active',p.slot===n))
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#current').animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300})
}
change(0)
const drawer=$('#drawer'), listing=$('#listing'),product=$('#product')

let department=-1,designer=""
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
 if(was==='store'||was==='designers')scroll=listing.scrollTop
 page=next
 document.body.dataset.page=next
 const grid=next==='store'||next==='designers'
 listing.hidden=!grid;product.hidden=next!=='product'
 $('#wardrobe').hidden=next!=='wardrobe'
 $('#studio').hidden=grid
 rail.pause(grid)
 if(page!=='product')rail.inspect(false)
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
  listing.innerHTML='<div class="listHeading"><h1>'+(designer||'Store')+'</h1><label class="sort"><select aria-label="Sort by"><option value="edit">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="name">Designer A–Z</option></select>'+icon('next')+'</label></div><div class="departments">'+departments+'</div><div class="filters">'+cats.map(c=>'<button data-filter="'+c+'" aria-pressed="'+(category===c)+'">'+c+'</button>').join('')+'</div><div class="grid"></div>'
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
 $('.grid').innerHTML=pieces.map((p,i)=>'<article style="--delay:'+Math.min(i,7)*47+'ms"><button class="card" data-item="'+p.i+'"><div class="photo"><img src="'+p.src+'" alt="'+p.color+' '+p.name+'"><img src="'+img(p.id,'b')+'" alt=""></div><div class="cardlabel"><strong>'+p.brand+'</strong><span>'+money(p.price)+'</span></div><p>'+p.name+'</p></button>'+like(p.i)+'</article>').join('')
 update()
}
function openProduct(i){
 const p=items[i]
 if(page!=='product')lastPage=page
 const sizes=p.sizes,one=sizes.length===1
 size=one?sizes[0]:'';zoomed=false
 renderPage('product')
 rail.inspect(true,i)
 document.title='FORMA® — '+p.brand+' '+p.name
 product.innerHTML='<div class="inspectBar"><button class="playPiece" data-action="motion" aria-pressed="false">'+icon('play')+'<span>'+motionLabel(p)+'</span></button><button class="round" data-action="spin" aria-label="Turn garment around">'+icon('rotate')+'</button><button class="round" data-action="zoom" aria-label="Zoom in">'+icon('expand')+'</button></div>'+
 '<div class="detail"><div class="detailHead"><button data-action="back" class="icon" aria-label="Close details">'+icon('close')+'</button>'+like(i)+'</div>'+
 '<div class="detailBody"><h1>'+p.brand+'</h1><div class="row titleRow"><span>'+p.name+'</span><span>'+money(p.price)+'</span></div><p class="desc">'+p.description+'</p><div class="spec row"><span>'+p.color+'</span><span>'+p.fabric+'</span></div>'+
 (one?'<div class="oneSize">One size</div>':'<div class="row sizeHeader"><span id="sizeLabel">'+(p.category==='Socks'?'Select EU size':'Select size')+'</span><button data-action="guide" class="inline">Size guide</button></div><div class="sizes" style="grid-template-columns:repeat('+sizes.length+',1fr)">'+sizes.map(s=>'<button data-size="'+s+'" aria-pressed="false">'+s+'</button>').join('')+'</div>')+
 '<button data-action="add" class="primary wide">Add to bag '+icon('plus')+'</button><p class="note">'+(one?rooms[p.room]:p.fit+' fit')+' · Concept piece</p></div></div>'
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
 showPanel('saved','Wishlist',favorites.length?'<div class="lines">'+favorites.map(i=>line(items[i],'',like(i))).join('')+'</div>':empty('Your wishlist is empty.','heart'))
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
}
function guide(){
 const p=items[selected],sock=p.category==='Socks',women=p.room===1
 const heads=sock?['EU size','Foot length (cm)'] : ['Size',women?'Bust (in)':'Chest (in)',women?'Bust (cm)':'Chest (cm)']
 const rows=p.sizes.map((s,i)=>{
  if(sock)return [s,['22–24','24.5–26.5','27–29'][i]]
  const low=women?30+2*i:32+3*i,high=low+(women?2:3)
  return [s,low+'–'+high,Math.round(low*2.54)+'–'+Math.round(high*2.54)]
 })
 const intro=sock?'Choose your usual European shoe size. To check the length, measure from heel to longest toe.':'Approximate measurements for this collection. Measure around the fullest part of your '+(women?'bust.':'chest.')
 showPanel('guide','Size guide','<div class="guide"><p>'+intro+'</p><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>If you fall between sizes, choose the larger one.</p></div>')
}
function menu(){
 showPanel('menu','Menu','<div class="menuLinks"><button data-page="wardrobe">Wardrobe</button><button data-page="store">Store</button><button data-page="designers">Designers</button><button data-action="saved">Wishlist ('+favorites.length+')</button></div>')
}
function advance(delta){rail.step(room*slots+wrap(items[selected].slot+delta))}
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
  if(items[selected].slot===slots-1){const next=(room+1)%3;rail.switchRoom(next,next*slots)}
  else advance(1)
 },2450):null
}
function motionLabel(p){
 return ({Socks:'Pair dance',Hats:'Hat toss',Bags:'Bag swing',Dresses:'Twirl'})[p.category]||'Runway spin'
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
const actions={
 autoplay:()=>setTour(!tour),motion,
 next:()=>advance(1),prev:()=>advance(-1),view:()=>openProduct(selected),
 saved:wishlist,search,guide,menu,add,bag:()=>cart(),review:()=>cart(true),
 confirm:()=>{bag=[];showPanel('complete','Demo complete','<div class="empty">'+icon('check')+'<p>Your demo is complete.</p><div class="note">No order was placed or payment taken.</div><button class="primary" data-page="wardrobe">Return to wardrobe</button></div>')},
 dismiss:()=>drawer.close(),back:()=>renderPage(lastPage),
 spin:()=>rail.spin(Math.PI),zoom:()=>{
  zoomed=!zoomed
  rail.zoom(zoomed?1.38:1)
  const z=$('[data-action="zoom"]')
  z.setAttribute('aria-label',zoomed?'Zoom out':'Zoom in')
  z.innerHTML=icon(zoomed?'minus':'expand')
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const d=btn.dataset
 if(d.action!=='autoplay')setTour(false)
 if(d.room!=null)switchRoom(+d.room)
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
  bag[d.id].qty+=+d.adjust;bag=bag.filter(b=>b.qty>0);cart()
 }else if(d.remove!=null){bag.splice(+d.remove,1);cart()}
})
drawer.addEventListener('click',e=>{
 if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()
})
document.addEventListener('keydown',e=>{
 if(drawer.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(page==='wardrobe'){
  if(e.key===' '&&e.target===document.body){e.preventDefault();setTour(!tour);return}
  setTour(false)
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();switchRoom((room+(e.key==='ArrowUp'?2:1))%3);return}

 }
 if(e.key==='Escape'&&page!=='wardrobe'){renderPage(page==='product'?lastPage:'wardrobe');return}
 if(e.key==='/'&&e.target.tagName!=='INPUT'){e.preventDefault();search();return}
 if(page==='wardrobe'&&e.key==='Enter'&&e.target===document.body){openProduct(selected);return}
 if((page==='wardrobe'||page==='product')&&['ArrowLeft','ArrowRight'].includes(e.key)){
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
 let detail=false,back=false,zoom=1,startX,moved=false
 function draw(){
  stage.classList.toggle('solo',detail)
  images.forEach((b,i)=>{
   let n=wrap(i-selected+6)-6;if(items[i].room!==room)n=10
   b.style.setProperty('--x',n);b.style.setProperty('--k',detail?zoom:1-.145*Math.abs(n))
   b.style.zIndex=String(3-Math.abs(n))
   b.style.opacity=Math.abs(n)>(detail?0:2)?0:1
   b.inert=b.style.opacity==='0'
   b.querySelector('img').src=img(items[i].id,back&&n===0?'b':'f')
  })
 }
 const api={pause(){},step(i){change(i);draw()},switchRoom(r,i){api.step(i);api.replay()},replay(){if(!reduce.matches)stage.animate([{transform:'translateY(-70%) scale(.82)',opacity:0},{transform:'none',opacity:1}],{duration:720,easing:'cubic-bezier(.2,.9,.3,1)'})},motion(on){if(!on||reduce.matches)return;images[selected].querySelector('img').animate([{transform:'rotateY(0)'},{transform:'translateY(-14%) rotateY(180deg)'},{transform:'rotateY(360deg)'}],{duration:2300})},inspect(open,i=selected){detail=open;zoom=1;back=false;api.step(i)},spin(){back=!back;draw()},zoom(z){zoom=z;draw()}}
 stage.onpointerdown=e=>{startX=e.clientX;moved=false}
 stage.onpointerup=e=>{if(Math.abs(e.clientX-startX)>26){moved=true;detail?api.spin():advance(Math.sign(startX-e.clientX))}}
 draw();return api
}
try{rail=createRail($('#rail'),change,openProduct,dir=>switchRoom((room+dir+3)%3))}catch{rail=fallback()}
$('#studio').addEventListener('pointerdown',()=>setTour(false))
$('#studio').addEventListener('wheel',()=>setTour(false),{passive:true})
update()
