const http=require('node:http')
const fs=require('node:fs')
const crypto=require('node:crypto')
const {spawn}=require('node:child_process')
const {publish,loadSources}=require('./publish.cjs')
process.chdir(__dirname+'/..')
const port=38721
const host='127.0.0.1:'+port
const origin='http://'+host
const session=crypto.randomBytes(32).toString('hex')
const api=(route,method='GET',data,raw=false)=>new Promise((resolve,reject)=>{
  const args=['api','repos/LengFeng00/blog'+route,'-X',method]
  if(raw)args.push('-H','Accept: application/vnd.github.raw+json')
  if(data)args.push('--input','-')
  const child=spawn('gh',args,{windowsHide:true,timeout:90000})
  let output='',errors=''
  child.stdout.setEncoding('utf8').on('data',b=>output+=b)
  child.stderr.setEncoding('utf8').on('data',b=>errors+=b)
  child.on('error',()=>reject(Error('请检查 GitHub CLI 是否已安装。')))
  child.on('close',code=>{
    if(code!==0)return reject(Error('GitHub 连接失败，请检查网络和 gh 登录，或同步后重试。'+errors.slice(-180)))
    try{resolve(raw?output:JSON.parse(output))}catch{reject(Error('GitHub 响应异常。'))}
  })
  child.stdin.on('error',()=>{})
  child.stdin.end(data?JSON.stringify(data):'')
})
const files=new Map(['admin/index.html','admin/editor.js','admin/admin.css','admin/library.json',
  'assets/style.css','assets/field.webp','assets/wind.svg','assets/desk.webp','assets/train.webp','assets/rice.webp'].map(f=>['/'+f,'docs/'+f]))
files.set('/admin/','docs/admin/index.html')
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',json:'application/json'}
let busy=false
const server=http.createServer(async(req,res)=>{
  function send(status,data,type='application/json; charset=utf-8'){
    res.writeHead(status,{'content-type':type,'cache-control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
    res.end(Buffer.isBuffer(data)?data:JSON.stringify(data))
  }
  try{
    const url=req.url.split('?')[0]
    if(req.headers.host!==host || (req.headers.origin && req.headers.origin!==origin))return send(403,{})
    if(req.method==='GET' && files.has(url)){
      const file=files.get(url)
      const data=fs.readFileSync(file)
      return send(200,data,mime[file.split('.').pop()])
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-studio']!==session||req.headers['content-type']!=='application/json')return send(403,{error:'请双击启动文件重新打开后台。'})
    if(url==='/api/load')return send(200,await loadSources(api))
    if(url!=='/api/publish')return send(404,{})
    if(busy)return send(409,{error:'另一篇文章正在发布，请稍后重试。'})
    busy=true
    try{
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>23000000)return send(413,{error:'内容过大。'})
        chunks.push(chunk)
      }
      const result=await publish(api,JSON.parse(Buffer.concat(chunks).toString('utf8')))
      send(200,result)
    }finally{busy=false}
  }catch(e){send(400,{error:e.message})}
})
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'后台已打开，请使用原窗口或关闭后重新启动。':err.message);process.exitCode=1})
server.listen(port,'127.0.0.1',()=>{
  console.log('冷风手记 · 写作后台已启动。使用时请保留此窗口，结束后关闭窗口即可。')
  if(process.argv.includes('--test'))console.log(origin+'/admin/#'+session)
  else spawn('rundll32.exe',['url.dll,FileProtocolHandler',origin+'/admin/#'+session],{windowsHide:true})
})
