// Runs only on the active page after a toolbar click.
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
function scan(){
 const all=fields()
 globalThis.tmSnapshot=all.map(({e,key})=>({e,key,value:e.value}))
 return all.map(({e,...rest})=>({...rest,occupied:!!e.value}))
}
function applyAnswers(rows){
 const current=fields()
 let count=0
 for(const {key,value} of rows){
  const f=current.find(x=>x.key===key)
  if(!f || !value.trim())continue
  const e=f.e
  const original=globalThis.tmSnapshot?.find(x=>x.key===key)
  if(!e.isConnected || e!==original?.e || e.value!==original.value || e.matches(':disabled,[readonly]'))continue
  const v=e.options?Array.from(e.options).find(o=>o.label===value&&!o.matches(':disabled'))?.value:value
  if(!v || (e.maxLength>=0 && v.length>e.maxLength))continue
  const copy=e.cloneNode(true)
  copy.value=v
  if(copy.value!==v || !copy.checkValidity())continue
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,v)
  e.style.outline='2px solid #0aaf90'
  for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}))
  count++
 }
 return count
}
globalThis.tmScan=scan
globalThis.tmApply=applyAnswers
// Firefox clones the last evaluated expression when injecting this file.
null
