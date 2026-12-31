'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const file = name => path.join(__dirname,'results',name)
const groups = ['Ridge36','Ridge128','KNN36','KNN128']
const matrix = groups.map(()=>new Map())
for (const line of fs.readFileSync(file('crossed.csv'),'utf8').trim().split(/\r?\n/).slice(1)){
  const [name,id,...cells] = line.split(',')
  const m = matrix[groups.indexOf(name)]
  assert(m && !m.has(id) && cells.length===3 && cells.every(x=>x && Number.isFinite(+x)))
  m.set(id,cells.map(Number))
}
const ids = [...matrix[0].keys()].sort()
assert(ids.length===48 && matrix.every(m=>m.size===48 && ids.every(id=>m.has(id))))
const contrasts = [0,1].flatMap(k=>matrix.map(m=>ids.map(id=>m.get(id)[k]-m.get(id)[2])))
const mean = x=>x.reduce((a,b)=>a+b,0)/x.length
let seed = 20270105
const draws = contrasts.map(()=>[])
for(let i=0;i<20000;i++){
  const sample = ids.map(()=>{
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return Math.floor(seed/4294967296*ids.length)
  })
  contrasts.forEach((x,j)=>draws[j].push(mean(sample.map(k=>x[k]))))
}
const lines=['reference,decoder,mean_gain_pp,lower95,upper95']
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="930" height="500" font-family="Arial,sans-serif" fill="#172f44" font-size="15"><rect width="100%" height="100%" fill="white"/>']
function label(x,y,s,size=15){
  svg.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+s+'</text>')
}
label(22,32,'Adaptive gain mapping | Paired error reduction',23)
label(22,58,'48 synthetic images · Mean and 95% bootstrap interval in percentage points · Positive favors adaptive')
const stats=draws.map((a,i)=>{
  a.sort((x,y)=>x-y)
  const values=[mean(contrasts[i]),a[499],a[19499]]
  lines.push([i<4?'baseline':'fixed',groups[i%4],...values].join(','))
  return values
})
const limit=Math.ceil(Math.max(...stats.flat().map(Math.abs))*10)/10
const X=v=>395+225*v/limit
for(const v of [-limit,0,limit]){
  svg.push('<path d="M'+X(v)+' 98V438" stroke="'+(v?'#dae2e6':'#627889')+'"/>')
  label(X(v)-8,91,v)
}
stats.forEach(([m,l,h],i)=>{
  const y=142+37*i+(i>=4?44:0), color=i%4?'#00766d':'#a75119'
  if(i%4===0)label(22,y-24,i?'Fixed vs adaptive':'Baseline vs adaptive',16)
  label(22,y+5,groups[i%4]+(i%4?'':' *'))
  svg.push('<path stroke="'+color+'" stroke-width="3" d="M'+X(l)+' '+y+'H'+X(h)+'"/><circle cx="'+X(m)+'" cy="'+y+'" r="6" fill="'+color+'"/>')
  label(650,y+5,m.toFixed(3)+'  ['+l.toFixed(3)+', '+h.toFixed(3)+']')
})
label(22,473,'* Ridge36 selected the adaptive mapping. Intervals condition on the trained models and shared test design.',14)
fs.writeFileSync(file('paired.svg'),svg.join('\n')+'</svg>\n')
fs.writeFileSync(file('paired.csv'),lines.join('\n')+'\n')
console.log(lines.join('\n'))
