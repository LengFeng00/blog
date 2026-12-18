const {generate,parse,inspectBody}=require('./generate.cjs')
const slugOK = /^[a-z0-9-]{1,90}$/
const fileOK = /^posts\/[a-z0-9-]{1,90}\.md$/
const enc=new TextEncoder()
async function gitHash(text){
  const bytes=enc.encode(text)
  const header=enc.encode('blob '+bytes.length+'\0')
  const blob=new Uint8Array(header.length+bytes.length)
  blob.set(header)
  blob.set(bytes,header.length)
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',blob)),b=>b.toString(16).padStart(2,'0')).join('')
}
function need(ok,msg){ if(!ok) throw Error(msg) }
function validate(key,source){
  const profile=key==='profile.json'
  need(profile||fileOK.test(key),'文章地址只能包含小写英文、数字和短横线。')
  need(typeof source==='string' && source.length<500000,'正文过长，请分篇发布。')
  const entry=profile?JSON.parse(source):parse(source)
  function field(k,n) {need(typeof entry[k]==='string' && entry[k].trim() && entry[k].length<=n,'请检查或补全 '+k)}
  field('body',500000)
  const assets=[]
  for(const src of inspectBody(entry.body).images){
    if(/^assets\/[a-z0-9-]+\.webp$/.test(src)){assets.push('docs/'+src);continue}
    let url
    try{if(/^https:\/\//i.test(src))url=new URL(src)}catch{}
    need(url&&!url.username&&!url.password,'图片请使用公开的 HTTPS 图床链接。本地文件请用插图按钮上传。')
  }
  if(profile){field('name',24);field('intro',100);return assets}
  field('title',150);field('category',24);field('summary',300)
  need(slugOK.test(entry.image),'封面名称无效。')
  need(Array.isArray(entry.tags)&&entry.tags.every(t=>typeof t==='string'&&t.length<=40),'标签无效或过长。')
  need(/^\d{4}-\d{2}-\d{2}$/.test(entry.date)&&Number.isFinite(Date.parse(entry.date))&&new Date(entry.date).toISOString().startsWith(entry.date),'请检查日期。')
  return assets
}
async function loadSources(api){
  const result=await api('/contents/docs/admin/library.json?ref=main','GET',null,true)
  return typeof result==='string'?JSON.parse(result):result
}
async function publish(api,{key,source,previous,images={}}){
  const assets=validate(key,source)
  const head=(await api('/git/ref/heads/main')).object.sha
  const [{tree,truncated,sha:base_tree},sources]=await Promise.all([
    api('/git/trees/'+head+'?recursive=1'),
    api('/contents/docs/admin/library.json?ref='+head,'GET',null,true).then(data=>typeof data==='string'?JSON.parse(data):data)
  ])
  need(!truncated,'仓库文件过多，请先检查。')
  const index=new Map(tree.map(f=>[f.path,f.sha]))
  const mismatch='该文章或个人介绍已在别处更新，请导出草稿后同步，再合并修改。'
  need((sources[key]??null)===previous,mismatch)
  const original=Object.keys(sources)
  need(tree.filter(f=>fileOK.test(f.path)).length===original.length-1,'文章目录与已发布版本不一致，请先重新构建。')
  await Promise.all(original.map(async path=>{
    need(path==='profile.json'||fileOK.test(path),'内容索引异常。')
    need(await gitHash(sources[path])===index.get(path),'仓库中的 '+path+' 已变化，请先同步并重新构建。')
  }))
  if(source===previous) return {unchanged:true,sources}
  sources[key]=source
  const generated=generate(sources)
  const changes=[]
  for(const [path,content] of Object.entries({[key]:source,...generated})){
    if(await gitHash(content)!==index.get(path))changes.push({path,type:'blob',mode:'100644',content})
  }
  const files=Object.entries(images)
  need(files.reduce((n,[,s])=>n+s.length,0)<20000000,'图片合计过大，请减少图片。')
  for(const [id,data] of files){
    need(/^img-[a-f0-9-]{36}$/.test(id)&&/^UklGR[A-Za-z0-9+/]+=*$/.test(data),'仅接受后台转换的 WebP 图片。')
    const path='docs/assets/'+id+'.webp'
    need(!index.has(path),'图片名称发生冲突。')
    const result=await api('/git/blobs','POST',{content:data,encoding:'base64'})
    changes.push({path,type:'blob',mode:'100644',sha:result.sha})
  }
  const allPaths=new Set([...index.keys(),...changes.map(f=>f.path)])
  if(key!=='profile.json')need(allPaths.has('docs/assets/'+parse(source).image+'.webp'),'封面不存在，请重新上传。')
  for(const path of assets)need(allPaths.has(path),'找不到本地图片 '+path.slice(5)+'，请重新插入。')
  const updated=await api('/git/trees','POST',{base_tree,tree:changes})
  const message=key==='profile.json'?'更新个人介绍':(previous?'更新文章 · ':'发布文章 · ')+parse(source).title
  const commit=await api('/git/commits','POST',{message,tree:updated.sha,parents:[head]})
  await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
  return {sources,sha:commit.sha}
}
module.exports={publish,loadSources,validate}
