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
 async function status(text,title){
  await browser.action.setTitle({tabId,title:'TMAutoFill — '+title})
  await browser.action.setBadgeText({tabId,text})
 }
 try{
  const {context}=await browser.storage.local.get('context')
  if(!context){
   await status('!', 'Save a context file first')
   return await browser.runtime.openOptionsPage()
  }
  await status('…','Filling page')
  await browser.scripting.executeScript({target,files:['fields.js']})
  const token=crypto.randomUUID()
  const items=await run(t=>globalThis.tmScan(t).filter(i=>!i.occupied),token)
  for(let n=0;n<items.length;n+=6)await generate(items.slice(n,n+6),context)
  const rows=items.filter(i=>i.answer).map(i=>({key:i.key,value:i.answer}))
  const count=await run((r,t)=>globalThis.tmApply(r,t),rows,token)
  await status(String(count),'Filled '+count+' fields')
 }catch(error){
  await status('!',error.message).catch(()=>{})
 }finally{busy.delete(tabId)}
})
