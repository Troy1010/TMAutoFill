// Runs only on the active page after a toolbar or menu click.
function fields() {
 const result=[]
 for(const e of document.querySelectorAll('input,textarea,select')){
  if(!['text','email','tel','url','number','date','textarea','select-one'].includes(e.type) ||
     e.matches(':disabled,[readonly],[aria-disabled=true]') || e.closest('[inert],[aria-hidden=true]') ||
     !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) || !e.getClientRects().length) continue
  const label=(e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.innerText).join(' ').trim() ||
   e.labels?.[0]?.innerText || e.placeholder || e.name || e.id || '').trim().slice(0,160)
  if(!label || /password|passcode|one.time|otp|captcha|social security|\bssn\b|credit.card|card.number|cc-|cvc|cvv|bank.account|signature|search|honeypot/i.test([label,e.name,e.id,e.autocomplete].join(' '))) continue
  const choices=e.options ? Array.from(e.options).filter(o=>o.value&&!o.matches(':disabled')).map(o=>o.label):undefined
  const key=JSON.stringify([result.length,label,e.type,e.name,e.id,choices])
  result.push({e,key,label,type:e.type,choices})
 }
 return result
}
function scan(token){
 globalThis.tmToken=token
 const all=fields()
 globalThis.tmSnapshot=all.map(({e,key})=>({e,key,value:e.value}))
 return all.map(({e,...rest})=>({...rest,occupied:!!e.value}))
}
function applyAnswers(rows,token){
 if(token!==globalThis.tmToken)return 0
 const current=fields()
 let count=0
 for(const {key,value} of rows){
  const f=current.find(x=>x.key===key)
  if(!f || !value.trim())continue
  const e=f.e
  const original=globalThis.tmSnapshot?.find(x=>x.key===key)
  if(!e.isConnected || e!==original?.e || e.value!==original.value || e.matches(':disabled,[readonly]'))continue
  const v=e.options?Array.from(e.options).find(o=>o.label===value&&!o.matches(':disabled'))?.value:value
  if(!v || v===e.value || (e.maxLength>=0 && v.length>e.maxLength))continue
  const copy=e.cloneNode(true)
  copy.value=v
  if(copy.value!==v || !copy.checkValidity())continue
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,v)

  for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}))
  if(!e.isConnected || e.value===original.value)continue
  globalThis.tmRail ??= createRail()
  globalThis.tmRail(e,original.value,f.label)
  count++
 }
 return count
}
globalThis.tmScan=scan
globalThis.tmApply=applyAnswers
// Firefox clones the last evaluated expression when injecting this file.
null


function createRail(){
 const host=document.createElement('div')
 host.style.cssText='all:initial!important;position:fixed!important;inset:0 0 0 auto!important;width:16px!important;z-index:2147483647!important;pointer-events:none!important;background:#29172e40!important'
 const root=host.attachShadow({mode:'closed'})
 const style=document.createElement('style')
 style.textContent=`
 button{position:absolute;right:0;width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer;pointer-events:auto}
 button::before{content:"";display:block;margin:auto;width:14px;height:3px;border-radius:2px;background:#ff53a7;box-shadow:0 0 1px #620136}
 button:is(:hover,:focus-visible)::before{content:"×";width:16px;height:16px;background:#af0759;color:white;font:bold 16px/16px system-ui}
 `
 root.append(style)
 const marks=new Map()
 let pending=false
 function layout(){
  pending=false
  const height=Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight||0)
  const positions=[]
  for(const [field,mark] of marks){
   if(!field.isConnected || field.value!==mark.value){mark.remove();continue}
   mark.button.hidden=!field.getClientRects().length
   if(mark.button.hidden)continue
   const rect=field.getBoundingClientRect()
   positions.push({button:mark.button,y:(scrollY+rect.top+rect.height/2)*innerHeight/height-8})
  }
  positions.sort((a,b)=>a.y-b.y)
  const limit=Math.max(0,innerHeight-16)
  const gap=Math.min(16,limit/Math.max(1,positions.length-1))
  let last=-gap
  positions.forEach(({button,y},i)=>{
   last=Math.min(limit-gap*(positions.length-i-1),Math.max(last+gap,y))
   button.style.top=last+'px'
  })
  host.style.setProperty('display',positions.length?'block':'none','important')
 }
 function schedule(){
  if(!pending){pending=true;requestAnimationFrame(layout)}
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null
 return (field,before,label)=>{
  marks.get(field)?.remove()
  if(!marks.size){
   document.documentElement.append(host)
   observer?.observe(document.documentElement)
   if(document.body)observer?.observe(document.body)
   window.addEventListener('resize',schedule)
   window.addEventListener('scroll',schedule,true)
  }
  const value=field.value,outline=field.style.outline
  field.style.outline='2px solid #0aaf90'
  const highlight=field.style.outline
  const button=document.createElement('button')
  button.type='button'
  button.title='Undo autofill — '+label
  button.setAttribute('aria-label',button.title)
  function remove(){
   marks.delete(field)
   button.remove()
   field.removeEventListener('input',changed)
   field.removeEventListener('change',changed)
   if(field.style.outline===highlight)field.style.outline=outline
   if(!marks.size){
    observer?.disconnect()
    window.removeEventListener('resize',schedule)
    window.removeEventListener('scroll',schedule,true)
    host.remove()
   }
  }
  function changed(){if(field.value!==value){remove();layout()}}
  field.addEventListener('input',changed)
  field.addEventListener('change',changed)
  button.onclick=()=>{
   remove()
   if(field.isConnected && field.value===value && !field.matches(':disabled,[readonly]')){
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field),'value').set.call(field,before)
    for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}))
   }
   layout()
  }
  marks.set(field,{button,value,remove})
  root.append(button)
  layout()
 }
}
null
