import fs from 'node:fs'
import path from 'node:path/posix'

const read=file=>fs.readFileSync('dist/'+file,'utf8')
const data=(mime,bytes)=>'data:'+mime+';base64,'+bytes.toString('base64')
const images={}
for(const file of fs.readdirSync('dist/assets')){
 if(file.endsWith('.webp'))images[file]=data('image/webp',fs.readFileSync('dist/assets/'+file))
}

// Keep native ES modules. Each file has a single, stable import-map key,
// including Three's minified re-exports, dynamic imports and pattern pairs.
// Relative specifiers cannot resolve against a data URL.
const imports={}
function bundle(file){
 const key='@forma/'+file
 if(Object.hasOwn(imports,key))return key
 imports[key]=null
 const code=read(file).replace(/(\b(?:from|import)\s*(?:\(\s*)?)(["'])(\.{1,2}\/[^'"?#]+\.js)(?:\?[^'"]*)?\2/g,
   (_,prefix,quote,relative)=>prefix+quote+bundle(path.join(path.dirname(file),relative))+quote)
 imports[key]=data('text/javascript',Buffer.from(code))
 return key
}

function page(file){
 const html=read(file)
 const [,attrs,body]=html.match(/<body([^>]*)>([\s\S]*?)<\/body>/i)
 const entry=html.match(/<script\b[^>]*src=["'](?:\.\/)?([^"'?]+\.js)(?:\?[^"']*)?["'][^>]*><\/script>/i)
 const styles=[...html.matchAll(/<link\b[^>]*href=["'](?:\.\/)?([^"'?]+\.css)(?:\?[^"']*)?["'][^>]*>/gi)]
 if(!entry||!styles.length)throw Error('Missing entry point or CSS in '+file)
 const content=body.replace(entry[0],'')
  .replace(/\bsrc=["'](?:\.\/)?assets\/([\w.-]+\.webp)["']/g,(_,name)=>'data-asset="'+name+'"')
  .replace(/\bhref=["'](?:\.\/)?(studio|index)\.html["']/g,(_,p)=>'href="#'+(p==='studio'?'studio':'wardrobe')+'"')
 return {
   title:html.match(/<title>(.*?)<\/title>/i)[1],entry:bundle(entry[1]),
   template:'<div'+attrs+'>'+content+'</div>',
   css:styles.map(m=>read(m[1])).join('\n')
 }
}
const wardrobe=page('index.html'),studio=page('studio.html')
const head=read('index.html').split('<head>')[1].split('</head>')[0]
 .replace(/<link\b[^>]*rel=["'](?:(?:module)?preload|stylesheet)["'][^>]*>\s*/gi,'')
// Escape markup inside script text, including any literal closing tags.
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const file=`<!doctype html>
<html lang="en">
<head>${head}
<script type="importmap">${json({imports})}</script>
</head>
<body>
<noscript>Turn on JavaScript to open FORMA.</noscript>
<script>
/*${read('vendor/LICENSE')}*/
window.formaOffline=true
window.embeddedImages=${json(images)}
</script>
<script type="module">
const studio=location.hash==='#studio'
const page=studio?${json(studio)}:${json(wardrobe)}
document.title=page.title
const style=document.createElement('style')
style.textContent=page.css
document.head.append(style)
const template=document.createElement('template')
template.innerHTML=page.template
const view=template.content.firstElementChild
for(const a of view.attributes)document.body.setAttribute(a.name,a.value)
for(const image of view.querySelectorAll('[data-asset]'))image.src=window.embeddedImages[image.dataset.asset]
document.body.replaceChildren(...view.childNodes)
window.addEventListener('hashchange',()=>{
 if((location.hash==='#studio')!==studio)location.reload()
})
await import(page.entry)
</script>
</body>
</html>
`
fs.writeFileSync('Forma-V7.html',file)
console.log('Built Forma-V7.html with',Object.keys(imports).length,'modules and',Object.keys(images).length,'images')
