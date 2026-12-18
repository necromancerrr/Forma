// Audio is created only after a deliberate click on the sound control.
export function effects(icon,reduce){
 let audio,enabled=false
 const sound=document.querySelector('[data-action=sound]')
 const full=document.querySelector('[data-action=fullscreen]')
 const el=document.documentElement
 function chime(hz=740,duration=.09){
  if(!enabled||!audio)return
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  osc.type='sine';osc.frequency.setValueAtTime(hz,now)
  osc.frequency.exponentialRampToValueAtTime(hz*.82,now+duration)
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.037,now+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
  osc.connect(gain);gain.connect(audio.destination)
  osc.start();osc.stop(now+duration)
 }
 function slide(seconds){
  if(!enabled||!audio)return
  const now=audio.currentTime
  const buffer=audio.createBuffer(1,Math.ceil(seconds*audio.sampleRate),audio.sampleRate)
  const out=buffer.getChannelData(0)
  let previous=0
  for(let i=0;i<out.length;i++){
   previous=.94*previous+.06*(Math.random()-.5)
   out[i]=.28*previous*Math.sin(Math.PI*i/out.length)
  }
  const source=audio.createBufferSource()
  source.buffer=buffer;source.connect(audio.destination);source.start(now)
  chime(225,.095)
 }
 function toggleAudio(){
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)()
   audio.resume().catch(()=>{})
   enabled=!enabled
   sound.innerHTML=icon(enabled?'loud':'quiet')
   sound.setAttribute('aria-label',enabled?'Mute sound':'Enable sound')
   sound.setAttribute('aria-pressed',enabled)
   chime()
  }catch{sound.disabled=true;sound.title='Audio unavailable'}
 }
 function reflect(){
  const on=!!document.fullscreenElement||el.classList.contains('immersive')
  full.innerHTML=icon(on?'shrink':'expand')
  full.setAttribute('aria-label',on?'Exit full screen':'Full screen')
  full.title=full.getAttribute('aria-label')
 }
 async function fullscreen(){
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(el.classList.contains('immersive'))el.classList.remove('immersive')
  else{
   try{await el.requestFullscreen()}
   catch{el.classList.add('immersive')}
  }
  reflect()
 }
 document.addEventListener('fullscreenchange',reflect)
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){el.classList.remove('immersive');reflect()}
 })
 document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b===sound)return
  const d=b.dataset
  if(d.action==='add'||d.fit==='save')chime(1190,.25)
  else if(d.room!=null)chime(325,.32)
  else chime(660,.078)
 },true)
 // Fold a three-panel thumbnail inside the top-layer dialog so the shopping
 // drawer cannot cover the flight. Reverse the path on removal.
 function parcel(p,from,to,remove=false){
  if(reduce.matches||!from||!to||!Element.prototype.animate)return
  const drawer=document.querySelector('#drawer')
  const flight=document.createElement('div')
  flight.className='parcel'
  for(const k of [0,1,2]){
    const part=document.createElement('div')
    part.style.backgroundImage='url("'+p.src+'")'
    part.style.backgroundPosition=['left center','center','right center'][k]
    flight.append(part)
  }
  drawer.append(flight)
  const rect={left:innerWidth-drawer.offsetWidth,top:0}
  const pose=(p,scale,r)=>'translate3d('+(p.x-rect.left-62)+'px,'+(p.y-rect.top-62)+'px,0) scale('+scale+') rotate('+r+'deg)'
  const options={duration:670,easing:'cubic-bezier(.2,.65,.24,1)',fill:'both'}
  const path=[{transform:pose(from,remove?.48:1.34,0),opacity:.12},
   {transform:pose({x:(from.x+to.x)*.5,y:Math.min(from.y,to.y)-31},.97,-9),opacity:1,offset:.49},
   {transform:pose(to,remove?1.24:.22,5),opacity:0}]
  for(const k of [0,2]){
    const panel=flight.children[k]
    panel.style.transformOrigin=k===0?'right':'left'
    panel.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(k===0?-169:169)+'deg)'}],{...options,direction:remove?'reverse':'normal'})
  }
  flight.animate(path,options).onfinish=()=>flight.remove()
 }
 return {chime,slide,toggleAudio,fullscreen,parcel}
}

export function introduction(rail,reduce){
 const intro=document.querySelector('#intro')
 const page=[document.querySelector('header'),document.querySelector('main')]
 let start,end
 function skip(){
  if(intro.hidden)return
  clearTimeout(start);clearTimeout(end)
  intro.hidden=true;page.forEach(n=>n.inert=false)
  rail.intro?.(false)
 }
 function replay(){
  if(reduce.matches)return
  skip()
  intro.hidden=false;page.forEach(n=>n.inert=true)
  intro.querySelector('button').focus({preventScroll:true})
  start=setTimeout(()=>rail.intro?.(true),965)
  end=setTimeout(skip,3000)
 }
 document.addEventListener('keydown',e=>{
  if(!intro.hidden){e.stopImmediatePropagation();if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();skip()}}
 },true)
 try{if(!sessionStorage.getItem('forma.opened')){replay();sessionStorage.setItem('forma.opened','1')}}catch{replay()}
 return {skip,replay}
}
