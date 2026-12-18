const test=require('node:test')
const assert=require('node:assert/strict')
const {createHash,randomUUID}=require('node:crypto')
const {publish}=require('../studio/publish.cjs')
const {generate,render,inspectBody}=require('../studio/generate.cjs')
const fs=require('node:fs')
const files=require('../docs/admin/library.json')
const sha=text=>createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0'+text).digest('hex')

function remote(){
  const writes=[]
  const tree=Object.entries({...files,...generate(files)}).map(([path,s])=>({path,sha:sha(s)}))
  const api=async(route,method,data)=>{
    if(route==='/git/ref/heads/main')return {object:{sha:'head'}}
    if(route==='/git/trees/head?recursive=1')return {tree,truncated:false,sha:'base'}
    if(route.startsWith('/contents/'))return {...files}
    writes.push({route,data})
    return {sha:route}
  }
  return {api,writes,tree}
}
test('new article, cover, feed and index share one non-forced commit',async()=>{
  const {api,writes}=remote()
  const id='img-'+randomUUID()
  const p={title:'草稿 <script>',category:'日志',tags:['标签'],date:'2026-12-17',image:id,summary:'一篇笔记'}
  const result=await publish(api,{key:'posts/a-test.md',previous:null,source:JSON.stringify(p)+'\n\n<script>alert(1)</script>',images:{[id]:fs.readFileSync(__dirname+'/../docs/assets/rice.webp','base64')}})
  assert.deepEqual(writes.map(w=>w.route),['/git/blobs','/git/trees','/git/commits','/git/refs/heads/main'])
  assert.equal(writes[1].data.base_tree,'base')
  assert.deepEqual(writes.at(-1).data,{force:false,sha:'/git/commits'})
  const content=Object.fromEntries(writes[1].data.tree.map(f=>[f.path,f.content]))
  assert.ok(content['docs/feed.xml'].includes('post-a-test'))
  assert.ok(content['docs/admin/library.json'].includes('posts/a-test.md'))
  assert.doesNotMatch(content['docs/post-a-test.html'],/<script>alert/)
  assert.ok(result.sources['posts/a-test.md'])
})
test('conflicting updates and direct file changes cannot overwrite the remote',async()=>{
  const {api,writes,tree}=remote()
  const key='profile.json',source=files[key]
  await assert.rejects(publish(api,{key,source,previous:'stale'}),/别处/)
  tree.find(f=>f.path===key).sha='changed'
  await assert.rejects(publish(api,{key,source,previous:source}),/已变化/)
  assert.equal(writes.length,0)
})
test('no writes for unchanged content or forbidden paths',async()=>{
  const {api,writes}=remote()
  const key='profile.json',source=files[key]
  assert.equal((await publish(api,{key,source,previous:source})).unchanged,true)
  await assert.rejects(publish(api,{key:'docs/CNAME',source,previous:null}))
  assert.equal(writes.length,0)
})
const hosted='https://bucket.oss-cn-hangzhou.aliyuncs.com/assets/img-202605.webp?v=1&size=2'
const escaped='![img]\\('+hosted.replace('https:', 'https\\:')+')'
test('escaped and standard HTTPS images work in prose without changing code samples',()=>{
  const md=escaped+'\n\n![example]('+hosted+' "title")\n\n![ref][n]\n\n[n]: '+hosted
  const html=render(md)
  assert.equal((html.match(/<img /g)||[]).length,3)
  assert.ok(html.includes(hosted.replace('&','&amp;')))
  assert.deepEqual([...inspectBody(md).images],[hosted])
  assert.equal(inspectBody(md).excerpt,'')
  assert.equal(inspectBody(md+'\n\n正文').excerpt,'正文')
  assert.doesNotMatch(render('`'+escaped+'`\n\n~~~md\n'+escaped+'\n~~~'),/<img /)
  assert.match(render(escaped.replace(/\)$/,'\\)')),/<img /)
})
function article(body){
  const meta={title:'图片笔记',category:'笔记',tags:[],date:'2026-12-17',image:'rice',summary:'图片笔记'}
  return {key:'posts/picture.md',source:JSON.stringify(meta)+'\n\n'+body+'\n',previous:null}
}
test('image links survive publication without re-uploading or touching the original Markdown',async()=>{
  const {api,writes,tree}=remote()
  tree.push({path:'docs/assets/rice.webp',sha:'cover'})
  const data=article(escaped+'\n\n![本地](assets/rice.webp)')
  await publish(api,data)
  assert.equal(writes[0].route,'/git/trees')
  const updated=Object.fromEntries(writes[0].data.tree.map(f=>[f.path,f.content]))
  assert.equal(updated[data.key],data.source)
  assert.ok(updated['docs/post-picture.html'].includes('<img src="'+hosted.replace('&','&amp;')+'"'))
  assert.ok(updated['docs/post-picture.html'].includes('src="assets/rice.webp"'))
})
test('missing local assets and non-HTTPS URLs are still rejected',async()=>{
  const {api,writes,tree}=remote()
  tree.push({path:'docs/assets/rice.webp',sha:'cover'})
  for(const path of ['local.png','http://example.org/img.jpg','https://user:pass@example.org/img.png','assets/missing.webp']){
    await assert.rejects(publish(api,article('![img]('+path+')')),/图片/)
  }
  assert.equal(writes.length,0)
})
