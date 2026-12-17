export function renderProject(host,i,{local,t,safe,ic,btn,number,projectArt}){
 const item=local.projects[i]
 const title=safe(item.title)
 const placeholder=item.repo.startsWith('https://github.com/your_username/')
 const accents=['#85e4cf','#ffc788','#b2cdff','#f4b7cd','#c5e3a0']
 host.style.setProperty('--accent',accents[i%accents.length])
 host.innerHTML=`<article>
 <div class="project-cover">
  <img src="${projectArt(item,i)}" data-fallback="project-0${i%3+1}.webp" alt="">
  <div class="project-width">
   <small>PROJECT &nbsp; ${number(i+1)} / ${number(local.projects.length)} &nbsp; · &nbsp; ${safe(item.year)}</small>
   <h1 id="project-title">${title}</h1>
  </div>
 </div>
 <div class="project-width project-text">
  <div class="project-summary">
   <p>${safe(item.summary)}</p>
   <div class="stack">${item.tags.map(a=>'<b>'+safe(a)+'</b>').join('')}</div>
   <b>${safe(item.metric)}</b>
  </div>
  ${item.sections.map(([title,...ps],j)=>`<div class="project-chapter">
    <h2><small>${number(j+1)}</small>${safe(title)}</h2>
    <div>${ps.map(p=>'<p>'+safe(p)+'</p>').join('')}</div>
   </div>`).join('')}
  <footer>${btn('gallery','ArrowLeft',t('回到作品集','Back to projects'),'project-back',true)}
   <a ${placeholder?'aria-disabled="true"':'href="'+safe(item.repo)+'" target="_blank" rel="noopener"'}>${ic('Github')}${placeholder?t('GitHub 仓库占位','GitHub repo placeholder'):t('在 GitHub 查看源码','Source on GitHub')+ic('ArrowUpRight')}</a>
  </footer>
 </div>
 </article>`
}

// Open the cover on its hinge and reveal the live page through the moving aperture.
export async function passDoor(card,page,reverse,tween){
 const gallery=document.getElementById('gallery')
 const steps=document.getElementById('steps')
 const rail=document.getElementById('rail')
 const box=card.getBoundingClientRect()
 const left=box.left,top=box.top,width=box.width,height=box.height
 const w=innerWidth,h=innerHeight
 const portal=document.createElement('div')
 portal.className='passage work'
 portal.inert=true
 const wing=card.querySelector('.leaf').cloneNode(true)
 portal.append(wing)
 document.body.append(portal)
 portal.style.cssText=`left:${left}px;top:${top}px;width:${width}px;height:${height}px`
 card.style.visibility='hidden'
 page.classList.add('crossing')
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const dx=w/2-left-width/2,dy=h/2-top-height/2
 const flare=document.createElement('div')
 flare.className='rim'
 flare.inert=true
 document.body.append(flare)
 const halo=page.querySelector('.project-cover')
 const midY=halo.offsetTop+halo.offsetHeight/2
 const coverScale=Math.max(1,h/halo.offsetHeight)
 portal.style.opacity=reverse?'0':'1'
 page.style.opacity=reverse?'1':'0'
 flare.style.opacity='0'
 try{
  await tween(reverse?730:1080,(_,time)=>{
   const u=reverse?1-time:time
   const opening=smooth(u/.62),move=smooth((u-.06)/.78),zoom=smooth((u-.19)/.64)
   const x=left*(1-move),y=top*(1-move)
   const right=(w-box.right)*(1-move),bottom=(h-box.bottom)*(1-move)
   const k=1+(h/height-1)*move
   portal.style.opacity=1
   portal.style.transform=`translate3d(${-left*move}px,${dy*move}px,0) scale(${k})`
   wing.style.transform=`rotateY(${-110*opening}deg)`
   wing.style.opacity=1-smooth((u-.43)/.15)
   page.style.clipPath=`inset(${y}px ${right}px ${bottom}px ${x}px)`
   page.style.opacity=smooth(u/.16)
   flare.style.cssText=`inset:${y}px ${right}px ${bottom}px ${x}px;opacity:${Math.sin(Math.PI*smooth(u/.78))}`
   halo.style.transform=`translate(${-dx*(1-move)}px,${(h/2-midY)*(1-zoom)-dy*(1-move)}px) scale(${1+(coverScale-1)*(1-zoom)})`
   page.style.setProperty('--reveal',smooth((u-.765)/.235))
   gallery.style.transform=`translate(${dx*move}px,${dy*move}px) scale(${1+.56*move})`
   gallery.style.opacity=1-smooth((u-.2)/.64)
   steps.style.opacity=rail.style.opacity=1-smooth(u/.36)
  })
 }finally{
  portal.remove();flare.remove()
  card.style.visibility=''
  page.classList.remove('crossing')
  for(const prop of ['clip-path','opacity','--reveal'])page.style.removeProperty(prop)
  halo.style.transform=gallery.style.transform=gallery.style.opacity=steps.style.opacity=rail.style.opacity=''
 }
}
