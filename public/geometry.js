import {Vector3} from './three.js'

const tau=2*Math.PI
const point=(x,y,z)=>new Vector3(x,y,z)
const axis=point(0,0,1),tilt=point(1,0,0)
function surfaces(square){
 const faces=[]
 function grid(n,m,at){
  const rows=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>at(i/n,j/m)))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
   faces.push([rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]])
 }
 if(!square){
  grid(64,26,(u,v)=>{
   const a=tau*u,b=tau*v,r=.668+.318*Math.cos(b)
   return point(r*Math.cos(a),r*Math.sin(a),.318*Math.sin(b))
  })
 }else{
  const shape=(t,u,v)=>{
   const p=point((u-.5)*1.18,(v-.5)*1.18,(t-.5)*1.41)
   return p.applyAxisAngle(axis,.61+1.22*(t-.5))
  }
  for(const k of [0,1]){
   grid(20,14,(t,u)=>shape(t,u,k))
   grid(20,14,(t,v)=>shape(t,k,v))
   grid(14,14,(u,v)=>shape(k,u,v))
  }
 }
 return faces
}
const models=[surfaces(false),surfaces(true)]
function draw(canvas,id,angle){
 const size=Math.min(1000,Math.max(128,Math.round(canvas.offsetWidth*devicePixelRatio)))
 if(!canvas.offsetWidth)return
 if(canvas.width!==size)canvas.width=canvas.height=size
 const buffer=canvas.buffer??=document.createElement('canvas')
 if(buffer.width!==size*2)buffer.width=buffer.height=size*2
 const ctx=buffer.getContext('2d')
 const scale=buffer.width/2.37
 ctx.setTransform(scale,0,0,-scale,buffer.width/2,buffer.height/2)
 ctx.clearRect(-1.2,-1.2,2.4,2.4)
 const vertices=new Map()
 function project(v){
  if(!vertices.has(v)){
   const p=v.clone().applyAxisAngle(axis,angle*(id?1:.34))
   p.applyAxisAngle(tilt,id?1.075+.12*angle:.937+.34*angle)
   p.applyAxisAngle(axis,id?-.17+.12*angle:.55+angle*.76)
   vertices.set(v,p)
  }
  return vertices.get(v)
 }
 const faces=models[id].map(vs=>{
  const ps=vs.map(project)
  return {ps,depth:ps.reduce((z,p)=>z+p.z,0)}
 }).sort((a,b)=>a.depth-b.depth)
 ctx.lineJoin='round';ctx.lineWidth=Math.max(id?.0061:.0067,1.94/size)
 ctx.fillStyle='#202226';ctx.strokeStyle=id?'#7faaff':'#e5eaf0'
 for(const {ps} of faces){
  ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y)
  for(let j=1;j<4;j++)ctx.lineTo(ps[j].x,ps[j].y)
  ctx.closePath();ctx.fill();ctx.stroke()
 }
 const out=canvas.getContext('2d')
 out.clearRect(0,0,size,size)
 out.imageSmoothingQuality='high'
 out.drawImage(buffer,0,0,size,size)
}
let observer
export function mountObjects(root,calm){
 observer?.disconnect()
 observer=new ResizeObserver(entries=>entries.forEach(({target})=>target.redraw()))
 root.querySelectorAll('canvas').forEach((canvas,i)=>{
  const gate=canvas.closest('button')
  let at=0,goal=0,frame
  function tick(){
   at+=(goal-at)*.14
   draw(canvas,i,at)
   frame=Math.abs(goal-at)>.002&&canvas.isConnected?requestAnimationFrame(tick):null
  }
  function move(n){
   if(calm.matches)return
   goal=n
   if(!frame)frame=requestAnimationFrame(tick)
  }
  gate.onpointerenter=()=>move(.265)
  gate.onpointerleave=()=>move(0)
  gate.onfocus=()=>move(.265)
  gate.onblur=()=>move(0)
  canvas.redraw=()=>draw(canvas,i,at)
  observer.observe(canvas)
  canvas.redraw()
 })
}
