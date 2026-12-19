import {img} from './collection.js?v=7'
import {segment,photoMask,pack,cutout,brush,reconstruct} from './reconstruct.js'
import {kinds,lengths,readPiece,savePiece,importPiece,downloadPiece,download,visitStudioPage} from './pieces.js'
import {turntable,release} from './turntable.js'
import {toGLB} from './glb.js'

const $=id=>document.getElementById(id)
const viewer=turntable(document.querySelector('.view'),on=>{
 $('spin').setAttribute('aria-pressed',on)
 $('spin').querySelector('use').setAttribute('href',on?'#pause':'#play')
})
const samples=[
 [12,'Cherry leather jacket','top',57],
 [13,'Ivory tweed jacket','top',61],
 [29,'Box leather bag','bag',32]
]
let sides={},mesh,revision=0,wire=false,backward=false,timer,sample
const buttons=[$('glb'),$('save'),$('add')]
const status=(text='',busy=false)=>{
 $('message').classList.toggle('working',busy)
 $('message').textContent=text
 for(const b of buttons)b.disabled=busy||!mesh
}
function setWire(on){
 wire=on;viewer.wire(on)
 $('texture').setAttribute('aria-pressed',!on)
 $('wire').setAttribute('aria-pressed',on)
}
$('wire').onclick=()=>setWire(true)
$('texture').onclick=()=>setWire(false)
$('spin').onclick=()=>viewer.spin()
$('more').onclick=()=>viewer.zoom(1.22)
$('less').onclick=()=>viewer.zoom(1/1.22)
function turn(back){
 backward=back
 viewer.reset(back?Math.PI:0)
 const label=back?'Show front':'Show back'
 $('flipSide').setAttribute('aria-label',label)
 $('flipSide').title=label
}
$('flipSide').onclick=()=>turn(!backward)
$('reset').onclick=()=>turn(false)
$('homeLink').onclick=()=>visitStudioPage(false)
$('mine').onclick=()=>visitStudioPage(false,'pieces')
$('openFile').onclick=()=>$('project').click()
for(const [k,title] of Object.entries(kinds))$('kind').add(new Option(title,k))
function readings(){
 for(const o of document.querySelectorAll('output')){
   const id=o.getAttribute('for')
   o.value=$(id).value+(id==='radius'?' px':'%')
 }
}
function record(){
 if(!$('length').checkValidity())throw Error('Enter a length from 5 to 190 cm.')
 if(!sides.front?.png)throw Error('Upload a front photo or edit the cutout to keep more of the item.')
 if(sides.back&&!sides.back.png)throw Error('Refine the back cutout or remove it to estimate the back.')
 return readPiece({format:'forma.photo/1',name:$('name').value,kind:$('kind').value,length:+$('length').value,
   depth:$('depth').value/100,folds:$('folds').value/100,front:sides.front.png,back:sides.back?.png})
}
function showSides(){
 for(const side of ['front','back']){
   const data=sides[side],b=$(side)
   b.replaceChildren()
   if(data){
     const pic=document.createElement('img')
     pic.src=data.png||data.source.toDataURL()
     pic.alt=''
     b.append(pic,sample?'Upload '+side:'Replace')
   }else b.innerHTML='<svg><use href="#plus"/></svg>Upload photo'
   $('edit'+side).hidden=!data
 }
 $('discard').hidden=!sides.back
 $('estimate').textContent=sides.back?'Sides are estimated. Match the pose in both photos.':'Back and sides estimated. Add a back photo for more detail.'
 $('origin').textContent=sample?'Example':'Your piece'
 $('viewLabel').textContent=document.querySelector('.no-gl')?'Photo preview · WebGL unavailable':'3D preview'
 for(const b of $('examples').children)b.setAttribute('aria-pressed',+b.dataset.id===sample)
 readings()
}
function rebuild(delay=0){
 clearTimeout(timer)
 readings()
 if(!sides.front)return
 const token=++revision
 status('Building preview…',true)
 timer=setTimeout(async()=>{
   if(token!==revision)return
   try{
     const r=record(),next=await reconstruct(r)
     if(token!==revision){release(next);return}
     viewer.set(next,r);viewer.wire(wire);release(mesh);mesh=next
     status()
   }catch(e){
     if(token!==revision)return
     viewer.clear();release(mesh);mesh=null;status(e.message)
   }
 },delay)
}
for(const id of ['depth','folds'])$(id).oninput=()=>rebuild(125)
$('kind').onchange=()=>{
 const kind=$('kind').value
 $('length').value=lengths[kind]
 $('folds').value=kind==='other'?0:kind==='bag'?30:100
 rebuild()
}
$('length').onchange=()=>{if(!mesh&&$('length').checkValidity())rebuild()}
async function loadSide(source){
 if(source instanceof Blob&&(source.size>30000000||!/^image\/(png|webp|jpeg|heic|heif|avif|bmp)$/i.test(source.type)))throw Error('Choose a photo smaller than 30 MB, such as a JPEG, PNG or WebP.')
 const cut=await segment(source)
 cut.tolerance=30
 try{cut.png=pack(cut)}catch{cut.png=null}
 return cut
}
async function load({front,back,name,kind,length,depth=1,folds=1,id=null}){
 const token=++revision
 status('Preparing photos…',true)
 try{
   const [f,b]=await Promise.all([loadSide(front),back?loadSide(back):null])
   if(token!==revision)return
   sides={front:f,back:b};sample=id
   $('name').value=name;$('kind').value=kind;$('length').value=length
   $('depth').value=Math.round(100*depth);$('folds').value=Math.round(100*folds)
   showSides();setWire(false)
   if(mesh)turn(false)
   rebuild()
 }catch(e){if(token===revision)status(e.message)}
}
async function changeSide(side,file){
 if(!file)return
 const token=++revision
 status('Removing background…',true)
 try{
   const cut=await loadSide(file)
   if(token!==revision)return
   if(side==='front'){
     sides.back=null
     $('name').value=file.name.replace(/\.[^.]+$/,'').replaceAll('_',' ').slice(0,48)
     if(sample){
       $('length').value=lengths[$('kind').value]
     }
   }else if(!sides.front)throw Error('Choose your front photo first.')
   sample=null;sides[side]=cut
   showSides();turn(side==='back');setWire(false);rebuild()
 }catch(e){if(token===revision)status(e.message)}
}
for(const side of ['front','back']){
 const box=document.createElement('div'),isBack=side==='back'
 box.className='side'
 box.innerHTML=(isBack?'<div>Back <span>· optional</span></div>':'<div>Front</div>')+
  '<input hidden type="file" accept="image/*"><button class="slot" id="'+side+'" aria-label="Upload '+side+' photo"><svg><use href="#plus"/></svg>Upload photo</button>'+
  '<button class="refine" id="edit'+side+'" hidden>Edit cutout</button>'+(isBack?'<button id="discard" class="discard" hidden aria-label="Remove back photo">×</button>':'')
 $('sides').append(box)
 const input=box.querySelector('input'),button=$(side)
 button.onclick=()=>input.click()
 input.onchange=()=>{changeSide(side,input.files[0]);input.value=''}
 button.ondragover=e=>{e.preventDefault();button.classList.add('over')}
 button.ondragleave=()=>button.classList.remove('over')
 button.ondrop=e=>{button.ondragleave();e.preventDefault();changeSide(side,e.dataTransfer.files[0])}
 $('edit'+side).onclick=()=>edit(side)
}
$('discard').onclick=()=>{sides.back=null;turn(false);showSides();rebuild()}
$('project').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{await load(await importPiece(file))}catch(err){status(err.message)}
}
function action(id,fn){
 $(id).onclick=async()=>{
   try{const r=record();status('Preparing piece…',true);await fn(r);status()}
   catch(err){status(err.message)}
 }
}
action('glb',async r=>download(await toGLB(mesh,r),r.name,'glb'))
action('save',downloadPiece)
action('add',async r=>visitStudioPage(false,'piece='+await savePiece(r)))
for(const [id,name,kind,length] of samples){
 const button=document.createElement('button')
 button.title='Load example · '+name;button.dataset.id=id
 const photo=new Image();photo.src=img(id);photo.alt=button.title
 button.append(photo);$('examples').append(button)
 button.onclick=()=>load({id,name,kind,length,front:img(id),back:img(id,'b'),folds:kind==='bag'?.28:1})
}
$('examples').firstElementChild.click()

// Mask edits stay isolated until Apply. Keep enough previous masks for undo.
const canvas=$('editor'),ctx=canvas.getContext('2d')
let working,editSide,keep=false,history=[],last
function draw(){
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(working.source,0,0)
 ctx.fillStyle='rgba(87,67,116,.62)'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(cutout(working),0,0)
 $('undo').disabled=!history.length
 $('maskError').textContent=''
}
function remember(){
 if(history.length>=12)history.shift()
 history.push({mask:working.mask.slice(),tolerance:working.tolerance})
}
function edit(side){
 viewer.spin(false)
 editSide=side
 working={...sides[side],mask:sides[side].mask.slice()}
 history=[];last=null
 canvas.width=working.width;canvas.height=working.height
 $('removeBg').value=working.tolerance;readings()
 draw();$('mask').showModal()
}
$('removeBg').oninput=$('radius').oninput=readings
$('removeBg').onchange=()=>{
 remember()
 working.tolerance=+$('removeBg').value
 working.mask=photoMask(working.source.getContext('2d').getImageData(0,0,working.width,working.height),working.tolerance)
 draw()
}
$('undo').onclick=()=>{
 if(!history.length)return
 Object.assign(working,history.pop())
 $('removeBg').value=working.tolerance;readings();draw()
}
for(const id of ['restore','erase'])$(id).onclick=()=>{
 keep=id==='restore'
 $('restore').setAttribute('aria-pressed',keep)
 $('erase').setAttribute('aria-pressed',!keep)
}
function paint(e){
 const rect=canvas.getBoundingClientRect(),scale=canvas.width/rect.width
 const x=(e.clientX-rect.x)*scale,y=(e.clientY-rect.y)*scale,r=+$('radius').value*scale
 const dx=x-(last?.x??x),dy=y-(last?.y??y),steps=Math.ceil(Math.hypot(dx,dy)/(r*.44))||1
 for(let i=0;i<steps;i++)brush(working,x-dx*i/steps,y-dy*i/steps,r,keep)
 last={x,y};draw()
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 canvas.setPointerCapture(e.pointerId);remember();last=null;paint(e)
}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))paint(e)}
$('cancel').onclick=()=>$('mask').close()
$('apply').onclick=()=>{
 try{
   working.png=pack(working)
   sides[editSide]=working
   $('mask').close();turn(editSide==='back');showSides();rebuild()
 }catch(e){$('maskError').textContent=e.message}
}
$('mask').onclose=()=>{working=null;history=[]}
