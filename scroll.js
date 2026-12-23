const pages=[document.querySelector('header'),...document.querySelectorAll('section')]
const labels=['Start','HomeGrow','Shark Boat','Duckietown Taxi','Baxandall Mixer','About']
const world=document.createElement('div'),rail=document.createElement('div')
world.id='world';world.setAttribute('aria-hidden','true');rail.id='rail'
document.body.prepend(world,rail)
;['intro','grow','deep','city','sound','rootsbg'].forEach((c,i)=>{
 let layer=document.createElement('div');layer.className=c;world.append(layer)
 if(i===1)layer.append(garden)

 if(i===3)layer.append(document.querySelector('.road'))
 if(i===5)layer.innerHTML='<b></b><b></b><b></b>'
 if(!pages[i].id)pages[i].id='project'+i
 let link=document.createElement('a');link.href='#'+pages[i].id;link.title=labels[i];link.setAttribute('aria-label',labels[i]);rail.append(link)
})
// Size each animated background to its content, including expanded details.
function fitScenes(){
 const start=world.getBoundingClientRect().top
 let end=0
 pages.forEach((page,i)=>{
  const r=page.getBoundingClientRect(),layer=world.children[i]
  layer.style.top=Math.round(r.top-start)+'px'
  layer.style.height=Math.ceil(r.height)+1+'px'
  end=r.bottom-start
 })
 world.style.height=Math.ceil(end)+'px'
 updateScene()
}
function updateScene(){
 let current=0
 pages.forEach((page,i)=>{if(page.getBoundingClientRect().top<=innerHeight*.5)current=i})
 if(document.body.dataset.i==current)return
 document.body.dataset.i=current
 pages.forEach((p,i)=>{p.classList.toggle('visible',i===current);world.children[i].classList.toggle('on',i===current);rail.children[i].classList.toggle('active',i===current)})
}
const layoutObserver=new ResizeObserver(fitScenes)
pages.forEach(page=>layoutObserver.observe(page,{box:'border-box'}))
addEventListener('scroll',updateScene,{passive:true});addEventListener('resize',fitScenes);fitScenes()
const aboutCards=document.querySelectorAll('#about .bio')
function alignBorders(){
 const bg=world.children[5].getBoundingClientRect()
 for(const card of aboutCards){
 const r=card.getBoundingClientRect()
 card.style.setProperty('--panel',bg.width+'px '+bg.height+'px')
 card.style.setProperty('--seam',(bg.x-r.x)+'px '+(bg.y-r.y)+'px')
 }
}
new ResizeObserver(alignBorders).observe(world)
document.fonts.ready.then(alignBorders)
new ResizeObserver(alignBorders).observe(world.children[5])
pages[5].addEventListener('transitionend',alignBorders)
alignBorders()
world.children[2].insertAdjacentHTML('afterbegin','<div class=glints></div><div class="glints second"></div>')

const upper=garden.querySelector('.e0')
const backing=document.createElement('div')
backing.className='edge backLeaves'
upper.before(backing)
function fillTop(){
 const count=Math.ceil(innerWidth/32)
 let leaves=''
 for(let i=0;i<=count;i++){
  const rotation=Math.sin(i*2.3)*19
  leaves+='<svg viewBox="-160 -160 320 320" style="left:'+i*100/count+'%;color:'+['#16563e','#256249','#286741','#184d37'][i%4]+';animation-delay:-'+i%9+'s"><g transform="rotate('+rotation+')"><use href="#leaf"/></g></svg>'
 }
 backing.innerHTML=leaves
}
fillTop();addEventListener('resize',fillTop)

const pager=document.createElement('div')
pager.id='pageNav'
pager.setAttribute('role','navigation')
pager.setAttribute('aria-label','Section navigation')
pager.innerHTML='<button aria-label="Previous section">←</button><button aria-label="Next section">→</button><button>Back to top ↑</button>'
document.body.append(pager)
const [prevPage,nextPage,topPage]=pager.children
function visitPage(i){
 if(i<0||i>=pages.length)return
 pages[i].scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 history.replaceState(null,'',i?'#'+pages[i].id:location.pathname+location.search)
}
function syncNav(){
 const i=Number(document.body.dataset.i)
 prevPage.disabled=i===0
 nextPage.disabled=i===pages.length-1
 topPage.hidden=i===0
 prevPage.title=labels[i-1]||'Previous section'
 nextPage.title=labels[i+1]||'Next section'
}
prevPage.onclick=()=>visitPage(+document.body.dataset.i-1)
nextPage.onclick=()=>visitPage(+document.body.dataset.i+1)
topPage.onclick=()=>visitPage(0)
new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:['data-i']})
syncNav()
