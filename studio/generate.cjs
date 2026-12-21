const markdown = require('markdown-it')({html:false})
// Some exports escape the opening parenthesis and the scheme separator.
// Only repair real inline images; code spans, fenced examples and source stay intact.
markdown.inline.ruler.before('image','escaped-https-image',(state,silent)=>{
  const start=state.pos
  if(!state.src.startsWith('![',start))return false
  const end=state.md.helpers.parseLinkLabel(state,start+1,false)
  if(end<0||!state.src.startsWith('\\(',end+1))return false
  const dest=state.src.slice(end+3,state.posMax).match(/^(https\\?:\/\/(?:[^\s()\\]|\([^()\s]*\))+(?:[ \t]+"[^"\n]*")?)\\?\)/i)
  if(!dest)return false
  const tokens=[]
  state.md.inline.parse(state.src.slice(start,end+1)+'('+dest[1]+')',state.md,state.env,tokens)
  if(tokens.length!==1||tokens[0].type!=='image')return false
  if(!silent){
    const token=state.push('image','img',0)
    Object.assign(token,tokens[0],{level:token.level})
  }
  state.pos=end+3+dest[0].length
  return true
})
const imageRenderer=markdown.renderer.rules.image
markdown.renderer.rules.image=(tokens,i,options,env,self)=>{
  if(/^https:\/\//i.test(tokens[i].attrGet('src')))tokens[i].attrSet('referrerpolicy','no-referrer')
  return imageRenderer(tokens,i,options,env,self)
}
const render = text => markdown.render(text)
function inspectBody(text){
  const images=new Set(),lines=[]
  for(const block of markdown.parse(text,{})){
    if(block.type!=='inline')continue
    let line=''
    for(const token of block.children){
      if(token.type==='image')images.add(token.attrGet('src'))
      else if(token.type==='text'||token.type==='code_inline')line+=token.content
      else if(token.type.endsWith('break'))line+=' '
    }
    if(line.trim())lines.push(line)
  }
  return {images,excerpt:lines.join(' ').replace(/\s+/g,' ').trim().slice(0,90)}
}
function parse(source){
  const [head,...lines]=source.replaceAll('\r','').split('\n')
  return {...JSON.parse(head),body:lines.join('\n').replace(/^\n/,'')}
}
function generate(sources){
const out = {}
const write = (file,data) => { out['docs/'+file] = data }
const profile=JSON.parse(sources['profile.json'])
const name='冷风手记'
const intro=profile.intro
const github='https://github.com/LengFeng00'
const base='https://kanbllab.cn/'
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const entries=Object.keys(sources).filter(k=>k.startsWith('posts/')).map(key=>{
  const {body,...meta}=parse(sources[key])
  const slug=key.slice(6,-3)
  if (!/^[a-z0-9-]+$/.test(slug) || !/^[a-z0-9-]+$/.test(meta.image)) throw Error('请检查文章文件名和封面名')
  return {...meta,slug,href:'post-'+slug+'.html',body:render(body),text:body.replaceAll('\n',' ')}
}).sort((a,b)=>b.date.localeCompare(a.date)||b.slug.localeCompare(a.slug))
const categories = [...new Set(entries.map(p=>p.category))]
const tags = [...new Set(entries.flatMap(p=>p.tags))]
const paths = {
  search:'M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z',
  moon:'M20.8 14A9.2 9.2 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  rss:'M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M7 3v4m10-4v4M3 10h18',
  close:'M6 6l12 12M6 18 18 6',arrow:'M4 12h16m-6-6 6 6-6 6',
  menu:'M3 5h18M3 12h18M3 19h18',back:'M20 12H4m6-6-6 6 6 6'
}
const icon = id => `<svg aria-hidden="true" class="icon ${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const cat = p => `<span class="cat c${categories.indexOf(p.category)%3}">${esc(p.category)}</span>`
const meta = p => `<div class="meta">${cat(p)}<time datetime="${p.date}">${icon('calendar')}${p.date}</time></div>`
const thumb = p => `<img class="cover" alt="" loading="lazy" width="900" height="450" src="assets/${p.image}.webp">`
const row = p => `<a href="${p.href}" class="row"><time>${p.date.slice(5)}</time><strong>${esc(p.title)}</strong>${icon('arrow')}</a>`
const chips = p => p.tags.map(t=>`<a href="tags.html#${encodeURIComponent(t)}"># ${esc(t)}</a>`).join('')
const profiles = `<div class="profiles"><a href="${github}" target="_blank" rel="noopener"><svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .6a11.6 11.6 0 0 0-3.67 22.61c.58.11.79-.25.79-.56v-2.17c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.29-5.27-5.73 0-1.27.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.19 1.19a11 11 0 0 1 5.8 0c2.22-1.5 3.19-1.19 3.19-1.19.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.11 0 4.45-2.71 5.44-5.29 5.72.42.36.79 1.07.79 2.15v3.2c0 .31.21.68.8.56A11.6 11.6 0 0 0 12 .6Z"/></svg>GitHub</a><a href="feed.xml">${icon('rss')}RSS 订阅</a></div>`
const portrait = '<img class="portrait" src="assets/portrait.webp" alt="" width="80" height="80">'
const links = [['index.html','首页'],['index.html#notes','手记'],['archive.html','归档'],['tags.html','标签']]
const external = '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M4 16 16 4M5 4h11v11"/></svg>'
function page(file, title, content, description=intro) {
  const home = file==='index.html'
  write(file,`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${home?name:esc(title)+' · '+name}</title>
<meta name="description" content="${esc(description)}"><link rel="icon" href="assets/portrait.webp">
<link rel="alternate" href="feed.xml" type="application/rss+xml" title="${name}">
<script>try{if(localStorage.theme==='dark')document.documentElement.dataset.theme='dark'}catch{}</script>
<link rel="preload" href="assets/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/journal.css">
<script defer src="assets/search.js"></script>${home?'<script defer src="assets/calendar.js"></script>':''}<script defer src="assets/journal.js"></script></head>
<body class="${home?'home':'inside'}"><div class="sheet">
<header><nav id="nav" aria-label="主导航">${links.map(([url,label])=>`<a href="${url}" ${file===url?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
<div class="tools"><button id="find" aria-label="搜索文章" title="搜索文章 (/)">${icon('search')}</button><button id="theme" aria-label="切换深浅主题">${icon('moon')}${icon('sun')}</button><a href="about.html" title="关于我" aria-label="关于我">${portrait}</a></div></header>
${home?content:`<main class="reading">${content}</main>`}
${!home?bottom():''}</div>
${home?articles():''}
<dialog id="search" aria-label="搜索文章"><form method="dialog">${icon('search')}<input type="search" autofocus placeholder="搜索文章、标签或正文…" aria-label="关键词"><button aria-label="关闭">${icon('close')}</button></form><div id="results" aria-live="polite"></div></dialog>
<dialog id="sharebox" aria-labelledby="share-heading"><form method="dialog"><h2 id="share-heading">分享冷风手记</h2><button aria-label="关闭">${icon('close')}</button></form><div class="share-row"><input aria-label="主页链接" readonly value="${base}"><button type="button" id="copy">复制链接</button></div><p id="copied" role="status"></p></dialog>
</body></html>\n`)
}
function bottom(){
  return `<footer><a href="index.html">© ${entries[0].date.slice(0,4)} ${name}</a><a href="about.html">关于我</a>${profiles}</footer>`
}
const projects=[
 ['oryza-pangenome-pipeline','Oryza Pangenome','泛基因组','grain'],
 ['research-gap-finder','Research Gap Finder','文献分析','book'],
 ['markdown-translator','Markdown Translator','翻译工具','translate'],
 ['bioinfo-platform','Bioinfo Platform','生信代码','terminal']
]
const marks={
  grain:'<path fill="#607741" d="M5 31Q7 23 10 17Q0 16 2 9Q9 11 11 15Q16 5 22 2L22 4Q11 12 7 31Z"/><path fill="#8a9b45" d="M7 28Q9 15 21 18Q18 24 7 28"/> <g fill="#bd7826" transform="rotate(-32 21 12)"><ellipse cx="18" cy="6" rx="2.8" ry="4.7"/><ellipse cx="24" cy="9" rx="2.8" ry="4.5"/><ellipse cx="28" cy="15" rx="2.6" ry="4.4"/><ellipse cx="18" cy="16" rx="2.7" ry="4.4"/><ellipse cx="23" cy="21" rx="2.6" ry="4.1"/></g>',
  book:'<path fill="#93442b" d="M2 6L12 5L17 8L30 5V27L20 26L16 29L10 26L2 27Z"/><path fill="#f5d1a4" stroke="#994429" d="M4 3Q11 0 16 6Q24 1 28 3V24Q22 21 16 26Q11 22 4 24Z"/><path fill="none" stroke="#8a472f" d="M16 6V25M7 9l6 1m-6 4 6 1m6-5 6-2m-6 7 6-2"/>',
  translate:'<rect fill="#476f9e" x="1" y="2" width="20" height="22" rx="3"/><path stroke="white" stroke-width="2" fill="none" d="M5 19l6-13 5 13M7 14h8"/><rect x="14" y="12" width="17" height="18" rx="2" fill="#a7c5d0"/><path d="M16 18h13m-6-4v4m3 0q-2 7-9 9m2-8q2 5 9 8" stroke="#1f4050" stroke-width="1.6" fill="none"/>',
  terminal:'<rect x="1" y="4" width="30" height="24" rx="4" fill="#273d3b"/><path d="M6 12l5 5-5 5m9 0h9" stroke="#f6edcc" stroke-width="2" fill="none"/><path d="M2 8h28" stroke="#79958a"/>'
}
const slides=[
 ['terrace','稻田里的风','金色梯田、山村和骑车人'],
 ['rice','稻穗上的露珠','阳光下挂着露水的稻穗'],
 ['desk','窗边的代码','俯瞰海湾的书桌和电脑'],
 ['train','黄昏列车','夕阳、车窗与摊开的笔记本'],
 ['field','夏日小路','穿过绿色稻田的乡间小路']
]
const year=entries[0].date.slice(0,4)
function album(){
 return `<div class="album">
 <section class="scenes" aria-label="田野画册" aria-roledescription="轮播图">
 ${slides.map(([src,title,alt],i)=>`<img src="assets/${src}.webp" data-label="${title}" alt="${alt}" ${i?'hidden loading="lazy"':'fetchpriority="high"'}>`).join('')}
 <div class="caption"><div class="legend" aria-live="polite"><span>${year}</span><strong id="scene-name">${slides[0][1]}</strong></div>
 <button id="previous" aria-label="上一幅">${icon('back')}</button><button id="next" aria-label="下一幅">${icon('arrow')}</button></div>
 <div class="ruler"><input aria-label="选择画册插图" type="range" min="0" max="${slides.length-1}" step="1" value="0">
 <div class="ticks">${['田野','稻穗','书桌','旅途','夏日'].map((s,i)=>`<button data-scene="${i}">${s}</button>`).join('')}</div></div></section>
 <section class="activity" aria-label="GitHub 公开贡献日历">
 <div class="chart-label"><a href="${github}" target="_blank" rel="noopener">GitHub 贡献 · <b id="total"></b></a><span id="period"></span><button data-days="90" aria-pressed="false">90 天</button><button data-days="365" aria-pressed="true">365 天</button></div>
 <div class="chart"><svg aria-hidden="true" viewBox="0 0 720 96" preserveAspectRatio="none"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".45"/><stop offset="1" stop-color="currentColor" stop-opacity=".04"/></linearGradient></defs>
 <path id="area" fill="url(#wash)"/><path id="line" fill="none" stroke="currentColor" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>
 <div class="axis"></div><div class="marks"></div><output id="measure" hidden></output><input id="inspect" type="range" min="0" max="364" aria-label="逐日查看 GitHub 贡献"></div>
 </section></div>`
}
function sidebar(){
 return `<aside>
 <section class="projects" aria-label="公开项目">${projects.map(([slug,title,kind,mark])=>`<a href="${github}/${slug}" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 32 32">${marks[mark]}</svg><span>${title}</span><small>${kind}</small>${external}</a>`).join('')}</section>
 <div class="totals"><a href="#notes">${entries.length} 篇手记</a><a href="tags.html">${tags.length} 个标签</a></div>
 <section class="fresh"><div><h2>最近手记</h2><a href="#notes">全部 ${icon('arrow')}</a></div>
 ${entries.slice(0,3).map(p=>`<a href="${p.href}" title="${esc(p.title)}"><time datetime="${p.date}">${p.date.slice(5).replace('-','.')}</time><span>${esc(p.title.replace(/^📄\s*/,''))}</span><i aria-hidden="true">›</i></a>`).join('')}
 </section></aside>`
}
function articles(){
 return `<section id="notes" class="sheet notes">
 <div class="section-head"><h2>全部手记</h2><div class="filters" role="group" aria-label="按分类筛选">${['全部',...categories].map((c,i)=>`<button aria-pressed="${!i}" data-category="${i?esc(c):''}">${esc(c)}</button>`).join('')}</div></div>
 <div class="grid">${entries.map(p=>`<article data-category="${esc(p.category)}"><a class="card" href="${p.href}"><div class="copy">${meta(p)}<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div>${thumb(p)}</a></article>`).join('')}</div>
 ${bottom()}</section>`
}
page('index.html',name,`<main><section class="identity"><a href="about.html" aria-label="个人介绍">${portrait}</a>
 <div class="author"><h1>${profile.name==='冷风'?'Leng Feng':esc(profile.name)}</h1><p>${esc(profile.name)} <em>·</em> ${esc(intro)}</p></div>
 <div class="actions"><a href="about.html" class="bio-link">关于我</a><button id="share">分享</button><details><summary aria-label="更多链接">•••</summary>${profiles}</details></div>
 </section><div class="spread">${album()}${sidebar()}</div></main>`)
page('archive.html','归档','<h1>文章归档</h1>'+[...new Set(entries.map(p=>p.date.slice(0,4)))].map(y=>`<h2>${y}</h2>${entries.filter(p=>p.date.startsWith(y)).map(row).join('')}`).join(''))
page('tags.html','标签','<h1>标签</h1><div class="chips">'+chips({tags})+'</div>'+tags.map(t=>`<h2 id="${esc(t)}"># ${esc(t)}</h2>${entries.filter(p=>p.tags.includes(t)).map(row).join('')}`).join(''))
page('about.html','关于我',`<div class="bio-banner"><img class="cover" src="assets/terrace.webp" alt="收获时节的梯田和山村" width="1710" height="855">${portrait}</div>
<section class="bio"><h1>${esc(profile.name)}</h1><p>${esc(intro)}</p>${profiles}</section>
<div class="prose">${render(profile.body)}</div><h2>从这里读起</h2>${entries.slice(0,3).map(row).join('')}<a class="all" href="archive.html">全部文章 ${icon('arrow')}</a>`,intro)
for(const p of entries) page(p.href,p.title,`<a class="return" href="index.html">${icon('back')}返回首页</a><article><h1>${esc(p.title)}</h1>${meta(p)}${thumb(p)}<div class="prose">${p.body}</div><div class="chips">${chips(p)}</div></article>`,p.summary)
write('assets/search.js','window.posts = '+JSON.stringify(entries.map(({title,href,category,tags,text})=>({title,href,category,tags,text})))+';\n')
write('feed.xml',`<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${name}</title><link>${base}</link><description>${intro}</description><language>zh-CN</language>
${entries.map(p=>`<item><title>${esc(p.title)}</title><link>${base+p.href}</link><guid isPermaLink="false">lengfeng-blog-${p.slug}</guid><description>${esc(p.summary)}</description><pubDate>${new Date(p.date+'T00:00:00+08:00').toUTCString()}</pubDate></item>`).join('\n')}
</channel></rss>`)
write('admin/library.json',JSON.stringify(Object.fromEntries(Object.entries(sources).sort(([a],[b])=>a<b?-1:a>b?1:0)))+'\n')
return out
}
module.exports={render,parse,generate,inspectBody}
