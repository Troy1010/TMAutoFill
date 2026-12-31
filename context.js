const el=id=>document.getElementById(id)
const file=el('file')
async function refresh(action){
 el('pick').disabled=el('clear').disabled=true
 const msg=el('message')
 msg.className=''
 msg.textContent=''
 try{
  if(action)await action()
  const saved=await browser.storage.local.get(['context','filename'])
  el('current').textContent=saved.context?'Saved context: '+saved.filename+' ('+saved.context.length+' characters)':'No saved context'
  el('clear').disabled=!saved.context
  if(action)msg.textContent=saved.context?'Saved. Return to the form tab and reopen TMAutoFill.':'Context cleared.'
 }catch(e){
  msg.className='error'
  msg.textContent=e.message
  el('clear').disabled=false
 }finally{el('pick').disabled=false}
}
el('pick').onclick=()=>file.click()
file.onchange=()=>{
 const f=file.files[0]
 if(!f)return
 file.value=''
 return refresh(async()=>{
  const context=await f.text()
  if(!context.trim())throw Error('This file is empty. Choose another file.')
  if(context.length>9000)throw Error('This file has '+context.length+' characters. Choose a shorter file (9,000 maximum).')
  await browser.storage.local.set({context,filename:f.name})
 })
}
el('clear').onclick=()=>refresh(()=>browser.storage.local.remove(['context','filename']))
refresh()
