// Save positions in the original plot coordinates, relative to each deck.
// Resizing a deck changes spacing, never the scale of people or equipment.
export const standard={width:8.4,depth:5.3,height:null,audience:'front',parts:[],notes:''}
export const sizes={Compact:[5,3],Default:[8.4,5.3],Large:[12,8],Festival:[18,12]}
export const audiences={front:'Front only',three:'Front and both sides',sides:'Two sides · traverse',all:'All sides · in the round'}
export const edges={front:'Front',rear:'Back',left:'Audience left',right:'Audience right',riser:'Raised platform',clear:'Keep clear'}
export const overlay=p=>p.edge==='riser'||p.edge==='clear'
export const fmt=n=>String(Math.round(n*100)/100)
export const dimensions=p=>fmt(p.width)+' × '+fmt(p.depth)+' m'
export const designs={
  Rectangle:'One open deck facing the audience',
  Apron:'A full-width strip along the front',
  Curved:'A rounded platform at the front',
  Thrust:'A central extension into the crowd',
  'Runway + B':'A catwalk to a second platform',
  'Split front':'Two paths with a gap between',
  Wings:'Extra space on both sides',
  'L stage':'A long extension on audience left',
  Cross:'Four arms around a central deck',
  'Drum riser':'One raised platform at the back',
  'Twin risers':'Two raised platforms for a band',
  'In the round':'A rectangle with seats on all sides'
}
export const templates=Object.keys(designs)
export function section(edge,width,depth,name,offset=0){
  return {id:crypto.randomUUID(),edge,width,depth,name,offset,forward:0,rise:edge==='riser'?.4:0,curve:false,parent:''}
}
export function template(name,layout=standard){
  const {width:w,depth:d}=layout
  const parts=[]
  const add=(...args)=>{
    const p=section(...args)
    parts.push(p)
    return p
  }
  const round=n=>Math.round(n*10)/10
  if(name==='Apron')add('front',w,1.2,'Apron')
  if(name==='Thrust'||name==='Curved')add('front',round(w*.55),2,'Thrust').curve=name==='Curved'
  if(name==='Runway + B'){
    const runway=add('front',Math.min(w,2),4,'Runway')
    add('front',4,2.5,'B-stage').parent=runway.id
  }
  if(name==='Split front')for(const side of [-1,1])add('front',round(w*.25),2.5,side<0?'Left thrust':'Right thrust',round(w*.35*side))
  if(name==='Wings')for(const side of ['left','right'])add(side,2,round(d*.75),edges[side]+' wing')
  if(name==='L stage'){
    const width=round(w*.32)
    add('front',width,round(d*.85),'Left extension',Math.round((width-w)*50)/100)
  }
  if(name==='Cross'){
    for(const edge of ['front','rear'])add(edge,round(w*.46),Math.min(15,round(d*.55)),edge==='front'?'Front arm':'Rear arm')
    for(const edge of ['left','right'])add(edge,Math.min(10,round(w*.34)),round(d*.52),edges[edge]+' arm')
  }
  if(name==='Drum riser'||name==='Twin risers'){
    const depth=round(Math.min(d*.45,2.4))
    for(const side of name==='Drum riser'?[0]:[-1,1]){
      const label=side===0?'Drum riser':side<0?'Left riser':'Right riser'
      const platform=add('riser',round(Math.min(w*(side ? .31 : .45),3)),depth,label,round(side*w*.26))
      platform.forward=round((depth-d)/2+.15)
    }
  }
  const audience=['In the round','Cross'].includes(name)?'all':['Runway + B','Thrust','Curved','Split front','L stage'].includes(name)?'three':'front'
  return {...layout,parts,audience}
}
// Recognise saved setups by geometry. Section IDs are local to a show.
export function designName(stage){
  const signature=parts=>JSON.stringify(parts.map(p=>[
    p.edge,p.width,p.depth,p.name,p.offset,p.forward,p.rise,p.curve,parts.findIndex(q=>q.id===p.parent)
  ]))
  const actual=signature(stage.parts)
  return templates.find(name=>{
    const candidate=template(name,stage)
    return candidate.audience===stage.audience&&signature(candidate.parts)===actual
  })||''
}
const inside=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const requireValue=(ok,message)=>{if(!ok)throw Error(message)}
const validText=(s,max)=>typeof s==='string'&&s.length<=max
export function footprint(stage=standard){
  const {width,depth,height,parts,audience,notes}=stage
  requireValue(inside(width,3,40)&&inside(depth,2,30),'Set main width to 3–40 m and depth to 2–30 m.')
  requireValue(height===null||inside(height,0,6),'Enter a deck height of 0–6 m or leave it blank.')
  requireValue(typeof audience==='string'&&Object.hasOwn(audiences,audience)&&validText(notes,600)&&Array.isArray(parts)&&parts.length<=20,'Check the audience, production notes and section count (up to 20).')
  const main={id:'',name:'Main deck',x:0,z:0,width,depth,edge:'main',rise:0}
  const decks=[main],surfaces=[],all=[main]
  for(const p of parts){
    requireValue(typeof p.id==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(p.id)&&!all.some(q=>q.id===p.id)&&typeof p.edge==='string'&&Object.hasOwn(edges,p.edge),'Invalid stage section.')
    requireValue(validText(p.name,40)&&p.name.trim()&&!all.some(q=>q.name.trim().toLowerCase()===p.name.trim().toLowerCase()),'Give each section a different name.')
    requireValue(inside(p.width,.5,40)&&inside(p.depth,.5,30)&&inside(p.offset,-40,40)&&inside(p.forward,-30,30),'Check section dimensions and offsets. Minimum size is 0.5 × 0.5 m.')
    requireValue(p.edge==='riser'?inside(p.rise,.05,3):p.rise===0,'Riser height must be 0.05–3 m.')
    requireValue(typeof p.curve==='boolean'&&(!p.curve||p.edge==='front'),'Curved edges belong on front sections.')
    const base=decks.find(q=>q.id===p.parent)
    requireValue(base&&(!p.parent||p.edge==='front'&&base.edge==='front'&&!base.curve),'Connect the end platform to a straight front section.')
    const side=p.edge==='left'||p.edge==='right'
    let x=p.offset,z=p.forward
    if(overlay(p)){
      requireValue(Math.abs(x)+p.width/2<=width/2+1e-6&&Math.abs(z)+p.depth/2<=depth/2+1e-6,p.name+' must fit inside the main deck.')
    }else{
      const join=side?(depth+p.depth)/2:(base.width+p.width)/2
      requireValue(join-Math.abs(p.offset)>=.1,p.name+' must touch its supporting edge. Reduce the offset.')
      if(side){x=(width+p.width)/2*(p.edge==='left'?-1:1);z=p.offset}
      else{x=base.x+p.offset;z=base.z+(base.depth+p.depth)/2*(p.edge==='front'?1:-1)}
    }
    const part={...p,x,z}
    const list=overlay(p)?surfaces:decks
    const clash=list.find(q=>Math.abs(q.x-x)<(p.width+q.width)/2-1e-6&&Math.abs(q.z-z)<(p.depth+q.depth)/2-1e-6)
    if(clash)throw Error(p.name+' overlaps '+clash.name+'. Adjust its size or offset.')
    list.push(part)
    all.push(part)
  }
  const minX=Math.min(...decks.map(p=>p.x-p.width/2)),maxX=Math.max(...decks.map(p=>p.x+p.width/2))
  const minZ=Math.min(...decks.map(p=>p.z-p.depth/2)),maxZ=Math.max(...decks.map(p=>p.z+p.depth/2))
  requireValue(maxX-minX<=60&&maxZ-minZ<=60,'Keep the total footprint within 60 × 60 m.')
  return {decks,surfaces,all,main,minX,minZ,maxX,maxZ,audience,width:maxX-minX,depth:maxZ-minZ,x:(minX+maxX)/2,z:(minZ+maxZ)/2}
}
export function contains(p,x,z){
  const u=(x-p.x)*2/p.width,v=(z-p.z)*2/p.depth
  return p.curve?v>=-1&&u*u+((v+1)/2)**2<=1+1e-8:Math.abs(u)<=1+1e-8&&Math.abs(v)<=1+1e-8
}
export function surfaceAt(plan,x,z){
  return plan.surfaces.find(p=>contains(p,x,z))
}
export function worldPoint(plan,[u,v,id]){
  const p=plan.decks.find(d=>d.id===id)||plan.main
  const x=p.x+u*p.width/8.4,z=p.z+v*p.depth/5.3
  return [x,z,surfaceAt(plan,x,z)?.rise||0]
}
export function localPoint(p,x,z){
  let u=Math.max(-3.65,Math.min(3.65,(x-p.x)*8.4/p.width))
  let v=Math.max(-2.21,Math.min(2.21,(z-p.z)*5.3/p.depth))
  if(p.curve){
    const r=Math.hypot(u/4.2,(v+2.65)/5.3)
    if(r>.96){u*=.96/r;v=(v+2.65)*.96/r-2.65}
  }
  return p.id?[u,v,p.id]:[u,v]
}
export function outline(p){
  const a=p.width/2,b=p.depth/2
  if(!p.curve)return [[-a,-b],[a,-b],[a,b],[-a,b]]
  return Array.from({length:41},(_,i)=>[a*Math.cos(i*Math.PI/40),p.depth*Math.sin(i*Math.PI/40)-b])
}
export function location(plan,coords,zone){
  const deck=plan.decks.find(d=>d.id===coords[2])
  const surface=surfaceAt(plan,...worldPoint(plan,coords))
  return [surface?.name||deck?.name,zone].filter(Boolean).join(' · ')
}
