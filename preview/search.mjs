import {people,gear,isPerson,presets,supplyGroup,decisions,places} from './model.mjs'
import {templates,designs,footprint} from './layout.mjs'

const aliases={
  'bass-amp':'bass amplifier combo', 'guitar-amp':'guitar amplifier combo',
  shells:'drum set shells drums house kit',mic:'mic vocal xlr',keyboard:'keys piano synth stereo',
  monitor:'wedge speaker',rack:'iem ears',cymbals:'crash ride hats',di:'direct injection',
  bass:'bass player',guitar:'guitar player',lead:'lead vocal vocalist',keys:'keys player',sax:'saxophone guest',
  'backing-stand':'microphone stand',pedal:'bass drum pedal',playback:'computer tracks'
}
const normal=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
function near(a,b){
  if(a.length<4||Math.abs(a.length-b.length)>1)return false
  let j=0
  while(j<a.length&&a[j]===b[j])j++
  return a.slice(j+1)===b.slice(j+1)||a.slice(j)===b.slice(j+1)||a.slice(j+1)===b.slice(j)||
    (a[j]===b[j+1]&&a[j+1]===b[j]&&a.slice(j+2)===b.slice(j+2))
}
function rank(query,r){
  const fields=[['Name',r.title],['Model',r.model],['Act',r.act],['Type',r.type],['Related term',aliases[r.kind]],['Details',r.details]]
    .filter(([,s])=>s).map(([label,value])=>[label,value,normal(value)])
  const q=normal(query).replace(/\b(sm|ck|aq|m) +(\d)/g,'$1$2')
  if(!q)return {score:0,why:r.hint||r.type}
  const exact=fields.find(([,v,s])=>s===q||s.replaceAll(' ','')===q.replaceAll(' ',''))
  if(exact)return {score:exact[0]==='Name'||exact[0]==='Model'?110:82,why:exact[0]+' matches “'+exact[1]+'”'}
  let score=0
  const reasons=new Set()
  const terms=q.split(' ')
  for(const t of terms){
    let best=0,why
    for(const [label,value,s] of fields){
      for(const word of s.split(' ')){
        const n=t===word?90:word.startsWith(t)?76:t.length>=3&&word.includes(t)?60:near(t,word)?40:0
        const weight=n-(['Name','Model'].includes(label)?0:10)
        if(weight>best){
          best=weight
          why=n===40?'Closest spelling to “'+word+'”':(label==='Details'?'Details include':label+' contains')+' “'+word+'”'
        }
      }
    }
    if(!best)return
    reasons.add(why)
    score+=best
  }
  return {score:score/terms.length,why:[...reasons].join(', ')}
}
export function search(query,acts,active){
  const rows=[]
  if(acts.A&&acts.B)rows.push({type:'Tool',title:'Changeover',action:'changeover',details:'between sets crew checklist transition'})
  const stage=footprint(acts[active].stage)
  if(stage.width>7.7||stage.depth>3.6)rows.push({type:'Decision',title:'Stage exceeds venue span',details:'production oversize deck dimensions',action:'layout'})
  for(const [key,b] of Object.entries(acts)){
    const context={key,act:b.name,type:'On stage',priority:key===active?8:5}
    rows.push({...context,title:b.name,type:'Act',action:'act',hint:'Open stage'})
    for(const d of decisions(b))rows.push({...context,title:d.title,details:d.role+' '+d.why,type:'Decision',action:'issues',priority:7,hint:d.role})
    for(const i of b.items){
      const player=b.items.find(p=>p.id===i.player)?.name
      const status=isPerson(i)?'Performer':supplyGroup(b,i)+(i.substitute==='required'?' / Exact model required':'')
      rows.push({...context,action:'edit',id:i.id,kind:i.kind,title:i.name,model:i.model,status,
        details:[places[i.zone],status,player,i.connection,i.details,i.monitorNote,...(i.sounds||[]).map(s=>s==='Bass cable to the sound desk'?'Bass DI '+s:s),...(i.channels||[]).flatMap(c=>[c.patch,c.link])].join(' '),hint:status})
    }
  }
  for(const title of templates)rows.push({type:'Stage design',title,details:'layout template stage design system shape setup '+designs[title],hint:designs[title],action:'layout'})
  for(const [title,action,details] of [
    ['Stage setup','layout','size venue dimensions deck riser'],['Show details','settings','contact time doors schedule load in soundcheck event'],
    ['Packing list','pack','artist supply bring gear'],['Technical rider','brief','print pdf'],['Power requests','power','watts sockets electricity'],
    ['Sound inputs','inputs','input list patch channel audio'],['Monitor mixes','mixes','wedge speaker in ears monitoring monitor mix'],
    ['Guest saxophonist','guest','last two songs sax player'],['Open decisions','issues','review issues checks conflicts']]){
    rows.push({type:'Tool',title,action,details})
  }
  for(const [kind,title] of Object.entries({...gear,...people})) rows.push({type:'Catalogue',kind,title,action:'add'})
  const house=[['shells','Sonor AQ1'],['bass-amp','Fender Rumble 800 Combo'],['guitar-amp','Fender Tone Master Twin Reverb'],['monitor','d&b M4']]
  for(const [kind,model] of house)rows.push({type:'House listing',kind,title:model,details:gear[kind],status:'Availability unknown',action:'product'})
  for(const [kind,p] of Object.entries(presets))rows.push({type:kind==='guitar-amp'?'House listing':'Product',kind,title:p.model,
    status:'Availability unknown',details:gear[kind]+' '+p.connection,action:'product',spec:p})
  return rows.flatMap(r=>{
    const match=rank(query,r)
    return match?[{...r,...match,score:match.score+(r.priority||0)}]:[]
  }).sort((a,b)=>b.score-a.score)
}
