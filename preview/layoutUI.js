import {standard,sizes,dimensions,footprint,fmt,template,templates,designs,designName,edges,audiences,section,overlay,outline,worldPoint,surfaceAt,location,contains} from './layout.mjs'
import {places,point} from './model.mjs'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const letter=i=>String.fromCharCode(65+i)
const signed=(x,neg,pos)=>x?fmt(Math.abs(x))+' m '+(x<0?neg:pos):'centred'
const cross=x=>signed(x,'left','right')
const along=z=>signed(z,'back','forward')
export const positionName=(b,i)=>location(footprint(b.stage),point(i),places[i.zone])
function venueNote(plan){
  const exceeds=plan.width>7.7||plan.depth>3.6
  return (exceeds?'This request exceeds the published stage span. ':'')+
    'The Lexington lists 5 m usual width, up to 7.7 m at the widest point, and 3–3.6 m depth. Confirm the usable outline and any extensions.'
}
function detail(p,plan){
  if(!p.id)return 'Main deck'
  if(overlay(p))return (p.edge==='riser'?'Raised '+fmt(p.rise)+' m':'Keep clear')+' · '+cross(p.x)+' / '+along(p.z)
  const at=p.parent?'Front of '+plan.decks.find(d=>d.id===p.parent).name:edges[p.edge]
  return at+' · '+(p.edge==='left'||p.edge==='right'?along(p.offset):cross(p.offset))+(p.curve?' · Half ellipse':'')
}
export function warnings(plan,items){
  return items.flatMap(i=>{
    const s=surfaceAt(plan,...worldPoint(plan,point(i)))
    return s?.edge==='clear'?[i.name+' is inside '+s.name+'.']:[]
  })
}
// The editor, flat plot and printed rider all use the same section outlines.
export function drawing(plan,items=[],selected=null,compact=false){
  const editing=selected!==null
  const scale=Math.min(440/plan.width,260/plan.depth)
  const project=(x,z)=>[250+(x-plan.x)*scale,162+(z-plan.z)*scale]
  const [left,back]=project(plan.minX,plan.minZ)
  const [right,front]=project(plan.maxX,plan.maxZ)
  const rows=[]
  if(plan.audience!=='sides')rows.push([left,front+14,right,front+14])
  if(plan.audience==='all')rows.push([left,back-14,right,back-14])
  if(plan.audience!=='front')for(const x of [left-14,right+14])rows.push([x,back,x,front])
  const fans=rows.map(([x,z,u,v])=>`<path d="M${x} ${z}L${u} ${v}" stroke="currentColor" stroke-width="${compact?12:7}" stroke-opacity=".56" stroke-dasharray="1 ${compact?26:14}" stroke-linecap="round"/>`).join('')
  const anchors=[]
  const decks=plan.all.map((p,i)=>{
    const pts=outline(p).map(([x,z])=>project(x+p.x,z+p.z).map(fmt).join(',')).join(' ')
    const [x,mid]=project(p.x,p.z)
    let z=mid
    for(let j=1;j<=15&&anchors.some(([a,b])=>Math.hypot(x-a,z-b)<18);j++)z=mid+Math.ceil(j/2)*20*(j%2?1:-1)
    anchors.push([x,z])
    const color=p.edge==='clear'?'#f26e62':p.edge==='riser'?'#679ee5':p.id?'#f1b258':'#a1adbf'
    const active=selected===p.id
    if(editing||compact){
      const tone=p.edge==='clear'?'clear':p.edge==='riser'?'raised':p.id?'extension':'main'
      return `<g class="deckShape ${tone}${active?' selected':''}" ${compact?'':'data-deck="'+p.id+'"'}>
        <title>${esc(p.name)} · ${dimensions(p)}</title>
        <polygon points="${pts}"/>
        ${compact?'':`<text x="${x}" y="${z+7}" text-anchor="middle">${letter(i)}</text>`}</g>`
    }
    return `<g><title>${esc(p.name)} · ${dimensions(p)}</title>
      <polygon points="${pts}" fill="${color}" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" ${p.edge==='clear'?'stroke-dasharray="6 4"':''}/>
      <text x="${x}" y="${z+5}" fill="currentColor" text-anchor="middle" font-weight="700" font-size="16">${letter(i)}</text></g>`
  }).join('')
  const labels=[]
  const pins=items.map((item,n)=>{
    const [wx,wz]=worldPoint(plan,point(item))
    const deck=surfaceAt(plan,wx,wz)||plan.decks.find(p=>p.id===item.section)||plan.main
    const [x,z]=project(wx,wz)
    // Prefer a nearby open label on the same section. If the deck is too
    // narrow for the marker, keep a leader to the actual anchor.
    let fallback,chosen
    for(let j=0;j<280;j++){
      const u=x+9*Math.sqrt(j)*Math.cos(j*2.4),v=z+9*Math.sqrt(j)*Math.sin(j*2.4)
      if(u<13||u>487||v<13||v>310)continue
      if(labels.some(l=>Math.hypot(l.u-u,l.v-v)<23)||anchors.some(([a,b])=>Math.hypot(a-u,b-v)<21))continue
      fallback??={u,v}
      const onDeck=(dx,dz)=>contains(deck,wx+(u-x+dx)/scale,wz+(v-z+dz)/scale)
      if(onDeck(-10,0)&&onDeck(10,0)&&onDeck(0,-10)&&onDeck(0,10)){
        chosen={u,v}
        break
      }
    }
    const {u,v}=chosen||fallback||{u:x,v:z}
    labels.push({u,v})
    return `<path d="M${x} ${z}L${u} ${v}" stroke="currentColor"/><circle cx="${x}" cy="${z}" r="2" fill="currentColor"/><circle cx="${u}" cy="${v}" r="10" fill="#ffca74" stroke="#111"/><text x="${u}" y="${v+4}" text-anchor="middle" font-size="12" fill="#111">${n+1}</text>`
  }).join('')
  if(compact)return `<svg viewBox="0 0 500 345" class="art designIcon" aria-hidden="true">${fans}${decks}</svg>`
  const audience=`<text x="250" y="335" text-anchor="middle" fill="currentColor" font-size="13">${editing?'FRONT':'FRONT · audience viewpoint'}</text>`
  return `<svg class="map" viewBox="0 0 500 345" role="img" aria-label="Stage plan, front at bottom">${fans}${decks}${pins}${audience}</svg>`
}
export function layoutReport(b,table){
  const s=b.stage||standard,plan=footprint(s)
  return `<h3>Stage layout · ${dimensions(plan)} overall</h3>
    <p>Requested main deck height above floor · ${s.height===null?'To confirm':fmt(s.height)+' m'}. Audience · ${audiences[s.audience]}.</p>
    <p>${venueNote(plan)}</p>
    ${drawing(plan,b.items)}
    ${table(['Section','Width × depth','Position and height'],plan.all.map((p,i)=>[letter(i)+' · '+p.name,dimensions(p),detail(p,plan)]))}
    <p>Left and right are from the front audience viewpoint. Offsets are from the centre of the supporting edge or main deck. Extensions are level with the deck. The overall span includes gaps. Positions are relative to each section.</p>
    ${s.notes?'<h3>Access and stage requirements</h3><p class="stageNotes">'+esc(s.notes)+'</p>':''}`
}
function numeric(label,key,value,min,max,optional=false){
  return `<label>${label}<input type="number" inputmode="decimal" id="${key}" min="${min}" max="${max}" step="0.01" value="${value??''}" ${optional?'placeholder="Unknown"':'required'}></label>`
}
const options=(values,current)=>Object.entries(values).map(([k,v])=>`<option value="${esc(k)}" ${current===k?'selected':''}>${esc(v)}</option>`).join('')
export function designIcon(name,layout=standard){
  return drawing(footprint(template(name,layout)),[],null,true)
}
export function editLayout(bands,open,apply){
  const original=bands[0].stage||standard
  let draft=structuredClone(original),selected='',preset=designName(draft)
  const allItems=bands.flatMap(b=>b.items)
  const mainFields=()=>`<div class="layoutFields">
    ${numeric('Width (m)','deckWidth',draft.width,3,40)}
    ${numeric('Depth (m)','deckDepth',draft.depth,2,30)}
    ${numeric('Height (m)','deckHeight',draft.height,0,6,true)}</div>`
  open('Stage setup',`<form id="layoutForm">
    <div class="setupBar">
      <div role="group" aria-label="Stage setup options">
        <button type="button" id="showShapes" aria-pressed="true">Layouts</button>
        <button type="button" id="showFields" aria-pressed="false">Customize</button>
      </div>
      <button type="button" id="resetSetup">Reset</button>
    </div>
    <div class="layoutBody"><div class="layoutPreview">
      <div id="stagePreview"></div>
      <div class="layoutCaption"><strong id="setupName"></strong><span id="layoutSpan"></span></div>
      <p id="setupHint"></p>
      <div id="stageLegend" aria-label="Edit sections"></div>
      <p id="venueNote"></p><p id="shortVenue"></p>
    </div>
    <div class="layoutInputs">
    <div id="shapeGallery">
      <h3>Choose a starting layout</h3>
      <p>Dots show the audience. Select any section in the preview to edit it.</p>
      <div class="layoutTemplates">${templates.map(name=>`<button type="button" data-template="${name}" title="${designs[name]}">${designIcon(name,draft)}${name}</button>`).join('')}</div>
    </div>
    <div id="setupFields" hidden>
    <h3>Main deck</h3>
    <div class="sizeOptions">${Object.entries(sizes).map(([key,[w,d]])=>`<button type="button" data-size="${key}">${key}<small>${w} × ${d}</small></button>`).join('')}</div>
    ${mainFields()}
    <h3>Sections</h3>
    <div class="layoutAdd"><select id="newSection" aria-label="Section type">${options({...edges,curve:'Curved front'},'front')}</select><button type="button" id="extraSection">＋ Section</button></div>
    <div id="sectionFields"></div>
    <label>Audience arrangement<select id="audienceType">${options(audiences,draft.audience)}</select></label>
    <label>Access and stage requirements<textarea id="layoutNotes" rows="3" maxlength="600" placeholder="Stairs, ramp, pit, barriers, clearances, surface, load limits to confirm…">${esc(draft.notes)}</textarea></label>
    </div></div></div>
    <div class="layoutApply">
      <span id="layoutNotice" role="status"></span>
      <button type="button" id="customize">Customize</button>
      <button type="submit" class="primary">Apply layout</button>
    </div></form>`)
  const form=$('layoutForm')
  const field=()=>draft.parts.find(p=>p.id===selected)
  function editor(){
    const p=field()
    const parents={'':'Main deck'}
    for(const q of draft.parts){
      if(q.id===selected)break
      if(q.edge==='front'&&!q.curve)parents[q.id]=q.name
    }
    $('sectionFields').innerHTML=!p?'':`<fieldset class="sectionCard">
      <label>${edges[p.edge]} · section name<input id="partName" maxlength="40" value="${esc(p.name)}" required></label>
      ${p.edge==='front'?`<div class="pair"><label>Attach to<select id="partParent">${options(parents,p.parent)}</select></label><label>Shape<select id="partCurve">${options({no:'Straight',yes:'Half ellipse'},p.curve?'yes':'no')}</select></label></div>`:''}
      <div class="layoutFields">${numeric('Width (m)','partWidth',p.width,.5,40)}
      ${numeric('Depth (m)','partDepth',p.depth,.5,30)}
      ${numeric('Offset (m)','partOffset',p.offset,-40,40)}</div>
      <p>${['left','right'].includes(p.edge)?'Negative moves back, positive moves forward.':'Negative moves left, positive moves right as seen from the audience.'}</p>
      ${overlay(p)?`<div class="pair">${numeric('Forward (m)','partForward',p.forward,-30,30)}${p.edge==='riser'?numeric('Rise (m)','partRise',p.rise,.05,3):''}</div>`:''}
      <button type="button" id="deleteSection">Remove section</button></fieldset>`
  }
  function mode(custom){
    $('shapeGallery').hidden=custom
    $('setupFields').hidden=!custom
    $('customize').hidden=custom
    $('showShapes').setAttribute('aria-pressed',!custom)
    $('showFields').setAttribute('aria-pressed',custom)
    $('detail').scrollTop=0
  }
  function gallery(){
    for(const tile of form.querySelectorAll('[data-template]')){
      tile.querySelector('svg').outerHTML=designIcon(tile.dataset.template,draft)
    }
    mode(false)
  }
  function syncFields(){
    $('deckWidth').value=draft.width
    $('deckDepth').value=draft.depth
    $('deckHeight').value=draft.height??''
    $('layoutNotes').value=draft.notes
    $('audienceType').value=draft.audience
    editor()
    preview()
  }
  function useTemplate(name,keepSelection=false){
    const index=keepSelection?draft.parts.indexOf(field()):0
    const layout=template(name,draft)
    // Preserve gear on matching sections, even when trying several alternatives.
    for(const part of layout.parts){
      const old=original.parts.find(q=>q.edge===part.edge&&q.name===part.name)
      if(old){
        for(const child of layout.parts)if(child.parent===part.id)child.parent=old.id
        part.id=old.id
      }
    }
    draft=layout
    preset=name
    $('audienceType').value=draft.audience
    selected=draft.parts[index]?.id||''
  }
  function preview(){
    for(const btn of form.querySelectorAll('[data-size]')){
      const [w,d]=sizes[btn.dataset.size]
      btn.setAttribute('aria-pressed',draft.width===w&&draft.depth===d)
    }
    for(const btn of form.querySelectorAll('[data-template]'))btn.setAttribute('aria-pressed',btn.dataset.template===preset)
    const notice=$('layoutNotice')
    $('resetSetup').disabled=JSON.stringify(draft)===JSON.stringify(original)
    $('stagePreview').classList.remove('invalid')
    try{
      const plan=footprint(draft)
      $('stagePreview').innerHTML=drawing(plan,[],selected)
      $('layoutSpan').textContent=dimensions(plan)+' overall'
      $('setupName').textContent=preset||'Custom layout'
      $('setupHint').textContent=(designs[preset]||audiences[draft.audience])+'.'
      $('venueNote').textContent=venueNote(plan)
      const exceeds=plan.width>7.7||plan.depth>3.6
      $('venueNote').classList.toggle('outside',exceeds)
      $('shortVenue').textContent=exceeds?'Exceeds the venue span of up to 7.7 × 3.6 m.':'Confirm the usable space with the venue.'
      $('shortVenue').classList.toggle('outside',exceeds)
      $('stageLegend').innerHTML=plan.all.map((p,i)=>`<button type="button" data-section="${p.id}" aria-pressed="${p.id===selected}"><b>${letter(i)}</b>${esc(p.name)}<span>${dimensions(p)}</span></button>`).join('')
      const moved=allItems.filter(i=>i.section&&!plan.decks.some(d=>d.id===i.section)).length
      const issues=warnings(plan,allItems)
      const shared=bands.length>1?'Both acts share this stage.':''
      const replaces=original.parts.some(q=>!draft.parts.some(p=>p.id===q.id))
      notice.textContent=[moved?moved+' item'+(moved===1?'':'s')+' will return to the main deck.':replaces?'This replaces existing sections.':'',issues[0]].filter(Boolean).join(' ')||shared
      notice.classList.toggle('quiet',notice.textContent===shared)
      form.querySelector('.primary').disabled=false
      return true
    }catch(err){
      $('stagePreview').classList.add('invalid')
      $('layoutSpan').textContent='Last valid layout'
      notice.classList.remove('quiet')
      notice.textContent=err.message
      form.querySelector('.primary').disabled=true
      return false
    }
  }
  const value=id=>$(id).valueAsNumber
  form.oninput=e=>{
    draft.width=value('deckWidth')
    draft.depth=value('deckDepth')
    draft.height=$('deckHeight').value===''?null:value('deckHeight')
    draft.audience=$('audienceType').value
    draft.notes=$('layoutNotes').value
    const p=field()
    if(p){
      p.name=$('partName').value
      p.width=value('partWidth')
      p.depth=value('partDepth')
      p.offset=value('partOffset')
      if(overlay(p))p.forward=value('partForward')
      if(p.edge==='riser')p.rise=value('partRise')
      if(p.edge==='front'){
        p.parent=$('partParent').value
        p.curve=$('partCurve').value==='yes'
      }
    }
    if(preset&&['deckWidth','deckDepth'].includes(e.target.id)){
      if($('deckWidth').validity.valid&&$('deckDepth').validity.valid){
        useTemplate(preset,true)
        editor()
      }
    }else if(!['layoutNotes','deckHeight'].includes(e.target.id))preset=designName(draft)
    preview()
  }
  form.onclick=e=>{
    const btn=e.target.closest('button,[data-deck]')
    if(!btn||btn.type==='submit')return
    const {size,template:name,section:sectionId,deck}=btn.dataset
    const id=sectionId??deck
    if(btn.id==='resetSetup'){
      draft=structuredClone(original)
      preset=designName(draft)
      selected=draft.parts[0]?.id||''
      syncFields()
      gallery()
      return
    }
    if(btn.id==='showShapes'){
      if(preview()&&form.reportValidity())gallery()
      return
    }
    if(btn.id==='customize'||btn.id==='showFields'){
      mode(true)
      $('deckWidth').focus({preventScroll:true})
      return
    }
    if(size){
      const [w,d]=sizes[size]
      draft.width=w;draft.depth=d
      $('deckWidth').value=w;$('deckDepth').value=d
      if(preset)useTemplate(preset,true)
      else preset=designName(draft)
    }else if(name){
      if(name===preset)return
      useTemplate(name)
    }else if(id!==undefined){
      selected=id
      mode(true)
    }else if(btn.id==='extraSection'){
      const type=$('newSection').value
      const edge=type==='curve'?'front':type
      const p=section(edge,2,1.5,edges[edge]+' '+(draft.parts.length+1))
      p.curve=type==='curve'
      if(edge==='front'&&field()?.edge==='front'&&!field().curve)p.parent=selected
      draft.parts.push(p)
      selected=p.id
      preset=''
    }else if(btn.id==='deleteSection'){
      draft.parts=draft.parts.filter(q=>q.id!==selected)
      for(const q of draft.parts)if(q.parent===selected)q.parent=''
      selected=draft.parts[0]?.id||''
      preset=''
    }
    editor()
    preview()
    if(btn.id==='extraSection'||id!==undefined){
      const input=$(selected?'partName':'deckWidth')
      input.focus({preventScroll:true})
      input.closest('fieldset,.layoutFields').scrollIntoView({block:'nearest'})
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(preview())apply(draft)
  }
  selected=draft.parts[0]?.id||''
  editor()
  preview()
}
