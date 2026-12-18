// Optional DOM regression check. Run npm install and npm run test:ui.
const {JSDOM}=require('jsdom')
const assert=require('node:assert/strict')
const {test}=require('node:test')

test('Editing a look keeps the sheet, focus, scroll, zoom and saved body profile',async()=>{
 const dom=new JSDOM('<section id="outfits"></section><dialog id="drawer"></dialog>',{url:'https://forma.invalid'})
 const {window}=dom
 global.window=window
 global.document=window.document
 global.localStorage=window.localStorage
 global.matchMedia=()=>({matches:false})
 const {outfitStudio}=await import('../dist/outfits.js')
 const $=s=>document.querySelector(s)
 const click=s=>{const el=$(s);assert.ok(el,s);el.click()}
 const calls=[]
 const rail={
  look:ids=>calls.push(ids.slice()),
  tailor:body=>{rail.body=body},
  selectWorn:fn=>{rail.select=fn}
 }
 const drawer=$('#drawer')
 drawer.close=()=>{drawer.open=false}
 const studio=outfitStudio({
  rail,icon:()=>'',read:()=>[],
  showPanel(type,title,content){drawer.innerHTML=content;drawer.open=true}
 })
 studio.render()
 const sheet=$('.fitting'),grid=$('.choices'),zoom=$('[data-action="zoom"]')
 zoom.setAttribute('aria-label','Zoom out')
 const first=$('.choices [data-wear="1"]')
 first.focus()
 grid.scrollTop=183
 first.click()
 assert.equal(document.activeElement,first)
 assert.equal(grid.scrollTop,183)
 assert.equal(calls.length,2)
 click('[data-slot="Bottom"]')
 click('[data-slot="Top"]')
 assert.equal(grid.scrollTop,183)
 click('[data-fit="adjust"]')
 const slider=$('[data-measure="0"]')
 slider.focus()
 for(const n of [170,164,162]){
  slider.value=n
  slider.dispatchEvent(new window.Event('input',{bubbles:true}))
  assert.equal(rail.body.values[0],n)
  assert.equal(document.activeElement,slider)
 }
 slider.dispatchEvent(new window.Event('change',{bubbles:true}))
 click('[data-pose="Stride"]')
 click('[data-finish="Graphite"]')
 click('[data-fit="done"]')
 click('[data-fit="save"]')
 assert.equal(calls.length,2,'Controls changing no garment should not rebuild any meshes')
 click('[data-fit="new"]')
 click('[data-fit="adjust"]')
 click('[data-preset="Tall"]')
 click('[data-fit="done"]')
 click('[data-fit="saved"]')
 click('[data-restore="0"]')
 assert.equal(rail.body.values[0],162)
 assert.equal(rail.body.pose,'Stride')
 assert.equal(rail.body.finish,'Graphite')
 rail.select(37)
 assert.equal($('[data-slot="Bottom"]').getAttribute('aria-pressed'),'true')
 assert.equal($('.fitting'),sheet)
 assert.equal($('.choices'),grid)
 assert.equal($('[data-action="zoom"]'),zoom)
 assert.equal(zoom.getAttribute('aria-label'),'Zoom out')
 dom.window.close()
})

test('Dragging, undo, redo, comparison, saved sizing and private look codes',async()=>{
 const dom=new JSDOM('<section id="outfits"></section><dialog id="drawer"></dialog>',{url:'https://forma.invalid'})
 const {window}=dom
 Object.assign(global,{window,document:window.document,localStorage:window.localStorage,
   matchMedia:()=>({matches:false}),innerWidth:1280,innerHeight:720})
 const {outfitStudio}=await import('../dist/outfits.js')
 const $=s=>document.querySelector(s),click=s=>$(s).click()
 const rail={
   look(ids){this.ids=ids.slice()},tailor(fit){this.body=JSON.parse(JSON.stringify(fit))},
   compare(ref){this.ref=ref}
 }
 const drawer=$('#drawer')
 drawer.close=()=>{drawer.open=false}
 const studio=outfitStudio({rail,icon:()=>'',read:()=>[],showPanel(type,title,content){drawer.innerHTML=content;drawer.open=true}})
 studio.render()
 const grid=$('.choices'),card=$('.choices [data-wear="11"]')
 $('.fitting').getBoundingClientRect=()=>({left:780,top:72})
 card.setPointerCapture=()=>{}
 const point=(name,x,y)=>{
  const e=new window.Event(name,{bubbles:true})
  Object.assign(e,{clientX:x,clientY:y,button:0,pointerId:23,isPrimary:true})
  card.dispatchEvent(e)
 }
 point('pointerdown',901,420);point('pointermove',525,330)
 assert.ok($('.flying-piece'))
 point('pointerup',393,310)
 assert.equal($('.flying-piece'),null)
 assert.ok(rail.ids.includes(11))
 click('[data-fit=undo]');assert.ok(rail.ids.includes(2))
 click('[data-fit=redo]');assert.ok(rail.ids.includes(11))
 click('[data-fit=adjust]');click('[data-form=Female]');click('[data-preset=Short]');click('[data-fit=done]')
 const size=$('.fit-size')
 size.value='XL';size.dispatchEvent(new window.Event('change',{bubbles:true}))
 assert.equal(rail.body.sizes[11],'XL')
 click('[data-fit=compare]');assert.equal(rail.ref.fit.form,'Female')
 click('[data-fit=complete]');assert.ok(rail.ids.length>4);assert.equal(rail.ref.ids.length,4)
 click('[data-fit=compare]');assert.equal(rail.ref,null)
 assert.equal($('[data-fit=mirror]'),null)
 click('[data-fit=adjust]')
 const original=rail.ids.slice()
 for(const preset of ['Short','Tall','Broad','Slim']){
   click('[data-preset='+preset+']')
   assert.equal(rail.body.sizes[11],'XL')
   assert.match($('.fit-readout').textContent,/Top XL/)
 }
 click('[data-fit=body]');assert.equal(rail.body.bodyOnly,true)
 const input=$('[data-measure="1"]')
 input.value=132
 for(const event of ['input','change'])input.dispatchEvent(new window.Event(event,{bubbles:true}))
 assert.equal(rail.body.values[1],132)
 assert.deepEqual(rail.ids,original)
 assert.equal(rail.body.sizes[11],'XL')
 assert.equal(JSON.parse(localStorage.getItem('forma.1.body')).bodyOnly,undefined)
 click('[data-fit=reset]')
 assert.equal(rail.body.sizes[11],'XL')
 click('[data-fit=done]')
 assert.equal(rail.body.bodyOnly,false)
 assert.equal(size.value,'XL')
 assert.deepEqual(rail.ids,original)
 click('[data-fit=save]');click('[data-fit=share]')
 const url=drawer.querySelector('input').value
 assert.ok(url.startsWith('https://forma.invalid/#look='))
 assert.ok(!url.includes('155')&&!url.includes('Female'))
 assert.equal(studio.importLook('#look=99-0'),false)
 assert.equal(studio.importLook(url),true)
 assert.equal(rail.body.sizes[11],'XL')
 assert.equal($('.choices'),grid)
 assert.equal($('[data-fit=save]').textContent,'Look saved')
 dom.window.close()
})
