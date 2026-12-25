import scenes from './scenes.js'
import {standard} from './layout.mjs'

export const places = {
  UR:'Back left', UC:'Back centre', UL:'Back right',
  CR:'Middle left', CC:'Centre', CL:'Middle right',
  DR:'Front left', DC:'Front centre', DL:'Front right'
}
export const zones = Object.keys(places)
export const people = {
  lead:'Singer', guitar:'Guitarist', bass:'Bassist', drums:'Drummer',
  keys:'Keyboardist', sax:'Sax player', vocals:'Backing singer', person:'Other person'
}
export const instrumentShapes = {
  case:'Instrument case',electric:'Electric guitar',acoustic:'Acoustic guitar',
  bassGuitar:'Bass guitar',violin:'Violin',horn:'Saxophone',keyboard:'Keyboard',
  congas:'Congas',shells:'Drum kit',cymbals:'Cymbals'
}
export const instruments = {custom:'Custom instrument',...Object.fromEntries(
  Object.entries(instrumentShapes).filter(([k])=>k!=='case')
)}
export const gear = {
  ...instruments,
  mic:'Microphone', 'guitar-amp':'Guitar amp','bass-amp':'Bass amp', keyboard:'Keyboard',
  monitor:'Floor monitor', pedalboard:'Pedalboard', playback:'Laptop', di:'DI box',
  rack:'In-ear rack', mixer:'Mixer', shells:'Drum kit', cymbals:'Cymbals','backing-stand':'Mic stand', box:'Other gear',
  snare:'Snare drum', pedal:'Kick pedal', 'keyboard-stand':'Keyboard stand'
}
const preferred = {lead:'DC',guitar:'DR',bass:'DL',drums:'UC',keys:'CL',sax:'CR',
  'guitar-amp':'UR','bass-amp':'UL',shells:'UC',keyboard:'CL',mic:'DC'}
export const owner = {venue:'Ask the venue', band:'Band brings it', unknown:'Decide later'}
export const modes = {unknown:'Decide later', none:'No speaker needed', ears:'In-ear headphones'}
const plain = {'bass DI':'Bass cable to the sound desk','overhead L':'Left overhead mic',
  'overhead R':'Right overhead mic','keys L':'Keyboard left','keys R':'Keyboard right',
  'kick':'Bass drum','snare':'Snare drum'}
function fromSample(band) {
  const players = band.performers.map(p=>({
    id:p.id, kind:p.id.slice(2), name:people[p.id.slice(2)], zone:p.zone, mix:p.mix,
    sounds:band.sources.filter(s=>s.performer===p.id).map(s=>plain[s.source] || s.source)
  }))
  const kit = band.equipment.map(e=>({
    id:e.id, kind:e.id.slice(2), name:gear[e.id.slice(2)], zone:e.zone,
    owner:e.owner===band.id?'band':e.owner, candidate:e.candidate
  }))
  for(const e of kit) {
    const source=band.equipment.find(i=>i.id===e.id)
    e.player=source.performer
    e.model={'house-AQ1':'Sonor AQ1','house-Rumble':'Fender Rumble 800 Combo','house-Deluxe':'Fender Tone Master Deluxe Reverb'}[e.candidate] || ''
    if(e.kind==='shells') e.details='20×16″ bass drum, 10×7″ and 12×8″ rack toms, 14×13″ floor tom. Confirm availability.'
    if(e.kind==='bass-amp'||e.kind==='guitar-amp'||e.kind==='keyboard'){
      e.sockets='1'
      e.details='One socket proposed. Confirm the unit and its power label.'
    }
    if(e.kind==='keyboard') e.connection='Stereo outputs to sound desk. Confirm cables and DI boxes.'
    if(['shells','snare','pedal','cymbals','backing-stand','keyboard-stand'].includes(e.kind)) e.sockets='0'
  }
  return {name:band.name,stage:structuredClone(standard),items:[...players,...kit]}
}
export function initial() {
  const [a,b] = scenes[0].acts.map(fromSample)
  return {A:a, B:b, mine:{name:'My band',items:[],stage:structuredClone(standard)}}
}
export const isPerson = item => Object.hasOwn(people,item.kind)
export const at = (band,zone) => band.items.filter(i=>i.zone===zone)
export const mixes = band => [...new Set(band.items.map(p=>p.mix).filter(m=>m && !Object.hasOwn(modes,m)))]
export function suggest(band,kind) {
  return [preferred[kind], ...zones].find(z=>z && !at(band,z).length) || preferred[kind] || 'CC'
}
export function makeItem(band,kind,zone=suggest(band,kind),custom='') {
  if (!zones.includes(zone) || !(Object.hasOwn(people,kind) || Object.hasOwn(gear,kind))) throw Error('Choose a valid item and position')
  const base = custom.trim() || people[kind] || gear[kind]
  let name = base
  for(let n=2; band.items.some(i=>i.name===name); n++) name=base+' '+n
  const id = crypto.randomUUID()
  return {id,kind,name,zone,...(kind==='custom'?{shape:'case'}:{}),...(Object.hasOwn(people,kind)
    ? {mix:'unknown',sounds:[]} : {owner:'unknown',candidate:id})}
}
export const parts=['snare','cymbals','pedal']
export const hasHouseKit=b=>b.items.some(i=>i.kind==='shells'&&i.owner==='venue')
export const unresolved=(b,i)=>i.owner==='unknown'||(parts.includes(i.kind)&&i.owner==='venue'&&hasHouseKit(b))
export const supplyGroup=(b,i)=>unresolved(b,i)?'Decide':i.owner==='band'?'Bring':'Ask venue'
export const mixCount=(b,final=false)=>mixes({items:b.items.filter(i=>final||!i.guest)}).length
export function mixSummary(b){
  const base=mixCount(b), end=mixCount(b,true)
  return base===end?String(base):base+' main set, '+end+' last two songs'
}
// A house item can stay only when both bands requested the same candidate.
export function changes({A,B}) {
  const rows = []
  const incoming = new Set(B.items.filter(i=>!isPerson(i)))
  for(const item of A.items.filter(i=>!isPerson(i))){
    const match = [...incoming].find(b=>item.owner==='venue' && b.owner==='venue' &&
      item.candidate.startsWith('house-') && (item.model || '')===(b.model || '') && item.candidate===b.candidate)
    const action = match ? (match.section===item.section&&match.zone===item.zone && point(match).slice(0,2).every((v,i)=>Math.abs(v-point(item)[i])<.02) ? 'KEEP':'MOVE') :
      unresolved(A,item) ? 'REVIEW':'REMOVE'
    if(match) incoming.delete(match)
    rows.push({action,item,match,band:A.name,start:item.zone,end:match?.zone})
  }
  for(const item of incoming) rows.push({action:unresolved(B,item)?'REVIEW':'ADD',item,band:B.name,end:item.zone})
  return rows
}
export function decisions(b){
  const result=[]
  const add=(role,title,why,action,item)=>result.push({role,title,why,action,item})
  const end=mixCount(b,true)
  if(end>4) add(b.keepMix?'Engineer':'Artist',end+' mixes, 4 listed'+(mixCount(b)<=4?' for the last two songs':''),
    b.keepMix?'Keep independent mixes. Engineer to review the limit.':'Share only with consent or keep the request for review.','mix')
  if(hasHouseKit(b))for(const kind of parts)if(!b.items.some(i=>i.kind===kind)){
    add('Drummer','Missing '+gear[kind].toLowerCase(),'The drummer supplies this with the house kit.','missing', {kind})
  }
  for(const i of b.items){
    if(unresolved(b,i)){
      const part=hasHouseKit(b)&&parts.includes(i.kind)
      add(i.declined?'Production':part?'Drummer':'Artist',i.name+' supply',
        i.declined?'Artist cannot bring it. Check rental or another source. Nothing ordered.':
        part?(i.kind==='cymbals'?'The house kit lists stands only. ':'')+'The drummer must supply this part.':'Who will bring '+i.name+'?', 'supply',i)
    }
    if(i.guest&&!i.noInput&&(!i.sounds?.length||i.sounds.some((_,j)=>!i.channels?.[j]?.link))) add('Audio','Guest connection','Confirm mic or cable for the last two songs.','edit',i)
    if(isPerson(i)&&!i.guest&&!i.noInput&&!i.sounds.length)add('Audio',i.name+' inputs','Confirm sources or specify that no input is needed.','edit',i)
    if(i.mix==='unknown')add('Artist',i.name+' monitoring','Choose a mix, in-ears or no speaker.','edit',i)
  }
  return result
}
export const questions=b=>decisions(b).map(d=>d.role+' / '+d.title+'. '+d.why)

// Positions are illustrative drawing coordinates. Do not use them to calculate clearances.
const offset = {
  drums:[0,-.24],shells:[0,.31],cymbals:[0,.21],snare:[-.4,.12],pedal:[0,.07],
  'backing-stand':[-.48,.29],keyboard:[0,.25],'keyboard-stand':[0,.25],keys:[0,-.2]
}
export function point(item) {
  if(item.point) return item.section?[...item.point,item.section]:item.point
  const idx=zones.indexOf(item.zone)
  const [x,z]=offset[item.kind]||[0,0]
  return [(idx%3-1)*2.45+x,(Math.floor(idx/3)-1)*1.58+z]
}
export function zoneAt([x,z]){
  return zones[(z<-.8?0:z>.8?6:3)+(x< -1.25?0:x>1.25?2:1)]
}
export function place(item,coords){
  if(coords[2])item.section=coords[2]
  else delete item.section
  item.point=coords.slice(0,2).map((v,i)=>Math.round(Math.max(i?-2.21:-3.65,Math.min(i?2.21:3.65,v))*100)/100)
  item.zone=zoneAt(item.point)
}
export function moveToZone(item,zone){
  if(!zones.includes(zone)) throw Error('Unknown zone')
  if(zone!==item.zone||item.section){delete item.section;delete item.point;item.zone=zone}
}
export function sourceLabel(i,index){
  const name=i.sounds[index]
  if(!i.guest)return name
  const base=name==='Sax (pending)'?'Sax':name
  return base+(i.channels?.[index]?.link?'':' (pending)')
}
export function totals(b){
  const kit=b.items.filter(i=>!isPerson(i))
  const requested=kit.filter(i=>Number(i.sockets)>0)
  const missing=kit.filter(i=>i.sockets==null||i.sockets==='')
  return {
    requested,missing,
    sockets:requested.reduce((n,i)=>n+Number(i.sockets),0),
    watts:requested.reduce((n,i)=>n+Number(i.watts||0),0),
    unrated:requested.filter(i=>!i.watts).length,
    sources:b.items.filter(isPerson).flatMap(i=>i.sounds.map((source,index)=>({
      player:i.name+(i.guest?' (last two songs)':''),source:sourceLabel(i,index),zone:i.zone,...i.channels?.[index]
    })))
  }
}
export function removeItem(b,item){
  b.items=b.items.filter(i=>i.id!==item.id)
  for(const i of b.items) if(i.player===item.id) delete i.player
}
export const presets={
  keyboard:{model:'Yamaha CK61',connection:'Left and right 6.3 mm unbalanced outputs',sockets:'1',watts:'11',
    supply:'PA-150B adapter, 12 V DC / 1.5 A output',details:'11 W with the PA-150B adapter. Check the local mains label.',
    url:'https://data.yamaha.com/files/download/other_assets/2/1547682/CK88_owners_manual_En_E0.pdf#page=75'},
  mic:{model:'Shure SM58',connection:'3-pin XLR, dynamic vocal microphone',sockets:'0',supply:'No phantom power required',watts:'',details:'Cardioid pickup pattern.',
    url:'https://www.shure.com/en-US/docs/guide/SM58'},
  'guitar-amp':{model:'Fender Tone Master Deluxe Reverb',connection:'Guitar jack in, balanced XLR line out available',sockets:'1',watts:'',
    supply:'Check the unit label for local voltage and input watts',details:'Confirm whether to mic the speaker or use the line out.',
    url:'https://intl.fender.com/products/tone-master-deluxe-reverb'}
}
