import * as T from './three.js'

export function createHall(root){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true})
 if(!context)return null
 const gl=new T.WebGLRenderer({canvas,context})
 gl.setPixelRatio(Math.min(2,devicePixelRatio))
 root.append(canvas)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.05,64)
 scene.background=new T.Color(0x22252b)
 scene.fog=new T.FogExp2(0x22252b,.058)

 // One repeating tile per face keeps the distant grid lines anti-aliased.
 function grid(surface,base,ink){
  const tile=document.createElement('canvas')
  tile.width=tile.height=512
  const pen=tile.getContext('2d')
  pen.fillStyle=base;pen.fillRect(0,0,512,512)
  pen.fillStyle=ink
  for(let i=0;i<512;i+=128){
   pen.fillRect(i,0,1.5,512);pen.fillRect(0,i,512,1.5)
  }
  pen.fillStyle='#535c67'
  pen.fillRect(0,0,2,512)
  pen.fillRect(0,0,512,2)
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())
  map.repeat.set(surface==='wall'?12:3,surface==='wall'?2:12)
  return new T.MeshBasicMaterial({map})
 }
 const wall=grid('wall','#23262b','#434952')
 const ceiling=grid('ceiling','#24272b','#3e434c')
 const floor=grid('floor','#292c33','#474e59')
 function plane(x,y,w,h,ry,rx,mat){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  p.position.set(x,y,-17);p.rotation.y=ry;p.rotation.x=rx;scene.add(p)
 }
 plane(0,-3,9,36,0,-Math.PI/2,floor)
 plane(0,3,9,36,0,Math.PI/2,ceiling)
 const ink=new T.MeshBasicMaterial({color:0x717b88})
 const blue=new T.MeshBasicMaterial({color:0x75a8ff})
 const line=new T.BoxGeometry(1,1,1)
 function rule(x,y,z,w,h,d,mat){
  const mesh=new T.Mesh(line,mat)
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh)
 }
 for(const s of [-1,1]){
  plane(4.5*s,0,36,6,-s*Math.PI/2,0,wall)
  rule(s*4.49,2.99,-17,.015,.015,36,ink)
  rule(s*4.49,-2.99,-17,.021,.021,36,ink)
  rule(s*1.5,-2.99,-17,.024,.01,36,blue)
  for(let i=0;i<12;i++){
   const z=-2-i*3
   rule(s*1.5,-2.987,z,.16,.012,.021,blue)
   rule(s*4.49,0,z,.018,.22,.018,blue)
   rule(s*4.49,0,z,.018,.018,.22,blue)
  }
 }
 function resize(){
  gl.setSize(innerWidth,innerHeight)
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 resize()
 return {resize,render(p){
  // All grid marks repeat every three units. Keep the camera inside the same tile range.
  cam.position.set(0,.04*Math.sin(4*Math.PI*p),-5-((5.28*p)%3))
  gl.render(scene,cam)
 }}
}
