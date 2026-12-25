import {standard,footprint,overlay,contains,outline,worldPoint,localPoint,location} from './layout.mjs'
import {audience} from './crowd.js'
import * as T from './vendor/three.module.min.js'
import {buildObject,box,ball,group,rod,cyl} from './objects.js'
import {point,isPerson,zoneAt,places,instruments} from './model.mjs'

const V=(...v)=>new T.Vector3(...v)
const angles={Stage:[-16,23],Front:[0,14],Back:[180,17],Left:[-90,22],Right:[90,22],Top:[0,90],Audience:[0,5]}
const deg=Math.PI/180
function set(parent){
  const base=group(parent), wall=group(parent), crowd=group(parent), lightRig=group(parent)
  box(base,0x1a1e30,0,-.257,0,8.4,.49,5.29)
  for(let z=0;z<18;z++)box(base,z%3?0x35394a:0x383c4b,0,-.018,(z-8.5)*.288,8.33,.027,.282)
  for(let j=0;j<7;j++){
    box(base,0x171927,(j-3)*1.18,-.26,2.657,1.157,.36,.028)
    for(const s of [-1,1])box(base,0xd39b5f,(j-3)*1.18+s*.45,-.22,2.679,.085,.03,.016)
  }
  const bright=(mesh,color)=>{
    mesh.material=new T.MeshBasicMaterial({color})
    return mesh
  }
  for(const s of [-1,1]){
    bright(box(base,0,s*4.13,.007,0,.026,.01,5.15),0x79a6c6)
    bright(box(base,0,0,.007,s*2.55,8.28,.01,.024),0xffbe72)
    for(const z of [-1,1]){
      box(base,0xf7ac51,s*3.95,.012,z*2.394,.293,.013,.036)
      box(base,0xf7ac51,s*4.08,.012,z*2.26,.036,.013,.29)
    }
  }
  // All scenery is illustrative, independent of the editable rider inventory.
  box(wall,0x101222,0,1.42,-3.08,11,5,.09)
  for(let j=-24;j<=24;j++)cyl(wall,0x292340,j*.205,1.68,-2.956,.135,4.6)
  for(let j=-8;j<=8;j++){
    const h=1.45+Math.cos(j*1.28)*.37
    bright(box(wall,0,j*.492,h/2+.06,-2.79,.021,h,.019),j%3===0?0xff9556:0x9784ff)
  }
  for(const s of [-1,1]){
    for(const x of [3.93,4.23])rod(lightRig,0x5a6474,[s*x,0,-2.54],[s*x,3.45,-2.54],.039)
    for(let i=0;i<10;i++)rod(lightRig,0x697283,[s*3.93,i*.338,-2.54],[s*4.23,(i+1)*.338,-2.54],.019)
  }
  for(const h of [3.13,3.46])rod(lightRig,0x697283,[-4.23,h,-2.54],[4.23,h,-2.54],.042)
  for(let i=-10;i<10;i++)rod(lightRig,0x526070,[i*.419,3.13,-2.54],[(i+1)*.419,3.46,-2.54],.024)
  const tex=document.createElement('canvas')
  tex.width=tex.height=128
  const ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [s,c] of [[0,'#fff'],[.15,'#ffffffbc'],[.5,'#ffffff33'],[1,'#ffffff00']])grad.addColorStop(s,c)
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  const glow=new T.CanvasTexture(tex)
  for(let i=-3;i<=3;i++){
    const x=i*1.18,col=i%2?0xff9948:0x9882ff
    const lamp=group(lightRig,x,2.906,-2.41)
    lamp.rotation.x=.86
    cyl(lamp,0x272732,0,0,0,.176,.41)
    bright(cyl(lamp,0,0,.219,0,.148,.024),col)
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:col,opacity:.81,blending:T.AdditiveBlending,depthWrite:false}))
    halo.scale.setScalar(1.48)
    halo.position.y=.25
    lamp.add(halo)
    const beam=new T.Mesh(new T.CylinderGeometry(.114,.85,3.7,18,1,true),
      new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(col)}},transparent:true,depthWrite:false,
        blending:T.AdditiveBlending,side:T.DoubleSide,
        vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'uniform vec3 tint; varying vec2 v;void main(){gl_FragColor=vec4(tint,0.085*v.y*v.y);}' }))
    beam.position.set(x*.92,1.497,-1.12)
    beam.rotation.x=-.758;beam.rotation.z=-i*.046
    lightRig.add(beam)
    const spot=new T.Mesh(new T.PlaneGeometry(3.7,3.7),new T.MeshBasicMaterial({map:glow,transparent:true,color:col,opacity:.37,depthWrite:false,blending:T.AdditiveBlending}))
    spot.rotation.x=-Math.PI/2
    spot.position.set(x*.89,.017,-.08)
    base.add(spot)
  }
  return {base,wall,crowd,lightRig,glow}
}
export function createScene(el,events){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','Interactive 3D stage. Use the item list to edit by keyboard.')
  el.prepend(canvas)
  const world=new T.Scene(), foreground=new T.Scene()
  const {base,wall,crowd,lightRig,glow}=set(world)
  world.add(new T.HemisphereLight(0xfff0ed,0x93869e,1.43))
  for(const [c,p,intensity] of [[0xffe0bb,[-4,7,4],2.1],[0x8d9aff,[5,4,-4],3.2],[0xff9564,[-6,4,-2],1.42]]){
    const light=new T.DirectionalLight(c,intensity)
    light.position.set(...p)
    world.add(light)
  }
  // Show the moving item above any performers that would obscure the drop.
  for(const light of world.children.filter(child=>child.isLight))foreground.add(light.clone())
  const ray=new T.Raycaster(), floor=new T.Plane(V(0,1,0),0)
  const shadowMat=new T.MeshBasicMaterial({map:glow,color:0x090617,transparent:true,opacity:.94,depthWrite:false})
  const shadowPlane=new T.PlaneGeometry(1,1)
  let camera,view='Stage',band,zoom=1,drag=null,layer='Stage',hover=null
  const marker=new T.Mesh(new T.RingGeometry(.31,.363,40),new T.MeshBasicMaterial({color:0xffca63,depthTest:false,transparent:true,opacity:.93}))
  marker.rotation.x=-Math.PI/2
  marker.renderOrder=10
  marker.visible=false
  foreground.add(marker)
  const objects=new Map()
  function discard(g){
    g.removeFromParent()
    for(const part of g.children)if(part.isInstancedMesh)part.dispose()
  }
  function entryHeight(item){
    const kind=item.shape||item.kind
    if(['electric','acoustic','bassGuitar','cymbals'].includes(kind))return 1.42
    if(kind==='backing-stand'||kind==='mic')return 1.64
    return 1.02
  }
  const redraw=()=>{
    if(!camera||!band||!el.clientWidth) return
    renderer.render(world,camera)
    if(marker.visible){
      renderer.autoClear=false
      renderer.clearDepth()
      renderer.render(foreground,camera)
      renderer.autoClear=true
    }
    const placed=[]
    for(const {tag,g,item} of objects.values()){
      const person=isPerson(item)
      const standalone=Object.hasOwn(instruments,item.kind)&&!item.id.startsWith('A-')&&!item.id.startsWith('B-')
      const power=layer==='Power'
      const visible=layer==='Hide'?false:power?!person&&item.sockets!=='0':
        layer==='Gear'?!person:person||standalone||hover===item.id
      tag.hidden=!visible||marker.visible&&item.id!==drag?.id
      if(tag.hidden)continue
      const pos=g.position.clone()
      pos.y+=elevation>73?0:person?1.99:entryHeight(item)
      if(item.kind==='drums'&&elevation<=73)pos.y=g.position.y+1.85
      pos.project(camera)
      if(Math.abs(pos.x)>1.06||Math.abs(pos.y)>1.09){tag.hidden=true;continue}
      const w=el.clientWidth,h=el.clientHeight
      const label=power?item.name+' · '+(item.sockets?item.sockets+' plug'+(item.sockets==='1'?'':'s'):'?'):
        layer==='Gear'&&!Object.hasOwn(instruments,item.kind)?(item.model||item.name):item.name
      if(tag.textContent!==label)tag.textContent=label
      tag.classList.toggle('highlight',item.id===hover)
      const tw=tag.offsetWidth/2+3
      const x=Math.max(tw,Math.min(w-tw,(1+pos.x)*w/2)), y0=Math.round((1-pos.y)*h/2+(elevation>73?22:-13))
      const pitch=tag.offsetHeight+2
      const valid=y=>clamp(y,pitch/2,h-pitch/2)
      let y=valid(y0)
      for(let i=0;i<12&&placed.some(p=>Math.abs(p.x-x)<p.tw+tw&&Math.abs(p.y-y)<pitch);i++){
        y=valid(y0+(i%2?-1:1)*pitch*(1+Math.floor(i/2)))
      }
      tag.style.transform='translate3d('+Math.round(x-tw+3)+'px,'+Math.round(y-tag.offsetHeight/2)+'px,0)'
      placed.push({x,y,tw})
    }
  }
  // Keep the current preset's framing during an orbit. Crossing a compass
  // direction must not change the camera scale, projection or centre.
  let azimuth=angles.Stage[0], elevation=angles.Stage[1]
  let free=false, pixelsToUnits=1, frame=0
  const offset=V(0,0,0)
  const clamp=T.MathUtils.clamp
  function requestDraw(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;redraw()})
  }
  let layout=standard,plan=footprint(),signature=''
  const extras=group(world)
  function arrange(next){
    const key=JSON.stringify(next)
    if(signature===key)return
    signature=key
    layout=next
    plan=footprint(layout)
    const {main,all}=plan
    const sx=main.width/standard.width,sz=main.depth/standard.depth
    base.scale.set(sx,1,sz)
    const rear=plan.minZ+standard.depth/2
    for(const part of [wall,lightRig]){
      part.scale.x=sx
      part.position.z=rear
    }
    // Only geometry owned by the previous layout is released here. Items,
    // base lighting and materials shared by the instrument library stay put.
    for(const root of [extras,crowd]){
      const materials=new Set()
      root.traverse(m=>{
        if(m.isInstancedMesh)m.dispose()
        if(m.geometry)m.geometry.dispose()
        if(m.material)materials.add(m.material)
      })
      for(const m of materials)m.dispose()
      root.clear()
    }
    for(const p of all.slice(1)){
      const keep=p.edge==='clear', raised=p.edge==='riser'
      const top=keep?.045:raised?p.rise:0
      const shape=new T.Shape(outline(p).map(([x,z])=>new T.Vector2(x,-z)))
      const geo=new T.ExtrudeGeometry(shape,{depth:keep?.012:raised?p.rise:.5,bevelEnabled:false})
      geo.rotateX(-Math.PI/2)
      const surface=new T.Mesh(geo,new T.MeshStandardMaterial({
        color:keep?0xdf4c49:raised?0x566782:0x41485e,transparent:keep,opacity:keep?.68:1
      }))
      surface.position.set(p.x,keep?.033:raised?0:-.5,p.z)
      extras.add(surface)
      const path=outline(p).map(([x,z])=>V(x+p.x,top+.012,z+p.z))
      extras.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({color:keep?0xff8078:raised?0x91dbff:0xffc65a})))
      if(!overlay(p)){
        const lines=[]
        for(let dz=.30;dz<p.depth-.05;dz+=.30){
          const radius=(p.width/2-.02)*(p.curve?Math.sqrt(1-(dz/p.depth)**2):1)
          const z=p.z-p.depth/2+dz
          lines.push(V(p.x-radius,.006,z),V(p.x+radius,.006,z))
        }
        extras.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0x30364a})))
      }
    }
    const fans=(x,z,rotation,length)=>{
      const block=audience(crowd,length)
      block.position.set(x,0,z)
      block.rotation.y=rotation
    }
    crowd.position.y=layout.height===null?0:1.765-layout.height
    if(layout.audience!=='sides')fans(plan.x,plan.maxZ,0,plan.width+(layout.audience==='front'?1.3:0))
    if(layout.audience==='all')fans(plan.x,plan.minZ,Math.PI,plan.width)
    if(layout.audience!=='front'){
      fans(plan.maxX,plan.z,Math.PI/2,plan.depth)
      fans(plan.minX,plan.z,-Math.PI/2,plan.depth)
    }
    offset.set(0,0,0)
    zoom=1
  }
  function position(node,coords,extra=0){
    const [x,z,y]=worldPoint(plan,coords)
    node.position.set(x,y+extra,z)
  }
  function resize(){
    const w=el.clientWidth,h=el.clientHeight
    if(!w||!h)return
    const ratio=w/h, side=view==='Left'||view==='Right', top=view==='Top',audience=view==='Audience'
    const showCrowd=crowd.visible
    const wDeck=plan.width,dDeck=plan.depth
    const around=showCrowd&&layout.audience!=='front'
    const front=showCrowd&&layout.audience!=='sides'&&layout.audience!=='all'
    const dh=Math.max(0,...plan.surfaces.map(p=>p.rise))
    const stage=view==='Stage'
    const width=side?dDeck+(showCrowd?5.34:1.45):stage?
      Math.hypot(wDeck,dDeck)+.53+(around?2:0):wDeck+.88+(around&&top?5:0)
    const height=top?dDeck+(showCrowd?layout.audience==='all'?6.6:4.04:.62):
      side?2.87+wDeck*.375+dh:stage?
      (showCrowd?4.15:3.10)+dDeck*.39+wDeck*.109+dh:
      audience?3.57+dDeck*.087+dh:3.79+dDeck*.26+dh
    const span=Math.max(width,ratio*height)/zoom
    const depth=front?(top||side?1.72:stage?.73:0):0
    const target=V(plan.x,top?0:(audience?1.16:side&&showCrowd?.43:stage?1.13:.95)+dh/2,plan.z+depth).add(offset)
    const distance=audience?Math.max(10,Math.hypot(wDeck,dDeck)):Math.max(22,Math.hypot(wDeck,dDeck)*1.2)
    pixelsToUnits=span/w
    if(audience){
      if(!camera?.isPerspectiveCamera)camera=new T.PerspectiveCamera(40,ratio,.1,220)
      camera.aspect=ratio
      camera.fov=2*Math.atan(span/(2*distance*ratio))/deg
    }else{
      if(!camera?.isOrthographicCamera)camera=new T.OrthographicCamera(-1,1,1,-1,.1,220)
      camera.left=-span/2;camera.right=span/2
      camera.top=span/(2*ratio);camera.bottom=-camera.top
    }
    const a=azimuth*deg,e=elevation*deg
    camera.position.copy(target).add(V(distance*Math.sin(a)*Math.cos(e),distance*Math.sin(e),distance*Math.cos(a)*Math.cos(e)))
    camera.up.set(-Math.sin(a)*Math.sin(e),Math.cos(e),-Math.cos(a)*Math.sin(e))
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    wall.visible=layout.audience!=='all'&&layout.audience!=='sides'&&Math.cos(a)>.12&&elevation<76
    lightRig.visible=wall.visible&&elevation<56
    if(canvas.clientWidth!==w||canvas.clientHeight!==h||!canvas.style.width)renderer.setSize(w,h,true)
    requestDraw()
  }
  function preset(name){
    view=name
    ;[azimuth,elevation]=angles[view]
    offset.set(0,0,0)
    zoom=1
    free=false
    events.view(name)
    resize()
    // A camera switch changes the hit targets. Commit labels and geometry
    // together before the next pointer event can pick the previous view.
    cancelAnimationFrame(frame)
    frame=0
    redraw()
  }
  function changeView(){
    if(!free)events.view('Free')
    free=true
    resize()
  }
  let spin=0
  function pause(){
    if(!spin)return
    cancelAnimationFrame(spin)
    spin=0
    events.orbit(false)
  }
  function toggleOrbit(){
    if(spin)return pause()
    if(!camera||!band||touches.size||preview)return
    // A full turn needs space for the stage diagonal. Keep the current
    // direction while returning to a centred, elevated camera.
    view='Stage'
    offset.set(0,0,0)
    elevation=clamp(elevation,22,32)
    zoom=.95
    events.orbit(true)
    let last=performance.now()
    function turn(now){
      azimuth=(azimuth+Math.min(now-last,80)*.018)%360
      last=now
      changeView()
      spin=requestAnimationFrame(turn)
    }
    spin=requestAnimationFrame(turn)
  }
  function pan(x,y){
    const delta=V(-x,y,0).applyQuaternion(camera.quaternion).multiplyScalar(pixelsToUnits)
    offset.add(delta).clampLength(0,Math.max(4.8,plan.width/2,plan.depth/2))
  }
  function magnify(factor,from,to=from){
    const next=clamp(zoom*factor,.55,3.5)
    if(from){
      // Keep the same world point beneath the pointer or pinch centre.
      const r=canvas.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2
      pan((to.x-cx)*zoom/next-(from.x-cx),(to.y-cy)*zoom/next-(from.y-cy))
    }
    zoom=next
  }
  function zoomBy(factor){
    if(!factor)return preset(view)
    magnify(factor)
    resize()
  }
  function sync(next){
    band=next
    arrange(band.stage||standard)
    const appearance=item=>{
      const shape=item.shape||item.kind
      if(shape!=='keyboard')return shape
      const [x,z]=point(item)
      return band.items.some(i=>i.kind==='keyboard-stand'&&item.section===i.section&&Math.hypot(point(i)[0]-x,point(i)[1]-z)<.2)?'keyboardOnStand':'keyboard'
    }
    for(const [id,entry] of objects) if(!band.items.some(i=>i.id===id&&entry.shape===appearance(i))){
      discard(entry.g);entry.tag.remove();objects.delete(id)
    }
    for(const item of band.items){
      if(!objects.has(item.id)){
        const shape=appearance(item)
        const g=buildObject({...item,separateStand:shape==='keyboardOnStand'})
        const shadow=new T.Mesh(shadowPlane,shadowMat)
        shadow.rotation.x=-Math.PI/2
        shadow.position.set(0,.027,0)
        shadow.scale.set(isPerson(item)?1.33:1.56,.92,1)
        g.add(shadow);world.add(g)
        g.userData.key=item.id
        const tag=document.createElement('button')
        tag.className='tag'
        tag.dataset.key=item.id
        tag.onclick=e=>{if(e.detail===0) events.edit(item.id)}
        el.append(tag)
        objects.set(item.id,{g,tag,shape})
      }
      const entry=objects.get(item.id)
      entry.item=item
      position(entry.g,point(item))
      entry.g.rotation.y=(item.facing||0)*deg
    }
    resize()
  }
  function pointer(x,y){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-2*(y-r.top)/r.height},camera)
  }
  function hit(e){
    if(e.target.dataset.key)return e.target.dataset.key
    pointer(e.clientX,e.clientY)
    const hits=ray.intersectObjects([...objects.values()].map(v=>v.g),true)
    let node=hits.find(h=>h.object.material!==shadowMat)?.object
    while(node&&!node.userData.key)node=node.parent
    if(node)return node.userData.key
    // Thin stands and necks can be smaller than a fingertip.
    const r=canvas.getBoundingClientRect()
    let closest=null,dist=e.pointerType==='touch'?21:11
    for(const [id,{g,item}] of objects){
      const height=isPerson(item)?1.75:entryHeight(item)*.82
      for(const y of [.08,height*.5,height]){
        const pos=V(g.position.x,y,g.position.z).project(camera)
        const gap=Math.hypot(r.left+(pos.x+1)*r.width/2-e.clientX,r.top+(1-pos.y)*r.height/2-e.clientY)
        if(gap<dist){dist=gap;closest=id}
      }
    }
    return closest
  }
  function ground(x,y){
    pointer(x,y)
    for(const p of plan.surfaces){
      if(!p.rise)continue
      const q=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-p.rise),V())
      if(q&&contains(p,q.x,q.z))return localPoint(plan.main,q.x,q.z)
    }
    const q=ray.ray.intersectPlane(floor,V())
    if(!q)return null
    const p=plan.decks.find(d=>contains(d,q.x,q.z))
    return p?localPoint(p,q.x,q.z):null
  }
  // Clamp drops over a gap to the nearest projected edge, including curves.
  function dropPoint(x,y,moving=false){
    const r=canvas.getBoundingClientRect()
    if(!camera||!moving&&(x<r.left||x>r.right||y<r.top||y>r.bottom))return null
    const at=ground(x,y)
    if(at)return at
    let best=Infinity, nearest
    for(const deck of plan.decks){
      const corners=outline(deck).map(([xx,zz])=>{
        const q=V(deck.x+xx,0,deck.z+zz).project(camera)
        return [r.left+r.width*(1+q.x)/2,r.top+r.height*(1-q.y)/2]
      })
      for(let j=0;j<corners.length;j++){
        const [ax,ay]=corners[j], [bx,by]=corners[(j+1)%corners.length]
        const dx=bx-ax,dy=by-ay
        const f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1)
        const u=ax+f*dx,v=ay+f*dy,d=(u-x)**2+(v-y)**2
        if(d<best){best=d;nearest=[deck,u,v]}
      }
    }
    const [deck,u,v]=nearest
    pointer(u,v)
    const q=ray.ray.intersectPlane(floor,V())
    return q?localPoint(deck,q.x,q.z):null
  }
  let preview=null
  function mark(coords,kind){
    if(!coords&&!marker.visible&&!preview)return
    if(preview&&(!coords||preview.kind!==kind)){
      discard(preview.model)
      preview=null
    }
    marker.visible=!!coords
    if(coords){
      if(!preview&&kind){
        const model=buildObject({kind,shape:kind==='custom'?'case':undefined})
        preview={model,kind}
        foreground.add(model)
      }
      position(marker,coords,.035)
      if(preview)position(preview.model,coords)
    }
    requestDraw()
  }
  const touches=new Map()
  let pinch=null
  function fingers(){
    const [[x,y],[u,v]]=[...touches.values()]
    return {distance:Math.max(10,Math.hypot(x-u,y-v)),x:(x+u)/2,y:(y+v)/2}
  }
  function rollback(){
    if(drag?.id&&objects.has(drag.id)){
      const g=objects.get(drag.id).g
      if(g.parent===foreground)world.add(g)
      position(g,drag.origin)
    }
    drag=null
    hover=null
    el.classList.remove('tracking')
    marker.visible=false
    requestDraw()
  }
  function cancel(){
    touches.clear()
    pinch=null
    rollback()
  }
  el.oncontextmenu=e=>e.preventDefault()
  el.onpointerdown=e=>{
    if(!band||!camera||preview||e.button>2)return
    e.preventDefault()
    el.focus({preventScroll:true})
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,[e.clientX,e.clientY])
    if(touches.size>1){
      rollback()
      pinch=fingers()
      return
    }
    const translate=e.button!==0||e.shiftKey
    const id=translate||e.altKey?null:hit(e)
    const origin=id?point(objects.get(id).item):null
    const down=origin?objects.get(id).g.position.clone().project(camera):null
    const r=canvas.getBoundingClientRect()
    const anchor=down?[r.left+(1+down.x)*r.width/2,r.top+(1-down.y)*r.height/2]:null
    drag={id,translate,origin,anchor,start:[e.clientX,e.clientY],last:[e.clientX,e.clientY],pointer:e.pointerId}
    hover=id
    requestDraw()
  }
  function track(e){
    if(!touches.has(e.pointerId))return
    const x=e.clientX,y=e.clientY
    touches.set(e.pointerId,[x,y])
    if(pinch){
      if(touches.size===2){
        const next=fingers()
        magnify(next.distance/pinch.distance,pinch,next)
        pinch=next
        changeView()
      }
      return
    }
    if(!drag||drag.pointer!==e.pointerId)return
    const dx=x-drag.start[0],dy=y-drag.start[1]
    if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?7:4))return
    drag.moved=true
    el.classList.add('tracking')
    if(!drag.id){
      const mx=x-drag.last[0],my=y-drag.last[1]
      drag.last=[x,y]
      if(drag.translate)pan(mx,my)
      else{
        azimuth-=mx*260/el.clientWidth
        elevation=clamp(elevation+my*115/el.clientHeight,5,90)
      }
      changeView()
      return
    }
    const [ax,ay]=drag.anchor
    const next=dropPoint(ax+dx,ay+dy,true)
    if(!next)return
    drag.next=next
    const entry=objects.get(drag.id)
    if(entry.g.parent!==foreground)foreground.add(entry.g)
    position(entry.g,next)
    mark(next)
    const zone=location(plan,next,places[zoneAt(next)])
    if(zone!==drag.zone)events.hint('Moving '+entry.item.name+' · '+zone)
    drag.zone=zone
  }
  el.onpointermove=e=>{
    if(!band||!camera)return
    if(touches.size)return track(e)
    if(e.pointerType==='touch'||preview)return
    const id=hit(e)
    if(hover!==id){hover=id;requestDraw()}
  }
  el.onpointerup=e=>{
    if(!touches.has(e.pointerId))return
    track(e)
    const d=drag
    touches.delete(e.pointerId)
    if(pinch){
      if(!touches.size)pinch=null
      return
    }
    if(!d||d.pointer!==e.pointerId)return
    drag=null;marker.visible=false;hover=null
    el.classList.remove('tracking')
    requestDraw()
    if(d.next){
      world.add(objects.get(d.id).g)
      events.move(d.id,d.next)
    }
    else if(!d.moved&&d.id)events.edit(d.id)
    else if(!d.moved&&!d.translate){
      const p=ground(e.clientX,e.clientY)
      if(p)events.add(p)
    }
  }
  el.onpointercancel=cancel
  el.onlostpointercapture=e=>{if(touches.has(e.pointerId))cancel()}
  el.onpointerleave=()=>{if(!drag&&hover){hover=null;requestDraw()}}
  el.closest('.sceneFrame').addEventListener('wheel',e=>{
    if(!band||!camera)return
    e.preventDefault()
    pause()
    if(touches.size||preview)return
    const delta=e.deltaY*(e.deltaMode===1?16:1)
    magnify(Math.exp(-clamp(delta*(e.ctrlKey?.012:.0018),-.4,.4)),e)
    changeView()
  },{passive:false})
  el.onkeydown=e=>{
    if(e.key==='Escape'){cancel();events.hint('Movement cancelled.');return}
    if(touches.size)return
    const moves={ArrowLeft:[15,0],ArrowRight:[-15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}
    if(Object.hasOwn(moves,e.key)){
      e.preventDefault()
      const [dx,dy]=moves[e.key]
      azimuth+=dx;elevation=clamp(elevation+dy,5,90)
      changeView()
    }else if(e.key==='Home'){e.preventDefault();preset('Stage')}
    else if(['+','=','-'].includes(e.key))zoomBy(e.key==='-'?.8:1.25)
  }
  window.addEventListener('blur',()=>{pause();cancel()})
  new ResizeObserver(resize).observe(el)
  return {sync,dropPoint,mark,camera:preset,zoom:zoomBy,toggleOrbit,pause,
    layer(name){layer=name;requestDraw()},
    crowd(visible){crowd.visible=visible;resize()}
  }
}
