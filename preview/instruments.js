// Small vector drawings for the fixed stage examples. Each uses a 120 × 90 frame.
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('')
const circle = (x, y, r, fill, stroke = '#131514', width = 1.6) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`

function amplifier(bass) {
  const grille = bass
    ? [42,69].map(y => circle(60,y,13,'#151716','#777971') + circle(60,y,9,'#333635') + circle(60,y,4,'#181a19')).join('')
    : repeat(15, i => `<path stroke="#8d8878" stroke-width=".9" d="M22 ${38+i*2.6}h76"/>`)
  return `<g transform="${bass ? 'translate(0 -1)' : 'translate(0 5) scale(1 .94)'}">
    <path d="M46 13V7h28v6" fill="none" stroke="#cac8b8" stroke-width="3"/>
    <g transform="${bass ? 'translate(13 0) scale(.78 1)' : ''}">
    <rect x="14" y="12" width="92" height="71" rx="6" fill="#161917" stroke="#bebdb1" stroke-width="2"/>
    <rect x="20" y="18" width="80" height="11" rx="2" fill="${bass ? '#b7c6c3' : '#d9b77b'}"/>
    ${repeat(7, i => circle(27+i*9,23.5,2,'#242521','#181919',1))}
    ${circle(93,23.5,2,'#f07351')}
    <rect x="20" y="33" width="80" height="44" rx="2" fill="#393b36"/>
    ${bass ? '' : grille}
    </g>${bass ? '<g transform="translate(0 9) scale(1 .83)">'+grille+'</g>' : ''}</g>`
}

function kit(missing) {
  const drum = (x,y,r) => circle(x,y,r,'#464947','#dbdbcc',1.4) +
    circle(x,y,r-3,'#d2d2c4') + circle(x,y,r-6,'none','#aaa99d',.8)
  const cymbal = (x,y,r) => missing
    ? `<circle cx="${x}" cy="${y}" r="${r}" stroke="#ffc466" stroke-width="2" stroke-dasharray="3 3" fill="#453822"/><text x="${x}" y="${y+5}" fill="#ffce72" font-size="15" text-anchor="middle">?</text>`
    : circle(x,y,r,'#edbb64') + circle(x,y,r-4,'none','#b68840',1) + circle(x,y,4,'#ffe4a1','#926326',1) + circle(x,y,1,'#555')
  return `<path d="M41 41h38v36H41z" fill="#484b48" stroke="#dddcd1" stroke-width="2"/>
    <path d="M46 43v33m28-33v33M39 72h42" stroke="#acafa8" stroke-width="2"/>
    ${drum(61,24,15)}${drum(27,38,17)}${drum(93,37,15)}${drum(48,50,13)}${drum(74,50,13)}
    ${cymbal(23,68,18)}${cymbal(95,65,16)}${cymbal(90,15,12)}`
}

function strings(bass) {
  return `<g transform="translate(60 44) rotate(${bass ? 39 : -39})">
    <path d="M-5 4C-19 -3 -21 3 -16 13C-13 22 -30 28 -21 42C-12 55 12 53 19 41C25 30 14 23 14 17Q23 0 14 -7Q13 7 5 5Z" fill="${bass ? '#7cc6b0' : '#f48363'}" stroke="#141716" stroke-width="2"/>
    <path d="M-4 9Q12 14 15 32Q7 24 1 30H-5Z" fill="#f2e8cd"/>
    <path d="M-4 16V-39l-2-10 6-3 6 13-2 4v51Z" fill="#b58855" stroke="#151818" stroke-width="1.8"/>
    <path d="M0 -36V15" stroke="#493c31" stroke-width="6"/>
    ${repeat(10,i=>`<path d="M-3 ${i*5-33}h6" stroke="#d2c09c"/>`)}
    <path d="M-6 19H6m-12 6H6m-13 9H7" stroke="#222524" stroke-width="4"/>
    <path d="M-1 -39v73M1-39v73" stroke="#d5cbb6" stroke-width=".7"/>
    <path d="M-7 -47h3m-2 5h3m5-4h3m-1 5h3" stroke="#ded5bc" stroke-width="2.5"/>
    ${circle(10,36,2,'#dfdfd1')}${circle(14,31,2,'#dfdfd1')}</g>`
}

const microphone = `<path d="M56 75c-3 12 21 11 28 4" fill="none" stroke="#989e97" stroke-width="2"/>
  <g transform="rotate(18 60 45)"><path d="M52 31h16l-3 44H55Z" fill="#464e4b" stroke="#d5d9ce" stroke-width="2"/>
  ${circle(60,23,16,'#c5ccc6','#f1f1e2',2)}
  ${repeat(7,i=>`<path d="M${60-Math.sqrt(196-(i*4-12)**2)} ${11+i*4}h${2*Math.sqrt(196-(i*4-12)**2)}" stroke="#606a64" stroke-width="1.6"/>`)}
  <path d="M44 23H76M54 43h12M55 69h10" stroke="#262c28" stroke-width="3"/>
  <path d="M57 47v16" stroke="#a4aba5" stroke-width="2"/></g>`
const keys = `<rect x="4" y="21" width="112" height="49" rx="4" fill="#303531" stroke="#b4bab4" stroke-width="2"/>
  ${repeat(14, i => `<rect x="${11+i*7}" y="37" width="6" height="27" fill="#e4e4d5"/>`)}
  ${[1,2,4,5,6,8,9,11,12,13].map(i => `<rect x="${8+i*7}" y="36" width="5" height="17" fill="#1a1a19"/>`).join('')}
  ${repeat(6,i=>circle(14+i*7,29,2,'#e4e3d5'))}<path d="M55 29h15" stroke="#8cbccd" stroke-width="5"/>`

export function instrument(kind, missing) {
  const metal = 'fill="none" stroke="#d2d8ce" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"'
  const art = {lead:microphone, mic:microphone, vocals:microphone, keys, keyboard:keys,
    drums:kit(missing), shells:kit(missing), guitar:strings(false), bass:strings(true),
    person:circle(60,25,16,'#90bfe2')+'<path d="M27 79Q60 12 93 79Z" fill="#90bfe2"/>',
    sax:'<path d="M36 13h15l13 55q8 6 11-5L66 40l28-9-2 28q-4 26-27 23-16-1-19-22L40 22h-8Z" fill="#edba5d" stroke="#f6d891" stroke-width="2"/><path d="M48 31l6 27" stroke="#513d21" stroke-width="6" stroke-dasharray="4"/>',
    box:'<rect x="17" y="22" width="86" height="54" rx="5" fill="#535d63" stroke="#bac4c5" stroke-width="3"/><path d="M17 40h86M45 22v-8h30v8M34 36v10m52-10v10" '+metal+'/>',
    cymbals:circle(50,38,30,'#eabe65')+circle(50,38,7,'#ffdd90')+circle(79,56,24,'#dfaa49')+circle(79,56,6,'#ffdd90'),
    'backing-stand':'<path d="M60 74V21l-34-8m15 68 19-12 19 12M19 11l20 5" '+metal+'/>',
    'keyboard-stand':'<path d="M18 17h84M24 17l72 60m0-60L24 77" '+metal+'/>',
    snare:circle(60,45,35,'#959790')+circle(60,45,30,'#e1e0d5'),
    pedal:'<path d="M60 40V14M36 38h48L71 81H49Z" '+metal+'/>'+circle(60,15,10,'#eae6c8'),
    'guitar-amp':amplifier(false), 'bass-amp':amplifier(true)}
  Object.assign(art,{
    monitor:'<path d="M20 22h80l12 51H8z" fill="#4a4c53" stroke="#cbc7bd" stroke-width="3"/><path d="M16 57h88M36 33h48M30 41h60M26 49h68" '+metal+'/>',
    pedalboard:'<rect x="8" y="20" width="104" height="53" fill="#4a4c53" rx="4"/>'+['#f89668','#7eb5e2','#80ca9a','#dfb366'].map((c,i)=>`<rect x="${13+i*25}" y="26" width="19" height="39" rx="2" fill="${c}"/>`+circle(22+i*25,53,4,'#333')).join(''),
    playback:'<path d="M22 13h76v49H22zM22 62h76l12 13H10Z" '+metal+'/><path d="M31 40h9l6-11 10 20 9-26 7 18h15" stroke="#ffbc64" fill="none" stroke-width="4"/>',
    di:art.box,rack:art['bass-amp'],mixer:art['guitar-amp']
  })
  Object.assign(art,{
    custom:'<circle cx="60" cy="44" r="30" fill="#443827" stroke="#ffbf52" stroke-width="3" stroke-dasharray="6 4"/><path d="M60 27v34M43 44h34" stroke="#ffcb68" stroke-width="5" stroke-linecap="round"/>',
    case:art.box,electric:art.guitar,bassGuitar:art.bass,horn:art.sax,
    violin:'<g transform="rotate(35 60 45)"><path d="M60 30Q34 27 48 49Q50 54 41 61C24 91 96 91 79 61Q68 54 72 49Q86 27 60 30" fill="#cc763c"/><path d="M59 6v62" stroke="#402921" stroke-width="7"/><path d="M54 9h11M54 15h11M58 6v58M45 51l4 8M74 51l-4 8" stroke="#e5cb94" stroke-width="2"/></g>',
    acoustic:'<g transform="rotate(38 60 45)"><path d="M60 32Q34 31 45 50Q49 55 41 60C19 91 101 91 79 60Q71 55 75 50Q86 31 60 32" fill="#efa961" stroke="#ffe3bb" stroke-width="2"/><path d="M60 4v44M51 68h18" stroke="#916041" stroke-width="7"/>'+circle(60,53,9,'#29222a')+'<path d="M60 7v62" stroke="#fff3da"/></g>',
    congas:[32,77].map((x,i)=>`<g transform="translate(${x} ${i*6})"><path d="M-19 17q-3 30 7 55h24q10-30 7-55" fill="#b65b36" stroke="#f5b679" stroke-width="2"/><ellipse cy="17" rx="20" ry="8" fill="#f2d8aa"/><path d="M-18 29h36M-12 68h24" stroke="#43393a" stroke-width="5"/></g>`).join('')
  })
  return `<svg class="art ${kind}" viewBox="0 0 120 90" aria-hidden="true">${art[kind]}</svg>`
}
