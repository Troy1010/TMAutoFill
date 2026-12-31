const menuId='fill-page'
browser.runtime.onInstalled.addListener(()=>{
 browser.menus.create({id:menuId,title:'TMAutoFill page',
  contexts:['page','editable','selection','link','image','video','audio','frame','password']})
})
const busy=new Set()
browser.menus.onClicked.addListener(async(info,tab)=>{
 if(info.menuItemId!==menuId || !tab || busy.has(tab.id))return
 const tabId=tab.id,target={tabId}
 busy.add(tabId)
 async function run(func,...args){
  const [r]=await browser.scripting.executeScript({target,func,args})
  if(!r || r.error || r.result==null)throw Error('Page unavailable or changed.')
  return r.result
 }
 async function explain(message){
  await run(message=>{
   globalThis.tmNotice?.remove()
   const notice=document.createElement('div')
   notice.setAttribute('role','alert')
   notice.style.cssText='all:initial;position:fixed!important;top:16px!important;right:28px!important;z-index:2147483647!important;pointer-events:none!important;background:#332039;color:white;font:14px/1.45 system-ui;padding:12px 16px;border-radius:10px;max-width:min(340px,75vw);box-shadow:0 3px 15px #0003'
   notice.textContent='TMAutoFill — '+message
   document.documentElement.append(notice)
   globalThis.tmNotice=notice
   setTimeout(()=>notice.remove(),7000)
   return true
  },message).catch(()=>{})
 }
 async function status(text,title){
  await browser.action.setTitle({tabId,title:'TMAutoFill — '+title})
  await browser.action.setBadgeText({tabId,text})
 }
 try{
  await run(()=>{
   globalThis.tmNotice?.remove()
   globalThis.tmSpinner?.remove()
   const spinner=document.createElement('div')
   spinner.setAttribute('role','status')
   spinner.setAttribute('aria-label','TMAutoFill is filling this page')
   spinner.style.cssText='all:initial;position:fixed!important;top:16px!important;right:28px!important;z-index:2147483647!important;pointer-events:none!important;width:24px!important;height:24px!important;border:4px solid #ffcee6!important;border-top-color:#cf126c!important;border-radius:50%!important;background:#fff!important;box-shadow:0 0 0 5px white,0 3px 14px 5px #28142638!important'
   globalThis.tmSpinner=spinner
   document.documentElement.append(spinner)
   spinner.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:800,iterations:Infinity})
   return true
  })
  const {context}=await contextHost()
  await status('…','Filling page')
  await browser.scripting.executeScript({target,files:['fields.js']})
  const token=crypto.randomUUID()
  const items=await run(t=>globalThis.tmScan(t).filter(i=>!i.occupied),token)
  const candidate=await run(t=>globalThis.tmFindResume(t),token)
  const letterUrl=await run(t=>globalThis.tmFindLetter(t),token)
  if(!context && !candidate && !letterUrl){
   await status("!", "Choose a context file first")
   return await browser.runtime.openOptionsPage()
  }
  if(!context)items.length=0
  for(let n=0;n<items.length;n+=6)await generate(items.slice(n,n+6),context)
  const rows=items.filter(i=>i.answer).map(i=>({key:i.key,value:i.answer}))
  const count=await run((r,t)=>globalThis.tmApply(r,t),rows,token)
  let attached=0,detail=''
  if(candidate){
   const data=await readAttachment('resume-read')
   if(data.filename){
    attached=await run((t,d)=>globalThis.tmAttach(t,d),token,data)
    detail=attached?' · Resume attached':' · Resume skipped (field changed or incompatible)'
   }else detail=' · No resume selected'
  }
  if(letterUrl){
   const pdf=await readAttachment('letter:'+letterUrl)
   if(pdf.filename){
    const added=await run((t,d,url)=>globalThis.tmAttach(t,d,url),token,pdf,letterUrl)
    attached+=added
    detail+=added?' · Cover letter attached':' · Cover letter skipped (page or field changed, or PDF not accepted)'
   }else detail+=' · No matching cover letter'
  }
  if(!count && !attached){
   const message=!items.length?'No supported empty fields found.':!rows.length?'No matching answers in your context.':'Fields changed or rejected the answers.'
   await explain(message+detail)
  }
  await status(String(count+attached),'Filled '+count+' fields'+detail)
 }catch(error){
  await explain(error.message)
  await status('!',error.message).catch(()=>{})
 }finally{
  await run(()=>{
   globalThis.tmSpinner?.remove()
   delete globalThis.tmSpinner
   return true
  }).catch(()=>{}) // Tab closed or navigated away.
  busy.delete(tabId)
 }
})
