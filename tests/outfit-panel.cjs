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
