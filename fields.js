function radioGroups(){
 const groups=[]
 for(const e of document.querySelectorAll('input[type=radio][name]')){
  if(!e.name)continue
  let group=groups.find(g=>g[0].name===e.name && g[0].form===e.form)
  if(!group){group=[];groups.push(group)}
  group.push(e)
 }
 return groups
}
function radioQuestion(group){
 const text=n=>(n?.innerText||n?.textContent||'').replace(/\s+/g,' ').trim()
 const aria=n=>n.getAttribute('aria-label') || (n.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>text(document.getElementById(id))).join(' ').trim()
 const visible=n=>n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && n.getClientRects().length
 const e=group[0]
 if(group.length<2 || group.some(r=>r.checked || r.matches(':disabled,[readonly],[aria-disabled=true]') ||
  r.closest('[inert],[aria-hidden=true]') || ![r,...r.labels].some(visible)))return
 const choices=group.map(r=>(aria(r)||text(r.labels[0])||
  (r.nextSibling?.nodeType===3?r.nextSibling.textContent.trim():'')||
  (r.value==='on'?'':r.value)).trim())
 if(choices.some(c=>!c || c.length>160) || new Set(choices.map(c=>c.toLowerCase())).size!==group.length)return
 let label=''
 for(let n=e.parentElement;n && n!==document.body;n=n.parentElement){
  if(!group.every(r=>n.contains(r)))continue
  if(n.querySelectorAll('input[type=radio]').length!==group.length)break
  if(n.matches("form") && n.querySelector("input:not([type=radio],[type=hidden]),select,textarea"))break
  label=aria(n)
  if(!label){
   const prompt=[...n.querySelectorAll('legend,label,p,h1,h2,h3,h4,h5,h6,[class*="question"],[class*="label"],span,div')]
    .find(x=>!x.contains(e) && !x.querySelector('input,select,textarea') &&
     !group.some(r=>[...r.labels].some(l=>l.contains(x))) &&
     (x.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING) &&
     text(x).length>2 && text(x).length<=240 && !choices.includes(text(x)))
   label=text(prompt)
  }
  if(label)break
 }
 if(!label || /password|passcode|captcha|signature|consent|i agree|certify|accept terms|honeypot/i.test(label+' '+e.name))return
 return {e,group,label,type:'radio',choices}
}
function applyRadio(f,original,value){
 const target=f.group[f.choices.indexOf(value)]
 if(!target || !target.isConnected || !original?.group ||
    !f.group.every((r,i)=>r===original.group[i] && !r.checked && r.isConnected))return 0
 const live=radioGroups().find(g=>g.includes(target))
 const current=live && radioQuestion(live)
 if(!current || current.label!==f.label || live.length!==f.group.length ||
    !live.every((r,i)=>r===f.group[i] && current.choices[i]===f.choices[i]))return 0
 target.click()
 if(!target.checked || !target.isConnected)return 0
 globalThis.tmRail ??= createRail()
 globalThis.tmRail(target,false,f.label)
 return 1
}
// Runs only on the active page after a toolbar or menu click.
function* fieldControls(root=document){
 yield* root.querySelectorAll('input,textarea,select')
 // SmartRecruiters nests its inputs inside open web components, sometimes several levels deep.
 if(location.hostname!=='jobs.smartrecruiters.com')return
 for(const host of root.querySelectorAll('*')){
  if(!host.shadowRoot || !host.localName.startsWith('spl-'))continue
  if(host.closest('[hidden],[inert],[aria-hidden=true],[aria-disabled=true],[disabled],[readonly]'))continue
  yield* fieldControls(host.shadowRoot)
 }
}
function notifyField(field){
 const options={bubbles:true,composed:true}
 field.dispatchEvent(new InputEvent('input',options))
 field.dispatchEvent(new Event('change',options))
}
function fields() {
 const result=[]
 for(const e of fieldControls()){
  if(!['text','email','tel','url','number','date','textarea','select-one'].includes(e.type) ||
     e.matches(':disabled,[readonly],[aria-disabled=true]') || e.closest('[inert],[aria-hidden=true]') ||
     !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) || !e.getClientRects().length) continue
  const label=(e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>e.getRootNode().getElementById(id)?.innerText).join(' ').trim() ||
   e.labels?.[0]?.innerText || e.getRootNode().host?.getAttribute('label') || e.placeholder || e.name || e.id || '').trim().slice(0,160)
  if(!label || /password|passcode|one.time|otp|captcha|social security|\bssn\b|credit.card|card.number|cc-|cvc|cvv|bank.account|signature|search|honeypot/i.test([label,e.name,e.id,e.autocomplete].join(' '))) continue
  const choices=e.options ? Array.from(e.options).filter(o=>o.value&&!o.matches(':disabled')).map(o=>o.label):undefined
  const key=JSON.stringify([result.length,label,e.type,e.name,e.id,choices])
  result.push({e,key,label,type:e.type,choices})
 }
 for(const [index,group] of radioGroups().entries()){
  const f=radioQuestion(group)
  if(f)result.push({...f,key:JSON.stringify(["radio",index,f.e.name,f.label,f.choices])})
 }
 return result
}
function scan(token){
 globalThis.tmToken=token
 const all=fields()
 globalThis.tmSnapshot=all.map(({e,key,group})=>({e,key,group,value:e.value}))
 return all.map(({e,group,...rest})=>({...rest,occupied:!group && !!e.value}))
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
  if(f.group){count+=applyRadio(f,original,value);continue}
  if(!e.isConnected || e!==original?.e || e.value!==original.value || e.matches(':disabled,[readonly]'))continue
  const v=e.options?Array.from(e.options).find(o=>o.label===value&&!o.matches(':disabled'))?.value:value
  if(!v || v===e.value || (e.maxLength>=0 && v.length>e.maxLength))continue
  const copy=e.cloneNode(true)
  copy.value=v
  if(copy.value!==v || !copy.checkValidity())continue
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,v)

  notifyField(e)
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
   if(!field.isConnected || !mark.same()){mark.remove();continue}
   const anchor=field.getClientRects().length?field:field.labels?.[0]
   mark.button.hidden=!anchor?.getClientRects().length
   if(mark.button.hidden)continue
   const rect=anchor.getBoundingClientRect()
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
  const attachment=field.type==="file"?field.files[0]:null
  const radio=field.type==="radio"
  const events=radio?document:field
  const same=()=> (!radio || field.checked) && field.value===value && (!attachment || field.files?.[0]===attachment)
  const button=document.createElement('button')
  button.type='button'
  button.title='Undo autofill — '+label
  button.setAttribute('aria-label',button.title)
  function remove(){
   marks.delete(field)
   button.remove()
   events.removeEventListener('input',changed)
   events.removeEventListener('change',changed)
   if(field.style.outline===highlight)field.style.outline=outline
   if(!marks.size){
    observer?.disconnect()
    window.removeEventListener('resize',schedule)
    window.removeEventListener('scroll',schedule,true)
    host.remove()
   }
  }
  function changed(){if(!same()){remove();layout()}}
  events.addEventListener('input',changed)
  events.addEventListener('change',changed)
  button.onclick=()=>{
   remove()
   if(field.isConnected && same() && !field.matches(':disabled,[readonly]')){
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field),radio?'checked':'value').set.call(field,before)
    notifyField(field)
   }
   layout()
  }
  marks.set(field,{button,same,remove})
  root.append(button)
  layout()
 }
}
null

function uploadField(letter=false){
 const matches=[]
 for(const e of document.querySelectorAll('input[type=file]')){
  const labels=Array.from(e.labels||[])
  const refs=(e.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id))
  const text=[e.name,e.id,e.getAttribute('aria-label'),...[...labels,...refs].map(l=>l?.textContent)]
   .join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ')
  const cover=/\bcover[\s-]*letter\b/i.test(text)
  if(letter){
   if(!cover || /\b(resume|cv|portfolio|transcript|photo|reference)\b/i.test(text))continue
  }else if(cover || !/\b(resume|cv|curriculum\s+vitae)\b/i.test(text) ||
     /cover\s*letter|portfolio|transcript|photo|reference|additional|optional documents/i.test(text))continue
  if(e.matches(':disabled,[readonly],[aria-disabled=true],[webkitdirectory]') ||
     e.closest('[inert],[aria-hidden=true],[hidden]'))continue
  if(![e,...labels].some(n=>n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && n.getClientRects().length))continue
  matches.push(e)
 }
 return matches.length===1 && !matches[0].files.length?matches[0]:null
}
globalThis.tmFindResume=token=>{
 if(token!==globalThis.tmToken)return false
 globalThis.tmResume=uploadField()
 return !!globalThis.tmResume
}
globalThis.tmFindLetter=token=>{
 if(token!==globalThis.tmToken)return ''
 globalThis.tmLetter=uploadField(true)
 return globalThis.tmLetter?location.href:''
}
globalThis.tmAttach=(token,data,url='')=>{
 const e=url?globalThis.tmLetter:globalThis.tmResume
 if(url && location.href!==url)return 0
 if(!e || token!==globalThis.tmToken || uploadField(!!url)!==e)return 0
 const accept=e.accept.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
 if(accept.length && !accept.some(s=>s===data.type || s==='*/*' || s==='application/*' ||
   (s.startsWith('.') && data.filename.toLowerCase().endsWith(s))))return 0
 const parts=data.chunks.map(chunk=>Uint8Array.from(atob(chunk),c=>c.charCodeAt(0)))
 const file=new File(parts,data.filename,{type:data.type})
 if(!file.size || file.size!==data.size)throw Error('Incomplete attachment transfer.')
 const transfer=new DataTransfer()
 transfer.items.add(file)
 e.files=transfer.files
 if(!e.files.length)return 0
 globalThis.tmRail ??= createRail()
 globalThis.tmRail(e,'',url?'Cover letter':'Resume')
 for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}))
 return 1
}
null
