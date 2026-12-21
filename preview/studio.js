import {point,place,zoneAt,places,totals,mixes,isPerson} from './model.mjs'
import {location,footprint} from './layout.mjs'
const $=id=>document.getElementById(id)
let scene, camera='Stage', layer='People', fallback=false
let api
const guide=matchMedia('(pointer: coarse)').matches
  ?'Drag empty space to orbit · Drag items to move · Use two fingers to pan or zoom'
  :'Drag empty space to orbit · Drag items to move · Shift-drag to pan · Scroll to zoom'
const views=['Stage','Front','Back','Left','Right','Top','Audience','Plot']
const targetName=p=>location(footprint(api.current().stage),p,places[zoneAt(p)].toLowerCase())
function switcher(id,options,selected){
  $(id).innerHTML=options.map(o=>`<button data-choice="${o}" aria-pressed="${selected===o}">${o}</button>`).join('')
}
function refresh(){
  const band=api.current()
  const flat=!band||camera==='Plot'||fallback
  $('studio').hidden=!band||fallback
  $('flat').hidden=!flat
  $('tools').hidden=$('overview').hidden=!band
  $('layers').hidden=flat
  document.querySelector('.sceneFrame').hidden=flat
  $('settings').hidden=!band
  if(!band)return
  switcher('views',views,camera)
  switcher('layers',['People','Gear','Power','Hide'],layer)
  if(!flat)scene?.sync(band)
  const t=totals(band)
  $('overview').innerHTML=[
    ['inputs',t.sources.length,'Sound inputs'],['mixes',mixes(band).length+' / 4','Speaker mixes'],
    ['power',t.sockets,'Sockets requested'],['gear',band.items.filter(i=>!isPerson(i)).length,'Gear items']
  ].map(([id,n,text])=>`<button data-report="${id}"><strong>${n}</strong><span>${text} ↗</span></button>`).join('')
  if(layer==='Power'&&!flat){
    $('overview').insertAdjacentHTML('beforeend',`<p>${t.watts} W entered · ${t.unrated} missing ratings · ${t.missing.length} devices with unknown socket needs. Venue confirmation required.</p>`)
  }
}
function hint(msg){document.querySelector('.hint').textContent=msg}
export function studioUpdate(message){
  if(!api)return
  refresh()
  if(api.current()&&!fallback&&camera!=='Plot')hint(message||guide)
}
export function initStudio(callbacks){
  api=callbacks
  $('views').onclick=e=>{
    const name=e.target.closest('button')?.dataset.choice
    if(!name)return
    camera=name
    refresh()
    if(name!=='Plot') scene?.camera(name)
    hint(name==='Plot'?'Pick a spot to edit its contents.':guide)
  }
  $('resetView').onclick=()=>scene?.camera('Stage')
  $('orbit').onclick=()=>scene?.toggleOrbit()
  // Freeze the viewpoint before any edit, including drags from the palette.
  const pause=e=>{if(e.key==='Escape'||!e.target.closest?.('#orbit'))scene?.pause()}
  document.addEventListener('pointerdown',pause,true)
  document.addEventListener('keydown',pause,true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)scene?.pause()})
  $('layers').onclick=e=>{
    const name=e.target.closest('button')?.dataset.choice
    if(!name)return
    layer=name
    scene?.layer(name==='People'?'Stage':name)
    refresh()
  }
  $('crowd').onclick=()=>{
    const enabled=$('crowd').getAttribute('aria-pressed')!=='true'
    $('crowd').setAttribute('aria-pressed',enabled)
    $('crowd').querySelector('span').textContent=enabled?'on':'off'
    scene?.crowd(enabled)
  }
  $('zoom').onclick=e=>{if(e.target.dataset.zoom)scene?.zoom(Number(e.target.dataset.zoom))}
  $('inventory').onclick=()=>api.report('gear')
  $('overview').onclick=e=>{
    const type=e.target.closest('button')?.dataset.report
    if(type)api.report(type)
  }
  // Pointer capture lets the same palette support a mouse, a pen or touch.
  let drag,prevent=false
  $('notes').addEventListener('pointerdown',e=>{
    prevent=false
    const button=e.target.closest('[data-kind]')
    if(!button||e.button!==0||drag)return
    drag={button,x:e.clientX,y:e.clientY,id:e.pointerId}
    button.setPointerCapture(e.pointerId)
  })
  $('notes').addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
      drag.ghost=drag.button.cloneNode(true)
      drag.ghost.className='ghost'
      document.body.append(drag.ghost)
    }
    drag.ghost.style.transform=`translate(${e.clientX-48}px,${e.clientY-40}px)`
    const p=getPoint(e)
    const previewing=p&&camera!=='Plot'
    drag.ghost.hidden=!!previewing
    if(camera!=='Plot')scene?.mark(p,drag.button.dataset.kind)
    hint(p?'Drop at '+targetName(p):'Drag over the stage floor to place this item.')
  })
  function getPoint(e){
    const el=document.elementFromPoint(e.clientX,e.clientY)
    const spot=el?.closest('[data-spot]')
    if(spot)return point({zone:spot.dataset.spot})
    if(scene&&el?.closest('.sceneFrame'))return scene.dropPoint(e.clientX,e.clientY)
  }
  function cancel(){
    drag?.ghost?.remove()
    scene?.mark(null)
    drag=null
  }
  $('notes').addEventListener('pointercancel',cancel)
  $('notes').addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancel()})
  window.addEventListener('blur',cancel)
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){prevent=true;cancel();hint('Placement cancelled.')}})
  $('notes').addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.ghost)return cancel()
    const p=getPoint(e),kind=drag.button.dataset.kind
    prevent=true
    cancel()
    if(p)api.drop(kind,p)
    else hint('No change. Drop on the stage floor or tap the item to add it.')
  })
  $('notes').addEventListener('click',e=>{
    if(prevent&&e.detail>0){prevent=false;e.stopImmediatePropagation()}
  },true)
  refresh()
  import('./scene.js').then(({createScene})=>{
    scene=createScene($('scene'),{
      orbit:running=>{
        $('orbit').setAttribute('aria-pressed',running)
        $('orbit').textContent=running?'Ⅱ Pause':'▶ Orbit'
      },
      view:name=>{
        if(camera==='Plot')return
        camera=name
        for(const btn of $('views').children)btn.setAttribute('aria-pressed',btn.dataset.choice===name)
        $('resetView').hidden=name!=='Free'
        hint(guide)
      },
      edit:id=>api.edit(api.current().items.find(i=>i.id===id)),
      move:(id,p)=>{
        const item=api.current().items.find(i=>i.id===id)
        api.commit(()=>place(item,p),item.name+' moved to '+targetName(p)+'.')
      },
      add:p=>api.choose(zoneAt(p),p),hint
    })
    scene.crowd($('crowd').getAttribute('aria-pressed')==='true')
    refresh()
    if(camera!=='Plot')scene.camera(camera)
    scene.layer(layer==='People'?'Stage':layer)
  }).catch(err=>{
    console.warn('Stage rendering unavailable',err)
    fallback=true
    refresh()
    hint('3D needs WebGL. You can still edit the flat plot and the rider.')
  })
}
