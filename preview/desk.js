import {isPerson,totals,mixSummary,supplyGroup} from './model.mjs'
import {positionName} from './layoutUI.js'
import {instrument} from './instruments.js'
import {search} from './search.mjs'

const paths={
  home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  gear:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5v4',
  stage:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  swap:'M3 7h17l-4-4m4 14H3l4 4',
  file:'M6 2h8l5 5v15H5V2zM13 2v6h6M9 12h6m-6 4h6',
  people:'M14 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M8 3a4 4 0 100 8 4 4 0 000-8m8 0a4 4 0 010 8m1 3a5 5 0 015 5v2',
  review:'M3 4h18v16H3zM7 9l1 1 2-2m3 1h4M7 15l1 1 2-2m3 1h4',
  menu:'M3 5h18M3 12h18M3 19h18',
  undo:'M8 4L3 9l5 5M4 9h10a6 6 0 010 12h-2',
  edit:'M14 5l5 5M3 21l5-1L21 7l-4-4L4 16z',
  search:'M18 10.5a7.5 7.5 0 11-15 0 7.5 7.5 0 1115 0M16 16l5 5',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1116 0M15 10a3 3 0 11-6 0 3 3 0 016 0',
  time:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 6v6l4 2',
  arrow:'M5 12h14m-6-6 6 6-6 6',next:'M9 6l6 6-6 6',plus:'M12 4v16M4 12h16',
  size:'M3 5h18v14H3zM8 5v5m4-5v3m4-3v5',
  mic:'M8 6a4 4 0 018 0v5a4 4 0 01-8 0zM5 10v1a7 7 0 0014 0v-1M12 18v4M8 22h8',
  sound:'M3 9v6m5-10v14m5-16v18m5-15v12m4-8v4',
  drum:'M3 8a9 3.5 0 1018 0 9 3.5 0 10-18 0v9a9 3.5 0 0018 0V8M7 11l2 9 4-8 4 8 2-10M12 8l8-6',
  check:'M4 12l5 5L20 6',add:'M4 4h16v16H4zM12 8v8M8 12h8',
  calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18'
}
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const $=id=>document.getElementById(id)
const pages={home:'Show overview',gear:'Gear list',stage:'Stage plot',swap:'Changeover',review:'Needs review',riders:'Artist riders'}
const artwork=key=>key==='B'?'<img class="cover" src="midnight.svg" alt="">':'<img class="cover" src="satellite.svg" alt="">'
const sentence=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
const blanks=text=>`<p class="emptyState">${text}</p>`
const button=(page,label)=>`<button class="jump" data-page="${page}">${label}${icon('arrow')}</button>`
function art(key,custom){
  return custom?`<span class="cover initial">${key==='mine'?'A':key}</span>`:artwork(key)
}

export function setupDesk(){
  for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
  $('menu').onclick=()=>toggleMenu(!document.body.classList.contains('menuOpen'))
  document.addEventListener('keydown',e=>{
    if(!document.body.classList.contains('menuOpen'))return
    if(e.key==='Escape'){toggleMenu(false);$('menu').focus()}
    if(e.key==='Tab'){
      const buttons=$('rail').querySelectorAll('button')
      const first=buttons[0],last=buttons[buttons.length-1]
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  })
  document.addEventListener('click',e=>{
    if(!e.target.closest('#menu'))toggleMenu(false)
  })
}
function toggleMenu(open){
  document.body.classList.toggle('menuOpen',open)
  $('menu').setAttribute('aria-expanded',open)
  if(open)$('rail').querySelector('button').focus()
}
function poster({acts,custom,key}){
  const b=acts[key], title=b.event||'The Lexington'
  return `<section class="poster">
    <img src="soundcheck.png" alt="" fetchpriority="high">
    <div><h1>${escape(title)}</h1>
    ${custom?'':'<p>See who brings what, spot missing gear and plan the changeover.</p>'}
    <div class="facts"><span>${icon('pin')}${b.event?'The Lexington, London':'London, UK'}</span>
    ${b.date?`<span>${icon('calendar')}${escape(b.date)}</span>`:''}
    <span>${icon('people')}${sentence(Object.keys(acts).length,'act')}</span>
    ${acts.B?'<span>'+icon('time')+'15 min target</span>':''}</div>
    <button data-do="details" class="inkButton">${icon('edit')} Show details</button></div>
  </section>`
}
function order({acts,custom}){
  const rows=Object.entries(acts).map(([key,b],index)=>{
    const sub=[b.set,sentence(b.items.filter(isPerson).length,'performer'),sentence(totals(b).sources.length,'input')].filter(Boolean)
    return `<button class="actRow" data-artist="${key}">
      <span class="orderNo">0${index+1}</span>${art(key,custom)}
      <span><strong>${escape(b.name)}</strong><em>${sub.map(escape).join(' / ')}</em></span>${icon('next')}
    </button>`
  })
  return `<section class="run"><div class="sectionLine"><h2>Running order</h2>${custom&&!acts.B?'<button data-do="second">+ Add act</button>':button('stage','Stage plot')}</div>
    ${rows.join('<button class="interlude" data-page="swap">'+icon('swap')+'15 min changeover</button>')}
    ${!acts.B?'<button class="emptyState" data-do="people">Add performers</button>':''}
  </section>`
}
function calls({tasks,acts},compact){
  return `<section class="calls">${compact?`<div class="sectionLine"><h2>Needs review <span class="badge">${tasks.length}</span></h2>${button('review','View all')}</div>`:''}
    ${tasks.slice(0,compact?3:undefined).map((d,i)=>{
      let title=d.action==='mix'?d.title.replace('mixes','monitor mixes'):d.title
      if(d.action==='supply'&&d.item.kind==='cymbals'&&d.item.name==='Cymbals'){
        title=d.item.declined?'Find another source for cymbals':'Who brings the cymbals?'
      }
      const symbol=d.action==='mix'?'sound':d.action==='layout'?'size':d.item?.kind==='cymbals'?'drum':'gear'
      return `<button class="call" data-task="${i}"><span class="stamp ${symbol}">${icon(symbol)}</span><span>
      <strong>${escape(title)}</strong><em>${escape(d.key?acts[d.key].name:'Shared stage')} / ${escape(d.role)}</em>
      ${compact?'':'<span class="reason">'+escape(d.why)+'</span>'}</span>${icon('next')}</button>`
    }).join('')||blanks('No open decisions. Production still checks supply, timing and coverage.')}
  </section>`
}
function allGear({acts}){
  return Object.entries(acts).flatMap(([key,b])=>b.items.filter(i=>!isPerson(i)).map(i=>({key,b,i,group:supplyGroup(b,i)})))
}
export function gearRows(ctx){
  const {acts,key,filter,query,chosen}=ctx
  let data=allGear(ctx).filter(r=>(filter==='All'||r.group===filter)&&(!chosen||r.key===chosen))
  if(query){
    const matches=search(query,acts,key).filter(r=>r.action==='edit')
    data=matches.map(m=>{
      const row=data.find(r=>r.key===m.key&&r.i.id===m.id)
      return row&&{...row,why:m.why}
    }).filter(Boolean)
  }
  if(!data.length)return blanks(query?'No matching gear on stage. Search the catalogue to add a product.':'No gear in this group.')
  return `<div class="headRow"><span>Equipment</span><span>Artist</span><span>Supply</span><span>Position</span><span></span></div>`+
    data.map(({key,b,i,group,why})=>`<button class="gearRow" data-key-act="${key}" data-equipment="${i.id}">
      <span class="gearName">${instrument(i.shape||i.kind,false)}<span><strong>${escape(i.name)}</strong>
      <em>${escape(i.model||i.connection||'')}</em>${why?'<em>'+escape(why)+'</em>':''}</span></span>
      <span class="gearAct">${escape(b.name)}</span>
      <span class="supply ${group.split(' ')[0]}">${({Bring:'Artist brings','Ask venue':'Venue request',Decide:'Unresolved'})[group]}</span>
      <span class="pos">${escape(positionName(b,i))}</span>${icon('next')}</button>`).join('')
}
function manifest(ctx){
  const {acts,filter,chosen,query}=ctx
  const rows=allGear(ctx)
  return `<section class="manifest">
    <div class="sectionLine"><h2>Gear list <span class="count">${rows.length}</span></h2>
    <div class="inline"><button class="plain" data-do="catalogue">${icon('search')} Catalogue</button><button class="inkButton" data-do="addGear">${icon('plus')} Add gear</button></div></div>
    <div class="filterBar"><div class="segments">${['All','Bring','Ask venue','Decide'].map((g,n)=>`<button data-filter="${g}" aria-pressed="${filter===g}">${['All gear','Artist brings','Venue requests','Unresolved'][n]}</button>`).join('')}</div>
    <div class="gearSearch">${acts.B?`<select id="scope" aria-label="Filter gear by artist"><option value="">Both acts</option>${Object.entries(acts).map(([k,b])=>`<option value="${k}" ${chosen===k?'selected':''}>${escape(b.name)}</option>`).join('')}</select>`:''}
    <label>${icon('search')}<input type="search" id="gearQuery" maxlength="80" aria-label="Filter gear" placeholder="Find on stage" value="${escape(query)}"></label></div></div>
    <div id="gearRows">${gearRows(ctx)}</div></section>`
}
function riderSheet(ctx){
  const {acts,key,custom}=ctx,b=acts[key]
  const people=b.items.filter(isPerson)
  return `<section class="artist">
    <div class="artistHead">${art(key,custom)}<div><h1>${escape(b.name)}</h1><p>${sentence(people.length,'performer')} / ${sentence(totals(b).sources.length,'input')} / ${mixSummary(b)} monitor mixes</p></div>
    <button data-do="details">Act details</button><button data-do="stage" class="inkButton">${icon('stage')} Stage plot</button></div>
    <div class="sheetLinks">${[['Load-in',b.load],['Soundcheck',b.check],['Set',b.set],['Contact',b.contact]].map(([n,v])=>`<button data-do="details"><em>${n}</em>${escape(v||'Add details')}</button>`).join('')}</div>
    ${ctx.tasks.some(d=>d.key===key)?'<div class="artistTasks"><h2>Needs review</h2>'+ctx.tasks.map((d,n)=>d.key===key?`<button class="task" data-task="${n}">${icon('review')}${escape(d.title)}<b>${escape(d.role)}</b>${icon('next')}</button>`:'').join('')+'</div>':''}
    <div class="duo"><section><div class="sectionLine"><h2>Lineup</h2><button data-do="people">+ Add person</button></div>
    ${people.map(i=>`<button class="call" data-key-act="${key}" data-equipment="${i.id}">${icon('mic')}<span><strong>${escape(i.name)}</strong><em>${escape(positionName(b,i))} / ${sentence(i.sounds.length,'input')}${i.guest?' / Last two songs':''}</em></span>${icon('next')}</button>`).join('')||blanks('Add the first performer to start a rider.')}
    <div class="inline"><button data-do="guest">+ Guest sax</button><button data-do="inputs">Sound inputs</button><button data-do="mixes">Monitoring</button><button data-do="power">Power</button></div></section>
    <section><div class="sectionLine"><h2>Packing list</h2><button data-do="addGear">+ Add gear</button></div>
    ${['Bring','Ask venue','Decide'].map(g=>{
      const names=b.items.filter(i=>!isPerson(i)&&supplyGroup(b,i)===g).map(i=>i.name)
      return `<button class="call" data-do="pack">${icon('gear')}<span><strong>${g} (${names.length})</strong><em>${escape(names.join(', ')||'None')}</em></span>${icon('next')}</button>`
    }).join('')}</section></div></section>`
}
export function drawDesk(ctx){
  const {page,key,acts,tasks,custom}=ctx
  $('pageName').textContent=pages[page]
  $('sections').innerHTML=Object.entries(pages).filter(([p])=>p!=='swap'||acts.B).map(([p,title])=>
    `<button data-page="${p}" ${page===p?'aria-current="page"':''}>${icon(p==='riders'?'file':p)}${title}${p==='review'?'<span class="badge">'+tasks.length+'</span>':''}</button>`).join('')
  $('artists').innerHTML='<h2>Artists</h2>'+Object.entries(acts).map(([k,b])=>
    `<button data-artist="${k}" ${key===k&&page==='riders'?'aria-current="true"':''}>${art(k,custom)}<span>${escape(b.name)}</span></button>`).join('')+
    (!acts.B?'<button data-do="second">'+icon('plus')+'Add second act</button>':'')
  const editing=page==='stage'||page==='swap'
  $('editorSpace').hidden=!editing
  $('desk').hidden=editing
  $('desk').innerHTML=editing?'':page==='home'?poster(ctx)+'<div class="duo">'+order(ctx)+calls(ctx,true)+'</div>'+manifest(ctx):
    page==='gear'?manifest(ctx):page==='riders'?riderSheet(ctx):
    '<h1>Needs review</h1><p>Choose a question to update the plan.</p>'+calls(ctx,false)
}
