import {renderProject,passDoor} from './project.js'
import {mountObjects} from './geometry.js'
import {icons} from './icons.js'
import {createHall} from './hall.js'
import {renderRooms,readBook,roomDetail,shelfHTML,shelfSize} from './rooms.js'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const el=id=>document.getElementById(id)
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const ic=n=>icons[n]||''
const btn=(act,icon,label,cl='',show=false)=>`<button type="button" class="${cl}" data-do="${act}" aria-label="${safe(label)}" title="${safe(label)}">${ic(icon)}${show?safe(label):''}</button>`
const modal=el('modal'), calm=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-aspect-ratio: 4/5)')
const offline=document.getElementById('offline-data')
const pictures=offline?JSON.parse(document.getElementById('offline-images').textContent):null
const art=name=>pictures?.[name]||'art/'+safe(name)
const number=n=>String(n).padStart(2,'0')
const groupSize=3
const projectArt=(item,i)=>{
 const name=item.slug+'.webp'
 return offline&&!pictures[name]?art('project-0'+(i%3+1)+'.webp'):art(name)
}
document.addEventListener('error',event=>{
 const img=event.target
 if(img instanceof HTMLImageElement&&img.dataset.fallback){
  const fallback=img.dataset.fallback
  delete img.dataset.fallback
  img.src=art(fallback)
 }
},true)
let lang='zh', author=false,logged=false,site,version,local
try{if(localStorage.tideLang==='en')lang='en'}catch{}
const t=(zh,en)=>lang==='zh'?zh:en
let scene=0,place=0,locked=false,opening=false,nav=false,reading=null,focusBefore,liveHall,queue=0
let timer,audio,notes,current=-1,shelfPage=0
const rooms=['entry','intro','gallery','library','study']
const label=()=>[t('入口','Entrance'),t('个人主页','Profile'),t('作品集','Projects'),t('博客','Library'),t('关于我','About me')]
const env=()=>({t,ic,btn,safe,local,site,lang,art,number,projectArt,calm:calm.matches})
const endOfHall=()=>local.projects.length
const groupAt=p=>Math.floor(Math.max(0,Math.min(p,endOfHall()-1))/groupSize)
const shelfPages=()=>Math.ceil(local.books.length/shelfSize)
function collection(){
 if(scene===2)return {page:groupAt(place),count:Math.ceil(endOfHall()/groupSize)}
 if(scene===3)return {page:shelfPage,count:shelfPages()}
 return {page:0,count:0}
}
function pager(){
 const {page,count}=collection()
 if(count<2)return ''
 const arrow=(dir,icon,label,disabled)=>`<button type="button" data-do="browse-${dir}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${ic(icon)}</button>`
 return `<div class="pager" role="group" aria-label="${label()[scene]}">
 ${arrow('prev','ChevronLeft',t('上一页','Previous page'),page===0)}
 <span aria-live="polite" aria-atomic="true"><b>${number(page+1)}</b> / ${number(count)}</span>
 ${arrow('next','ChevronRight',t('下一页','Next page'),page===count-1)}
 </div>`
}
const request=async(route,body)=>{
 if(offline){
  if(route==='site')return {data:JSON.parse(offline.textContent),author:false}
  throw 403
 }
 const r=await fetch('/api/'+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(!r.ok)throw r.status
 return r.json()
}
const notice=s=>{el('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>el('notice').textContent='',2900)}
const tween=(duration,draw)=>new Promise(resolve=>{
 const start=performance.now()
 function frame(now){
  const q=calm.matches?1:Math.min(1,Math.max(0,(now-start)/duration))
  draw(q*q*(3-2*q),q)
  if(q>=1)resolve();else requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
})
function entry(){
 el('entry').innerHTML=['guest','author'].map((act,i)=>{
 const a=i?'AUTHOR':'VISITOR',b=i?'作者':'访客'
 return `<button data-do="${act}" class="gate ${act}" aria-label="${t(b,a)}">
 <span class="object"><canvas width="880" height="880" aria-hidden="true"></canvas></span>
 <span class="gate-title"><b>${t(b,a)}</b><small>${t(a,b)}</small></span>
 <span class="enter">${i?ic('LockKeyhole'):''}${i?(offline?t('打开本机版','Local site'):t('作者登录','Sign in')):t('进入主页','Enter')}${ic('ArrowUpRight')}</span>
 </button>`
 }).join('')+'<div class="divide"></div>'
 mountObjects(el('entry'),calm)
}
function intro(){
 const tags=local.tags
 el('intro').innerHTML=`<div class="sky"></div><div class="identity">
 <div class="portrait fly"><span class="monogram">${mark}</span>${tags.map((n,i)=>`<span class="tech fly pos${i}">${safe(n)}</span>`).join('')}</div>
 <div class="status fly"><i></i>${safe(local.status)}</div>
 <small class="fly">PORTFOLIO · ${year}</small>
 <h1 class="fly">${safe(local.name)}</h1>
 <h2 class="fly">${safe(local.role)}</h2>
 <p class="fly">${safe(local.motto)}</p>
 </div>`
}
const year=new Date().getFullYear()
const mark='<img class="mark" src="'+art('mark.png')+'" alt="">'
function chrome(){
 const l=label()
 document.body.dataset.scene=current===-1?rooms[scene]:'project'
 el('bar').innerHTML=`<button data-do="home" class="logo" title="${l[0]}">${mark}<span>${safe(local.name)}</span><small>PORTFOLIO</small></button>
 <div class="tools">${author&&scene?btn('edit','SquarePen',t('编辑','Edit'),'tool',true)+btn('logout','LogOut',t('退出登录','Log out'),'tool'):''}
 <button data-do="lang" class="tool" title="${t('切换为英语','Switch to Chinese')}">${ic('Globe2')}${t('中','EN')} <i>/</i> <em>${t('EN','中')}</em></button>
 ${btn('audio',notes?'Volume2':'VolumeX',notes?t('关闭声音','Mute'):t('开启声音','Sound on'),'tool')}</div>`
 if(current!==-1)$('#bar .logo').outerHTML=btn('gallery','ArrowLeft',t('回到作品集','Back to projects'),'project-back',true)
 el('rail').innerHTML=!scene?'':`<div class="veil" data-do="hide"></div><nav>
 ${btn('hide','X',t('收起','Close'),'close')}
 <strong>${mark} ${safe(local.name)}</strong>
 ${['intro','gallery','library','study','contact'].map((a,i)=>btn(a,['House','Images','LibraryBig','IdCard','Mail'][i],l[i+1]||t('联系方式','Contact'),scene===i+1?'here':'',true)).join('')}
 ${btn('top','ArrowUpToLine',t('回到顶部','Back to top'),'back',true)}
 ${btn('home','DoorOpen',t('返回入口','Entrance'),'',true)}
 </nav>${btn('menu','ChevronRight',t('导航','Navigation'),'tab')}`
 el('rail').classList.toggle('shown',nav)
 el('rail').querySelector('nav')?.toggleAttribute('inert',!nav)
 const next=[null,t('作品集','Projects'),t('博客','Library'),t('关于我','About'),t('回到顶部','Top')][scene]
 el('steps').innerHTML=scene?`<small>0${scene} / 04</small><div class="depth">${[1,2,3,4].map(i=>`<i class="${scene===i?'active':''}"></i>`).join('')}</div>
 ${pager()}${scene>1?btn('prev','ArrowDown',scene===2&&place>0?t('后退','Back'):l[scene-1],'step'):''}${btn(scene===4?'top':'next',scene===4?'ArrowUpToLine':'ArrowUp',scene===2&&place<endOfHall()?t('向前','Forward'):next,'step',true)}`:`<small>© ${year} ${safe(local.name)}</small><span class="city">${ic('MapPin')} <span>${safe(local.city)}</span> &nbsp; <time></time></span>`
 timeNow()
}
function timeNow(){if($('time'))$('time').textContent=new Date().toLocaleTimeString('en-GB',{hour12:false})}
setInterval(timeNow,1000)
function populate(){
 const active=local?.projects[current]
 const atDoor=local&&place===endOfHall()
 local=site[lang]
 shelfPage=Math.min(shelfPage,Math.max(0,shelfPages()-1))
 if(active){
  current=projectAddress()
  if(current===-1){
   current=place
   const projects=local.projects.slice()
   projects.splice(current,0,active)
   local={...local,projects}
   current=projects.indexOf(active)
  }
  place=current
 }else place=atDoor?endOfHall():Math.min(place,endOfHall())
 document.documentElement.lang=t('zh-CN','en')
 document.title=local.name+' · '+t('个人主页','Portfolio')
 entry();intro()
 renderRooms(env(),shelfPage)
 el('works').innerHTML=`<h2 class="room-title">${label()[2]}</h2>`
 renderGroup(place)
 if(current!==-1)updateProject()
 chrome();locate(place)
}
function renderGroup(p){
 const start=groupAt(p)*groupSize
 const group=document.createElement('div')
 group.className='corridor'
 group.dataset.start=start
 const projects=local.projects.slice(start,start+groupSize)
 group.innerHTML=projects.map((a,j)=>{
 const i=start+j
 return `
 <button class="work" data-do="case-${i}"><span class="leaf">
 <img draggable="false" src="${projectArt(a,i)}" data-fallback="project-0${i%3+1}.webp" alt=""><span class="meta"><small>${number(i+1)} / ${number(endOfHall())} · ${safe(a.year)}</small>${ic('ArrowUpRight')}</span>
 <strong>${safe(a.title)}</strong><span class="summary">${safe(a.summary)}</span>
 <span class="stack">${a.tags.slice(0,4).map(s=>'<b>'+safe(s)+'</b>').join('')}</span>
 </span></button>`
 }).join('')+(start+projects.length===endOfHall()?`<button class="last-door" data-do="library"><span>${ic('BookOpen')}${label()[3]}</span></button>`:'')
 const old=$('#works .corridor')
 if(old)old.replaceWith(group)
 else el('works').append(group)
}
function locate(p){
 const small=innerWidth<=750||mobile.matches
 const group=$('#works .corridor:not([inert])')
 const start=Number(group.dataset.start)
 Array.from(group.children).forEach((node,j)=>{
   const i=start+j,z=i-p,sign=i%2?1:-1,end=i===endOfHall()
   const scale=1/(1+Math.max(-.68,z*.88))
   const horizontal=end?0:sign*(small?(.025+Math.min(.7,Math.max(0,-z)*1.6)):.242)*scale*innerWidth
   const up=end?0:Math.min(1,Math.abs(z))*(small?-11:-2)
   node.style.transform=`translate(-50%,-50%) translate(${horizontal}px,${up}vh) scale(${scale}) rotateY(${end||small?0:sign*-16}deg)`
   node.style.zIndex=10-j
   node.style.opacity=Math.min(1,Math.max(0,(z+.76)*3),Math.max(0,1.18-z*(small?.84:.31)))
   node.inert=z<-.55||z>(small?.55:1.4)||end&&Math.abs(z)>.3
 })
 liveHall?.render(p)
}
function show(index){
 scene=index;nav=false
 rooms.forEach((name,i)=>el(name).hidden=i!==index)
 if(index===2){
   liveHall??=createHall(el('tunnel'));locate(place)
 }
 chrome()
}
async function jump(to,fast=false){
 if(to===scene)return
 const from=scene,src=el(rooms[from]),dest=el(rooms[to]),forward=to>from,spin=Math.min(to,from)===1&&Math.max(to,from)===2
 const sign=forward?1:-1
 if(to===2){liveHall??=createHall(el('tunnel'));renderGroup(place);locate(place)}
 dest.hidden=false
 src.style.zIndex=2;dest.style.zIndex=1
 const pieces=all('#intro .fly:not(.tech)')
 if(spin)el('intro').classList.add('spiraling')
 const colors=el('flash')
 await tween(fast?460:spin?1180:820,(v,q)=>{
  const s=calm.matches?0:v
  src.style.opacity=1-(spin&&forward?Math.max(0,(v-.58)/.42):v)
  dest.style.opacity=Math.min(1,v*1.6)
  if(spin){
   const a=forward?s:1-s
   pieces.forEach((n,i)=>{
    const k=a*(1+i*.07)
    const angle=i*2.4
    n.style.transform=`rotate(${-258*k}deg) translate(${Math.cos(angle)*k*k*100}vmax,${Math.sin(angle)*k*k*100}vmax) scale(${1+2.5*k})`
   })
   $('#intro .sky').style.transform=`scale(${1+a*1.1}) rotate(${-27*a}deg)`
   el('gallery').style.transform=`scale(${.35+.65*a})`
  }else if(from===0||to===0){
   const g=el('entry'),a=from===0?s:1-s
   g.style.transformOrigin=mobile.matches?'50% '+(opening?'70%':'20%'):(opening?'75%':'25%')+' 40%'
   g.style.transform='scale('+(1+9*a*a)+')'
   el('intro').style.transform='scale('+(.65+.35*a)+')'
   colors.style.opacity=calm.matches?0:Math.sin(q*Math.PI)**5*.84
  }else if(Math.min(from,to)===3){
   src.style.transform='translateX('+(-100*s*sign)+'%)'
   dest.style.transform='translateX('+((1-s)*100*sign)+'%)'
   src.style.opacity=dest.style.opacity=1
  }else{
   src.style.transform='scale('+(1+sign*s*(forward?2.9:.65))+')'
   dest.style.transform='scale('+(1-sign*(1-s)*(forward?.55:1.25))+')'
   colors.style.opacity=calm.matches?0:Math.sin(q*Math.PI)**6*.5
  }
 })
 ;[src,dest,...pieces,$('#intro .sky'),colors].forEach(n=>n.removeAttribute('style'))
 el('intro').classList.remove('spiraling')
 show(to)
}
async function walk(target,fast=false){
 const origin=place
 if(groupAt(origin)!==groupAt(target)){
  const dir=Math.sign(target-origin)
  const group=$('#works .corridor')
  await tween(fast?200:335,v=>{
   locate(origin+dir*v)
   group.style.opacity=1-v
  })
  renderGroup(target)
  const next=$('#works .corridor')
  await tween(fast?230:390,v=>{
   locate(target-dir*(1-v))
   next.style.opacity=v
  })
  next.style.opacity=''
 }else await tween(fast?300+130*Math.abs(target-origin):740,v=>locate(origin+(target-origin)*v))
 place=target;chrome()
}
async function browse(dir){
 if(locked||nav||modal.open||current!==-1)return
 const {page,count}=collection(),target=page+dir
 if(target<0||target>=count)return
 const focused=document.activeElement.closest('.pager')!==null
 locked=true
 const old=$(scene===2?'#works .corridor':'.bookcase')
 let fresh
 try{
  if(scene===2){
   place=target*groupSize
   renderGroup(place);locate(place)
   fresh=$('#works .corridor')
  }else{
   shelfPage=target
   fresh=old.cloneNode(false)
   fresh.innerHTML=shelfHTML(env(),target)
   old.replaceWith(fresh)
  }
  chrome()
  if(focused)($('.pager [data-do=browse-'+(dir>0?'next':'prev')+']:enabled')||$('.pager button:enabled')).focus({preventScroll:true})
  if(!calm.matches){
   old.inert=true
   fresh.before(old)
   await tween(470,v=>{
    old.style.transform='translateX('+(-dir*v*100)+'vw)'
    fresh.style.transform='translateX('+(dir*(1-v)*100)+'vw)'
   })
  }
 }finally{
  if(fresh){old.remove();fresh.style.transform=''}
  locked=false
 }
}
async function go(target,replay=false){
 if(locked||modal.open)return
 nav=false;chrome()
 if(current!==-1){
  if(target===2)return backToGallery()
  history.replaceState(null,'',location.pathname+location.search)
  await exitProject()
 }
 if(target===scene)return
 locked=true
 try{
  if(replay){
   while(scene>1){
    if(scene===2&&place>0)await walk(0,true)
    await jump(scene-1,true)
   }
  }else if(target===0&&scene>1){
   while(scene>1){if(scene===2&&place)await walk(0,true);await jump(scene-1,true)}
   await jump(0);author=false;chrome()
  }else{
   if(target===2)place=scene>=3?endOfHall():0
   if(scene===2&&target===1&&place)await walk(0,true)
   if(target===3&&scene===2&&place!==endOfHall())await walk(endOfHall(),true)
   await jump(target)
   if(target===0){author=false;chrome()}
  }
 }finally{locked=false}
}
async function step(by,manual=false){
 if(locked||modal.open||nav||!scene||current!==-1)return
 if(scene===2&&place+by>=0&&place+by<=endOfHall()){
  locked=true
  try{await walk(place+by)}finally{locked=false}
 }else if(scene===2&&by===1&&!manual)return
 else if(scene+by>=0&&scene+by<=4)await go(scene+by)
}
function openDialog(html,kind=''){
 focusBefore=document.activeElement
 modal.className=kind
 modal.innerHTML=btn('close','X',t('关闭','Close'),'close')+html
 modal.showModal()
 modal.scrollTop=0
 modal.querySelector('input')?.focus()
}
function closeDialog(){
 modal.close()
 reading=null
 focusBefore?.focus({preventScroll:true})
}
function login(){
 openDialog(`<form id="login"><small>PORTFOLIO / ${t('作者','AUTHOR')}</small>
 <h2>${t('作者登录','Author sign in')}</h2>
 <label>${t('账号','Username')}<input name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="100" required></label>
 <label>${t('密码','Password')}<span class="password-field">
 <input name="password" type="password" autocomplete="current-password" maxlength="256" required>
 ${btn('reveal','Eye',t('显示密码','Show password'),'reveal')}
 </span></label>
 <p class="error" role="alert"></p>
 <button class="primary">${ic('KeyRound')}${t('登录','Sign in')}</button></form>`,'form')
}
function edit(){
 const fields={name:['姓名','Name',24],city:['城市','City',32],status:['当前状态','Availability',64],role:['职业与方向','Role and field',96],motto:['个人签名','Tagline',180],bio:['自我介绍','Biography',4000],contact:['联系寄语','Contact note',350],email:['邮箱','Email',150],phone:['电话','Phone',32],github:['GitHub','GitHub',150]}
 openDialog(`<form id="edit"><small>${t('中文 · ZH','ENGLISH · EN')}</small><h2>${t('编辑个人主页','Edit profile')}</h2>${Object.entries(fields).map(([k,[a,b,max]])=>{
 const val=safe(local[k]??site[k]),attr='name="'+k+'" maxlength="'+max+'" required'
 return `<label>${t(a,b)}${max>150?'<textarea '+attr+' rows="'+(max===4000?6:3)+'">'+val+'</textarea>':'<input '+attr+' value="'+val+'">'}</label>`
 }).join('')}<p class="error" role="alert"></p><button class="primary">${ic('Save')}${t('保存','Save')}</button></form>`,'form')
}
modal.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,fields=Object.fromEntries(new FormData(f)),submit=f.querySelector('.primary')
 submit.disabled=true
 try{
  if(f.id==='login'){
   await request('login',fields);f.reset();logged=true;author=true
   closeDialog();await go(1)
  }else{
   const r=await request('save',{version,fields,locale:lang});site=r.data;version=r.version
   closeDialog();populate();notice(t('修改已保存','Changes saved'))
  }
 }catch(err){
  f.querySelector('.error').textContent=({401:t('账号或密码不正确','Incorrect username or password'),403:t('登录已过期，请重新登录','Session expired. Please sign in again.'),409:t('内容已更新，请刷新后再编辑','Content changed. Reload before editing.'),429:t('请稍等一分钟再试','Wait a minute and try again'),400:t('请检查邮箱、电话和 GitHub 个人主页地址','Check your email, phone and GitHub profile URL')})[err]||t('无法连接本机服务','Could not connect to the server')
 }finally{submit.disabled=false}
}
modal.oncancel=e=>{e.preventDefault();closeDialog()}
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}}
function projectAddress(){
 return local.projects.findIndex(item=>location.hash==='#/projects/'+item.slug)
}
function updateProject(){
 const host=el('project')
 const scroll=host.scrollTop/Math.max(1,host.scrollHeight-host.clientHeight)
 renderProject(host,current,env())
 host.scrollTop=scroll*Math.max(0,host.scrollHeight-host.clientHeight)
 document.title=local.projects[current].title+' · '+local.name
}
async function project(i,viaHistory=false){
 if(i<0||!local.projects[i]||locked||current!==-1)return
 locked=true
 try{
  if(scene!==2){place=i;renderGroup(place);show(2)}
  if(place!==i)await walk(i)
  const host=el('project'),card=$('#works [data-do="case-'+i+'"]')
  if(!viaHistory)history.pushState({tideCase:true},'','#/projects/'+local.projects[i].slug)
  current=i
  updateProject()
  host.hidden=false
  host.scrollTop=0
  el('gallery').inert=true
  if(!calm.matches)await passDoor(card,host,false,tween)
  el('gallery').hidden=true
  chrome()
  host.focus({preventScroll:true})
 }finally{locked=false}
}
async function exitProject(){
 const card=$('#works [data-do="case-'+current+'"]'),host=el('project')
 locked=true
 try{
  nav=false
  el('gallery').hidden=false
  el('gallery').inert=false
  liveHall?.resize()
  locate(place)
  if(!calm.matches&&host.scrollTop>0){
   const start=host.scrollTop
   await tween(230,v=>host.scrollTop=start*(1-v))
  }
  if(!calm.matches)await passDoor(card,host,true,tween)
  host.hidden=true
  host.replaceChildren()
  current=-1
  document.title=local.name+' · '+t('个人主页','Portfolio')
  chrome()
  card.focus({preventScroll:true})
 }finally{locked=false}
}
function backToGallery(){
 if(history.state?.tideCase)history.back()
 else{
  history.replaceState(null,'',location.pathname+location.search)
  return exitProject()
 }
}
async function syncAddress(){
 if(!local)return
 if(locked){requestAnimationFrame(syncAddress);return}
 const next=projectAddress()
 if(next===current)return
 if(modal.open)closeDialog()
 nav=false;chrome()
 if(current!==-1)await exitProject()
 if(next!==-1&&next===projectAddress())await project(next,true)
}
addEventListener('popstate',syncAddress)
function sound(){
 audio??=new AudioContext()
 if(notes){clearInterval(notes);notes=null;audio.suspend()}
 else{
  audio.resume()
  let pos=0
  const play=()=>{
   const tone=audio.createOscillator(),amp=audio.createGain(),now=audio.currentTime
   tone.frequency.value=[261.63,392,523.25,493.88,392,329.63,293.66,196,220,329.63,392,440,523.25,329.63,293.66,392][pos++%16]
   amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(.039,now+.08);amp.gain.exponentialRampToValueAtTime(.0001,now+2.4)
   tone.connect(amp).connect(audio.destination);tone.start();tone.stop(now+2.5)
  }
  play();notes=setInterval(play,610)
 }
 chrome()
}
async function action(a,node){
 if(locked||!a)return
 const [act,id]=a.split('-')
 if(act==='browse')return browse(id==='next'?1:-1)
 if(act==='case')return project(+id)
 if(act==='book'){
  const r=node.getBoundingClientRect()
  openDialog('<div id="reader"></div>','book-modal')
  reading=readBook(env(),+id,$('#reader'),r,closeDialog)
  return
 }
 if(['skill','bio','job','contact','wechat'].includes(act)){
  nav=false;chrome()
  if(act==='contact'&&node?.matches('.memo')&&!calm.matches){
   locked=true
   try{
    await node.querySelector('.fold').animate([
     {translate:'0 0'},{translate:'0 -10%',scale:1.06},{translate:'0 0'}
    ],{duration:260,easing:'ease-out'}).finished
   }finally{locked=false}
  }
  if(act==='wechat'||(act==='contact'&&modal.open))modal.close()
  openDialog(roomDetail(env(),act,+id),'detail '+act);return
 }
 switch(act){
  case 'reveal':{
   const input=$('#login [name=password]'),show=input.type==='password'
   input.type=show?'text':'password'
   node.innerHTML=ic(show?'EyeOff':'Eye')
   node.title=show?t('隐藏密码','Hide password'):t('显示密码','Show password')
   node.setAttribute('aria-label',node.title)
   break
  }
  case 'close':closeDialog();break
  case 'page':reading?.turn(id==='back'?-1:1);break
  case 'audio':sound();break
  case 'guest':opening=false;author=false;if(logged){await request('logout',{});logged=false}go(1);break
  case 'author':
   if(offline){
    openDialog(`<article class="article"><small>PORTFOLIO / OFFLINE</small><h2>${t('作者登录','Author sign in')}</h2>
    <p>${t('离线预览仅供浏览。要编辑资料，请先双击模板文件夹里的「启动主页.cmd」。','This preview is read-only. Start the local site with 启动主页.cmd to edit your profile.')}</p>
    <a class="primary" href="http://127.0.0.1:4370/#author" target="_blank" rel="noopener">${ic('ExternalLink')}${t('前往本机登录','Open local sign in')}</a></article>`,'form')
    break
   }
   opening=true;if(logged){author=true;go(1)}else login();break
  case 'logout':await request('logout',{});author=false;logged=false;chrome();notice(t('已切换为访客','Signed out'));break
  case 'edit':edit();break
  case 'lang':lang=t('en','zh');try{localStorage.tideLang=lang}catch{}populate();break
  case 'menu':nav=true;chrome();$('#rail nav button').focus();break
  case 'hide':nav=false;chrome();$('#rail .tab').focus();break
  case 'top':go(1,true);break
  case 'home':go(0);break
  case 'intro':go(1);break
  case 'gallery':go(2);break
  case 'library':go(3);break
  case 'study':go(4);break
  case 'next':step(1,true);break
  case 'prev':step(-1);break
 }
}
let swipe=null,skipClick=0
document.addEventListener('click',e=>{
 if(performance.now()<skipClick)return
 const node=e.target.closest('[data-do]')
 if(node)action(node.dataset.do,node).catch(()=>notice(t('操作失败，请检查本机服务','Check the local server')))
})
document.addEventListener('pointerdown',e=>{swipe={x:e.clientX,y:e.clientY,id:e.pointerId}})
document.addEventListener('pointercancel',()=>{swipe=null})
document.addEventListener('pointerup',e=>{
 if(!swipe||swipe.id!==e.pointerId)return
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null
 if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)&&(reading||(!modal.open&&!nav&&current===-1&&collection().count>1))){
  const dir=dx<0?1:-1
  if(reading)reading.turn(dir)
  else browse(dir)
  skipClick=performance.now()+280
 }
 else if(!modal.open&&current===-1&&Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)){step(dy<0?1:-1);skipClick=performance.now()+280}
})
let wheelEnd
document.addEventListener('wheel',e=>{
 if(modal.open||e.ctrlKey||current!==-1)return
 e.preventDefault()
 if(locked||nav||!scene)return
 if(queue*e.deltaY<0)queue=0
 queue+=e.deltaY*(e.deltaMode?22:1)
 clearTimeout(wheelEnd);wheelEnd=setTimeout(()=>queue=0,180)
 if(Math.abs(queue)>=44){step(queue<0?1:-1);queue=0}
},{passive:false})
document.addEventListener('keydown',e=>{
 if(modal.open){
  if(reading&&['ArrowRight','ArrowLeft'].includes(e.key))reading.turn(e.key==='ArrowRight'?1:-1)
  return
 }
 if(e.key==='Escape'&&nav){action('hide');return}
 if(current!==-1){if(e.key==='Escape'&&!locked)backToGallery();return}
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.key)&&collection().count>1){
  e.preventDefault()
  browse(e.key==='ArrowRight'?1:-1)
 }
 if(e.key==='ArrowUp')step(1,true)
 if(e.key==='ArrowDown')step(-1)
 if(e.key==='Home'&&scene)action('top')
})
function size(){
 liveHall?.resize();if(scene===2)locate(place)
}
addEventListener('resize',size)
try{
 const info=await request('site');site=info.data;logged=info.author;version=info.version
 populate();size()
 if(!offline&&location.hash==='#author'){
  history.replaceState(null,'',location.pathname+location.search)
  await action('author')
 }
 const first=projectAddress()
 if(first!==-1){
  place=first;renderGroup(place);show(2)
  current=first;updateProject()
  el('gallery').hidden=true;el('project').hidden=false
  chrome();el('project').focus({preventScroll:true})
 }
}catch(e){console.error(e);el('entry').textContent=t('请通过「启动主页」打开本机网站','Start the local server to open this site.')}
