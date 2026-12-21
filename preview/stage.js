import {initStudio,studioUpdate} from './studio.js'
import {zoneAt,place,moveToZone,removeItem} from './model.mjs'
import {detailFields,saveDetails,setupDetails,settings,monitors,power,inputs,rider} from './rider.js'
import {instrument} from './instruments.js'
import {footprint,dimensions,location,localPoint,worldPoint} from './layout.mjs'
import {editLayout,drawing,positionName,warnings} from './layoutUI.js'
import {point} from './model.mjs'
import {initial, places, zones, people, gear, instruments, instrumentShapes, owner, modes, isPerson, at, mixes, makeItem, changes, questions} from './model.mjs'

const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const show = initial()
const history = {mine:[], A:[], B:[]}
const band = () => show[view]
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const row = (left,right) => `<div class="row"><span>${esc(left)}</span><strong>${esc(right)}</strong></div>`
const count = (n,name) => n+' '+name+(n===1?'':'s')
const actions = {REVIEW:'Check who brings it',KEEP:'Leave on stage',MOVE:'Move',REMOVE:'Take off stage',ADD:'Bring on stage'}
let view = 'A', category = 'people'
let dragId = null, chosenPoint=null
function commit(update,message,focusZone) {
  const before = structuredClone(band())
  update(band())
  if(JSON.stringify(before)!==JSON.stringify(band())) {
    history[view].push(before)
    if(history[view].length>60) history[view].shift()
  }
  dialog.close()
  render(message)
  if(focusZone && !$('flat').hidden) {
    const target=document.querySelector(`[data-zone="${focusZone}"]`)
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest'})
  }
}
function openPanel(title,html){
  $('dialog-title').textContent=title
  dialog.classList.toggle('wide',title.includes('rider')||title.includes('Power')||title.includes('Sound')||title==='Stage size & layout')
  $('detail').innerHTML=html
  if(!dialog.open) dialog.showModal()
  else $('close').focus()
  dialog.scrollTop=0
}
function changeList(rows){
  return Object.entries(actions).map(([action,title])=>{
    const group=rows.filter(r=>r.action===action)
    if(!group.length) return ''
    return `<h3 class="${action}">${title} · ${group.length}</h3>` + group.map(r=>{
      const from=positionName(r.start?show.A:show.B,r.item)
      const to=r.match&&positionName(show.B,r.match)
      const route=action==='MOVE'?(from===to?'Reposition within '+from:from+' → '+to):from
      return row(r.item.name+' · '+route,r.item.owner==='venue'?'Confirm with venue':r.band)
    }).join('')
  }).join('') || '<p>There’s no equipment to switch yet.</p>'
}
function changeZone(zone){
  const rows=changes(show).filter(r=>r.start===zone || r.end===zone)
  if(!rows.length) return '<span class="cross">·</span>'
  const labels = {KEEP:'Keep',ADD:'Bring',MOVE:'Move',REMOVE:'Clear',REVIEW:'Check'}
  const lines=Object.keys(labels).map(key=>{
    if(key==='MOVE'){
      const within=rows.filter(r=>r.action===key && r.start===r.end).length
      const leaving=rows.filter(r=>r.action===key && r.start===zone && r.end!==zone).length
      const entering=rows.filter(r=>r.action===key && r.end===zone && r.start!==zone).length
      return (within?'<span>Shift '+within+'</span>':'')+(leaving?'<span>Move out '+leaving+'</span>':'')+(entering?'<span>Move in '+entering+'</span>':'')
    }
    const n=rows.filter(r=>r.action===key).length
    return n ? `<span class="${key}">${labels[key]} ${n}</span>` : ''
  }).join('')
  return `<button data-zone="${zone}" class="stack"><strong>${places[zone]}</strong>${lines}</button>`
}
function tile(zone){
  const items=at(band(),zone)
  if(!items.length) return `<button class="empty" data-zone="${zone}" aria-label="Add at ${places[zone]}">
    <span class="cross">+</span><span>${places[zone]}</span></button>`
  const first=items.find(isPerson) || items[0]
  const missing=band().items.some(i=>i.kind==='cymbals' && i.owner==='unknown')
  const caption=items.length>1 ? `<small>+${items.length-1} more</small>` :
    isPerson(first) ? '' : `<em>${owner[first.owner]}</em>`
  return `<button data-zone="${zone}" data-item="${first.id}" draggable="true"
    aria-label="${places[zone]} · ${esc(items.map(i=>i.name).join(', '))}. Edit this spot">
    ${instrument(first.shape||first.kind,missing)}<strong>${esc(first.name)}</strong>${caption}</button>`
}
function picker(){
  const options=category==='people'?people:category==='instruments'?instruments:
    Object.fromEntries(Object.entries(gear).filter(([kind])=>!Object.hasOwn(instruments,kind)||['keyboard','shells','cymbals'].includes(kind)))
  return `<div class="categories">
    <button data-category="people" aria-pressed="${category==='people'}">People</button>
    <button data-category="instruments" aria-pressed="${category==='instruments'}">Instruments</button>
    <button data-category="gear" aria-pressed="${category==='gear'}">Gear</button></div>
    <div class="choices">${Object.entries(options).map(([kind,name])=>
      `<button data-kind="${kind}" aria-label="Add ${name}">${instrument(kind,false)}${name}</button>`).join('')}</div>`
}
function notes(){
  if(view==='X') return `<h2>Switching bands</h2><p>What needs to come off stage, stay or move before After Midnight plays? The crew has a 15-minute target.</p>
    <button id="list">See the full checklist →</button><p>To change the plan, choose a band above and edit its stage.</p>`
  const items=band().items
  const drums=items.find(i=>i.id==='B-drums')
  const bass=items.find(i=>i.id==='B-bass')
  const cymbals=items.find(i=>i.id==='B-cymbals')
  let tips=''
  if(mixes(band()).length>4){
    const offer=drums && bass && mixes(band()).includes(bass.mix) && mixes(band()).includes(drums.mix) && drums.mix!==bass.mix
    tips=`<article><h3>What the band hears</h3><p>This band wants ${mixes(band()).length} different versions of the sound in their stage speakers. The venue offers four.</p>
      ${offer?'<button id="share">Let bass and drums hear the same mix</button>':'<button id="sound">Review sound choices</button>'}</article>`
  }
  if(cymbals?.owner==='unknown') tips+=`<article><h3>Who brings cymbals?</h3><p>The venue has stands. The drummer needs to bring cymbals.</p><button id="supply">After Midnight will bring them</button></article>`
  return `<h2>Add to stage</h2><p>Drag onto the stage or tap to add.</p>
    <div id="palette">${picker()}</div>${tips}
    <button class="more" id="list">Who's bringing what? <span>→</span></button>`
}
function render(message=''){
  const custom=view==='mine', comparison=view==='X'
  const sampleNav=document.querySelector('nav')
  sampleNav.hidden=custom
  for(const b of sampleNav.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.view===view)
  $('mode').textContent=custom?'Explore sample show':show.mine.items.length?'← My stage':'＋ Start empty'
  $('add').hidden=$('undo').hidden=comparison
  $('undo').disabled=!history[view]?.length
  const items=band()?.items || []
  const plan=footprint((band()||show.A).stage)
  $('layout').hidden=comparison
  $('layout').querySelector('span').textContent=dimensions(plan)
  const issues=warnings(plan,items)
  $('conflicts').hidden=!issues.length
  $('conflicts').textContent=issues.join(' ')
  $('flatPlan').innerHTML=!comparison&&plan.all.length>1?
    drawing(plan,items)+'<p>'+plan.all.map((p,i)=>String.fromCharCode(65+i)+' · '+esc(p.name)).join(' &nbsp; ')+'</p><p>Choose a zone below to edit its items or change their section.</p>':''
  const n=items.filter(isPerson).length
  $('title').textContent=comparison?'Between sets':custom && !items.length && band().name==='My band'?'Who’s playing tonight?':band().name
  $('stats').textContent=comparison?'15 minutes to switch bands':
    items.length ? (n===1?'1 person':n+' people')+' · '+count(items.length-n,'piece')+' of gear' : ''
  $('deck').innerHTML=zones.map(z=>`<div class="zone" data-spot="${z}">${comparison?changeZone(z):tile(z)}</div>`).join('')
  const instruction=comparison?'Choose a spot to see what changes.':items.length?
    'Tap an item to edit it, or drag it to another spot.':'You’re looking from the audience. Tap + to add someone or something.'
  document.querySelector('.hint').textContent=message || instruction
  const previous=$('palette')?.querySelector('.choices')
  const scroll=previous&&[previous.scrollLeft,previous.scrollTop]
  $('notes').innerHTML=notes()
  const choices=$('palette')?.querySelector('.choices')
  if(choices&&scroll)choices.scrollTo(...scroll)
  $('disclosure').textContent='Independent demo based on The Lexington’s published specifications. '+
    (custom?'Your plan stays in this browser.':'The sample bands are fictional.')+' Nothing is sent to the venue.'
  studioUpdate(message)
  $('status').textContent=[message,$('title').textContent,$('stats').textContent].join(' ')
}
function choose(zone,coords){
  chosenPoint=coords
  openPanel(zone?'Add at '+location(footprint(band().stage),coords||[],places[zone]):'Add to stage',
    `<p>${zone?'Pick what goes here.':'We’ll suggest a spot. You can move it afterwards.'}</p>
    <div id="chooser" data-target="${zone || ''}">${picker()}</div>`)
}
function add(kind,zone,custom='',coords=null,fields={}){
  const item=makeItem(band(),kind,zone || undefined,custom)
  Object.assign(item,fields)
  if(coords)place(item,coords)
  commit(b=>b.items.push(item),item.name+' added at '+positionName(band(),item)+'. Tap to edit.',item.zone)
}
function startInstrument(zone,coords){
  openPanel('Custom instrument',`<form id="custom">
    <label>Instrument name<input required maxlength="36" id="custom-name" placeholder="e.g. Sarangi"></label>
    <label>Show on stage as<select id="custom-shape">${Object.entries(instrumentShapes).map(([key,name])=>
      `<option value="${key}">${name}</option>`).join('')}</select></label>
    <div class="shapeExample"></div>
    <label>Make and model (optional)<input maxlength="150" id="custom-model" placeholder="Enter the make or model"></label>
    <label>Who brings it?<select id="custom-owner">${Object.entries(owner).map(([key,text])=>
      `<option value="${key}" ${key==='unknown'?'selected':''}>${text}</option>`).join('')}</select></label>
    <p>Select the instrument on stage to assign a player, connections and power.</p>
    <button class="primary">Add instrument</button></form>`)
  const showShape=()=>document.querySelector('.shapeExample').innerHTML=instrument($('custom-shape').value,false)
  $('custom-shape').onchange=showShape
  showShape()
  $('custom-name').focus()
  $('custom').onsubmit=event=>{
    event.preventDefault()
    const name=$('custom-name').value.trim()
    if(!name)return $('custom-name').focus()
    add('custom',zone,name,coords,{shape:$('custom-shape').value,model:$('custom-model').value.trim(),owner:$('custom-owner').value})
  }
}
function startCustom(kind,zone,coords){
  openPanel(kind==='person'?'Add a person':'Add gear',
    `<form id="custom"><label>What should appear on stage?<input required maxlength="36" id="custom-name" placeholder="${kind==='person'?'e.g. Violinist':'e.g. Laptop'}"></label>
      <button class="primary">Add to stage</button></form>`)
  $('custom-name').focus()
  $('custom').onsubmit=event=>{
    event.preventDefault()
    if($('custom-name').value.trim()) add(kind,zone,$('custom-name').value,coords)
  }
}
function onPick(event){
  const button=event.target.closest('button')
  if(!button) return
  const area=button.closest('#chooser, #palette')
  if(!area) return
  if(button.dataset.category){
    category=button.dataset.category
    area.innerHTML=picker()
    if(area.id==='chooser') $('palette').innerHTML=picker()
    area.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    return
  }
  const kind=button.dataset.kind
  if(kind) insert(kind,area.dataset.target,area.id==='chooser'?chosenPoint:null)
}
function insert(kind,zone,coords){
  if(kind==='custom') startInstrument(zone,coords)
  else if(kind==='person'||kind==='box') startCustom(kind,zone,coords)
  else add(kind,zone,'',coords)
}
function soundLabel(b,p){
  if(modes[p.mix]) return modes[p.mix]
  const others=b.items.filter(i=>i!==p && i.mix===p.mix).map(i=>i.name)
  return others.length?'Same sound as '+others.join(', '):'Own speaker mix'
}
function edit(item){
  const plan=footprint(band().stage)
  const person=isPerson(item)
  const options=person ? {...modes,own:'My own speaker mix'} : {...owner}
  if(person){
    for(const id of mixes(band())){
      const others=band().items.filter(i=>i!==item && i.mix===id).map(i=>i.name)
      if(others.length) options[id]='Share with '+others.join(', ')
    }
  }
  const selected=person ? (Object.hasOwn(options,item.mix)?item.mix:'own') : item.owner
  openPanel('Edit '+item.name,`<form id="editor">
    <label>Stage label<input maxlength="36" id="name" required value="${esc(item.name)}"></label>
    <fieldset><legend>Position as seen from the audience</legend>
      ${plan.decks.length>1?`<label>Stage section<select id="itemSection">${plan.decks.map(d=>`<option value="${d.id}" ${(item.section||'')===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select></label>`:''}
      <div class="positions">${zones.map(z=>`<label><input type="radio" name="position" value="${z}" ${item.zone===z?'checked':''}><span>${places[z]}</span></label>`).join('')}</div>
    </fieldset>
    <label>${person?'How will they hear themselves?':'Who will bring it?'}
      <select id="choice">${Object.entries(options).map(([value,text])=>`<option value="${value}" ${value===selected?'selected':''}>${esc(text)}</option>`).join('')}</select>
    </label>
    <label>Facing direction<select id="facing">${[[0,'Audience'],[-45,'Toward audience left'],[45,'Toward audience right'],[-90,'Left'],[90,'Right'],[180,'Back of stage']].map(([d,t])=>`<option value="${d}" ${(item.facing||0)===d?'selected':''}>${t}</option>`).join('')}</select></label>
    ${detailFields(item,band())}
    <p>Only this ${person?'person':'item'} will move or be removed.</p>
    <div class="actions"><button type="button" id="remove">Remove</button><button class="primary">Apply changes</button></div></form>`)
  setupDetails(item)
  $('remove').onclick=()=>commit(b=>removeItem(b,item),item.name+' removed. Use Undo to bring it back.',item.zone)
  $('editor').onsubmit=event=>{
    event.preventDefault()
    const zone=new FormData(event.target).get('position')
    const name=$('name').value.trim()
    if(!name) return $('name').focus()
    commit(()=>{
      item.name=name
      const section=$('itemSection')?.value
      if(section){
        if(item.section!==section||zone!==item.zone){
          const deck=plan.decks.find(d=>d.id===section)
          place(item,localPoint(deck,...worldPoint(plan,[...point({zone}),section])))
        }
      }else moveToZone(item,zone)
      saveDetails(item)
      const choice=$('choice').value
      if(person){
        if(choice!=='own') item.mix=choice
        else if(selected!=='own') item.mix=crypto.randomUUID()

      } else item.owner=choice
    },name+' · '+places[zone],zone)
  }
}
function inspect(zone){
  if(view==='X') return openPanel(places[zone],changeList(changes(show).filter(r=>r.start===zone || r.end===zone)))
  const items=at(band(),zone)
  if(!items.length) return choose(zone)
  openPanel(places[zone],`<p>Choose a person or item to rename, move or remove.</p>
    ${items.map(i=>`<button class="entry" data-edit="${i.id}">${instrument(i.shape||i.kind,false)}<span>${esc(i.name)}<em>${esc(positionName(band(),i))}</em></span><b>Edit →</b></button>`).join('')}
    <button class="primary" id="another">＋ Add here</button>`)
  $('another').onclick=()=>choose(zone)
}
function list(b){
  if(!b.items.length) return '<p>Pick a spot on stage to add your first person or piece of gear.</p>'
  return b.items.map(i=>`<button class="entry" data-edit="${i.id}">${instrument(i.shape||i.kind,false)}
    <span>${esc(i.name)}<em>${esc(positionName(b,i))} · ${esc(isPerson(i)?soundLabel(b,i):[i.model,owner[i.owner]].filter(Boolean).join(' · '))}</em></span><b>Edit →</b></button>`).join('')
}
function plan(){
  const custom=view==='mine'
  openPanel('Technical rider',`<p>The Lexington, London · Draft for review · Left and right as seen by the audience.</p>
    <p>${esc($('disclosure').textContent)} All placement is schematic. Production must confirm availability, fees, power, timing and sound.</p>
    <button id="print">Print or save as PDF</button>`+
    (custom?rider(show.mine,soundLabel):rider(show.A,soundLabel)+rider(show.B,soundLabel)+
      '<h3>Between sets · 15 minute target</h3>'+changeList(changes(show))))
  $('print').onclick=()=>window.print()
}
function report(type){
  const b=band()
  if(type==='gear')return openPanel('People and gear',list(b))
  const [title,body]=type==='inputs'?['Sound inputs',inputs(b)]:type==='power'?['Power requests',power(b)]:['Sound on stage',monitors(b,soundLabel)]
  openPanel(title,body+'<h3>Edit details</h3>'+list({...b,items:b.items.filter(i=>isPerson(i)===(type!=='power'))}))
}
$('settings').onclick=()=>settings(band(),view==='mine',openPanel,commit)
function resizeBand(b,stage){
  const plan=footprint(stage)
  for(const i of b.items){
    if(!i.section)continue
    const deck=plan.decks.find(d=>d.id===i.section)
    if(!deck)moveToZone(i,i.zone)
    else place(i,localPoint(deck,...worldPoint(plan,point(i))))
  }
  b.stage=stage
}
$('layout').onclick=()=>{
  const mine=view==='mine'
  editLayout(mine?[show.mine]:[show.A,show.B],openPanel,stage=>{
    const message='Stage updated · '+dimensions(footprint(stage))+' overall.'
    if(mine)return commit(b=>resizeBand(b,stage),message)
    if(JSON.stringify(stage)!==JSON.stringify(band().stage)){
      // Both acts occupy the same deck. Share just this undo entry, keeping
      // each act's other edits and item history independent.
      const entry={layout:band().stage,positions:new Map()}
      for(const key of ['A','B']){
        for(const i of show[key].items)if(i.section)entry.positions.set(i.id,point(i))
        resizeBand(show[key],stage)
        history[key].push(entry)
        if(history[key].length>60)history[key].shift()
      }
    }
    dialog.close()
    render(message)
  })
}
$('mode').onclick=()=>{view=view==='mine'?'A':'mine'; render()}
document.querySelector('nav').onclick=event=>{
  const button=event.target.closest('button')
  if(button){view=button.dataset.view; render()}
}
$('undo').onclick=()=>{
  if(history[view]?.length){
    const before=history[view].pop()
    if(before.layout){
      for(const key of ['A','B']){
        history[key]=history[key].filter(e=>e!==before)
        resizeBand(show[key],before.layout)
        for(const i of show[key].items)if(before.positions.has(i.id))place(i,before.positions.get(i.id))
      }
    }else{
      if(view!=='mine')resizeBand(before,band().stage)
      show[view]=before
    }
    render('Last change undone.')
  }
}
$('add').onclick=()=>startInstrument()
$('notes').onclick=event=>{
  const button=event.target.closest('button')
  if(!button) return
  if(button.id==='list'||button.id==='sound'){
    if(view==='X') return openPanel('Between sets',changeList(changes(show)))
    return openPanel('People and gear',list(band()))
  }
  if(button.id==='share') return commit(b=>{
    b.items.find(i=>i.id==='B-drums').mix=b.items.find(i=>i.id==='B-bass').mix
  },'Bass and drums now hear the same mix.')
  if(button.id==='supply') return commit(b=>{
    b.items.find(i=>i.id==='B-cymbals').owner='band'
  },'After Midnight will bring cymbals.')
  onPick(event)
}
$('detail').onclick=event=>{
  const button=event.target.closest('button')
  if(button?.dataset.edit) edit(band().items.find(i=>i.id===button.dataset.edit))
  else onPick(event)
}
$('deck').onclick=event=>{
  const zone=event.target.closest('button')?.dataset.zone
  if(zone) inspect(zone)
}
$('deck').ondragstart=event=>{
  const button=event.target.closest('[data-item]')
  if(!button) return
  dragId=button.dataset.item
  event.dataTransfer.setData('text/plain',dragId)
  event.dataTransfer.effectAllowed='move'
}
function clearDrop(){
  document.querySelectorAll('.drop').forEach(el=>el.classList.remove('drop'))
}
$('deck').ondragover=event=>{
  if(!dragId) return
  event.preventDefault()
  clearDrop()
  event.target.closest('.zone')?.classList.add('drop')
}
$('deck').ondrop=event=>{
  event.preventDefault()
  const item=band()?.items.find(i=>i.id===dragId)
  const zone=event.target.closest('.zone')?.dataset.spot
  dragId=null
  clearDrop()
  if(item && zone && zone!==item.zone) commit(()=>moveToZone(item,zone),item.name+' moved to '+places[zone].toLowerCase()+'.',zone)
}
$('deck').ondragend=()=>{dragId=null; clearDrop()}
$('brief').onclick=plan
$('close').onclick=()=>dialog.close()
initStudio({current:band,choose,commit,edit,report,drop:(kind,p)=>insert(kind,zoneAt(p),p)})
render()
