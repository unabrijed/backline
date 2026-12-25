import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,place,makeItem,point,changes} from '../preview/model.mjs'
import {encode,decode} from '../preview/project.mjs'
import {standard,sizes,section,templates,template,designName,footprint,contains,localPoint,worldPoint} from '../preview/layout.mjs'
import {positionName,warnings,designIcon,drawing} from '../preview/layoutUI.js'
import {rider} from '../preview/rider.js'

test('Every preset fits each default size and keeps placements on its own surface',()=>{
  for(const [width,depth] of Object.values(sizes))for(const name of templates){
    const stage=template(name,{...standard,width,depth})
    const plan=footprint(stage)
    for(const d of plan.decks){
      for(const sign of [-1,0,1]){
        const coords=localPoint(d,d.x+sign*d.width,d.z+d.depth)
        const pos=worldPoint(plan,coords)
        assert(contains(d,...pos),name)
        assert.equal(coords[2]||'',d.id)
      }
    }
  }
})
test('A T stage keeps its end platform connected and references the correct deck in the rider',()=>{
  const b=initial().mine
  b.stage=template('Runway + B')
  const plan=footprint(b.stage)
  assert.equal(plan.depth,11.8)
  const [main,runway,end]=plan.decks
  assert.ok(Math.abs(runway.z-runway.depth/2-main.depth/2)<1e-8)
  assert(!contains(end,3,end.z))
  const mic=makeItem(b,'mic')
  b.items.push(mic)
  place(mic,localPoint(end,end.x,end.z))
  const copy=decode(encode(b))
  assert.deepEqual(copy.stage,b.stage)
  assert.match(positionName(copy,copy.items[0]),/B-stage · Centre/)
  assert.match(rider(copy,()=>''),/Front of Runway/)
  assert.deepEqual(worldPoint(footprint(copy.stage),point(copy.items[0])),[0,end.z,0])
  b.stage.parts.pop()
  assert.throws(()=>decode(encode(b)))
})
test('Offsets, keep-clear conflicts and riser elevation are measured on the main deck',()=>{
  const b=initial().mine
  const riser=section('riser',2,1.5,'Keys',-2)
  const clear=section('clear',1,1,'Ramp',2)
  b.stage={...standard,parts:[riser,clear]}
  const plan=footprint(b.stage)
  assert.equal(worldPoint(plan,[-2,0])[2],.4)
  const amp=makeItem(b,'bass-amp')
  place(amp,[2,0])
  assert.match(warnings(plan,[amp])[0],/Ramp/)
  assert.equal(warnings(plan,[makeItem(b,'lead')]).length,0)
  clear.offset=-2
  assert.throws(()=>footprint(b.stage),/overlaps/)
  clear.offset=8
  assert.throws(()=>footprint(b.stage),/fit inside/)
})
test('Old files open on the default stage. Malformed layouts do not load',()=>{
  const b=initial().A
  delete b.stage
  assert.deepEqual(decode(encode(b)).stage,standard)
  for(const width of [0,Infinity,41,'12'])assert.throws(()=>decode(encode({...b,stage:{...standard,width}})))
  const stage=template('Runway + B')
  stage.parts[0].curve=true
  assert.throws(()=>decode(encode({...b,stage})))
  stage.parts[0].curve=false
  stage.parts[0].offset=28
  assert.throws(()=>footprint(stage))
})
test('Changeover differentiates matching local positions on different platforms',()=>{
  const show=initial()
  show.A.stage=show.B.stage=template('Split front')
  const [a,b]=[show.A,show.B].map(act=>act.items.find(i=>i.kind==='bass-amp'))
  const [left,right]=show.A.stage.parts
  place(a,[0,0,left.id]);place(b,[0,0,right.id])
  assert.equal(changes(show).find(r=>r.item===a).action,'MOVE')
  place(b,[0,0,left.id])
  assert.equal(changes(show).find(r=>r.item===a).action,'KEEP')
})

test('The layout gallery, stage plan and restored file agree for all 12 shapes',()=>{
  assert.equal(templates.length,12)
  for(const [width,depth] of [...Object.values(sizes),[3,2],[40,30],[7.55,3.25]]){
    const icons=new Set()
    for(const name of templates){
      const stage=template(name,{...standard,width,depth})
      const copy=decode(encode({...initial().mine,stage}))
      assert.equal(designName(copy.stage),name)
      const icon=designIcon(name,stage)
      const polygons=svg=>[...svg.matchAll(/<polygon points="([^"]+)"/g)].map(m=>m[1])
      assert.deepEqual(polygons(icon),polygons(drawing(footprint(stage))))
      icons.add(icon)
    }
    assert.equal(icons.size,templates.length)
  }
  const custom=template('Cross')
  custom.parts[0].depth+=1
  assert.equal(designName(custom),'')
})
