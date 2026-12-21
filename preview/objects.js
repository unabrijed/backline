import * as T from './vendor/three.module.min.js'
import {isPerson} from './model.mjs'

const block=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,16,12)
const barrel=new T.CylinderGeometry(1,1,1,24)
const mats=new Map()
const metal=0xabb5c5, black=0x181b28, cream=0xf7eacd, gold=0xf5ac3b
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function part(g,geometry,c,x,y,z,w,h,d){
  if(!mats.has(c)) mats.set(c,new T.MeshStandardMaterial({color:c,metalness:c===metal||c===gold?.5:.04,roughness:.64}))
  const mesh=new T.Mesh(geometry,mats.get(c))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  g.add(mesh)
  return mesh
}
export const box=(g,c,x,y,z,w,h,d)=>part(g,block,c,x,y,z,w,h,d)
export const ball=(g,c,x,y,z,w,h=w,d=w)=>part(g,sphere,c,x,y,z,w,h,d)
export const cyl=(g,c,x,y,z,r,h)=>part(g,barrel,c,x,y,z,r,h,r)
export function rod(g,c,a,b,r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b)
  const mid=u.clone().lerp(v,.5)
  const obj=cyl(g,c,...mid.toArray(),r,u.distanceTo(v))
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  return obj
}
const faces={
  lead:[0x9a4f34,0x27182a,0xff664c],guitar:[0xefaf7b,0x43241e,0x387dbe],
  bass:[0xb26a42,0x221921,0x29ad91],drums:[0xedb48c,0x3b2438,0xe06a45],
  keys:[0x8e4d2e,0x281924,0x985be6],sax:[0xe6a17c,0xa14e26,0xed9f3b]
}
function person(g,k){
  const [skin,hair,shirt]=faces[k]||[0xbf7850,0x40262a,0xdf5892]
  const seated=k==='drums', strings=k==='bass'||k==='guitar', singing=k==='lead'||k==='vocals'
  const torso=group(g,0,seated?-.28:0,0)
  const jeans=k==='guitar'?0x30354b:0x202435
  for(const s of [-1,1]){
    const knee=[s*.17,seated?.5:.52,seated?.3:.035]
    const foot=[s*.2,.11,seated?.34:s*.08]
    rod(g,jeans,[s*.11,seated?.63:.92,0],knee,.099)
    rod(g,jeans,knee,foot,.079)
    ball(g,jeans,...knee,.093)
    ball(g,cream,foot[0],.068,foot[2]+.055,.104,.065,.164)
    ball(g,black,foot[0],.11,foot[2]+.04,.102,.07,.145)
  }
  if(seated){cyl(g,black,0,.56,0,.25,.08);cyl(g,metal,0,.29,0,.035,.57)}
  ball(torso,jeans,0,.904,0,.215,.145,.147)
  ball(torso,shirt,0,1.17,0,.237,.344,.152)
  cyl(torso,shirt,0,1.075,0,.211,.34).scale.z=.146
  cyl(torso,skin,0,1.49,0,.092,.19)
  const head=group(torso,0,1.67,0)
  head.rotation.y=k==='guitar'?.28:k==='bass'?-.24:0
  ball(head,skin,0,0,0,.202,.228,.196)
  ball(head,hair,0,.107,-.04,.222,.18,.213)
  ball(head,hair,0,.018,-.117,.211,.205,.117)
  for(const s of [-1,1]){
    ball(head,skin,s*.188,-.016,0,.042,.055,.038)
    ball(head,black,s*.074,.005,.183,.019,.025,.012)
    ball(head,hair,s*.076,.057,.179,.039,.009,.009)
  }
  ball(head,skin,0,-.042,.194,.035,.032,.031)
  ball(head,0x602b27,0,-.097,.174,.042,singing?.027:.009,.012)
  if(k==='lead'||k==='keys'){
    for(let j=0;j<10;j++){
      const a=j*.59
      ball(head,hair,Math.cos(a)*.195,.105+Math.sin(j)*.043,Math.sin(a)*.153-.058,.1,.135,.102)
    }
    ball(head,hair,0,.28,-.08,.125)
    for(const s of [-1,1]) ball(head,gold,s*.2,-.079,0,.021,.04,.021)
  } else if(k==='bass'||k==='drums'){
    ball(head,k==='bass'?0xd48a26:0x435b86,0,.157,-.017,.233,.159,.221)
    cyl(head,k==='bass'?0xf1ad41:0x5c789c,0,.127,0,.232,.077)
  }else ball(head,hair,-.092,.139,.105,.154,.087,.106).rotation.z=.3
  for(const s of [-1,1]){
    const shoulder=[s*.212,1.36,0]
    let elbow=[s*.33,1.07,.05], hand=[s*.32,.86,.12]
    if(strings) hand=s===1?[.43,1.2,.263]:[-.125,1.045,.306]
    if(k==='keys'){elbow=[s*.31,1.06,.11];hand=[s*.23,1.01,.39]}
    if(seated){elbow=[s*.34,1.12,.04];hand=[s*.235,1.2,.33]}
    if(singing&&s===-1){elbow=[-.32,1.28,.205];hand=[-.095,1.47,.29]}
    if(k==='sax') hand=[.05,1.19+s*.093,.277]
    ball(torso,shirt,...shoulder,.103)
    rod(torso,shirt,shoulder,elbow,.086)
    ball(torso,shirt,...elbow,.086)
    rod(torso,skin,elbow,hand,.064)
    ball(torso,skin,...hand,.075,.081,.072)
    if(seated) rod(torso,cream,hand,[s*.18,1.41,.69],.012)
  }
  if(singing){
    rod(torso,black,[-.17,1.39,.32],[0,1.555,.25],.028)
    ball(torso,metal,0,1.56,.247,.056)
  }
  if(strings) guitar(torso,k==='bass')
  if(k==='sax'){
    const horn=group(torso,.161,.706,.344)
    horn.scale.setScalar(.89)
    horn.rotation.y=-.58
    saxophone(horn)
  }
}
// Reuse the same carved body and fingerboard for instruments on stands
// and in players' hands. The long axis runs from the tail to the headstock.
const bodies=new Map()
function outline(type){
  if(bodies.has(type))return bodies.get(type)
  const s=new T.Shape()
  s.moveTo(0,0)
  if(type==='electric'||type==='bassGuitar'){
    s.bezierCurveTo(-.24,-.01,-.27,.14,-.195,.23)
    s.bezierCurveTo(-.126,.33,-.215,.364,-.166,.484)
    s.bezierCurveTo(-.128,.543,-.147,.355,-.04,.38)
    s.lineTo(.048,.4)
    s.bezierCurveTo(.15,.425,.073,.63,.174,.548)
    s.bezierCurveTo(.255,.466,.124,.34,.196,.233)
    s.bezierCurveTo(.288,.091,.21,0,0,0)
  }else{
    const waist=type==='violin'?.079:.109
    s.bezierCurveTo(-.195,0,-.26,.148,-.161,.246)
    s.bezierCurveTo(-waist,.303,-waist,.344,-.143,.395)
    s.bezierCurveTo(-.208,.5,-.098,.567,0,.56)
    s.bezierCurveTo(.098,.567,.208,.5,.143,.395)
    s.bezierCurveTo(waist,.344,waist,.303,.161,.246)
    s.bezierCurveTo(.26,.148,.195,0,0,0)
  }
  s.closePath()
  const depth=type==='acoustic'?.131:.064
  const geom=new T.ExtrudeGeometry(s,{depth,curveSegments:9,bevelEnabled:true,bevelSegments:3,bevelThickness:.013,bevelSize:.011})
  geom.translate(0,0,-depth/2)
  bodies.set(type,geom)
  return geom
}
function strings(g,type){
  const violin=type==='violin',acoustic=type==='acoustic',bass=type==='bassGuitar'
  const tone=violin?0xae4924:acoustic?0xe9a758:bass?0x26a698:0xe83724
  const end=bass?1.34:1.153,face=acoustic?.083:.05
  part(g,outline(type),tone,0,0,0,1,1,1)
  box(g,0xb67940,0,(end+.39)/2,0,.083,end-.39,.064)
  box(g,0x392021,0,(end+.33)/2,face-.017,.079,end-.47,.026)
  if(!violin)for(let i=0;i<15;i++){
    const y=end-.153-.94*(1-Math.pow(.948,i))
    box(g,metal,0,y,face,.078,.004,.004)
  }
  const wood=acoustic||violin?0x653122:0xe0a867
  box(g,wood,0,end,0,.104,.19,.066).rotation.z=acoustic?0:-.09
  for(let i=0;i<(bass||violin?2:3);i++)for(const s of [-1,1]){
    const y=end-.054+i*.055
    box(g,metal,s*.064,y,0,.036,.012,.012)
    ball(g,violin?black:metal,s*.08,y,0,.014,.02,.013)
  }
  if(acoustic){
    for(const [r,c,z] of [[.094,cream,.081],[.087,0x653221,.083],[.079,0x170e12,.085]])
      cyl(g,c,0,.313,z,r,.003).rotation.x=Math.PI/2
    ball(g,0x542322,-.126,.222,.081,.047,.072,.005).rotation.z=.33
  }else if(violin){
    for(const s of [-1,1]){
      rod(g,black,[s*.098,.197,.05],[s*.074,.335,.05],.009)
      ball(g,black,s*.098,.197,.05,.018)
      ball(g,black,s*.074,.335,.05,.015)
    }
    ball(g,black,.09,.071,.06,.083,.048,.016)
    box(g,black,0,.087,.05,.054,.155,.022)
    rod(g,0x4e2112,[.276,.034,-.02],[.185,1.18,0],.012)
    rod(g,cream,[.257,.034,-.02],[.166,1.18,0],.004)
  }else{
    ball(g,cream,-.041,.29,.046,.108,.163,.009).rotation.z=.19
    for(const y of [.212,.287,.371])box(g,black,0,y,.056,.135,.039,.011)
    for(const y of [.126,.186])ball(g,cream,-.128,y,.059,.02)
  }
  box(g,violin?cream:black,0,.147,face+.006,.124,.033,.022)
  const n=bass||violin?4:6
  for(let i=0;i<n;i++)rod(g,metal,[(i-(n-1)/2)*.014,.14,face+.02],[(i-(n-1)/2)*.01,end,.045],.0024)
}
function guitar(g,bass){
  rod(g,black,[-.15,1.45,.026],[.07,.994,.19],.026)
  const a=group(g,-.325,.922,.225)
  a.rotation.z=-1.235
  strings(a,bass?'bassGuitar':'electric')
}
function fretted(g,k){
  const scale=k==='violin'?.76:1.06
  // Rubber feet, cradles and a neck rest on a folding stand.
  for(const s of [-1,1]){
    rod(g,black,[0,.24,-.123],[.207*s,.031,.172],.022)
    rod(g,black,[.122*s,.174,-.116],[.122*s,.174,.176],.02)
    rod(g,black,[.122*s,.174,.176],[.122*s,.229,.176],.018)
    ball(g,black,.207*s,.031,.172,.033)
  }
  rod(g,black,[0,.025,-.231],[0,.25,-.123],.022)
  rod(g,black,[0,.23,-.123],[0,.863*scale,-.123],.02)
  rod(g,black,[0,.855*scale,-.123],[0,.853*scale,.016],.025)
  const frame=group(g,0,.113,.092)
  frame.rotation.x=-.136
  frame.scale.setScalar(scale)
  strings(frame,k)
}
function amp(g,bass){
  const h=bass?1.08:.79,w=bass?.84:1.08
  box(g,black,0,h/2,0,w,h,.51)
  box(g,bass?0x454953:0x987552,0,h*.435,.261,w-.085,h*.76,.019)
  if(bass) for(const y of [.25,.669]){
    cyl(g,black,0,y,.288,.196,.035).rotation.x=1.571
    ball(g,0x494958,0,y,.31,.082,.082,.022)
  }
  else for(let j=0;j<21;j++)box(g,0x423427,0,.064+j*.028,.28,w-.09,.009,.009)
  box(g,metal,0,h-.09,.262,w-.075,.097,.018)
  for(let j=0;j<7;j++)ball(g,j===6?0xff4421:black,(j-3)*w*.116,h-.09,.289,.032)
  box(g,metal,0,h+.026,0,.31,.048,.069)
}
function drum(g,x,y,z,r,h,c,front=false){
  const d=group(g,x,y,z)
  if(front)d.rotation.x=Math.PI/2
  cyl(d,c,0,0,0,r,h)
  for(const s of [-1,1])cyl(d,metal,0,s*h*.478,0,r+.012,.038)
  cyl(d,front?black:cream,0,h/2+.017,0,r-.015,.01)
  if(front) cyl(d,cream,.13,.015,.246,.042,.012)
  for(let j=0;j<8;j++)cyl(d,metal,r*Math.sin(j*.785),0,r*Math.cos(j*.785),.012,h)
}
function tripod(g,x,z,h){
  cyl(g,metal,x,h/2,z,.019,h)
  for(let j=0;j<3;j++)rod(g,metal,[x,.17,z],[x+.2*Math.sin(j*2.094),.01,z+.2*Math.cos(j*2.094)],.013)
}
const neck=new T.TubeGeometry(new T.CatmullRomCurve3([
  [-.199,.965,0],[-.142,.994,0],[-.091,.984,0],[-.075,.887,0]
].map(p=>new T.Vector3(...p))),16,.022,10)
const bow=new T.TubeGeometry(new T.CatmullRomCurve3([
  [.024,.366,0],[.045,.254,0],[.118,.216,.018],[.184,.27,.047],[.19,.374,.07]
].map(p=>new T.Vector3(...p))),20,.054,14)
const bell=new T.LatheGeometry([[.054,0],[.058,.123],[.07,.172],[.098,.21],[.134,.221],[.134,.231],[.106,.227],[.065,.2],[.049,.124],[.04,0]].map(p=>new T.Vector2(...p)),24)
function saxophone(g){
  rod(g,black,[-.199,.965,0],[-.257,.942,0],.019)
  for(const shape of [neck,bow])part(g,shape,gold,0,0,0,1,1,1)
  rod(g,gold,[-.075,.886,0],[.026,.356,0],.042)
  const flare=group(g,.19,.366,.068)
  flare.rotation.x=.36
  flare.rotation.z=-.124
  part(flare,bell,gold,0,0,0,1,1,1)
  cyl(flare,0x723d12,0,.15,0,.055,.01)
  rod(g,0xad6521,[-.088,.844,.033],[.004,.389,.033],.009)
  for(let i=0;i<7;i++){
    const y=.795-.062*i,x=-.058+.012*i
    ball(g,gold,x,y,.042,.026,.026,.009)
    ball(g,cream,x,y,.052,.018,.018,.006)
  }
}
function standingHorn(g){
  tripod(g,0,-.07,.54)
  rod(g,black,[0,.53,-.07],[0,.53,0],.025)
  saxophone(g)
}
function percussion(g){
  for(const side of [-1,1]){
    const drum=group(g,side*.253,0,0)
    const h=side<0?.93:.82
    cyl(drum,0x973421,0,h/2,0,.17,h)
    ball(drum,0xd17337,0,h*.58,0,.211,h*.49,.211)
    cyl(drum,metal,0,h-.04,0,.216,.064)
    cyl(drum,cream,0,h,0,.21,.033)
    cyl(drum,black,0,.043,0,.18,.077)
    for(let j=0;j<8;j++)cyl(drum,metal,.213*Math.cos(j*.785),h-.153,.213*Math.sin(j*.785),.012,.21)
  }
}
function flightCase(g){
  box(g,0x37495d,0,.32,0,.907,.61,.364)
  for(const x of [-.421,.421])box(g,metal,x,.32,0,.038,.636,.38)
  for(const y of [.045,.49,.611])box(g,metal,0,y,0,.926,.026,.384)
  for(const x of [-.246,.246])box(g,cream,x,.49,.194,.07,.097,.026)
  box(g,black,0,.664,0,.297,.067,.08)
  box(g,gold,0,.308,.191,.233,.088,.016)
}

function device(g,k){
  if(['electric','acoustic','bassGuitar','violin'].includes(k))return fretted(g,k)
  if(k==='horn')return standingHorn(g)
  if(k==='congas')return percussion(g)
  if(k==='case')return flightCase(g)
  if(k.endsWith('-amp')) return amp(g,k==='bass-amp')
  if(k==='shells'){
    drum(g,0,.371,.085,.362,.45,0x9c3225,true)
    for(const s of [-1,1])drum(g,.232*s,.806,0,.207,.24,0xb54633)
    drum(g,.554,.54,-.217,.226,.375,0xb54633)
    tripod(g,.554,-.217,.42)
  }else if(k==='cymbals'){
    for(const [x,h,z] of [[-.65,1.235,.055],[.664,1.18,.08],[-.591,.914,-.298]]){
      tripod(g,x,z,h)
      ball(g,gold,x,h,z,.299,.026,.299)
      ball(g,gold,x,h+.022,z,.067,.032,.067)
    }
  }else if(k==='snare'){drum(g,0,.705,0,.225,.14,metal);tripod(g,0,0,.67)}
  else if(k==='backing-stand'||k==='mic'){
    if(k!=='mic'){tripod(g,0,0,1.36);rod(g,black,[0,1.36,0],[.3,1.56,0],.015)}
    const x=k==='mic'?0:.3
    rod(g,black,[x-.086,1.526,0],[x+.087,1.594,0],.035)
    ball(g,metal,x+.103,1.597,0,.054)
    if(k==='mic')tripod(g,0,0,1.56)
  }else if(k==='keyboard'||k==='keyboard-stand'){
    if(k==='keyboard'){
      box(g,0xa42e1a,0,.94,0,1.48,.139,.37)
      for(let j=0;j<13;j++)cyl(g,j%3?black:cream,(j-6)*.084,1.03,.112,.016,.032)
      box(g,0x9ed3ed,-.6,1.02,.104,.12,.015,.065)
      for(let j=0;j<28;j++){
        box(g,cream,(j-13.5)*.049,1.01,-.068,.047,.032,.199)
        if(![2,6].includes(j%7))box(g,black,(j-13)*.049,1.035,-.014,.024,.041,.1)
      }
    }else for(const s of [-1,1]){
      rod(g,black,[-.481,0,.13*s],[.481,.88,.13*s],.034)
      rod(g,black,[.481,0,.13*s],[-.481,.88,.13*s],.034)
    }
  }else if(k==='playback'){
    box(g,metal,0,.862,0,.56,.03,.36)
    box(g,metal,0,1.051,.163,.56,.37,.024).rotation.x=.14
    box(g,0x68b8ff,0,1.051,.141,.526,.331,.01).rotation.x=.14
    tripod(g,0,0,.852)
  }else if(k==='monitor'){
    box(g,black,0,.219,0,.835,.29,.491).rotation.x=-.54
    box(g,0x414352,0,.349,-.09,.746,.022,.409).rotation.x=-.54
  }else{
    const small=['pedal','pedalboard','di'].includes(k)
    const w=k==='pedal'||k==='di'?.29:.78,h=small?.116:.59
    box(g,black,0,h/2,0,w,h,.36)
    for(const s of [-1,1])box(g,metal,s*(w*.5-.02),h/2,0,.018,h+.01,.365)
    for(let j=0;j<4;j++)box(g,[gold,0x3386cf,0xde3936,metal][j],w*(j-1.5)*.228,h,.01,w*.126,.044,.17)
  }
}
// Each item moves as one piece. Batch repeated parts, including the strings,
// frets and piano keys, without merging the pick targets of different items.
const finishes=new Map()
function batchParts(g){
  const batches=new Map()
  g.updateMatrixWorld()
  g.traverse(mesh=>{
    if(!mesh.isMesh)return
    const {geometry,material}=mesh
    const key=geometry.id+'-'+material.metalness
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(mesh)
  })
  const result=new T.Group()
  for(const batch of batches.values()){
    const {geometry,material}=batch[0]
    if(batch.length===1){
      result.attach(batch[0])
      continue
    }
    if(!finishes.has(material.metalness)){
      const finish=material.clone()
      finish.color.set(0xffffff)
      finishes.set(material.metalness,finish)
    }
    const parts=new T.InstancedMesh(geometry,finishes.get(material.metalness),batch.length)
    batch.forEach((mesh,index)=>{
      parts.setMatrixAt(index,mesh.matrixWorld)
      parts.setColorAt(index,mesh.material.color)
    })
    result.add(parts)
  }
  return result
}
export function buildObject(item){
  const g=new T.Group()
  if(isPerson(item)) person(g,item.kind)
  else{
    const k=item.shape||item.kind
    device(g,k)
    if(k==='keyboard'&&!item.separateStand)device(g,'keyboard-stand')
  }
  return batchParts(g)
}
