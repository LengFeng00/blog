const {render,parse}=require('./generate.cjs')
const {publish,loadSources,validate}=require('./publish.cjs')
const $=id=>document.getElementById(id)
const icons={
  plus:'M12 4v16M4 12h16',external:'M6 18 18 6M6 6h12v12',
  back:'M4 12h16M10 6l-6 6 6 6',search:'M20 20l-4-4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  sync:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6m-5 5a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
  pen:'M4 20l4-1L21 6l-3-3L5 16zM14 7l3 3',
  image:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8v1',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  link:'M8 16l8-8M14 4l1-1a4.3 4.3 0 0 1 6 6l-4 4a4 4 0 0 1-4 1M10 20l-1 1a4.3 4.3 0 0 1-6-6l4-4a4 4 0 0 1 4-1'
}
function icon(id){return '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg></i>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const local=location.origin==='http://127.0.0.1:38721'
if(window.top!==window.self)throw Error('请独立打开后台')
const session=local?location.hash.slice(1):''
if(local&&session){
  sessionStorage.session=session
  history.replaceState(null,'',location.pathname)
}
const base='https://kanbllab.cn/'
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const text=(tag,str,cls='')=>{
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=str
  return el
}
let sources={},list=[],drafts=[],draft,tab='published',db,timer,sending=false,revision=0
const ids=['title','category','tags','date','slug','summary','body']
function notice(msg,error=false){
  $('notice').hidden=!msg
  $('notice').className=error?'error':''
  $('notice').textContent=msg
}
function fail(err){notice(err.message||String(err),true)}
window.addEventListener('unhandledrejection',e=>fail(e.reason))
function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('lengfeng-studio',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('drafts',{keyPath:'id'})
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(Error('当前浏览器无法使用草稿箱，请检查浏览器存储权限。'))
  })
}
function store(method,value){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('drafts',method==='getAll'?'readonly':'readwrite')
    const op=tx.objectStore('drafts')[method](value)
    tx.oncomplete=()=>resolve(op.result)
    tx.onabort=()=>reject(Error('草稿保存失败，请先导出，并检查可用存储空间。'))
  })
}
async function localRequest(action,payload={}){
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Studio':sessionStorage.session||''},body:JSON.stringify(payload)})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'本机后台不可用，请重新双击启动文件。')
  return result
}
function github(token){
  return async(route,method='GET',payload,raw=false)=>{
    const headers={Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}
    if(token)headers.Authorization='Bearer '+token
    const response=await fetch('https://api.github.com/repos/LengFeng00/blog'+route,{
      method,headers,cache:'no-store',redirect:'error',body:payload?JSON.stringify(payload):undefined
    })
    if(!response.ok)throw Error(({401:'令牌无效或已过期。',403:'请检查网络、请求频率或 blog 仓库的 Contents 写权限。',404:'未找到仓库或文件，请检查令牌的仓库范围。',422:'提交冲突，请同步后重试。'})[response.status]||'GitHub 请求失败 '+response.status)
    return raw?response.text():response.json()
  }
}
function post(key,raw){
  const {tags,...p}=parse(raw)
  return {...p,tags:tags.join('，'),slug:key.slice(6,-3),original:key,id:key,previous:raw,images:{}}
}
function readLibrary(files){
  list=Object.keys(files).filter(k=>k.startsWith('posts/')).map(k=>post(k,files[k]))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.slug.localeCompare(a.slug))
  sources=files
  $('categories').replaceChildren(...Array.from(new Set(list.map(p=>p.category)),t=>text('option',t)))
  $('new').disabled=false
  show(tab)
}
function url(id,entry){
  return entry.images?.[id]?'data:image/webp;base64,'+entry.images[id]:
    (local&&id.startsWith('img-')?base:'../')+'assets/'+id+'.webp'
}
function show(view){
  tab=view
  $('counts').textContent=list.length+' 篇已发布 · '+drafts.length+' 篇本机草稿'
  for(const id of ['drafts','published'])$(id).setAttribute('aria-pressed',tab===id)
  const q=$('query').value.toLowerCase().trim()
  const records=(tab==='drafts'?drafts:list).filter(p=>[p.title,p.category,p.tags].join(' ').toLowerCase().includes(q))
  $('items').replaceChildren()
  if(!records.length)$('items').append(text('div',q?'没有匹配的内容。':'还没有草稿，点击「写文章」开始。','empty'))
  for(const p of records){
    const item=text('div','','article')
    const img=new Image()
    img.src=url(p.image||'field',p)
    img.alt=''
    const info=text('div','','details')
    info.append(text('strong',p.title||'未命名文章'),text('p',p.profile?'个人介绍':p.tags.split(/[,，]/).filter(Boolean).map(t=>'# '+t.trim()).join('   ')))
    const edit=text('button','','edit')
    edit.innerHTML=icon('pen')+(tab==='published'?'编辑':'继续')
    edit.onclick=()=>openDraft(p)
    const type=p.category||'个人介绍'
    item.append(img,info,text('span',type,'cat c'+(['生信笔记','编程实践','生活随笔'].indexOf(type)===-1?1:['生信笔记','编程实践','生活随笔'].indexOf(type))),text('time',p.updated||p.date),edit)
    if(tab==='drafts'){
      const remove=text('button','移除','remove')
      remove.onclick=async()=>{
        if(!confirm('仅移除本机草稿「'+(p.title||'未命名')+'」？此操作无法撤销。'))return
        await store('delete',p.id)
        await reloadDrafts()
        show('drafts')
      }
      item.append(remove)
    }else{
      const link=text('a','','out')
      link.innerHTML=icon('external')
      link.title='阅读原文'
      link.href=base+'post-'+p.slug+'.html'
      link.target='_blank'
      link.rel='noopener'
      item.append(link)
    }
    $('items').append(item)
  }
}
async function reloadDrafts(){
  drafts=(await store('getAll')).sort((a,b)=>b.time-a.time)
}
async function refresh(){
  $('refresh').disabled=true
  notice('正在从 GitHub 同步…')
  try{readLibrary(local?await localRequest('load'):await loadSources(github()));notice('')}
  catch(e){fail(e)}finally{$('refresh').disabled=false}
}
$('refresh').onclick=refresh
for(const id of ['published','drafts'])$(id).onclick=()=>show(id)
$('query').oninput=()=>show(tab)
$('new').onclick=()=>openDraft({id:crypto.randomUUID(),slug:'note-'+today().replaceAll('-','')+'-'+crypto.randomUUID().slice(0,5),date:today(),category:'生信笔记',image:'rice',images:{},previous:null})
$('bio').onclick=()=>{
  if(!sources['profile.json'])return
  const raw=sources['profile.json'],p=JSON.parse(raw)
  openDraft({id:'profile.json',original:'profile.json',profile:true,previous:raw,title:p.name,summary:p.intro,body:p.body,image:'field',images:{}})
}
function openDraft(record){
  const copy=drafts.find(d=>d.id===record.id)
  draft=structuredClone(copy||record)
  notice(copy&&tab==='published'?'已恢复这篇内容的本机草稿。':'')
  $('library').hidden=true
  $('editor').hidden=false
  $('postFields').hidden=!!draft.profile
  $('title').placeholder=draft.profile?'公开署名':'输入文章标题'
  $('title').maxLength=draft.profile?24:150
  $('abstract').textContent=draft.profile?'首页简介':'摘要'
  $('summary').placeholder=draft.profile?'一句话介绍自己':'留空时自动从正文提取'
  $('summary').maxLength=draft.profile?100:300
  $('kind').textContent=draft.profile?'个人介绍':draft.original?'编辑文章':'新文章'
  $('state').textContent=copy?'本机草稿':''
  $('slug').disabled=!!draft.original
  for(const id of ids)$(id).value=draft[id]||''
  document.querySelector('.panes').classList.remove('show')
  $('view').textContent='预览'
  renderCovers()
  preview()
  window.scrollTo(0,0)
}
function renderCovers(){
  $('covers').replaceChildren()
  const choices={rice:'稻田',desk:'书桌',train:'车窗'}
  for(const id of new Set([draft.image,draft.original&&!draft.profile?parse(draft.previous).image:null,...(draft.covers||[])])){
    if(id&&!choices[id])choices[id]='自定义封面'
  }
  for(const [id,name] of Object.entries(choices)){
    const btn=text('button','')
    const img=new Image()
    img.src=url(id,draft)
    img.alt=name
    btn.setAttribute('aria-pressed',draft.image===id)
    btn.append(img)
    btn.onclick=()=>{draft.image=id;renderCovers();changed()}
    $('covers').append(btn)
  }
}
function preview(){
  const body=$('body').value
  $('words').textContent=body.replace(/\s/g,'').length+' 字'
  $('preview').innerHTML=body?render(body).replace(/src="assets\//g,'src="../assets/'):'<p>正文预览</p>'
  for(const img of $('preview').querySelectorAll('img')){
    const m=img.getAttribute('src').match(/^\.\.\/assets\/([a-z0-9-]+)\.webp$/)
    if(m)img.src=url(m[1],draft)
  }
}
function capture(){
  for(const id of ids)draft[id]=$(id).value
  draft.time=Date.now()
  draft.updated=today()
}
let dirty=false
function changed(){
  dirty=true
  revision++
  $('state').textContent='待保存'
  clearTimeout(timer)
  timer=setTimeout(()=>save(),500)
}
async function save(){
  clearTimeout(timer)
  const n=revision
  capture()
  await store('put',draft)
  if(revision===n){dirty=false;$('state').textContent='已存本机 · '+new Date().toTimeString().slice(0,5)}
}
for(const id of ids)$(id).oninput=()=>{if(id==='body')preview();changed()}
$('save').onclick=save
$('back').onclick=async()=>{
  if(dirty)await save()
  await reloadDrafts()
  $('editor').hidden=true
  $('library').hidden=false
  notice('')
  show(drafts.some(d=>d.id===draft.id)?'drafts':'published')
  draft=null
}
window.addEventListener('beforeunload',e=>{if(dirty||sending){e.preventDefault();e.returnValue=''}})
$('view').onclick=()=>{
  $('view').textContent=document.querySelector('.panes').classList.toggle('show')?'编辑':'预览'
}

function insert(before,after='',fallback=''){
  const area=$('body')
  const start=area.selectionStart,end=area.selectionEnd
  const selected=area.value.slice(start,end)||fallback
  area.setRangeText(before+selected+after,start,end,'end')
  if(after)area.setSelectionRange(start+before.length,start+before.length+selected.length)
  area.focus()
  preview()
  changed()
}
document.querySelectorAll('[data-format]').forEach(btn=>btn.onclick=()=>{
  const tick=String.fromCharCode(96).repeat(3)
  insert(...({h:['\n## ','','标题'],b:['**','**','重点'],list:['\n- ','','列表项'],link:['[','](https://)','链接文字'],code:['\n'+tick+'\n','\n'+tick+'\n','代码']})[btn.dataset.format])
})
let cover=false
$('upload').onclick=()=>{cover=true;$('file').click()}
$('insert').onclick=()=>{cover=false;$('file').click()}
async function addImage(file,asCover=false){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('请使用 20 MB 以内的 PNG、JPEG 或 WebP 图片。')
  const entry=draft
  const img=await createImageBitmap(file)
  if(entry!==draft||sending){img.close();return}
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,(asCover?1400:2400)/Math.max(img.width,img.height))
  canvas.width=Math.max(1,Math.round(img.width*scale))
  canvas.height=Math.max(1,Math.round(img.height*scale))
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  img.close()
  const data=canvas.toDataURL('image/webp',0.91)
  if(!data.startsWith('data:image/webp;'))throw Error('请使用支持 WebP 的浏览器。')
  const id='img-'+crypto.randomUUID()
  draft.images[id]=data.split(',')[1]
  if(asCover){draft.image=id;(draft.covers??=[]).push(id);renderCovers();changed()}
  else insert('\n![插图](assets/'+id+'.webp)\n')
}
$('file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(file)await addImage(file,cover)}
$('body').ondragover=e=>e.preventDefault()
$('body').ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();addImage(e.dataTransfer.files[0])}}
$('body').onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();addImage(e.clipboardData.files[0])}}
function sourceData(){
  capture()
  const clean=draft.body.trim()
  const summary=draft.summary.trim()||clean.replace(/!\[.*?\]\(.*?\)|[#*_>]/g,'').replace(/\s+/g,' ').slice(0,90)
  const tags=Array.from(new Set(draft.tags.split(/[,，、]/).map(t=>t.trim()).filter(Boolean)))
  const data={title:draft.title.trim(),date:draft.date,category:draft.category.trim(),tags,image:draft.image,summary}
  const key=draft.profile?'profile.json':'posts/'+draft.slug+'.md'
  const source=draft.profile?JSON.stringify({name:data.title,intro:draft.summary.trim(),body:clean},null,2)+'\n':JSON.stringify(data)+'\n\n'+clean+'\n'
  const images=Object.fromEntries(Object.entries(draft.images).filter(([id])=>(!draft.profile&&id===draft.image)||clean.includes('assets/'+id+'.webp')))
  return {key,source,previous:draft.previous,images}
}
$('export').onclick=()=>{
  const {key,source,images}=sourceData()
  const a=document.createElement('a')
  const backup=Object.keys(images).length>0
  a.href=URL.createObjectURL(new Blob([backup?JSON.stringify({format:'lf-draft-1',source,images}):source],{type:'text/plain;charset=utf-8'}))
  a.download=backup?'draft.json':key.split('/').pop()
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  if(backup)notice('已导出含图片的草稿包，可用导入按钮恢复。')
}
$('md').accept='.md,.markdown,.txt,.json'
$('import').onclick=()=>$('md').click()
$('md').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file||($('body').value.trim()&&!confirm('用导入内容替换当前编辑区？已发布的版本不会改变。')))return
  if(file.size>23000000)throw Error('文件过大。')
  let raw=(await file.text()).replaceAll('\r','')
  if(file.name.endsWith('.json')){
    const pack=JSON.parse(raw)
    if(pack.format==='lf-draft-1'){
      raw=pack.source
      for(const [id,data] of Object.entries(pack.images)){
        if(!/^img-[a-f0-9-]{36}$/.test(id)||!/^UklGR[A-Za-z0-9+/]+=*$/.test(data))throw Error('无效的图片。')
        draft.images[id]=data
      }
    }
  }
  if(draft.profile&&raw.trimStart().startsWith('{')){
    const p=JSON.parse(raw)
    if(!p.name||!p.intro||!p.body)throw Error('请选择个人介绍文件。')
    $('title').value=p.name;$('summary').value=p.intro;raw=p.body
  }else if(!draft.profile&&raw.startsWith('{"title":')){
    const p=parse(raw)
    for(const id of ['title','date','category','summary'])$(id).value=p[id]
    $('tags').value=p.tags.join('，')
    if(/^[a-z0-9-]+$/.test(p.image)){draft.image=p.image;renderCovers()}
    raw=p.body
  }else if(!draft.profile){
    const title=raw.match(/^# (.+)\n/)
    $('title').value=title?title[1].trim():file.name.replace(/\.[^.]+$/,'')
    if(title)raw=raw.slice(title[0].length).trimStart()
  }
  $('body').value=raw
  preview();changed()
}
function check(data){
  if(!draft.title.trim()||!draft.body.trim())throw Error('请填写标题或署名和正文。')
  if(draft.profile&&!draft.summary.trim())throw Error('请填写首页简介。')
  if(!draft.profile&&!draft.category.trim())throw Error('请选择分类，或输入新分类。')
  if(!draft.original&&Object.hasOwn(sources,data.key))throw Error('文章地址已被使用，请换一个地址。')
  validate(data.key,data.source)
  const missing=Array.from($('preview').querySelectorAll('img')).some(img=>{
    const src=img.getAttribute('src')
    return !src.startsWith('data:image/webp;')&&!/^(\.\.\/|https:\/\/kanbllab\.cn\/)assets\/[a-z0-9-]+\.webp$/.test(src)
  })
  if(missing)throw Error('正文含未上传的外部或本地图片，请用插图按钮重新插入。')
}
$('publish').onclick=async()=>{
  await save()
  try{
    const data=sourceData()
    check(data)
    notice('')
    $('online').hidden=local
    $('caption').textContent=draft.profile?'更新个人介绍？':'公开发布文章？'
    $('detail').textContent='「'+draft.title+'」及引用的图片将提交到公开仓库 LengFeng00/blog，更新 '+(draft.profile?'首页和关于我页面。':'博客、搜索、归档和 RSS。')+'请确认没有未公开的数据。'
    $('confirm').showModal()
  }catch(e){fail(e)}
}
$('cancel').onclick=()=>$('confirm').close()
$('confirm').onclose=()=>{$('token').value=''}
$('confirm').oncancel=e=>{if(sending)e.preventDefault()}
$('yes').onclick=async()=>{
  const token=$('token').value.trim()
  if(!local&&!token){$('token').focus();$('detail').textContent='请填写具有此仓库写入权限的 GitHub 令牌。';return}
  $('token').value=''
  $('yes').disabled=$('cancel').disabled=sending=true
  $('yes').textContent='正在提交…'
  try{
    const data=sourceData()
    check(data)
    const result=local?await localRequest('publish',data):await publish(github(token),data)
    readLibrary(result.sources)
    await store('delete',draft.id)
    await reloadDrafts()
    $('editor').hidden=true
    $('library').hidden=false
    $('query').value=''
    show('published')
    notice(result.unchanged?'内容与线上版本相同，未重复提交。':'已提交 '+result.sha.slice(0,7)+'，GitHub Pages 正在部署。')
    const link=text('a','查看页面 ↗')
    link.href=base+(draft.profile?'about.html':'post-'+draft.slug+'.html')
    link.target='_blank';link.rel='noopener'
    $('notice').append(' ',link)
    draft=null
  }catch(e){fail(Error('未确认发布成功，已保留草稿。'+e.message))}
  finally{
    $('yes').disabled=$('cancel').disabled=sending=false
    $('yes').textContent='确认发布'
    $('confirm').close()
  }
}
async function init(){
  db=await openDB()
  await reloadDrafts()
  $('hint').textContent=(local?'本机模式 · 通过 GitHub CLI 发布。':'在线模式 · 发布需要 GitHub 仓库写入权限。')+'草稿仅保存在当前浏览器，清理网站数据前请先导出。'
  const cached=await fetch('library.json',{cache:'no-store'})
  if(cached.ok)readLibrary(await cached.json())
  if(local)await refresh()
}
init().catch(fail)
