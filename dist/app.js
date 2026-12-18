import {createRail} from './rail.js'
import {items,img} from './collection.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const money=p=>'$'+p.toLocaleString('en-US')
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const pad=n=>String(n).padStart(2,'0')
const wrap=n=>(n+items.length)%items.length
let selected=0,rail,page='wardrobe'
$('#ticks').innerHTML=items.map(i=>'<button data-step="'+i.i+'" aria-label="Show '+i.brand+'"></button>').join('')
function change(i){
 selected=i
 const p=items[i]
 $('#current').innerHTML='<h1>'+p.brand+'</h1><p>'+p.name+' <i></i> '+money(p.price)+'</p>'
 $('#progress span').textContent=pad(i+1)
 $$('#ticks button').forEach((el,n)=>el.classList.toggle('active',i===n))
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#current').animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300})
}
change(0)
const drawer=$('#drawer'), listing=$('#listing'),product=$('#product')

const sizes=['XS','S','M','L','XL']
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
 if(page==='wardrobe'&&was==='product')$('#current').focus({preventScroll:true})
 document.title='FORMA® — '+(page==='wardrobe'?'The Wardrobe':page==='product'?items[selected].brand+' '+items[selected].name:page[0].toUpperCase()+page.slice(1))
}
function showStore(){
 category='All';sort='edit';renderPage('store')
}
function drawListing(){
 if(page==='designers'){
  listing.innerHTML='<div class="listHeading"><h1>Designers</h1><span>12 designers</span></div><div class="names">'+[...items].sort((a,b)=>a.brand.localeCompare(b.brand)).map(p=>
  '<button data-item="'+p.i+'"><img alt="" src="'+p.src+'"><strong>'+p.brand+'</strong><span>'+p.name+'</span>'+icon('plus')+'</button>').join('')+'</div>'
 }else{
  const cats=['All',...new Set(items.map(p=>p.category))]
  listing.innerHTML='<div class="listHeading"><h1>Store</h1><label class="sort"><select aria-label="Sort by"><option value="edit">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="name">Designer A–Z</option></select>'+icon('next')+'</label></div><div class="filters">'+cats.map(c=>'<button data-filter="'+c+'" aria-pressed="'+(category===c)+'">'+c+'</button>').join('')+'</div><div class="grid"></div>'
  $('.sort select').value=sort
  $('.sort select').onchange=e=>{sort=e.target.value;drawCards()}
  drawCards()
 }
 listing.insertAdjacentHTML('beforeend','<div class="disclaimer">FORMA is an independent concept store. Garments and prices are illustrative.</div>')
}
function drawCards(){
 let pieces=items.filter(p=>category==='All'||p.category===category)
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
 size='';zoomed=false
 renderPage('product')
 rail.inspect(true,i)
 document.title='FORMA® — '+p.brand+' '+p.name
 product.innerHTML='<div class="inspectBar"><button class="round" data-action="spin" aria-label="Turn garment around">'+icon('rotate')+'</button><span>Drag to rotate</span><button class="round" data-action="zoom" aria-label="Zoom in">'+icon('expand')+'</button></div>'+
 '<div class="detail"><div class="detailHead"><button data-action="back" class="icon" aria-label="Close details">'+icon('close')+'</button>'+like(i)+'</div>'+
 '<div class="detailBody"><h1>'+p.brand+'</h1><div class="row titleRow"><span>'+p.name+'</span><span>'+money(p.price)+'</span></div><p class="desc">'+p.description+'</p><div class="spec row"><span>'+p.color+'</span><span>'+p.fabric+'</span></div>'+
 '<div class="row sizeHeader"><span id="sizeLabel">Select size</span><button data-action="guide" class="inline">Size guide</button></div><div class="sizes">'+sizes.map(s=>'<button data-size="'+s+'" aria-pressed="false">'+s+'</button>').join('')+'</div>'+
 '<button data-action="add" class="primary wide">Add to bag '+icon('plus')+'</button><p class="note">'+p.fit+' fit · Concept piece</p></div></div>'
 update();$('[data-action="back"]').focus({preventScroll:true})
}
function showPanel(type,title,content){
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
  const found=items.filter(p=>terms.every(t=>[p.category,p.name,p.brand,p.fabric,p.color].join(' ').toLowerCase().includes(t)))
  $('#matches').innerHTML=found.length?found.map(p=>line(p,'',like(p.i))).join(''):'<p class="noresults">No pieces found. Try a different designer, fabric or color.</p>'
  $('#matches').scrollTop=0
  update()
 }
 field.oninput=results;field.focus();results()
}
function cart(review=false){
 const total=bag.reduce((n,b)=>n+b.qty*items[b.i].price,0)
 const lines=bag.map(({i,qty,size},idx)=>line(items[i],'<span>Size '+size+(review?' · Qty '+qty:'')+'</span>',review?'':'<div class="quantity"><button class="icon" data-remove="'+idx+'" aria-label="Remove '+items[i].name+'">'+icon('close')+'</button><div><button data-adjust="-1" data-id="'+idx+'" aria-label="Decrease quantity">'+icon('minus')+'</button>'+qty+'<button data-adjust="1" data-id="'+idx+'" aria-label="Increase quantity">'+icon('plus')+'</button></div></div>')).join('')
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
 showPanel('guide','Size guide','<div class="guide"><p>Approximate body measurements for this menswear edit. Measure around the fullest part of your chest.</p><table><thead><tr><th>Size</th><th>Chest (in)</th><th>Chest (cm)</th></tr></thead><tbody>'+sizes.map((s,i)=>'<tr><td>'+s+'</td><td>'+(32+3*i)+'–'+(35+3*i)+'</td><td>'+Math.round((32+3*i)*2.54)+'–'+Math.round((35+3*i)*2.54)+'</td></tr>').join('')+'</tbody></table><p>'+items[selected].fit+' fit. Choose the larger size if you fall between two measurements.</p></div>')
}
function menu(){
 showPanel('menu','Menu','<div class="menuLinks"><button data-page="wardrobe">Wardrobe</button><button data-page="store">Store</button><button data-page="designers">Designers</button><button data-action="saved">Wishlist ('+favorites.length+')</button></div>')
}
function advance(delta){rail.step(wrap(selected+delta))}
const actions={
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
 if(d.page)d.page==='store'?showStore():renderPage(d.page)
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
   let n=wrap(i-selected+6)-6
   b.style.setProperty('--x',n);b.style.setProperty('--k',detail?zoom:1-.145*Math.abs(n))
   b.style.zIndex=String(3-Math.abs(n))
   b.style.opacity=Math.abs(n)>(detail?0:2)?0:1
   b.inert=b.style.opacity==='0'
   b.querySelector('img').src=img(items[i].id,back&&n===0?'b':'f')
  })
 }
 const api={pause(){},step(i){change(wrap(i));draw()},inspect(open,i=selected){detail=open;zoom=1;back=false;api.step(i)},spin(){back=!back;draw()},zoom(z){zoom=z;draw()}}
 stage.onpointerdown=e=>{startX=e.clientX;moved=false}
 stage.onpointerup=e=>{if(Math.abs(e.clientX-startX)>26){moved=true;detail?api.spin():advance(Math.sign(startX-e.clientX))}}
 draw();return api
}
try{rail=createRail($('#rail'),change,openProduct)}catch{rail=fallback()}
update()
