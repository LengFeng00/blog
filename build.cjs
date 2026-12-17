const fs = require('node:fs')
const {marked} = require('marked')
process.chdir(__dirname)
const write = (file, data) => fs.writeFileSync('docs/' + file, data)
const name = '冷风手记'
const intro = '记录生物信息学、编程实践与生活中的小事。'
const github = 'https://github.com/LengFeng00'
const base = fs.existsSync('docs/CNAME') ? 'https://' + fs.readFileSync('docs/CNAME','utf8').trim() + '/' : 'https://lengfeng00.github.io/blog/'
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const entries = fs.readdirSync('posts').filter(f => f.endsWith('.md')).map(file => {
  const [head,...lines] = fs.readFileSync('posts/'+file,'utf8').split('\n')
  const meta = JSON.parse(head)
  const slug = file.slice(0,-3)
  if (!/^[a-z0-9-]+$/.test(slug) || !fs.existsSync('docs/assets/'+meta.image+'.webp')) throw Error(file)
  return {...meta, slug, href:'post-'+slug+'.html', body:marked.parse(lines.join('\n')), text:lines.join(' ')}
}).sort((a,b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug))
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
const thumb = p => `<img class="cover" alt="" width="900" height="450" src="assets/${p.image}.webp">`
const row = p => `<a href="${p.href}" class="row"><time>${p.date.slice(5)}</time><strong>${esc(p.title)}</strong>${icon('arrow')}</a>`
const nav = {'index.html':'首页','archive.html':'归档','tags.html':'标签','about.html':'关于'}
const chips = p => p.tags.map(t=>`<a href="tags.html#${encodeURIComponent(t)}"># ${esc(t)}</a>`).join('')
const profiles = `<div class="profiles"><a href="${github}" target="_blank" rel="noopener"><svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .6a11.6 11.6 0 0 0-3.67 22.61c.58.11.79-.25.79-.56v-2.17c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.29-5.27-5.73 0-1.27.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.19 1.19a11 11 0 0 1 5.8 0c2.22-1.5 3.19-1.19 3.19-1.19.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.11 0 4.45-2.71 5.44-5.29 5.72.42.36.79 1.07.79 2.15v3.2c0 .31.21.68.8.56A11.6 11.6 0 0 0 12 .6Z"/></svg>GitHub</a><a href="feed.xml">${icon('rss')}RSS 订阅</a></div>`
function page(file, title, content, description=intro) {
  const home = file==='index.html'
  write(file,`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home?name:esc(title)+' · '+name}</title>
<meta name="description" content="${esc(description)}"><link rel="icon" href="assets/wind.svg">
<link rel="alternate" href="feed.xml" type="application/rss+xml" title="${name}">
<script>try{if(localStorage.theme==='dark')document.documentElement.dataset.theme='dark'}catch{}</script>
<link rel="stylesheet" href="assets/style.css"><script defer src="assets/search.js"></script><script defer src="assets/site.js"></script></head>
<body><header><div class="wrap bar">
<a class="brand" href="index.html"><img width="38" height="35" src="assets/wind.svg" alt="">${name}</a>
<nav id="nav" aria-label="主导航">${Object.entries(nav).map(([url,label])=>`<a href="${url}" ${file===url?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
<div class="tools"><button id="find" aria-label="搜索文章" title="搜索文章 (/)">${icon('search')}</button><button id="theme" aria-label="切换深浅主题">${icon('moon')}${icon('sun')}</button><button id="menu" aria-controls="nav" aria-expanded="false" aria-label="导航菜单">${icon('menu')}</button></div>
</div></header>
<main${home?'':' class="reading"'}>${content}</main>
<footer class="wrap"><span>© ${entries[0].date.slice(0,4)} ${name}</span><a href="feed.xml">${icon('rss')}RSS 订阅</a></footer>
<dialog aria-label="搜索文章"><form method="dialog">${icon('search')}<input type="search" autofocus placeholder="搜索文章、标签或正文…" aria-label="关键词"><button aria-label="关闭">${icon('close')}</button></form><div id="results" aria-live="polite"></div></dialog>
</body></html>\n`)
}
page('index.html',name,`
<section class="hero"><div class="wrap"><h1>你好，我是冷风</h1><p>${intro}</p>${profiles}</div></section>
<section class="wrap listing"><div class="section-head"><h2>最新文章</h2>
<div class="filters" role="group" aria-label="按分类筛选">${['全部',...categories].map((c,i)=>`<button aria-pressed="${!i}" data-category="${i?esc(c):''}">${esc(c)}</button>`).join('')}</div></div>
<div class="grid">${entries.map(p=>`<article data-category="${esc(p.category)}"><a class="card" href="${p.href}"><div class="picture">${thumb(p)}</div><div class="copy">${meta(p)}<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></div></a></article>`).join('')}</div>
<a class="all" href="archive.html">查看归档 ${icon('arrow')}</a></section>`)
page('archive.html','归档','<h1>文章归档</h1>'+[...new Set(entries.map(p=>p.date.slice(0,4)))].map(y=>`<h2>${y}</h2>${entries.filter(p=>p.date.startsWith(y)).map(row).join('')}`).join(''))
page('tags.html','标签','<h1>标签</h1><div class="chips">'+chips({tags})+'</div>'+tags.map(t=>`<h2 id="${esc(t)}"># ${esc(t)}</h2>${entries.filter(p=>p.tags.includes(t)).map(row).join('')}`).join(''))
page('about.html','关于',`<h1>关于冷风手记</h1><img class="cover" src="assets/field.webp" width="1800" height="600" alt="稻田之间，一位骑车人沿着小路远去"><div class="prose"><p>你好，我是冷风。这里是我的个人博客，写生物信息学，也写代码和日常。</p><p>「生信笔记」从整理一份样本表这样的小事开始。「编程实践」放可以动手试的小例子。「生活随笔」留给工作之外的片刻。</p><p>你可以按<a href="tags.html">标签</a>找一个感兴趣的话题，或用 RSS 订阅新文章。</p></div>${profiles}`)
for(const p of entries) page(p.href,p.title,`<a class="return" href="index.html">${icon('back')}返回首页</a><article><h1>${esc(p.title)}</h1>${meta(p)}${thumb(p)}<div class="prose">${p.body}</div><div class="chips">${chips(p)}</div></article>`,p.summary)
write('assets/search.js','window.posts = '+JSON.stringify(entries.map(({title,href,category,tags,text})=>({title,href,category,tags,text})))+';\n')
write('feed.xml',`<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${name}</title><link>${base}</link><description>${intro}</description><language>zh-CN</language>
${entries.map(p=>`<item><title>${esc(p.title)}</title><link>${base+p.href}</link><guid isPermaLink="false">lengfeng-blog-${p.slug}</guid><description>${esc(p.summary)}</description><pubDate>${new Date(p.date+'T00:00:00+08:00').toUTCString()}</pubDate></item>`).join('\n')}
</channel></rss>`)
write('.nojekyll','')
console.log(entries.length+' posts built for '+base)
