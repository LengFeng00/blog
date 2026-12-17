const fs = require('node:fs')
const {generate,parse} = require('./studio/generate.cjs')
process.chdir(__dirname)
const sources={}
for(const key of ['profile.json',...fs.readdirSync('posts').filter(f=>f.endsWith('.md')).map(f=>'posts/'+f)]){
  sources[key]=fs.readFileSync(key,'utf8').replaceAll('\r\n','\n')
  if(key.endsWith('.md')&&!fs.existsSync('docs/assets/'+parse(sources[key]).image+'.webp'))throw Error('缺少封面 '+key)
}
fs.mkdirSync('docs/admin',{recursive:true})
const files=generate(sources)
for(const [path,data] of Object.entries(files))fs.writeFileSync(path,data)
require('esbuild').buildSync({entryPoints:['studio/editor.js'],bundle:true,platform:'browser',target:'es2021',minify:true,legalComments:'linked',outfile:'docs/admin/editor.js'})
console.log(Object.keys(sources).length-1,'篇文章已生成')
