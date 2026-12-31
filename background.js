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
  const {context}=await contextHost()
  await status('…','Filling page')
  await browser.scripting.executeScript({target,files:['fields.js']})
  const token=crypto.randomUUID()
  const items=await run(t=>globalThis.tmScan(t).filter(i=>!i.occupied),token)
  const candidate=await run(t=>globalThis.tmFindResume(t),token)
  if(!context && !candidate){
   await status("!", "Choose a context file first")
   return await browser.runtime.openOptionsPage()
  }
  if(!context)items.length=0
  for(let n=0;n<items.length;n+=6)await generate(items.slice(n,n+6),context)
  const rows=items.filter(i=>i.answer).map(i=>({key:i.key,value:i.answer}))
  const count=await run((r,t)=>globalThis.tmApply(r,t),rows,token)
  let attached=0,detail=''
  if(candidate){
   const data=await readResume()
   if(data.filename){
    attached=await run((t,d)=>globalThis.tmAttach(t,d),token,data)
    detail=attached?' · Resume attached':' · Resume skipped (field changed or incompatible)'
   }else detail=' · No resume selected'
  }
  await status(String(count+attached),'Filled '+count+' fields'+detail)
 }catch(error){
  await status('!',error.message).catch(()=>{})
 }finally{busy.delete(tabId)}
})
