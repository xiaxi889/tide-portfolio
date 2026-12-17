const colors=['#262932','#3153a7','#ccd2db','#9dc8c5']
const contrast=['#e2ebff','#fff','#1e232b','#162f3e']
const tone=i=>'--tone:'+colors[i%colors.length]+';--type:'+contrast[i%contrast.length]
const tools=['Server','Database','Monitor','Wrench','BrainCircuit']
const random=Array.from({length:150},()=>Math.random())
export const shelfSize=4
function filler(start){
 return '<div class="filler">'+Array.from({length:12},(_,i)=>{
   const n=random[start+i],r=random[start+i+9]
   return `<i style="--tone:${['#32363d','#42474e','#2d3136','#353943','#3c434b','#363d44'][Math.floor(r*6)]};height:${53+n*42}%;width:${6+random[start+i+14]*10}%;rotate:${n>.84?-8:0}deg"></i>`
 }).join('')+'</div>'
}
export function shelfHTML({local,t,safe,ic,art,number},page){
 const start=page*shelfSize
 const entries=local.books.slice(start,start+shelfSize).map((_,i)=>i+start)
 if(!entries.length)return `<p class="empty-shelf">${t('暂无文章','No articles yet')}</p>`
 const rows=entries.length===2?[[entries[0]],[entries[1]]]:[entries.slice(0,2),entries.slice(2)]
 const book=i=>{
  const a=local.books[i]
  return `<button class="volume" data-do="book-${i}" style="${tone(i)}" title="${safe(a.title)}"><small>${number(i+1)} · ${safe(a.date)}</small><img draggable="false" src="${art('fold'+i%colors.length+'.png')}" alt=""><strong>${safe(a.title)}</strong>${ic('ArrowUpRight')}</button>`
 }
 return rows.map((row,k)=>{
  const offset=k?75:2
  if(random[(page*2+k)%random.length]>.5)row.reverse()
  const center=row.length?row.map(book).join(filler(offset+22)):filler(offset+11)+filler(offset+22)+filler(offset+33)
  return '<div class="shelf">'+filler(offset)+center+filler(offset+43)+'</div>'
 }).join('')
}
export function renderRooms(context,page){
 const {local,t,btn,safe,ic}=context
 document.querySelector('#library').innerHTML=`<h2 class="room-title">${t('博客','Library')}</h2>
 <div class="bookcase">${shelfHTML(context,page)}</div>${btn('study','ChevronRight',t('关于我','About me'),'to-study')}`
 document.querySelector('#study').innerHTML=`<h2 class="room-title">${t('关于我','About me')}</h2>
 <div class="wall"><div class="peg"><h3>${t('技能','Skills')}</h3>
 <div class="rack">${local.skills.map((item,i)=>`<button data-do="skill-${i}" title="${safe(item.name)}" aria-label="${safe(item.name)}"><i>${ic(tools[i])}</i><span>${safe(item.name)}</span><span class="compact">${safe(item.short||item.name)}</span></button>`).join('')}</div></div>
 <div class="awards"><h3>${t('工作与教育','Work & education')}</h3><div class="rack">${local.history.map(([date,title],i)=>`<button data-do="job-${i}" title="${safe(title)}"><i class="trophy" aria-hidden="true">${ic('Trophy')}${ic(['BriefcaseBusiness','UserRound','GraduationCap'][i])}</i><span>${safe(local.historyLabels?.[i]||title)}</span></button>`).join('')}</div></div>
 </div>
 <div class="table"><div class="objects">
 <button class="letter" data-do="bio"><strong>${t('自我介绍','About me')}</strong><span>${safe(local.bio)}</span><b>${safe(local.name)}</b></button><i class="pen"></i>
 <button class="memo" data-do="contact" title="${t('联系方式','Contact')}">
  <span class="fold"><span class="note-face">
   ${ic('Paperclip')}${ic('Mail')}<strong>${t('联系方式','Contact')}</strong>${ic('ArrowUpRight')}
  </span></span>
 </button>
 </div></div>`
}
export function roomDetail({t,site,local,ic,safe,btn,art},kind,id){
 const part=([title,...ps])=>'<h3>'+safe(title)+'</h3>'+ps.map(x=>'<p>'+safe(x)+'</p>').join('')
 let text=''
 switch(kind){
 case 'bio':text=`<small>PROFILE / ${new Date().getFullYear()}</small><h2>${safe(local.name)}</h2><b>${safe(local.role)}</b><p>${safe(local.bio)}</p>${local.principles.map(part).join('')}`;break
 case 'job':{
 const [date,title,org,...points]=local.history[id]
 text=`<small>${safe(date)}</small><h2>${safe(title)}</h2><b>${safe(org)}</b>${points.map(s=>'<p>'+safe(s)+'</p>').join('')}`;break
 }
 case 'skill':{
 const {name,items}=local.skills[id]
 text=`${ic(tools[id])}<h2>${safe(name)}</h2>`+(id===4?'<p>'+safe(items[0])+'</p>':'<div class="stack">'+items.map(x=>'<b>'+safe(x)+'</b>').join('')+'</div>');break
 }
 case 'contact':
 text=`<small>CONTACT</small><h2>${t('一起做点东西','Let’s build something')}</h2><p>${safe(local.contact)}</p>
 <a ${site.email.endsWith('@example.com')?'aria-disabled="true"':'href="mailto:'+safe(site.email)+'"'}>${ic('Mail')}${safe(site.email)}</a>
 <a ${/[1-9]/.test(site.phone)?'href="tel:'+safe(site.phone.replaceAll(' ',''))+'"':'aria-disabled="true"'}>${ic('Phone')}${safe(site.phone)}</a>
 <a ${site.github.endsWith('/your_username')?'aria-disabled="true"':'target="_blank" rel="noopener" href="'+safe(site.github)+'"'}>${ic('Github')} GitHub ${site.github.endsWith('/your_username')?'· your_username':ic('ArrowUpRight')}</a>
 ${btn('wechat','QrCode',t('微信','WeChat'),'',true)}`;break
 case 'wechat':text=`<h2>${t('微信','WeChat')}</h2>${site.wechatImage?'<img class="qr" src="'+art(site.wechatImage)+'" alt="WeChat">':'<div class="qr placeholder">'+ic('QrCode')+t('微信二维码占位','WeChat QR placeholder')+'</div>'}${btn('contact','ArrowLeft',t('联系方式','Contact'),'return',true)}`;break
 }
 return '<article class="article">'+text+'</article>'
}
export function readBook({local,btn,ic,safe,t,calm,art,number},i,host,origin,close){
 const book=local.books[i],pages=book.sections
 let index=0,busy=false
 host.style.cssText=tone(i)
 function draw(){
  if(!index){
   host.innerHTML=`<button type="button" class="cover" data-do="page-next"><small>VOL. ${number(i+1)} · ${safe(book.date)}</small><img draggable="false" src="${art('fold'+i%colors.length+'.png')}" alt=""><strong>${safe(book.title)}</strong><span>${safe(local.name)} ${ic('ChevronRight')}</span></button>`
   return
  }
  const [title,...p]=pages[index-1]
  host.innerHTML=`<article class="page"><div class="page-body"><small>${safe(book.date)} · ${number(i+1)}</small><h2>${safe(title)}</h2>${index===1?'<p>'+safe(book.summary)+'</p>':''}${p.map(x=>'<p>'+safe(x)+'</p>').join('')}</div>
  <div class="foot">${btn('page-back','ChevronLeft',t('上一页','Previous'))}<button data-do="page-next">${index} / ${pages.length}</button>${btn('page-next',index===pages.length?'Check':'ChevronRight',index===pages.length?t('合上书','Close book'):t('下一页','Next'))}</div></article>`
 }
 draw()
 const rect=host.getBoundingClientRect()
 const from='translate('+(origin.x+origin.width/2-rect.x-rect.width/2)+'px,'+(origin.y+origin.height/2-rect.y-rect.height/2)+'px) scale('+(origin.width/rect.width)+')'
 if(!calm)host.animate([{transform:from},{transform:'none'}],{duration:470,easing:'cubic-bezier(.2,.75,.3,1)'})
 return {async turn(dir){
   if(busy)return
   busy=true
   if(index+dir<=0||index+dir>pages.length){
    if(!calm)await host.animate([{transform:'none'},{transform:from}],{duration:310}).finished
    close();return
   }
   const old=host.firstElementChild
   index+=dir;draw()
   host.append(old);old.inert=true
   old.style.transformOrigin=dir>0?'left':'right'
   if(!calm)await old.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(-dir*120)+'deg)',filter:'brightness(.68)'}],{duration:420,easing:'ease-in-out'}).finished
   old.remove();busy=false
 }}
}
