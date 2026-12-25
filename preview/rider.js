import {supplyGroup,mixSummary} from './model.mjs'
import {footprint} from './layout.mjs'
import {layoutReport,positionName,warnings} from './layoutUI.js'
import {encode,decode,encodeProgramme,decodeProgramme,heading} from './project.mjs'
import {isPerson,instrumentShapes,presets,totals,questions} from './model.mjs'
const $=id=>document.getElementById(id)
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const field=(label,key,value='',placeholder='',type='text')=>`<label>${label}<input id="${key}" type="${type}" maxlength="150" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`
const select=(label,key,value,options)=>`<label>${label}<select id="${key}">${Object.entries(options).map(([id,name])=>`<option value="${esc(id)}" ${value===id?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
const number=(label,key,value,step=1)=>`<label>${label}<input id="${key}" type="number" min="0" step="${step}" placeholder="Unknown" value="${esc(value)}"></label>`
const gearKeys=['model','player','substitute','connection','sockets','watts','supply','details']
const read=keys=>Object.fromEntries(keys.map(k=>[k,$(k).value.trim()]))
const supplyText='The Lexington lists 13 A backline power at stage right and centre (audience left and centre). Ask production to confirm socket count, distribution and load. Stage left lists monitor console power separately.'
const source='https://thelexington.co.uk/pdfs/Lexington%20Tech%20Spec%20v2.92.pdf'
const specs={unknown:'Check with band',required:'Exact model required',equivalent:'Equivalent is OK',preferred:'Ask before substituting'}
const phantom={unknown:'Check',yes:'Required',no:'No'}
export function detailFields(item,b){
  if(isPerson(item))return `${select('Plays during','participation',item.guest?'end':'full',{full:'Full set',end:'Last two songs only'})}${field('What do they want to hear?', 'monitorNote',item.monitorNote,'e.g. More vocals, less bass')}
    <h3>Sound inputs</h3><p>Add one row per sound sent to the mixing desk. For stereo, add separate left and right rows.</p>
    ${select('Input requirement','inputNeed',item.noInput?'none':'list',{list:'List sources below',none:'No sound input needed'})}
    <div id="sources"></div><button type="button" id="newSource">＋ Add sound input</button>`
  const models=presets[item.kind]
  return `<div class="pair">${select('Used by','player',item.player||'',{'':'Shared or undecided',...Object.fromEntries(b.items.filter(isPerson).map(p=>[p.id,p.name]))})}
    ${select('Can we use a similar model?','substitute',item.substitute||'unknown',specs)}</div>
    ${item.kind==='custom'?select('Show on stage as','shape',item.shape,instrumentShapes):''}
    <h3>Device specifications</h3>
    ${models?`<div class="preset"><button type="button" id="preset">Use ${models.model} specs</button><a href="${models.url}" target="_blank" rel="noreferrer">Source ↗</a></div>`:''}
    ${field('Make and model','model',item.model,'Enter the device name')}
    ${field('Connections and cables','connection',item.connection,'e.g. Two ¼-inch cables to DI boxes')}
    <h3>Power at this spot</h3>
    <p>Enter 0 sockets for unpowered gear. Leave unknown figures blank. Use input consumption from the label, never amplifier output.</p>
    <div class="pair">${number('Mains sockets','sockets',item.sockets)}${number('Total input watts','watts',item.watts,'any')}</div>
    ${field('Power supply, voltage and plug','supply',item.supply,'e.g. Band brings the adapter')}
    ${field('Setup notes','details',item.details,'e.g. Stand height, dimensions or special requests')}`
}
function addSource(s='',data={}){
  const line=document.createElement('fieldset')
  line.className='inputLine'
  line.innerHTML=`<div class="pair"><label>Source<input required maxlength="75" name="source" value="${esc(s)}" placeholder="Lead vocal"></label>
    <label>Channel number<input maxlength="10" name="patch" value="${esc(data.patch)}" placeholder="Unassigned"></label>
    <label>Mic, DI or cable<input maxlength="95" name="link" value="${esc(data.link)}" placeholder="e.g. SM58 with XLR"></label>
    <label>Phantom power<select name="phantom">${Object.entries(phantom).map(([k,v])=>`<option value="${k}" ${k===data.phantom?'selected':''}>${v}</option>`).join('')}</select></label></div>
    <button type="button">Remove input</button>`
  line.querySelector('button').onclick=()=>line.remove()
  $('sources').append(line)
  return line
}
export function setupDetails(item){
  if(isPerson(item)){
    item.sounds.forEach((name,index)=>addSource(name,item.channels?.[index]))
    function syncInputs(){
      const none=$('inputNeed').value==='none'
      $('sources').hidden=$('newSource').hidden=none
      for(const line of $('sources').children)line.disabled=none
    }
    $('inputNeed').onchange=syncInputs
    syncInputs()
    $('newSource').onclick=()=>addSource().querySelector('input').focus()
  }else{
    const power=()=>{
      $('watts').disabled=$('sockets').value==='0'
      if($('watts').disabled)$('watts').value=''
    }
    $('sockets').oninput=power
    power()
    if($('preset'))$('preset').onclick=()=>{
      for(const [k,v] of Object.entries(presets[item.kind]))if(gearKeys.includes(k))$(k).value=v
      power()
    }
  }
}
export function saveDetails(item){
  item.facing=Number($('facing').value)
  if(isPerson(item)){
    item.guest=$('participation').value==='end'
    item.monitorNote=$('monitorNote').value.trim()
    item.noInput=$('inputNeed').value==='none'
    const lines=item.noInput?[]:[...$('sources').children]
    item.sounds=lines.map(l=>l.elements.source.value.trim())
    item.channels=lines.map(l=>({patch:l.elements.patch.value.trim(),link:l.elements.link.value.trim(),phantom:l.elements.phantom.value}))
  }else {
    Object.assign(item,read(gearKeys))
    if(item.kind==='custom')item.shape=$('shape').value
  }
}
const showFields={event:'Event or programme',date:'Show date',doors:'Doors',contact:'Production contact or role',load:'Load-in time',check:'Soundcheck',set:'Set time and length',lighting:'Lighting requests',extra:'Access, setup or crew notes'}
export function settings(b,custom,open,commit,programme){
  const canLoad=custom
  open('Show details',`<form id="settingsForm">${custom?field('Band name','bandName',b.name):`<h3>${esc(b.name)}</h3>`}
    <p>Use a role or fictional name in the demo. These details appear on the printed rider.</p>
    <div class="filetools"><button type="button" id="download">${programme?.pair?'Save this act':'Save setup file'}</button>
    ${programme?.pair?'<button type="button" id="savePair">Save both acts</button>':''}
    ${canLoad?'<button type="button" id="loadFile">Open setup file</button><input type="file" accept=".json" hidden id="file">':''}</div>
    <p id="fileInfo" role="status">Save to this device. Reopen files in your own programme. Nothing is uploaded.</p>
    <h3>Whole programme</h3>
    ${Object.entries(showFields).map(([key,label])=>(key==='contact'?'<h3>This act</h3>':'')+field(label,key,b[key])).join('')}
    <p>The Lexington prohibits strobes. Discuss filming and recording in advance.</p>
    <button class="primary">Apply details</button></form>`)
  function draft(){
    return {...b, ...read(Object.keys(showFields)),name:custom?$('bandName').value.trim()||'My band':b.name}
  }
  $('download').onclick=()=>download(false)
  if($('savePair'))$('savePair').onclick=()=>download(true)
  function download(pair){
    const a=document.createElement('a')
    const current=draft()
    const data=pair?encodeProgramme({
      A:{...programme.pair.A,...heading(current)},
      B:{...programme.pair.B,...heading(current)},
      [programme.view]:current
    }):encode(current)
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
    a.download=pair?'backline-programme.json':'backline-setup.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    $('fileInfo').textContent='Download requested. Apply details to update this stage too.'
  }
  if(canLoad){
    const input=$('file')
    $('loadFile').onclick=()=>input.click()
    input.onchange=async()=>{
      const f=input.files[0]
      if(!f)return
      try{
        if(f.size>4000000)throw Error()
        const raw=await f.text()
        const pair=JSON.parse(raw).format==='backline-programme-v1'
        const setup=pair?decodeProgramme(raw):decode(raw)
        if(!$('settingsForm')?.contains(input)||!input.closest('dialog').open)return
        if(pair){
          if(!confirm('Replace the custom programme and its undo history with both acts from this file?'))return
          return programme.load(setup)
        }
        if(programme.pair&&JSON.stringify(setup.stage)!==JSON.stringify(b.stage)){
          $('fileInfo').textContent='This act uses a different stage. Match the shared layout first or open a two-act programme file.'
          return
        }
        if(programme.pair)Object.assign(setup,heading(b))
        if(b.items.length&&!confirm('Replace this stage with the file? You can undo this.'))return
        commit(()=>{for(const key of Object.keys(b))delete b[key]; Object.assign(b,setup)},'Setup loaded from this device.')
      }catch{
        if($('fileInfo'))$('fileInfo').textContent='Could not open that setup. Choose a Backline JSON file under 4 MB.'
      }
      input.value=''
    }
  }
  $('settingsForm').onsubmit=e=>{
    e.preventDefault()
    commit(()=>Object.assign(b,draft()),'Show details updated.')
  }
}
function table(head,rows){
  if(!rows.length)return '<p>Nothing entered yet.</p>'
  return `<div class="riderTable"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((v,i)=>`<td data-label="${head[i]}">${esc(v||'—')}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`
}
export function power(b){
  const t=totals(b)
  return `<h3>Power requests</h3><p>${t.sockets} sockets requested · ${Number(t.watts.toFixed(2))} W entered. Missing wattage for ${t.unrated} powered devices. Unknown socket counts for ${t.missing.length} devices.</p>
    ${table(['Device','Position','Sockets','Input watts','Power supply'],[...t.requested,...t.missing].map(i=>[i.name,positionName(b,i),i.sockets||'Check',i.watts||'Check',i.supply]))}
    <p>${supplyText} <a href="${source}" target="_blank" rel="noreferrer">Venue spec, page 2 ↗</a></p>`
}
export function inputs(b){
  const {sources}=totals(b)
  return `<h3>${sources.length} proposed sound inputs</h3><p>Each row is one signal for the sound desk. The engineer confirms patch numbers and phantom power.</p>`+
    table(['Channel','Source','Player','Mic or cable','Phantom'],sources.map(s=>[s.patch,s.source,s.player,s.link,phantom[s.phantom]||'Check']))+
    b.items.filter(i=>i.noInput).map(i=>'<p>'+esc(i.name)+' needs no sound input.</p>').join('')
}
export function monitors(b,label){
  return `<h3>What each player hears</h3><p>${mixSummary(b)} independent stage speaker mixes requested. The venue lists four. Confirm speaker placement separately.</p>`+
    table(['Player','Listening setup','Preference'],b.items.filter(isPerson).map(i=>[i.name+(i.guest?' (last two songs)':''),label(b,i),i.monitorNote]))
}
export function rider(b,label,includeQuestions=true){
  const open=[...warnings(footprint(b.stage),b.items),...questions(b)]
  const info=Object.entries(showFields).filter(([key])=>b[key])
  return `<section class="bandPage"><h2>${esc(b.name)}</h2>
    ${info.length?table(['Show details','Plan'],info.map(([k,t])=>[t,b[k]])):''}
    ${includeQuestions&&open.length?'<h3>Open decisions</h3><ul>'+open.map(q=>`<li>${esc(q)}</li>`).join('')+'</ul>':''}
    ${layoutReport(b,table)}
    ${table(['On stage','Position','Used by','Supply'],b.items.map((i,n)=>[n+1+'. '+i.name,positionName(b,i),b.items.find(p=>p.id===i.player)?.name,isPerson(i)?(i.guest?'Guest, last two songs':'Performer'):supplyGroup(b,i)]))}
    <h3>Device specifications</h3>
    ${table(['Device','Model','Substitution','Connection','Notes'],b.items.filter(i=>!isPerson(i)).map(i=>[i.name,i.model||'Confirm',specs[i.substitute||'unknown'],i.connection,[i.supply,i.details].filter(Boolean).join(' · ')]))}
    ${inputs(b)}${monitors(b,label)}${power(b)}</section>`
}
