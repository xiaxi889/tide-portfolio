import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8')
const data=JSON.parse(read('content.json'))
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const images={}
const names=['mark.png','graphite.png',...Array.from({length:4},(_,i)=>'fold'+i+'.png'),
 'project-01.webp','project-02.webp','project-03.webp',
 ...[...data.zh.projects,...data.en.projects].map(p=>p.slug+'.webp').filter(name=>/^[\w-]+\.webp$/.test(name)&&existsSync(file('public/art/'+name))),data.wechatImage]
for(const name of new Set(names.filter(Boolean))){
 if(!/^[\w-]+\.(webp|png)$/i.test(name))throw Error('Unsupported artwork name: '+name)
 images[name]='data:image/'+name.split('.').pop()+';base64,'+readFileSync(file('public/art/'+name)).toString('base64')
}
// Data modules need absolute import names. The map shares Three.js across both scenes.
const imports={}
for(const id of ['three','icons','geometry','rooms','project','hall','app']){
 const js=read('public/'+id+'.js').replace(/from '\.\/(\w+)\.js'/g,"from 'tide-$1'")
 imports['tide-'+id]='data:text/javascript;base64,'+Buffer.from(js).toString('base64')
}
const licenses=['three','lucide'].map(id=>read(id+'-LICENSE.txt')).join('\n')
const css=['style','rooms','project'].map(id=>read('public/'+id+'.css')).join('\n')
 .replaceAll('art/graphite.png',images['graphite.png'])
const html=read('public/index.html')
 .replace('art/mark.png',images['mark.png'])
 .replace(/<link rel="stylesheet"[^>]+>\s*/g,'')
 .replace('</head>',()=>'<style>'+css+'</style>\n</head>')
 .replace('<script src="boot.js"></script>',()=>[
  '<script type="application/json" id="offline-data">'+json(data)+'</script>',
  '<script type="application/json" id="offline-images">'+json(images)+'</script>',
  '<script type="importmap">'+json({imports})+'</script>',
  '<script type="module">import "tide-app"</script>',
  '<!--\n'+licenses+'\n-->'
 ].join('\n'))
writeFileSync(file('离线预览.html'),html)
console.log('已生成「离线预览.html」')
