import {createServer} from 'node:http'

export function redirectOldBookmarks(port,address){
 const redirect=createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
  res.writeHead(302,{Location:address+'/','Cache-Control':'no-store'})
  res.end()
 })
 redirect.on('error',err=>console.warn('Tide  '+port+':',err.message))
 return redirect.listen(port,'127.0.0.1')
}
