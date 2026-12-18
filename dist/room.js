// The scene and controls share one state. Incompatible actions retract
// the tray before glass doors close or the camera travels to a new room.
export function roomControls(rail,fx){
 if(!rail.configure)return {reset(){}}
 const modes=document.querySelector('.modes')
 const root=document.createElement('div')
 root.className='room-menu'
 const group=(key,values)=>values.map(v=>'<button data-'+key+'="'+v+'">'+v+'</button>').join('')
 root.innerHTML='<button class="room-button" aria-expanded="false" aria-controls="room-options"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>Room</button>'+
 '<div id="room-options" hidden><div>Lighting</div><div class="room-group">'+group('lighting',['Daylight','Sunset','Night'])+'</div>'+
 '<div class="room-group"><button data-door>Close doors</button><button data-tray>Open drawer</button></div>'+
 '<div>Graphics</div><div class="room-group">'+group('quality',['Auto','Eco','High'])+'</div></div>'
 modes.prepend(root)
 const button=root.firstElementChild,pop=root.lastElementChild
 const scene={lighting:'Daylight',quality:'Auto',doors:false,drawer:false}
 function show(open){button.setAttribute('aria-expanded',open);pop.hidden=!open}
 function sync(){
   for(const key of ['lighting','quality'])for(const b of root.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',scene[key]===b.dataset[key])
   root.querySelector('[data-door]').textContent=scene.doors?'Open doors':'Close doors'
   root.querySelector('[data-tray]').textContent=scene.drawer?'Close drawer':'Open drawer'
   document.body.dataset.glass=scene.doors
   document.body.dataset.valet=scene.drawer
   document.body.dataset.light=scene.lighting
   rail.configure(scene)
 }
 function reset(){
   show(false)
   if(!scene.doors&&!scene.drawer)return
   scene.doors=scene.drawer=false;sync()
 }
 button.onclick=()=>show(pop.hidden)
 pop.addEventListener('click',e=>{
   const d=e.target.closest('button')?.dataset
   if(!d)return
   if(d.lighting)scene.lighting=d.lighting
   if(d.quality)scene.quality=d.quality
   if(d.door!=null){scene.doors=!scene.doors;scene.drawer=false;fx.slide(.65)}
   if(d.tray!=null){scene.drawer=!scene.drawer;scene.doors=false;fx.slide(.39)}
   sync()
   if(d.door!=null||d.tray!=null)show(false)
 })
 document.addEventListener('pointerdown',e=>{if(!root.contains(e.target))show(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){reset()}})
 document.querySelector('#studio').addEventListener('pointerdown',e=>{
   if(!scene.drawer&&!scene.doors)return
   e.stopPropagation();e.preventDefault();reset()
 },true)
 const back=document.createElement('button')
 back.className='clear-room';back.onclick=reset
 back.innerHTML='<span>Open doors</span><span>Close drawer</span>'
 document.querySelector('#wardrobe').append(back)
 sync()
 return {reset}
}

const scans=[
 ['717a18bd58544842afbabc81523cda77','Salomon XT6','Renderedbyzhai','salomon-xt6-sneaker-photo-scan'],
 ['50c4880321f74c06a1253cf16867b6db','Worn Sneakers','AntonCla','worn-sneakers']
]
export function scanGallery(drawer,showPanel,index=0){
 const [id,title,artist,slug]=scans[index]
 const url='https://sketchfab.com/3d-models/'+slug+'-'+id
 showPanel('scan','Shoe scans','<div class="scans"><div class="room-group">'+scans.map((s,i)=>'<button data-scan="'+i+'" aria-pressed="'+(i===index)+'">'+s[1]+'</button>').join('')+'</div>'+
  '<iframe title="'+title+' interactive 3D scan" referrerpolicy="no-referrer" allow="fullscreen; autoplay" src="https://sketchfab.com/models/'+id+'/embed?autostart=1&amp;preload=1&amp;ui_infos=0&amp;ui_theme=dark"></iframe>'+
  '<p><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' by '+artist+' ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY</a></p>'+
  '<p>Reference scans from Sketchfab. A connection is required. Only the FORMA collection can be worn in Outfits.</p></div>')
 for(const b of drawer.querySelectorAll('[data-scan]'))b.onclick=()=>scanGallery(drawer,showPanel,+b.dataset.scan)
}
