import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import * as T from '../dist/vendor/three.module.min.js'

// Exercise real projection, geometry, ray picking, animation timing and input.
// Only GPU output, texture I/O and canvas drawing are stubbed in this test.
let tick,scene,camera
globalThis.requestAnimationFrame=fn=>{tick=fn;return 1}
globalThis.window={matchMedia:()=>({matches:false}),addEventListener(){}}
globalThis.document={createElement:()=>({
  getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})
})}
globalThis.testRenderer={
  setSize(){},setPixelRatio(){},
  render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}
}
const source=fs.readFileSync('dist/rail.js','utf8')
  .replace(/new T.WebGLRenderer\(.*\)/,'testRenderer')
  .replace('new T.TextureLoader()','{load:src=>({src})}')
  .replaceAll("from './","from '"+new URL('../dist/',import.meta.url).href)
const {createRail}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))

const {items}=await import('../dist/collection.js')
for (const [width,height] of [[1440,900],[1280,720],[1024,768],[390,844],[375,667],[812,375]]) {
  test('Motion and hit targets at '+width+' × '+height,()=>{
    let sel=0,opened=-1,time=0,zoom=1
    const listeners={}
    const canvas={
      clientWidth:width,clientHeight:height,style:{},
      addEventListener(name,fn){listeners[name]=fn},
      classList:{add(){},remove(){}},setPointerCapture(){},
      getBoundingClientRect:()=>({left:0,top:0})
    }
    const rail=createRail(canvas,i=>sel=i,i=>opened=i,
      direction=>rail.switchRoom((items[sel].room+5+direction)%5),null,z=>zoom=z)
    function settle(limit=250){
      let n=0
      while(tick&&++n<limit){
        const draw=tick
        tick=null
        draw(time+=16.7)
      }
      assert.ok(n<limit,'Animation should settle')
    }
    function pointer(name,x,y,pointerId=1){
      const type='pointer'+name
      listeners[type]({type,button:0,pointerId,clientX:x*width,clientY:y*height})
    }
    function drag(x,y,xx,yy){
      pointer('down',x,y)
      pointer('move',xx,yy)
      pointer('up',xx,yy)
      settle()
    }
    rail.intro(true);settle()
    rail.intro(true);rail.intro(false);settle()
    drag(.5,.6,.5,.2)
    assert.equal(sel,12)
    rail.switchRoom(2,24)
    settle()
    assert.equal(sel,24)
    rail.switchRoom(0,0)
    settle()
    drag(.6,.4,.2,.4)
    assert.notEqual(sel,0)
    for(let i=0;i<52;i++){
      rail.step(i)
      settle()
      assert.equal(i,sel)
      opened=-1
      pointer('down',.5,.43)
      pointer('up',.5,.43)
      settle()
      assert.equal(opened,i,'Pick piece '+i)
      rail.inspect(true,i)
      settle()
      const box=new T.Box3()
      scene.traverseVisible(m=>{
        if(!m.isMesh||m.userData.index!==i)return
        const pos=m.geometry.attributes.position
        for(let j=0;j<pos.count;j+=10) {
          const pt=new T.Vector3().fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).project(camera)
          box.expandByPoint(pt)
        }
      })
      assert.ok(!box.isEmpty() && box.min.y>-1 && box.max.y<1 && box.min.x>-1 && box.max.x<1,'Display bounds for '+i)
      if([0,12,25,40].includes(i)){
        const target=new T.Box3()
        const bounds=()=>{
          target.makeEmpty()
          scene.traverseVisible(m=>{if(m.isMesh&&m.userData.index===i){
            m.geometry.computeBoundingBox()
            target.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
          }})
          return target.clone()
        }
        const closed=bounds()
        rail.feature(true);settle()
        assert.ok(!bounds().equals(closed),'Interaction changes the mesh for '+i)
        rail.feature(false);settle()
        rail.pack(i);settle()
        rail.pack(i,true);settle()
      }
      if(i===0){
        pointer('down',.22,.3);pointer('down',.36,.3,2)
        pointer('move',.68,.3,2)
        pointer('up',.68,.3,2);pointer('up',.22,.3)
        settle()
        assert.equal(zoom,2.65,'Pinch zoom clamps at 2.65')
        rail.zoom(1);settle()
      }
      rail.motion(true)
      settle()
      rail.spin(Math.PI)
      settle()
      rail.zoom(1.38)
      settle()
      rail.inspect(false)
      settle()
    }
    rail.look([0,36,24,25,26,40,46]);settle()
    const worn=new Set()
    scene.traverseVisible(m=>{if(m.userData.index!=null)worn.add(m.userData.index)})
    assert.deepEqual(worn,new Set([0,36,24,25,26,40,46]))
    function figureBounds(bodyOnly=false){
      const box=new T.Box3()
      scene.traverseVisible(m=>{
        if(!m.isMesh)return
        const positions=m.geometry.attributes.position
        assert.ok(positions.array.every(Number.isFinite),'Mannequin and garment coordinates must be finite')
        if(bodyOnly?positions.usage!==T.DynamicDrawUsage:m.userData.index==null)return
        m.geometry.computeBoundingBox()
        box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
      })
      return box
    }
    rail.tailor({values:[155,87,97,96,97]});settle()
    const small=figureBounds()
    rail.tailor({values:[191,127,115,112,108],pose:'Stride'});settle()
    const large=figureBounds()
    assert.ok(large.max.y>small.max.y+.5)
    assert.ok(Math.abs(large.min.y-small.min.y)<.06,'Soles stay grounded across heights')
    // Changing build should widen the sculpted body, independently of the outfit.
    rail.tailor({values:[175,87,97,96,97],bodyOnly:true});settle()
    const slimBody=figureBounds(true)
    rail.tailor({values:[175,127,115,112,108],bodyOnly:true});settle()
    const broadBody=figureBounds(true)
    assert.ok(broadBody.max.x>slimBody.max.x+.15)
    assert.ok(Math.abs(broadBody.max.y-slimBody.max.y)<.01)
    rail.tailor({values:[191,127,115,112,108],pose:'Stride'})
    rail.look([14,37,41,48]);settle()
    let dress
    scene.traverseVisible(m=>{
      assert.notEqual(m.userData.index,37,'Dress hides bottoms')
      if(m.userData.index===14)dress=m
    })
    rail.breeze()
    for(let j=0;j<20;j++){const draw=tick;tick=null;draw(time+=16.7)}
    const flow=dress.material.uniforms.chain.value
    assert.equal(flow[0].length(),0,'Neckline stays attached')
    assert.ok(flow[7].length()>.012,'Hem moves in the breeze')
    settle()
    assert.equal(flow[7].length(),0)
    rail.walk();settle(355)
    rail.front();settle()
    if(width===1440){
      // A deliberate hold pulls a patch. Releasing it must relax the
      // highlight and leave the rest of the look and camera in place.
      const clock=globalThis.performance
      const centerX=(width-535)*.5/width
      let at=1000
      try{
        globalThis.performance={now:()=>at}
        pointer('down',centerX,.38)
        at+=320
        pointer('move',centerX+.06,.415)
        settle()
        assert.ok(dress.material.uniforms.pull.value.length()>.05)
        pointer('up',centerX+.06,.415)
        settle()
        assert.equal(dress.material.uniforms.pull.value.length(),0)
      }finally{globalThis.performance=clock}
    }
    drag(.33,.42,.65,.4)
    rail.look(null);settle()
  })
}
