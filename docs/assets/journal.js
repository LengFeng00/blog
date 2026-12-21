const $ = selector => document.querySelector(selector)
const root = document.documentElement
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.theme = root.dataset.theme } catch {}
}
const dialog = $('#search')
const input = $('#search input')
function search() {
  const terms = input.value.trim().toLowerCase().split(/\s+/)
  const links = window.posts.filter(p => {
    const haystack = [p.title,p.category,...p.tags,p.text].join(' ').toLowerCase()
    return terms.every(t => haystack.includes(t))
  }).map(p => {
    const link = document.createElement('a')
    link.href = p.href
    link.textContent = p.title
    return link
  })
  $('#results').replaceChildren(...links)
  if(!links.length) $('#results').textContent='没有找到相关文章，换个关键词试试。'
}
$('#find').onclick = () => {
  dialog.showModal()
  input.select()
  search()
}
dialog.onclick = e => { if(e.target === dialog) dialog.close() }
input.oninput = search
$('#search form').onsubmit = e => {
  if(e.submitter) return
  e.preventDefault()
  $('#results a')?.click()
}
input.onkeydown = e => {
  if(e.key === 'Escape' && !e.isComposing) {
    e.preventDefault()
    dialog.close()
    return
  }
  if(e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    $('#results a')?.click()
  }
}
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'&&$('details'))$('details').open=false
  if(e.key === '/' && !$('dialog[open]') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    $('#find').click()
  }
})
const filters = document.querySelectorAll('.filters button')
filters.forEach(btn => btn.onclick = () => {
  filters.forEach(item=>item.setAttribute('aria-pressed',item===btn))
  document.querySelectorAll('.grid article').forEach(article => {
    article.hidden = !!btn.dataset.category && btn.dataset.category!==article.dataset.category
  })
})

function activateAlbum(){
  const scene=$('.scenes')
  const pictures=[...scene.querySelectorAll('img')]
  const dial=$('.ruler input')
  const labels=[...document.querySelectorAll('[data-scene]')]
  let current=0,swipe
  function display(n){
    current=(Number(n)+pictures.length)%pictures.length
    pictures.forEach((img,i)=>{img.hidden=i!==current})
    labels.forEach((label,i)=>label.setAttribute('aria-pressed',String(i===current)))
    $('#scene-name').textContent=pictures[current].dataset.label
    dial.value=current
    dial.setAttribute('aria-valuetext',pictures[current].dataset.label)
  }
  $('#previous').onclick=()=>display(current-1)
  $('#next').onclick=()=>display(current+1)
  labels.forEach((label,i)=>label.onclick=()=>display(i))
  dial.oninput=()=>display(dial.value)
  scene.addEventListener('touchstart',e=>{
    swipe=e.target.closest('button,.ruler')?null:e.touches[0]
  },{passive:true})
  scene.addEventListener('touchend',e=>{
    if(!swipe)return
    const dx=e.changedTouches[0].clientX-swipe.clientX
    const dy=e.changedTouches[0].clientY-swipe.clientY
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))display(current+(dx<0?1:-1))
    swipe=null
  })
  display(0)
}
function contributions({end,totals}){
  const input=$('#inspect')
  const tooltip=$('#measure')
  const periods=[...document.querySelectorAll('[data-days]')]
  const month=d=>d.slice(5).replace('-','/')
  const fmt=d=>d.replaceAll('-','.')
  let series=[]
  function inspect(i,show){
    const point=series[i]
    const label=point.day+' · 当日 '+point.count+' 次 · 累计 '+point.sum+' 次'
    input.setAttribute('aria-valuetext',label)
    tooltip.hidden=!show
    tooltip.textContent=label
    tooltip.dataset.label=label
    tooltip.style.setProperty('--offset',(-100*i/(series.length-1))+'%')
    tooltip.style.left=(100*i/(series.length-1))+'%'
    tooltip.style.setProperty('--marker',point.y/96*100+'%')
  }
  function draw(length){
    let sum=0
    series=Array.from({length},(_,i)=>{
      const day=new Date(Date.parse(end)-(length-1-i)*86400000).toISOString().slice(0,10)
      const count=totals[day]||0
      sum+=count
      return {day,count,sum}
    })
    const high=Math.max(2,Math.ceil(sum/2)*2)
    const coords=series.map((p,i)=>{
      p.y=95-90*p.sum/high
      return (720*i/(length-1)).toFixed(2)+' '+p.y.toFixed(2)
    })
    const path='M'+coords.join(' L')
    $('#line').setAttribute('d',path)
    $('#area').setAttribute('d',path+' L720 96H0Z')
    $('.axis').replaceChildren(...[high,high/2,0].map(n=>{
      const span=document.createElement('span')
      span.textContent=n
      return span
    }))
    $('.marks').replaceChildren(...Array.from({length:7},(_,i)=>{
      const label=document.createElement('span')
      label.textContent=month(series[Math.round((length-1)*i/6)].day)
      return label
    }))
    $('#total').textContent=sum
    $('#period').textContent='累计  '+fmt(series[0].day)+' – '+fmt(end)
    $('#period').dataset.end=fmt(end)
    periods.forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.days)===length))
    input.max=length-1
    input.value=length-1
    inspect(length-1,false)
  }
  periods.forEach(btn=>btn.onclick=()=>draw(Number(btn.dataset.days)))
  input.oninput=input.onfocus=()=>inspect(Number(input.value),true)
  input.onblur=input.onpointerleave=()=>tooltip.hidden=true
  input.onpointermove=e=>{
    if(e.pointerType!=='mouse')return
    const box=input.getBoundingClientRect()
    input.value=Math.round((e.clientX-box.left)/box.width*input.max)
    inspect(Number(input.value),true)
  }
  draw(365)
}
if($('.scenes')){
  activateAlbum()
  if(window.fieldCalendar)contributions(window.fieldCalendar)
  else $('.activity').hidden=true
  const more=$('details'),share=$('#sharebox')
  document.addEventListener('click',e=>{if(!more.contains(e.target))more.open=false})
  $('#share').onclick=()=>{
    $('#copied').textContent=''
    share.showModal()
  }
  share.onclick=e=>{if(e.target===share)share.close()}
  $('#copy').onclick=async()=>{
    const field=$('.share-row input')
    try{await navigator.clipboard.writeText(field.value);$('#copied').textContent='主页链接已复制'}
    catch{field.select();$('#copied').textContent='链接已选中，请手动复制。'}
  }
  function navPosition(){
    const active=location.hash==='#notes'?'index.html#notes':'index.html'
    for(const a of document.querySelectorAll('#nav a')){
      if(a.getAttribute('href')===active)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
  }
  window.addEventListener('hashchange',navPosition)
  navPosition()
}
