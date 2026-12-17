import {createServer} from 'node:http'
import {redirectOldBookmarks} from './bookmarks.mjs'
import {execFile} from 'node:child_process'
import {readFileSync,writeFileSync,renameSync,existsSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep} from 'node:path'
import {promisify} from 'node:util'
import {randomBytes,createHash,timingSafeEqual,scrypt} from 'node:crypto'
const root=fileURLToPath(new URL('.',import.meta.url))
const dir=resolve(root,'public'), state=resolve(process.env.TIDE_DATA||root,'.local')
mkdirSync(state,{recursive:true,mode:0o700})
const dataPath=resolve(state,'profile.json')
const port=Number(process.env.PORT||4370)
const defaults=JSON.parse(readFileSync(resolve(root,'content.json'),'utf8'))
let changes=existsSync(dataPath)?JSON.parse(readFileSync(dataPath,'utf8')):{zh:{},en:{}}
const merge=overrides=>({...defaults,...overrides,zh:{...defaults.zh,...overrides.zh},en:{...defaults.en,...overrides.en}})
let data=merge(changes)
const username=process.env.TIDE_USERNAME||'admin'
const derive=promisify(scrypt)
const salt=randomBytes(16)
const passwordHash=await derive(process.env.TIDE_PASSWORD||'admin123',salt,64)
const type={'.css':'text/css','.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'}
const hash=s=>createHash('sha256').update(s).digest()
const sessions=new Map()
let attempts=[],version=hash(JSON.stringify(data)).toString('hex')
function update(fields,locale){
 const next=structuredClone(changes)
 const limits={name:24,city:32,status:64,role:96,motto:180,bio:4000,email:150,phone:32,contact:350,github:150}
 for(const [key,v] of Object.entries(fields)){
   if(!Object.hasOwn(limits,key)||typeof v!=='string'||!v.trim()||v.length>limits[key])return
   if(key==='email'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))return
   if(key==='phone'&&!/^[\d +()\-]{5,32}$/.test(v))return
   if(key==='github'&&!/^https:\/\/github\.com\/[\w.-]+\/?$/.test(v))return
   const target=['phone','email','github'].includes(key)?next:next[locale]
   if(v.trim()===defaults[key]||v.trim()===defaults[locale][key])delete target[key]
   else target[key]=v.trim()
 }
 return next
}
const server=createServer(async(req,res)=>{
 const send=(n,obj)=>{res.writeHead(n,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
 const host=req.headers.host,url=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return send(403,{})
 try{
  if(url.startsWith('/api/')){
   const token=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith('tide_id='))?.slice(8)
   const author=sessions.get(token)>Date.now()
   if(req.method==='GET'&&url==='/api/site')return send(200,{data,author,version})
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,{})
   let raw=''
   req.setEncoding('utf8')
   for await (const part of req){raw+=part;if(raw.length>24000)return send(413,{})}
   const body=JSON.parse(raw)
   const cookie=(id,ttl)=>res.setHeader('Set-Cookie','tide_id='+id+'; Path=/api; HttpOnly; SameSite=Strict; Max-Age='+ttl)
   if(url==='/api/login'){
     attempts=attempts.filter(t=>Date.now()-t<60000)
     if(attempts.length>=8)return send(429,{})
     attempts.push(Date.now())
     const {username:account,password}=body
     if(typeof account!=='string'||typeof password!=='string'||account.length>100||password.length>256)return send(401,{})
     const supplied=await derive(password,salt,64)
     if(!timingSafeEqual(passwordHash,supplied)||account!==username)return send(401,{})
     attempts=[]
     for(const [k,t] of sessions)if(t<Date.now())sessions.delete(k)
     sessions.delete(token)
     const id=randomBytes(32).toString('hex')
     sessions.set(id,Date.now()+8*3600000);cookie(id,28800)
     return send(200,{author:true})
   }
   if(url==='/api/logout'){sessions.delete(token);cookie('',0);return send(200,{})}
   if(!author)return send(403,{})
   if(url==='/api/save'&&['zh','en'].includes(body.locale)){
    if(body.version!==version)return send(409,{})
    const updated=update(body.fields,body.locale)
    if(!updated)return send(400,{})
    writeFileSync(dataPath+'.tmp',JSON.stringify(updated,null,2))
    renameSync(dataPath+'.tmp',dataPath)
    changes=updated;data=merge(changes);version=hash(JSON.stringify(data)).toString('hex')
    return send(200,{data,version})
   }
   return send(404,{})
  }
  const file=resolve(dir,url==='/'?'index.html':url.slice(1))
  const mime=type[extname(file)]
  if(!file.startsWith(dir+sep)||!mime||!existsSync(file)||!/^\/[\w./-]*$/.test(url))return send(404,{})
  const buf=readFileSync(file)
  res.setHeader('Content-Type',mime)
  if(/\.(png|webp|woff2)$/.test(url))res.setHeader('Cache-Control','no-cache')
  res.end(buf)
 }catch{send(400,{})}
})
const address='http://127.0.0.1:'+port
function openSite(){
 if(process.argv.includes('--open')&&process.platform==='win32')execFile('explorer.exe',[address])
}
server.on('error',async e=>{
 if(e.code==='EADDRINUSE'){
  try {
   const r=await fetch(address+'/api/site',{signal:AbortSignal.timeout(2000)})
   if((await r.json()).data?.zh?.projects){openSite();return}
  }catch{}
 }
 console.error(e.message);process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{
 console.log('Tide  '+address)
 if(port===4370)for(const old of [4368,4369])redirectOldBookmarks(old,address)
 openSite()
})
