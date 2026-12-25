import {setupDesk,drawDesk,gearRows} from './desk.js'
import {heading} from './project.mjs'
import {search} from './search.mjs'
import {decisions,supplyGroup,unresolved,hasHouseKit,sourceLabel} from './model.mjs'
import {initStudio,studioUpdate} from './studio.js'
import {zoneAt,place,moveToZone,removeItem} from './model.mjs'
import {detailFields,saveDetails,setupDetails,settings,monitors,power,inputs,rider} from './rider.js'
import {instrument} from './instruments.js'
import {footprint,dimensions,location,localPoint,worldPoint} from './layout.mjs'
import {designIcon,editLayout,drawing,positionName,warnings} from './layoutUI.js'
import {point} from './model.mjs'
import {initial, places, zones, people, gear, instruments, instrumentShapes, owner, modes, isPerson, at, mixes, makeItem, changes} from './model.mjs'

const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const sharedEdits=new WeakMap()
const sample = initial()
const customShow = {mine:initial().mine}
let show=sample
const revisions=new Map([[sample,0],[customShow,0]])
const revision=()=>revisions.get(show)
const advance=()=>revisions.set(show,revision()+1)
const acts=()=>show.A?{A:show.A,B:show.B}:{mine:show.mine}
const named=key=>show[key].name
const isCustom=()=>show===customShow
const histories=new Map([sample,customShow].map(s=>[s,{mine:[],A:[],B:[]}]))
let history=histories.get(show)
const band = () => show[view]
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const row = (left,right) => `<div class="row"><span>${esc(left)}</span><strong>${esc(right)}</strong></div>`
const count = (n,name) => n+' '+name+(n===1?'':'s')
const actions = {REVIEW:'Check who brings it',REMOVE:'Take off stage',KEEP:'Leave if confirmed',MOVE:'Move',ADD:'Bring on stage'}
let view = 'A', category = 'people'
let page='home',lastAct='A',studioReady=false
const filters={query:'',filter:'All',chosen:''}
const context=()=>({acts:acts(),key:view==='X'?lastAct:view,custom:isCustom(),tasks:queue(),page,...filters})
function go(next,key){
  if(view!=='X')lastAct=view
  view=next==='swap'?'X':key||lastAct
  page=next
  render()
  window.scrollTo(0,0)
}
let dragId = null, chosenPoint=null
function commit(update,message,focusZone) {
  const before = structuredClone(band())
  update(band())
  if(mixes(band()).length<=4)delete band().keepMix
  if(JSON.stringify(before)!==JSON.stringify(band())) {
    const changed=Object.keys(heading(before)).filter(k=>heading(before)[k]!==heading(band())[k])
    if(changed.length){
      sharedEdits.set(before,changed)
      if(show.A)Object.assign(view==='A'?show.B:show.A,heading(band()))
    }
    advance()
    history[view].push(before)
    if(history[view].length>60) history[view].shift()
  }
  dialog.close()
  render(message)
  if(page==='stage' && focusZone && !$('flat').hidden) {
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
  $("detail").scrollTop=0
}
function changeList(rows){
  return Object.entries(actions).map(([action,title])=>{
    const group=rows.filter(r=>r.action===action)
    if(!group.length) return ''
    return `<h3 class="${action}">${title} · ${group.length}</h3>` + group.map(r=>{
      const from=positionName(r.start?show.A:show.B,r.item)
      const to=r.match&&positionName(show.B,r.match)
      const route=action==='MOVE'?(from===to?'Reposition within '+from:from+' → '+to):from
      return row(r.item.name+' · '+route,r.action==='REVIEW'?r.band+' / Supply unresolved':r.item.owner==='venue'?'Confirm with venue':r.band)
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
  const missing=band().items.some(i=>i.kind==='cymbals' && unresolved(band(),i))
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
function queue(keys=Object.keys(acts())){
  const rows=keys.flatMap(key=>decisions(show[key]).map(d=>({...d,key})))
  for(const key of keys){
    const b=show[key]
    const plan=footprint(b.stage)
    for(const item of b.items){
      const problem=warnings(plan,[item])[0]
      if(problem)rows.push({key,role:'Stage crew',title:problem,why:'Move the item outside the reserved area.',action:'edit',item})
    }
  }
  const stage=footprint(show[keys[0]].stage)
  if(stage.width>7.7||stage.depth>3.6)rows.push({role:'Production',title:'Stage exceeds venue span',why:'The widest point is 7.7 m. Depth reaches 3.6 m. Revise the layout or check with production.',action:'layout'})
  return rows
}
function queueList(rows,print=false,source=rows){
  return rows.map(d=>{
    const text=esc((d.key?named(d.key)+' / ':'')+d.role)
    if(print)return `<li><b>${text}</b> / ${esc(d.title)}. ${esc(d.why)}</li>`
    return `<button class="task" data-task="${source.indexOf(d)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20zM12 10v4m0 3v.2"/></svg><span>${esc(d.title)}<em>${text}</em></span><b>›</b></button>`
  }).join('')
}
function shortcuts(action='',part=null){
  const mix=decisions(band()).find(d=>d.action==='mix')
  const drums=band().items.find(i=>i.kind==='drums')
  const bass=band().items.find(i=>i.kind==='bass')
  const canShare=drums&&bass&&mixes(band()).includes(drums.mix)&&mixes(band()).includes(bass.mix)&&drums.mix!==bass.mix
  const cym=part||band().items.find(i=>i.kind==='cymbals'&&unresolved(band(),i))
  return (mix&&action!=='supply'?`<article><h3>${mix.title}</h3><p>${mix.why}</p><div class="inline">
    ${canShare?`<button id="share">${band().keepMix?'Change to shared mix':'Share bass and drums'}</button>`:'<button id="sound">Edit monitoring</button>'}
    ${band().keepMix?'':'<button id="keepMix">Keep for engineer</button>'}</div></article>`:'')+
    (cym&&action!=='mix'?`<article><h3>${esc(cym.name)} supply</h3><p>${cym.declined?'Production to check rental. Nothing ordered.':hasHouseKit(band())?'The house kit lists stands only. Can the drummer bring cymbals?':'Can the artist supply this?'}</p>
      <div class="inline"><button id="supply" data-part="${cym.id}">We’ll bring them</button>${cym.declined?'':'<button id="decline" data-part="'+cym.id+'">Can’t bring them</button>'}</div></article>`:'')
}
function notes(){
  const tasks=queue()
  const activeCym=tasks.find(t=>t.key===view&&t.action==='supply'&&t.item.kind==='cymbals')
  const showing=tasks.filter(t=>t!==activeCym&&(t.action!=='mix'||t.key!==view))
  const title=`<div class="heading"><h2>Open decisions</h2><button id="issues">View all (${tasks.length})</button></div>`
  const checks=title+(view==='X'?'':shortcuts())+
    queueList(showing.slice(0,3),false,tasks)+
    (tasks.length?'':'<p>No open decisions. Confirm availability, power and coverage with production.</p>')
  if(view==='X')return '<div class="duo"><section>'+checks+'</section><section>'+`<div class="divider"></div><h2>Changeover</h2><p>15 minute target. Check each handoff before relying on it.</p><button class="primary" id="list">Crew checklist</button>`+changeList(changes(show))+'</section></div>'
  return `<div class="heading"><h2>Add to stage</h2><button id="add">+ Custom instrument</button></div>
    <p>Drag to position or select to add.</p><div id="palette">${picker()}</div>
    <div class="inline"><button id="guest">+ Guest sax</button><button id="pack">Packing list</button></div><div class="stageCalls">${checks}</div>`
}
function focusAct(key){
  if(!key||key===view)return
  if(page==='swap')page='stage'
  view=key
  lastAct=key
  render()
}
function showIssues(){
  const rows=queue()
  openPanel('Open decisions',queueList(rows)||'<p>No outstanding decisions.</p>')
}
function task(d){
  if(!d)return
  dialog.close()
  focusAct(d.key|| (view==='X'?'A':view))
  if(d.action==='layout')return $('layout').click()
  if(d.action==='missing'){
    openPanel(d.title,`<p>${esc(d.why)} Add it to ${esc(named(d.key))} with supply undecided?</p><button class="primary" id="newPart">Add ${esc(gear[d.item.kind])}</button>`)
    $('newPart').onclick=()=>{add(d.item.kind,'UC');edit(band().items.at(-1))}
    return
  }
  if(d.action==='mix'||d.action==='supply'&&d.item.kind==='cymbals'){
    if(page==='stage'&&d.action==='mix')return ($('share')||$('sound')).focus()
    if(page==='stage'&&$('supply')?.dataset.part===d.item?.id)return $('supply').focus()
    return openPanel(band().name,shortcuts(d.action,d.item))
  }
  edit(d.item)
}
function guest(){
  const existing=band().items.find(i=>i.kind==='sax'&&i.guest)
  if(existing)return edit(existing)
  add('sax',undefined,'Guest sax',null,{guest:true,sounds:['Sax']})
  edit(band().items.at(-1))
}
function packing(){
  const b=band()
  openPanel('Packing list',`<h3>${esc(b.name)} / Draft ${revision()}</h3><p>Venue requests still need confirmation. Select any item to edit it.</p>
    <button id="actRider" class="primary">This act’s rider</button>`+
    ['Bring','Ask venue','Decide'].map(group=>{
      const items=b.items.filter(i=>!isPerson(i)&&supplyGroup(b,i)===group)
      return '<h3>'+group+' ('+items.length+')</h3>'+(items.length?list({...b,items}):'<p>None listed.</p>')
    }).join(''))
  $('actRider').onclick=()=>plan(true)
}
function render(message=''){
  const custom=isCustom(), comparison=view==='X'
  $('brief').querySelector('span').textContent=page==='riders'?'Act rider':'Technical rider'
  $('brief').setAttribute('aria-label',page==='riders'?'Print this act’s rider':'Technical rider')
  if(!comparison)lastAct=view
  drawDesk(context())
  if(!studioReady&&page==='stage'){
    studioReady=true
    initStudio({current:band,choose,commit,edit,report,drop:(kind,p)=>insert(kind,zoneAt(p),p)})
  }
  const sampleNav=$('actSwitch')
  sampleNav.hidden=!show.A
  if(show.A)for(const key of ['A','B']){
    const tab=sampleNav.querySelector('[data-view='+key+']')
    tab.querySelector('span').textContent=named(key)
    tab.setAttribute('aria-label','Act '+key+', '+named(key))
  }
  $('revision').textContent=(custom?'Local draft':'Sample show')+' / Rev '+revision()
  $('second').hidden=!!show.A
  $('schedule').innerHTML=Object.values(acts()).map(b=>[b.event,b.date,b.doors&&'Doors '+b.doors,b.load&&'Load-in '+b.load,b.check&&'Soundcheck '+b.check,b.set&&'Set '+b.set].filter(Boolean).length?
    '<p><b>'+esc(b.name)+'</b> / '+esc([b.event,b.date,b.doors&&'Doors '+b.doors,b.load&&'Load-in '+b.load,b.check&&'Soundcheck '+b.check,b.set&&'Set '+b.set].filter(Boolean).join(' / '))+'</p>':'').join('')
  for(const b of sampleNav.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.view===view)
  $('mode').textContent=custom?'Sample show':customShow.A||customShow.mine.items.length?'My show':'+ New show'
  $('undo').hidden=comparison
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
  $('stats').textContent=comparison?named('A')+' to '+named('B')+' / 15 min target':
    items.length ? (n===1?'1 person':n+' people')+' · '+count(items.length-n,'piece')+' of gear' : ''
  $('deck').innerHTML=zones.map(z=>`<div class="zone" data-spot="${z}">${comparison?changeZone(z):tile(z)}</div>`).join('')
  const instruction=comparison?'Choose a spot to see what changes.':items.length?
    'Tap an item to edit it, or drag it to another spot.':'You’re looking from the audience. Tap + to add someone or something.'
  document.querySelector('.hint').textContent=message || instruction
  const previous=$('palette')?.querySelector('.choices')
  const scroll=previous&&[previous.scrollLeft,previous.scrollTop]
  $('notes').innerHTML=$('editorSpace').hidden?'':notes()
  const choices=$('palette')?.querySelector('.choices')
  if(choices&&scroll)choices.scrollTo(...scroll)
  $('disclosure').textContent='Independent demo based on The Lexington’s published specifications. '+
    (custom?'Your plan stays in this browser.':'The sample bands are fictional.')+' Nothing is sent to the venue.'
  if(page==='swap'){
    for(const id of ['tools','overview','studio','settings'])$(id).hidden=true
    $('flat').hidden=false
  }else if(page==='stage')studioUpdate(message)
  if(message&&page!=='stage'){
    const notice=$('status')
    notice.className='notice'
    clearTimeout(notice.timer)
    notice.timer=setTimeout(()=>notice.className='sr',3500)
  }else $('status').className='sr'
  $('status').textContent=message||[$('title').textContent,$('stats').textContent].join(' ')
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
    if(area.id==='chooser'&&$('palette')) $('palette').innerHTML=picker()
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
    if(person&&item.sounds.length&&$('inputNeed').value==='none'&&!confirm('Remove this player’s sound inputs? You can undo this change.'))return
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

      } else {if(choice!==item.owner)delete item.declined;item.owner=choice}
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
    <span>${esc(i.name)}<em>${esc(positionName(b,i))} · ${esc(isPerson(i)?soundLabel(b,i):[i.model,supplyGroup(b,i),i.declined?'Production review':'',i.substitute==='required'?'Exact model required':''].filter(Boolean).join(' · '))}</em></span><b>Edit →</b></button>`).join('')
}
function checklist(){
  const sources=b=>b.items.filter(isPerson).flatMap(p=>p.sounds.map((_,j)=>[p.name,sourceLabel(p,j)+(p.guest?' (last two songs)':''),p.channels?.[j]?.link,p.channels?.[j]?.patch].filter(Boolean).join(' / ')))
  const a=sources(show.A),b=sources(show.B)
  return '<h3>Changeover / 15 minute target</h3><p>Confirm supply and fees before setup. Remove private gear before fitting replacements.</p>'+
    changeList(changes(show))+'<h3>Audio crew / Line check</h3>'+
    a.filter(s=>!b.includes(s)).map(s=>row(s,'Disconnect')).join('')+
    b.filter(s=>!a.includes(s)).map(s=>row(s,'Connect and test')).join('')+
    '<p>Check each patch and monitor position. Confirm guest entrances, timing and stage access.</p>'
}
function plan(single=false){
  const keys=single?[view]:Object.keys(acts())
  const rows=queue(keys)
  const summary=keys.map(key=>{
    const b=show[key]
    const by=group=>b.items.filter(i=>!isPerson(i)&&supplyGroup(b,i)===group).map(i=>i.name).join(', ')||'None'
    return '<h3>'+esc(b.name)+'</h3>'+['Bring','Ask venue','Decide'].map(g=>row(g,by(g))).join('')
  }).join('')
  openPanel('Technical rider',`<p>The Lexington, London / Draft r${revision()} / Audience view. Stage right is on the viewer’s left.</p>
    <p>${esc($('disclosure').textContent)} All placement is schematic. Confirm equipment, fees, power, timing and sound.</p>
    <div class="inline"><button id="print">Print or save as PDF</button>${!single&&band()&&show.A?'<button id="only">This act only</button>':''}</div>
    ${rows.length?'<h3>Open decisions</h3><ul>'+queueList(rows,true)+'</ul>':''}${summary}
    ${keys.length===2?checklist():''}`+keys.map(k=>rider(show[k],soundLabel,keys.length>1)).join(''))
  $('print').onclick=()=>window.print()
  if($('only'))$('only').onclick=()=>plan(true)
}
function report(type){
  const b=band()
  if(type==='gear')return openPanel('People and gear',list(b))
  const [title,body]=type==='inputs'?['Sound inputs',inputs(b)]:type==='power'?['Power requests',power(b)]:['Sound on stage',monitors(b,soundLabel)]
  openPanel(title,body+'<h3>Edit details</h3>'+list({...b,items:b.items.filter(i=>isPerson(i)===(type!=='power'))}))
}
$('settings').onclick=()=>settings(band(),isCustom(),openPanel,commit,{
  pair:isCustom()&&show.A?acts():null,view,
  load(pair){
    Object.assign(show,pair)
    history={A:[],B:[],mine:[]}
    histories.set(show,history)
    view='A'
    filters.chosen=''
    advance()
    dialog.close()
    render('Both acts loaded from this device.')
  }
})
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
      advance()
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
$('mode').onclick=()=>{
  Object.assign(filters,{query:'',filter:'All',chosen:''})
  if(page!=='stage')page=isCustom()?'home':'riders'
  window.scrollTo(0,0)
  show=isCustom()?sample:customShow
  history=histories.get(show)
  view=show.A?'A':'mine'
  render()
}
$('second').onclick=()=>{
  show.A=show.mine
  show.B={name:'Second act',items:[],stage:show.A.stage,...heading(show.A)}
  history.A=history.mine
  view='B'
  advance()
  render('Second act added. The stage layout is shared.')
  $('settings').click()
}
$('actSwitch').onclick=event=>{
  const button=event.target.closest('button')
  if(button)go(button.dataset.view==='X'?'swap':'stage',button.dataset.view)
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
      if(view!=='mine'){
        const other=view==='A'?show.B:show.A
        for(const key of Object.keys(heading(before))){
          if(sharedEdits.get(before)?.includes(key))other[key]=before[key]
          else before[key]=band()[key]
        }
        resizeBand(before,band().stage)
      }
      show[view]=before
    }
    advance()
    render('Last change undone.')
  }
}

function stageAction(event){
  const button=event.target.closest('button')
  if(!button) return
  if(button.id==='add')return startInstrument()
  if(button.id==='issues')return showIssues()
  if(button.id==='pack')return packing()
  if(button.id==='guest')return guest()
  if(button.dataset.task)return task(queue()[button.dataset.task])
  if(button.id==='keepMix')return commit(b=>b.keepMix=true,'Independent mixes retained for engineer review.')
  if(button.id==='list'||button.id==='sound'){
    if(view==='X') return openPanel('Between sets',queueList(queue())+checklist())
    return openPanel('People and gear',list(band()))
  }
  if(button.id==='share') return commit(b=>{
    b.items.find(i=>i.kind==='drums').mix=b.items.find(i=>i.kind==='bass').mix
  },'Bass and drums now hear the same mix.')
  if(button.dataset.part)return commit(b=>{
    const i=b.items.find(i=>i.id===button.dataset.part)
    i.declined=button.id==='decline'
    i.owner=i.declined?'unknown':'band'
  },button.id==='decline'?'Production to review cymbal supply.':band().name+' will bring cymbals.')
  onPick(event)
}
$('notes').onclick=stageAction
$('detail').onclick=event=>{
  const button=event.target.closest('button')
  if(button?.closest('article'))return stageAction(event)
  if(button?.dataset.task)return task(queue()[button.dataset.task])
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
$('brief').onclick=()=>plan(page==='riders')
$('close').onclick=()=>dialog.close()
setupDesk()
function chooseAct(action){
  if(!show.A||filters.chosen){
    focusAct(filters.chosen||'mine')
    return action()
  }
  openPanel('Choose an artist',Object.keys(acts()).map(k=>`<button class="entry" data-for-act="${k}">${esc(named(k))}</button>`).join(''))
  for(const btn of document.querySelectorAll('[data-for-act]'))btn.onclick=()=>{
    dialog.close()
    focusAct(btn.dataset.forAct)
    action()
  }
}
$('app').addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  const {page:next,artist,equipment,keyAct,task:taskIndex,filter,do:action}=button.dataset
  if(next)return go(next)
  if(artist)return go('riders',artist)
  if(!button.closest('#desk,#artists'))return
  if(equipment){
    focusAct(keyAct)
    return edit(band().items.find(i=>i.id===equipment))
  }
  if(filter){
    filters.filter=filter
    drawDesk(context())
    $('desk').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
    return
  }
  if(taskIndex!==undefined)return task(queue()[taskIndex])
  if(action==='second')return $('second').click()
  if(action==='details')return $('settings').click()
  if(action==='stage')return go('stage',view)
  if(action==='guest')return guest()
  if(action==='pack')return packing()
  if(action==='catalogue'){
    find()
    $('query').value=filters.query
    $('filters').children[2].click()
    return
  }
  if(action==='addGear'||action==='people'){
    const start=()=>{category=action==='people'?'people':'gear';choose()}
    return page==='riders'?start():chooseAct(start)
  }
  if(['mixes','inputs','power'].includes(action))report(action)
})
$('desk').addEventListener('input',event=>{
  if(!['scope','gearQuery'].includes(event.target.id))return
  filters[event.target.id==='scope'?'chosen':'query']=event.target.value
  $('gearRows').innerHTML=gearRows(context())
})
render()

// Search is read-only until the visitor chooses an edit or confirms an addition.
function find(){
  const scoped=(page==='home'||page==='gear')&&show.A
  const target=(scoped&&filters.chosen)||(view==='X'?lastAct:view)
  openPanel('Search the programme',`<label>Gear, people, stage designs or tools
    <input type="search" role="combobox" aria-controls="hits" aria-expanded="true" aria-autocomplete="list" id="query" maxlength="80" placeholder="Try Rumble 800, bass combo or runway"></label>
    <div id="filters" class="inline">${['All','On stage','Products','Designs','Tools'].map((t,n)=>`<button aria-pressed="${!n}">${t}</button>`).join('')}</div>
    <p id="resultCount" role="status"></p><div id="hits" role="listbox" aria-label="Matches"></div>
    <button id="createFromQuery">+ Custom instrument</button>`)
  const input=$('query'),list=$('hits')
  let hits=[],index=0,filter='All'
  const groups={'On stage':['On stage','Act','Decision'],Products:['Product','House listing','Catalogue'],Designs:['Stage design'],Tools:['Tool']}
  function select(n){
    if(!hits.length)return
    index=(n+hits.length)%hits.length
    for(const [j,el] of [...list.children].entries())el.setAttribute('aria-selected',j===index)
    input.setAttribute('aria-activedescendant','hit'+index)
    list.children[index].scrollIntoView({block:'nearest'})
  }
  function update(){
    hits=search(input.value,acts(),target).filter(r=>filter==='All'||groups[filter].includes(r.type))
    $('resultCount').textContent=hits.length?hits.length+' matches / '+(input.value?'Best match first':'Choose a result'):'No match. Try a shorter name or add the instrument yourself.'
    input.removeAttribute('aria-activedescendant')
    list.innerHTML=hits.map((r,n)=>`<button tabindex="-1" role="option" data-result="${n}" id="hit${n}" class="entry">
      ${r.type==='Stage design'?designIcon(r.title):''}<span>${esc([r.title,r.model].filter(Boolean).join(' / '))}
      <em>${esc([r.type,r.act,r.status].filter(Boolean).join(' / '))}</em><em>${esc(r.why)}</em></span>
      <b>${r.action==='edit'?'Edit':r.action==='product'?'Review':r.action==='add'?'Add':'Open'}</b></button>`).join('')
    select(0)
  }
  function chooseResult(r){
    if(!r)return
    dialog.close()
    if(r.action==='changeover')return go('swap')
    if(r.action==='issues'){
      const found=queue().find(d=>d.key===r.key&&d.title===r.title)
      return found?task(found):showIssues()
    }
    if(r.action==='brief')return plan(page==='riders')
    const needsAct=scoped&&!filters.chosen&&['add','product','custom','guest','pack','inputs','power','mixes'].includes(r.action)
    if(!r.key&&(needsAct||view==='X'&&r.action!=='layout')){
      openPanel('Choose an act',Object.keys(acts()).map(key=>`<button class="entry" data-target-act="${key}">${esc(named(key))}</button>`).join(''))
      for(const btn of document.querySelectorAll('[data-target-act]'))btn.onclick=()=>chooseResult({...r,key:btn.dataset.targetAct})
      return
    }
    focusAct(r.key||target)
    if(r.action==='custom'){
      startInstrument()
      $('custom-name').value=r.name
      return
    }
    if(r.action==='act')return go('riders',r.key)
    if(r.action==='edit')return edit(band().items.find(i=>i.id===r.id))
    if(r.action==='layout'){
      $('layout').click()
      if(r.type==='Stage design')document.querySelector('[data-template="'+r.title+'"]')?.click()
      return
    }
    if(r.action==='settings')return $('settings').click()
    if(r.action==='pack')return packing()
    if(r.action==='guest')return guest()
    if(['product','add'].includes(r.action)){
      const product=r.action==='product', house=r.type==='House listing'
      const locked=band().items.filter(i=>i.kind===r.kind&&i.substitute==='required')
      openPanel(r.title,`<p>${esc(named(view))} / ${esc(r.why)}</p>
        <p>${product?esc(gear[r.kind])+'. '+(house?'Listed in the venue specification. Confirm the exact unit and availability.':'Manufacturer example. Venue supply unknown.'):'Add a new item to this act.'}</p>
        ${r.spec?'<p>'+esc(r.spec.connection)+' <a target="_blank" rel="noreferrer" href="'+r.spec.url+'">Manufacturer specs</a></p>':''}
        ${locked.length?'<p>Exact model required for '+esc(locked.map(i=>i.model||i.name).join(', '))+'. This adds a separate item.</p>':''}
        <button class="primary" id="confirmProduct">Add to ${esc(named(view))}</button>`)
      $('confirmProduct').onclick=()=>{
        if(!product)return insert(r.kind)
        add(r.kind,undefined,'',null,{...r.spec,model:r.title,owner:house?'venue':'unknown'})
      }
    }else report(r.action)
  }
  list.onclick=e=>chooseResult(hits[e.target.closest('button')?.dataset.result])
  input.oninput=update
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();dialog.close();return}
    const next={ArrowDown:index+1,ArrowUp:index-1,PageDown:hits.length-1,PageUp:0}
    if(Object.hasOwn(next,e.key)){e.preventDefault();select(next[e.key])}
    if(e.key==='Enter'){e.preventDefault();chooseResult(hits[index])}
  }
  $('filters').onclick=e=>{
    if(!e.target.matches('button'))return
    filter=e.target.textContent
    for(const b of $('filters').children)b.setAttribute('aria-pressed',b===e.target)
    input.focus()
    update()
  }
  $('createFromQuery').onclick=()=>{
    const name=input.value.trim().slice(0,36)
    chooseResult({action:'custom',name})
  }
  update()
  input.focus()
}
$('find').onclick=find
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!dialog.open){e.preventDefault();find()}
})
