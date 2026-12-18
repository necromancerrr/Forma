const scans=[
 ['717a18bd58544842afbabc81523cda77','Salomon XT6','Renderedbyzhai','salomon-xt6-sneaker-photo-scan'],
 ['50c4880321f74c06a1253cf16867b6db','Worn Sneakers','AntonCla','worn-sneakers']
]
export function scanGallery(drawer,showPanel,index=0){
 const [id,title,artist,slug]=scans[index]
 const url='https://sketchfab.com/3d-models/'+slug+'-'+id
 showPanel('scan','Shoe scans','<div class="scans"><div class="scan-options">'+scans.map((s,i)=>'<button data-scan="'+i+'" aria-pressed="'+(i===index)+'">'+s[1]+'</button>').join('')+'</div>'+
  '<iframe title="'+title+' interactive 3D scan" referrerpolicy="no-referrer" allow="fullscreen; autoplay" src="https://sketchfab.com/models/'+id+'/embed?autostart=1&amp;preload=1&amp;ui_infos=0&amp;ui_theme=dark"></iframe>'+
  '<p><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' by '+artist+' ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY</a></p>'+
  '<p>Reference scans from Sketchfab. A connection is required. Only the FORMA collection can be worn in Outfits.</p></div>')
 for(const b of drawer.querySelectorAll('[data-scan]'))b.onclick=()=>scanGallery(drawer,showPanel,+b.dataset.scan)
}
