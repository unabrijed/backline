import test from 'node:test'
import assert from 'node:assert/strict'
import {initial, changes, at, mixes, makeItem, questions} from '../preview/model.mjs'
import scenes from '../preview/scenes.js'

test('Sample equipment and sound decisions follow the reference examples',()=>{
  for(const [index,scene] of scenes.entries()){
    const state=initial()
    if(index>=2) state.B.items.find(i=>i.id==='B-drums').mix='B-M3'
    if(index%2) state.B.items.find(i=>i.id==='B-cymbals').owner='band'
    assert.equal(mixes(state.B).length,scene.acts[1].windows[0].mixes.length)
    assert.deepEqual(changes(state).map(r=>r.action).sort(),scene.changes.map(r=>r.action).sort())
    assert.deepEqual(state.A,initial().A)
  }
})
test('New items are distinct, can share a spot and do not link across bands',()=>{
  const state=initial()
  for(const b of [state.mine,state.A,state.B]){
    for(let n=0;n<2;n++) b.items.push(makeItem(b,'mic','CC'))
    assert.deepEqual(at(b,'CC').map(i=>i.name),['Microphone','Microphone 2'])
    assert.notEqual(b.items.at(-1).id,b.items.at(-2).id)
    b.items.at(-1).owner='venue'
  }
  assert.equal(changes(state).filter(r=>r.action==='KEEP').length,2)
  assert.match(questions(state.mine).join(' '),/Microphone/)
  state.mine.items.push(makeItem(state.mine,'lead'))
  assert.equal(state.mine.items.at(-1).zone,'DC')
  assert.equal(mixes(state.mine).length,0)
  assert.throws(()=>makeItem(state.mine,'mic','outside'))
})
test('Moving or removing a shared item updates the comparison',()=>{
  const state=initial()
  const amp=state.A.items.find(i=>i.kind==='bass-amp')
  amp.zone='CC'
  assert.equal(changes(state).filter(r=>r.action==='MOVE').length,2)
  state.A.items=state.A.items.filter(i=>i!==amp)
  assert.equal(changes(state).find(r=>r.item.kind==='bass-amp').action,'ADD')
})

import {place, moveToZone, totals, removeItem, presets, point} from '../preview/model.mjs'
import {encode,decode} from '../preview/project.mjs'

test('Free placement updates the existing position and undo data independently',()=>{
  const show=initial()
  const amp=show.A.items.find(i=>i.kind==='bass-amp')
  const before=structuredClone(amp)
  place(amp,[2.86,-1.72])
  assert.equal(amp.zone,'UL')
  assert.equal(changes(show).find(r=>r.item===amp).action,'MOVE')
  moveToZone(amp,'UL')
  assert.deepEqual(point(amp),[2.86,-1.72])
  moveToZone(amp,'DR')
  assert.deepEqual(point(amp),[-2.45,1.58])
  assert.deepEqual(point(before),[2.45,-1.58])
})
test('The rider distinguishes channels, watts, socket requests and missing values',()=>{
  const b=initial().mine
  const player=makeItem(b,'keys')
  player.sounds=['Left','Right']
  player.channels=[{patch:'1'},{patch:'30'}]
  const keyboard={...makeItem(b,'keyboard'),...presets.keyboard,player:player.id}
  b.items.push(player,keyboard,{...makeItem(b,'guitar-amp'),...presets['guitar-amp']},makeItem(b,'box'))
  const t=totals(b)
  assert.equal(t.sockets,2)
  assert.equal(t.watts,11)
  assert.equal(t.unrated,1)
  assert.equal(t.missing.length,1)
  assert.deepEqual(t.sources.map(i=>i.patch),['1','30'])
  removeItem(b,player)
  assert.equal(totals(b).sources.length,0)
  assert.equal(keyboard.player,undefined)
})
test('Editable setup file keeps assignments and facts and rejects broken positions',()=>{
  const b=initial().B
  b.items[0].mix=b.items[1].mix
  const copy=decode(encode(b))
  assert.equal(mixes(copy).length,4)
  assert.notEqual(copy.items[0].id,b.items[0].id)
  assert.equal(copy.items.find(i=>i.kind==='shells').player,copy.items.find(i=>i.kind==='drums').id)
  assert.equal(totals(copy).sockets,3)
  b.items[0].point=[-3,3]
  assert.throws(()=>decode(encode(b)))
  assert.throws(()=>decode('{}'))
})

import {instrumentShapes,instruments} from '../preview/model.mjs'
import {buildObject} from '../preview/objects.js'
import {instrument} from '../preview/instruments.js'

test('Instrument palette has standalone models and flat plot artwork',()=>{
  const band=initial().mine
  for(const kind of Object.keys(instruments)){
    const item=makeItem(band,kind)
    assert.ok(buildObject(item).children.length>0)
    assert.doesNotMatch(instrument(kind,false),/undefined/)
    assert.equal(item.owner,'unknown')
    assert.equal(item.mix,undefined)
  }
  for(const shape of Object.keys(instrumentShapes)){
    const item={...makeItem(band,'custom','CC','Oud'),shape}
    assert.ok(buildObject(item).children.length>0)
    assert.doesNotMatch(instrument(shape,false),/undefined/)
  }
})

test('A named instrument stays independent when dragged and reloaded',()=>{
  const b=initial().A
  const player=b.items[1]
  const oldPosition=point(player)
  const custom={...makeItem(b,'custom','CC','Sarangi'),shape:'violin',
    player:player.id,model:'Handmade',owner:'band',sockets:'0'}
  b.items.push(custom)
  place(custom,[1.94,-.33])
  assert.deepEqual(point(player),oldPosition)
  assert.equal(custom.zone,'CL')
  const restored=decode(encode(b))
  const item=restored.items.at(-1)
  assert.equal(item.player,restored.items[1].id)
  assert.equal(item.name,'Sarangi')
  assert.equal(item.shape,'violin')
  assert.equal(item.model,'Handmade')
  assert.deepEqual(point(item),[1.94,-.33])
  custom.shape='unrecognized'
  assert.throws(()=>decode(encode(b)))
})

import {Box3,Raycaster,Vector3} from '../preview/vendor/three.module.min.js'
import {people} from '../preview/model.mjs'

test('Standalone instruments and performers reach the floor and remain pickable after batching',()=>{
  for(const kind of Object.keys({...people,...instruments})){
    const item=makeItem(initial().mine,kind)
    const g=buildObject(item)
    const bounds=new Box3().setFromObject(g)
    assert.ok(Math.abs(bounds.min.y)<.03,kind+' should rest on the stage')
    assert.ok(bounds.max.y>.5&&bounds.max.y<2.3,kind+' has unexpected height')
    const direction=new Vector3(0,0,-1)
    const ray=new Raycaster()
    let hits=0
    for(let x=bounds.min.x;x<bounds.max.x&&!hits;x+=.05){
      for(let y=.1;y<bounds.max.y&&!hits;y+=.05){
        ray.set(new Vector3(x,y,3),direction)
        hits=ray.intersectObject(g,true).length
      }
    }
    assert.ok(hits,kind+' should be selectable from the front')
  }
  const keyboard=buildObject({kind:'keyboard',separateStand:true})
  assert.ok(new Box3().setFromObject(keyboard).min.y>.8,'Avoid drawing two stands')
})
