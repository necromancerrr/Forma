// Same-origin, browser-only storage. Never include photos in look URLs.
export const kinds={top:'Top or jacket',dress:'Dress',bottom:'Trousers',bag:'Bag',other:'Other object'}
export const lengths={top:64,dress:128,bottom:96,bag:30,other:35}
export function readPiece(input){
 if(!input||input.format!=='forma.photo/1'||typeof input.kind!=='string'||!Object.hasOwn(kinds,input.kind))throw Error('Choose a .forma file saved by Photo Studio.')
 const png=s=>typeof s==='string'&&s.length<12000000&&s.startsWith('data:image/png;base64,iVBORw0KGgo')&&!/[^A-Za-z0-9+/=]/.test(s.slice(22))
 if(!png(input.front)||(input.back!=null&&!png(input.back)))throw Error('This file needs valid, embedded PNG photos.')
 const number=(n,min,max)=>{if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid garment settings.');return n}
 const name=String(input.name||'').replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,48)||kinds[input.kind]
 return {name,format:'forma.photo/1',front:input.front,back:input.back||null,kind:input.kind,length:number(input.length,5,190),depth:number(input.depth,.3,2),folds:number(input.folds,0,2)}
}
let db
function connect(){
 if(!db)db=new Promise((resolve,reject)=>{
  const request=indexedDB.open('forma.photo',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('pieces',{keyPath:'key',autoIncrement:true})
  request.onsuccess=()=>resolve(request.result)
  request.onerror=request.onblocked=()=>reject(Error('Browser storage is unavailable. Download a .forma file to keep your work.'))
 })
 return db
}
async function transaction(mode,action){
 const database=await connect()
 return new Promise((resolve,reject)=>{
  const t=database.transaction('pieces',mode),r=action(t.objectStore('pieces'))
  t.oncomplete=()=>resolve(r.result)
  t.onabort=t.onerror=()=>reject(Error('Could not save on this device. Download the .forma file instead.'))
 })
}
export const allPieces=async()=> (await transaction('readonly',s=>s.getAll())).reverse()
export const savePiece=input=>transaction('readwrite',s=>s.add(readPiece(input)))
export const deletePiece=key=>transaction('readwrite',s=>s.delete(key))
export async function importPiece(file){
 if(file.size>24000000)throw Error('Choose a .forma file smaller than 24 MB.')
 let input
 try{input=JSON.parse(await file.text())}catch{throw Error('Choose a .forma file from Photo Studio.')}
 return readPiece(input)
}
export function download(blob,name,ext){
 const link=document.createElement('a')
 link.download=(name.replace(/[^\p{L}\p{N} -]+/gu,'').trim()||'My piece')+'.'+ext
 link.href=URL.createObjectURL(blob)
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export const downloadPiece=r=>download(new Blob([JSON.stringify(readPiece(r))],{type:'application/json'}),r.name,'forma')
export function visitStudioPage(studio,fragment=''){
 if(window.formaOffline){
   location.hash=(studio?'studio':fragment||'wardrobe')
   location.reload()
 }else location.href=(studio?'studio.html':'index.html')+(fragment?'#'+fragment:'')
}
