import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,changes,decisions,makeItem,mixSummary,removeItem,supplyGroup,totals} from '../preview/model.mjs'
import {encodeProgramme,decodeProgramme} from '../preview/project.mjs'
import {templates} from '../preview/layout.mjs'
import {search} from '../preview/search.mjs'

test('rank current equipment above the catalogue and explain aliases, typos and code spacing',()=>{
  const {A,B}=initial()
  const find=q=>search(q,{A,B},'B')
  for(const q of ['bass combo','Rumbel 800','Rumble 800','Fender Rumble 800 Combo']){
    assert.equal(find(q)[0].id,'B-bass-amp',q)
    assert.ok(find(q)[0].why)
  }
  assert.match(find('Rumbel 800')[0].why,/Closest spelling/)
  for(const q of ['sm 58','SM-58','shure sm58'])assert.equal(find(q)[0].title,'Shure SM58')
  assert.equal(find('bass DI')[0].id,'B-bass')
  assert.equal(find('changeover')[0].action,'changeover')
  assert.equal(find('input list')[0].action,'inputs')
  assert.equal(find('stage exceeds')[0].action,'layout')
  assert.equal(find('design system').length,templates.length)
  assert.equal(find('runway')[0].action,'layout')
  assert.equal(find('impossible-gong-q873').length,0)
  assert.equal(search('changeover',{mine:A},'mine').length,0)
  B.items.find(i=>i.kind==='bass-amp').substitute='required'
  assert.match(find('bass combo')[0].status,/Exact model required/)
})
test('a venue request for a drummer-supplied item remains unresolved across views',()=>{
  for(const kind of ['snare','cymbals','pedal']){
    const {A,B}=initial()
    const item=B.items.find(i=>i.kind===kind)
    item.owner='venue'
    assert.equal(supplyGroup(B,item),'Decide')
    assert.equal(changes({A,B}).find(r=>r.item===item).action,'REVIEW')
    assert.ok(decisions(B).find(d=>d.item===item))
    item.owner='band'
    assert.equal(changes({A,B}).find(r=>r.item===item).action,'ADD')
    removeItem(B,item)
    assert.ok(decisions(B).some(d=>d.item?.kind===kind&&d.action==='missing'))
  }
})
test('a guest brings only a final interval conflict and connection follows the channel edit',()=>{
  const {B}=initial()
  B.items.find(i=>i.kind==='drums').mix='B-M3'
  const guest={...makeItem(B,'sax'),guest:true,mix:'guest',sounds:['Sax']}
  B.items.push(guest)
  assert.match(mixSummary(B),/4 main set, 5 last two songs/)
  assert.match(totals(B).sources.at(-1).source,/pending/)
  guest.channels=[{link:'Artist mic'}]
  assert.equal(totals(B).sources.at(-1).source,'Sax')
  assert.deepEqual(decisions(B).map(d=>d.action),['mix','supply'])
  removeItem(B,guest)
  assert.equal(mixSummary(B),'4')
  assert.equal(totals(B).sources.length,10)
})
test('two acts retain independent choices and refusals on one validated layout',()=>{
  const {A,B}=initial()
  B.keepMix=true
  B.items.find(i=>i.kind==='cymbals').declined=true
  const copy=decodeProgramme(encodeProgramme({A,B}))
  assert.equal(copy.A.stage,copy.B.stage)
  assert.deepEqual(decisions(copy.B).map(d=>d.role),['Engineer','Production'])
  assert.equal(decisions(copy.A).length,0)
  assert.notEqual(copy.A.items[0].id,copy.B.items[0].id)
  B.stage.depth=6
  assert.throws(()=>decodeProgramme(encodeProgramme({A,B})))
})
test('explicitly unamplified performers stay off the input sheet on reopen',()=>{
  const {A,B}=initial()
  const guest={...makeItem(B,'sax'),guest:true,noInput:true,mix:'none'}
  B.items.push(guest)
  const {B:copy}=decodeProgramme(encodeProgramme({A,B}))
  assert.equal(totals(copy).sources.length,10)
  assert.equal(decisions(copy).some(d=>d.item?.kind==='sax'),false)
})
