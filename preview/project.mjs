import {people,gear,instrumentShapes,places,isPerson,owner,zoneAt} from './model.mjs'
import {standard,footprint,contains,worldPoint} from './layout.mjs'

// Only accept the preview's own data format. Imported text never becomes an ID,
// URL or markup. The editor assigns a fresh ID to each object and mix.
const check=ok=>{if(!ok)throw Error('Invalid stage file')}
const text=(s,max=200)=>{check(typeof s==='string'&&s.length<=max);return s}
export function encode(band){
  return JSON.stringify({format:'backline-stage-v1',band},null,2)
}
export function decode(json){
  const {format,band}=JSON.parse(json)
  check(format==='backline-stage-v1'&&Array.isArray(band.items)&&band.items.length<=300)
  const stage=band.stage===undefined?structuredClone(standard):band.stage
  const plan=footprint(stage)
  const result={name:text(band.name,150),stage,items:[]}
  for(const key of ['event','date','doors','contact','load','check','set','lighting','extra'])if(band[key])result[key]=text(band[key])
  if(band.keepMix===true) result.keepMix=true
  const ids=new Map(), mixes=new Map()
  for(const i of band.items){
    check(!ids.has(text(i.id)))
    ids.set(i.id,crypto.randomUUID())
  }
  for(const i of band.items){
    const item={id:ids.get(i.id),kind:text(i.kind),name:text(i.name,60),zone:text(i.zone)}
    check(Object.hasOwn(places,item.zone)&&item.name.trim())
    if(i.section!==undefined){
      const deck=plan.decks.find(d=>d.id===i.section&&d.id)
      check(deck&&Array.isArray(i.point)&&contains(deck,...worldPoint(plan,[...i.point,i.section])))
      item.section=i.section
    }
    if(i.point){
      check(Array.isArray(i.point)&&i.point.length===2&&i.point.every(Number.isFinite)&&
        Math.abs(i.point[0])<=3.65&&Math.abs(i.point[1])<=2.21&&zoneAt(i.point)===i.zone)
      item.point=i.point
    }
    if(i.facing!=null){
      check([0,-45,45,-90,90,180].includes(i.facing))
      item.facing=i.facing
    }
    if(Object.hasOwn(people,item.kind)){
      if(i.guest===true)item.guest=true
      const id=text(i.mix)
      if(!mixes.has(id))mixes.set(id,['unknown','none','ears'].includes(id)?id:crypto.randomUUID())
      item.mix=mixes.get(id)
      item.monitorNote=text(i.monitorNote||'')
      check(Array.isArray(i.sounds)&&i.sounds.length<=128)
      if(i.noInput===true&&i.sounds.length===0)item.noInput=true
      item.sounds=i.sounds.map(s=>text(s,75))
      item.channels=item.sounds.map((_,j)=>{
        const info=i.channels?.[j]||{}
        return {patch:text(info.patch||'',10),link:text(info.link||'',95),phantom:['yes','no'].includes(info.phantom)?info.phantom:'unknown'}
      })
    }else{
      check(Object.hasOwn(gear,item.kind)&&Object.hasOwn(owner,text(i.owner)))
      if(item.kind==='custom'){
        check(Object.hasOwn(instrumentShapes,text(i.shape)))
        item.shape=i.shape
      }
      if(i.declined===true&&i.owner==='unknown')item.declined=true
      item.owner=i.owner
      item.candidate=item.id
      if(i.player)item.player=ids.get(i.player)
      for(const k of ['model','connection','supply','details','sockets','watts'])item[k]=text(i[k]??'')
      check(!item.sockets||/^\d+$/.test(item.sockets)&&Number.isSafeInteger(Number(item.sockets)))
      check(!item.watts||Number.isFinite(Number(item.watts))&&Number(item.watts)>=0)
      if(i.substitute){
        check(['required','equivalent','preferred','unknown'].includes(i.substitute))
        item.substitute=i.substitute
      }
    }
    result.items.push(item)
  }
  for(const i of result.items)if(i.player)check(result.items.some(p=>p.id===i.player&&isPerson(p)))
  return result
}

// Each one-act file carries a copy of the same programme heading.
export function heading(b){
  return {event:b.event||'',date:b.date||'',doors:b.doors||''}
}

// A programme export always contains both custom acts. One-band exports
// remain independent so an artist never has to receive the other rider.
export function encodeProgramme({A,B}){
  return JSON.stringify({format:'backline-programme-v1',acts:[A,B]},null,2)
}
export function decodeProgramme(json){
  const {format,acts}=JSON.parse(json)
  check(format==='backline-programme-v1'&&Array.isArray(acts)&&acts.length===2)
  const [A,B]=acts.map(b=>decode(encode(b)))
  check(JSON.stringify(A.stage)===JSON.stringify(B.stage))
  B.stage=A.stage
  // Older files sometimes stored event fields on just one act.
  for(const key of Object.keys(heading(A)))A[key]=B[key]=A[key]||B[key]||''
  return {A,B}
}
