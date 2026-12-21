import * as T from './vendor/three.module.min.js'

// The audience lives outside the editable stage. Batch all spectators by shape
// so additional rows do not add hundreds of draw calls to every drag.
export function audience(parent,span){
  const columns=Math.min(44,Math.max(2,Math.round(span/.646)))
  const crowd = new T.Group()
  parent.add(crowd)
  const batches={ball:[],rod:[],box:[]}
  const up=new T.Vector3(0,1,0)
  const part=new T.Object3D()
  const add=(kind,c,x,y,z,w,h,d)=>{
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.updateMatrix()
    batches[kind].push([part.matrix.clone(),c])
    part.quaternion.identity()
  }
  const sphere=(c,x,y,z,w,h=w,d=w)=>add('ball',c,x,y,z,w,h,d)
  function limb(c,a,b,r){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    const length=v.length()
    part.quaternion.setFromUnitVectors(up,v.normalize())
    add('rod',c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r)
  }
  const shirts=[0x302443,0x243462,0x242134,0x582b42,0x164753,0x754332,0x303046]
  const skins=[0x975d46,0x623738,0x9e624d,0x553137,0x724536]
  const hair=[0x151322,0x392437,0x66392f,0x161c31,0x211728,0x925239]
  // Keep clear space between the crowd and stage edge.
  add('box',0x131321,0,-1.81,1.88,span+.35,.09,4.28)
  for(let row=0;row<4;row++){
    for(let i=0;i<columns;i++){
      const index=row*columns+i
      const x=(i-(columns-1)/2)*span/columns+Math.sin(index*3.72)*.054+(row%2?.16:-.1)
      const z=.73+row*.735+Math.sin(index*1.67)*.117
      const y=-.081+.12*Math.cos(index*2.18)+.057*Math.sin(i*7.3)
      const shirt=shirts[(i*3+row*2)%shirts.length],skin=skins[(index*2+row)%skins.length]
      const style=(index*7+row)%9, hue=hair[(index*5+row*3)%hair.length]
      const lean=Math.sin(index*1.7)*.047
      for(const s of [-1,1]){
        limb(0x181829,[x+s*.118,y-.85,z],[x+s*.14,-1.68,z],.095)
        sphere(0x211f30,x+s*.14,-1.7,z-.045,.104,.062,.15)
      }
      sphere(shirt,x,y-.562,z,.274,.462,.175)
      sphere(skin,x+lean,y-.198,z,.097,.122,.098)
      sphere(skin,x+lean,y,z,.179,.212,.177)
      sphere(hue,x+lean,y+.092,z+.015,.193,.161,.195)
      sphere(hue,x+lean,y+.01,z+.095,.184,.177,.125)
      for(const s of [-1,1]){
        sphere(0x17101f,x+lean+s*.066,y-.006,z-.165,.015,.022,.01)
        sphere(skin,x+lean+s*.17,y-.035,z,.033,.05,.034)
      }
      if(style===1||style===3){
        sphere(hue,x+lean,y-.133,z+.125,.206,.234,.134)
        if(style===3)sphere(hue,x+lean,y+.232,z+.081,.112)
      }else if(style===2||style===6){
        const hat=style===2?0xb35c39:0x36538b
        sphere(hat,x+lean,y+.128,z,.212,.155,.214)
        sphere(hat,x+lean,y+.086,z-.185,.187,.027,.13)
      }else if(style===4){
        for(let k=0;k<7;k++) sphere(hue,x+lean+.155*Math.sin(k),y+.117,z+.15*Math.cos(k),.102)
      }
      for(const s of [-1,1]){
        const upArm=(index+2*s)%8===0||index%13===4
        const phone=upArm&&s===1&&index%3===1
        const shoulder=[x+s*.196,y-.354,z]
        const elbow=[x+s*.29,y+(upArm?-.065:-.633),z-.041]
        const wrist=[x+s*(upArm?.247:.281),y+(upArm?.255:-.852),z-(upArm?.158:.1)]
        limb(shirt,shoulder,elbow,.072)
        limb(skin,elbow,wrist,.053)
        sphere(skin,...wrist,.068,.085,.052)
        if(phone){
          add('box',0x141425,wrist[0],wrist[1]+.074,wrist[2]-.017,.118,.213,.033)
          add('box',0x66adc7,wrist[0],wrist[1]+.08,wrist[2]+.001,.097,.174,.008)
        }else if(upArm){
          for(const finger of [-1,1])limb(skin,[wrist[0]+finger*.04,wrist[1]+.034,wrist[2]],
            [wrist[0]+finger*.066,wrist[1]+.147,wrist[2]-.02],.017)
        }
      }
    }
  }
  const shapes={ball:new T.SphereGeometry(1,10,8),rod:new T.CylinderGeometry(1,1,1,8),box:new T.BoxGeometry()}
  const material=new T.MeshStandardMaterial({roughness:.84})
  for(const [kind,instances] of Object.entries(batches)){
    const mesh=new T.InstancedMesh(shapes[kind],material,instances.length)
    instances.forEach(([transform,color],n)=>{
      mesh.setMatrixAt(n,transform)
      mesh.setColorAt(n,new T.Color(color))
    })
    crowd.add(mesh)
  }
  return crowd
}
