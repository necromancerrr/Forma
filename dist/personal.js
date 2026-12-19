import {turntable,release} from './turntable.js'
import {reconstruct} from './reconstruct.js'
import {savePiece,importPiece,deletePiece,download,downloadPiece,kinds,visitStudioPage} from './pieces.js'
import {toGLB} from './glb.js'

export function personalGallery({records,onWear,onShow,onClose,onChange}){
 const dialog=document.createElement('dialog')
 dialog.id='personal'
 dialog.setAttribute('aria-labelledby','galleryTitle')
 document.body.append(dialog)
 dialog.innerHTML=`
  <div class="personalStage">
   <div class="orbit"><canvas tabindex="0" aria-label="Drag to rotate your piece or use the arrow keys"></canvas></div>
   <div class="pvTools">
    <button class="pspin" aria-pressed="false"><svg><use href="#rotate"/></svg>Rotate</button>
    <button class="pfront">Front</button><button class="pback">Back</button>
   </div>
  </div>
  <div class="personalPanel">
   <div class="pnav"><h1 id="galleryTitle">My pieces</h1><button class="pclose" aria-label="Close my pieces" autofocus><svg><use href="#close"/></svg></button></div>
   <p>Saved in this browser. Import a .forma file to bring in a piece from another device.</p>
   <div class="pgrid"></div>
   <div class="pactions"><button class="pstudio">Photo Studio ↗</button><button class="pimport">Import .forma</button><input type="file" hidden accept=".forma,application/json"></div>
   <p role="status"></p>
   <section class="pdetail">
    <h2></h2><p></p>
    <button class="pwear primary">Try on in Outfits <svg><use href="#next"/></svg></button>
    <div class="pexports"><button class="pglb">Export GLB</button><button class="psave">Save .forma</button><button class="pdelete">Delete</button></div>
    <div class="pconfirm" hidden><p>Delete this piece? It will also be removed from local outfits that use it.</p>
    <button class="pcancel">Keep</button><button class="pyes">Delete piece</button></div>
   </section>
  </div>`
 const $=s=>dialog.querySelector(s)
 const message=$('[role=status]')
 let selected,viewer,mesh,ticket=0
 const clear=()=>{
   ++ticket
   viewer?.clear();release(mesh);mesh=null
 }
 function render(){
   $('.pgrid').replaceChildren()
   for(const item of records){
     const btn=document.createElement('button'),img=new Image()
     btn.title=img.alt=item.name
     img.src=item.front;btn.append(img)
     btn.onclick=()=>select(item);btn.dataset.key=item.key
     $('.pgrid').append(btn)
   }
 }
 async function select(item,ready){
   clear()
   const token=ticket
   selected=item
   $('.pconfirm').hidden=true
   $('.pdetail').hidden=$('.pvTools').hidden=!item
   for(const btn of $('.pgrid').children)btn.setAttribute('aria-pressed',+btn.dataset.key===item?.key)
   message.textContent=''
   dialog.classList.toggle('emptyGallery',!item)
   if(!item){message.textContent='Create your first piece in Photo Studio.';return}
   $('.pdetail h2').textContent=item.name
   $('.pdetail p').textContent=kinds[item.kind]+' · '+item.length+' cm · '+(item.back?'Two views':'Estimated back')
   $('.pwear').hidden=item.kind==='other'
   $('.pwear').disabled=$('.pglb').disabled=true
   try{
     viewer??=turntable($('.orbit'),v=>$('.pspin').setAttribute('aria-pressed',v))
     const model=ready||await reconstruct(item)
     if(token!==ticket){release(model);return}
     mesh=model
     viewer.set(mesh,item)
     $('.pwear').disabled=$('.pglb').disabled=false
   }catch(e){if(token===ticket)message.textContent=e.message}
 }
 function show(key){
   if(!dialog.open){onShow();dialog.showModal()}
   render()
   select(records.find(r=>r.key===key)||records[0])
 }
 dialog.onclose=()=>{clear();onClose()}
 $('.pclose').onclick=()=>dialog.close()
 $('.pstudio').onclick=()=>visitStudioPage(true)
 $('.pimport').onclick=()=>$('input').click()
 $('input').onchange=async e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   let model
   try{
     const record=await importPiece(file)
     model=await reconstruct(record)
     record.key=await savePiece(record)
     records.unshift(record)
     onChange(record,true);render()
     if(dialog.open)await select(record,model)
     else release(model)
   }catch(e){release(model);message.textContent=e.message}
 }
 $('.pspin').onclick=()=>viewer?.spin()
 $('.pfront').onclick=()=>viewer?.reset(0)
 $('.pback').onclick=()=>viewer?.reset(Math.PI)
 $('.pwear').onclick=()=>{
   dialog.close()
   onWear(100+selected.key)
 }
 $('.psave').onclick=()=>downloadPiece(selected)
 $('.pglb').onclick=async()=>{
   const record=selected
   try{download(await toGLB(mesh,record),record.name,'glb')}catch(e){message.textContent=e.message}
 }
 $('.pdelete').onclick=()=>{$('.pconfirm').hidden=false;$('.pcancel').focus()}
 $('.pcancel').onclick=()=>{$('.pconfirm').hidden=true}
 $('.pyes').onclick=async()=>{
   const record=selected
   $('.pyes').disabled=true
   try{
     await deletePiece(record.key)
     records.splice(records.indexOf(record),1)
     onChange(record,false);render();select(records[0])
   }catch(e){message.textContent=e.message}
   finally{$('.pyes').disabled=false}
 }
 return {show}
}
