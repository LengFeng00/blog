// Refresh from the public profile only. No token or private activity required.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const url='https://github.com/users/LengFeng00/contributions'
const html=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):execFileSync('curl',['-fsSL','--retry','2','--max-time','25',url],{encoding:'utf8',maxBuffer:4*1024*1024})
const ids=new Map(Array.from(html.matchAll(/data-date="([0-9-]+)" id="([^"]+)"/g),m=>[m[2],m[1]]))
const days=Array.from(html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(No|[\d,]+) contributions? on/g),m=>[ids.get(m[1]),Number(m[2].replaceAll(',',''))||0]).sort().slice(-365)
if(days.length!==365 || days.some(([d],i)=>Date.parse(d)!==Date.parse(days[0][0])+i*86400000)){
  throw Error('公开日历缺少日期，已保留上一版数据。')
}
const calendar={end:days.at(-1)[0],totals:Object.fromEntries(days.filter(([,value])=>value>0))}
fs.writeFileSync(__dirname+'/../docs/assets/calendar.js','window.fieldCalendar='+JSON.stringify(calendar)+';\n')
console.log(calendar.end,days.length,'days',days.reduce((n,[,v])=>n+v,0),'contributions')
