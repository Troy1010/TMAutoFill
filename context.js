const el=id=>document.getElementById(id)
async function refresh(command){
 el('pick').disabled=el('clear').disabled=true
 const msg=el('message')
 msg.className=''
 msg.textContent=''
 try{
  const result=await contextHost(command)
  if(result.cancelled)return
  const {filename}=result
  el('current').textContent=filename?'Live context: '+filename:'No file selected'
  if(command!=='info'){
   await browser.storage.local.remove(['context','filename'])
   msg.textContent=filename?'Connected. Save your edits before filling.':'Disconnected. Your file is unchanged.'
  }else if(!filename){
   const old=await browser.storage.local.get('filename')
   if(old.filename)msg.textContent='Choose '+old.filename+' once to connect it. The old copy is no longer used.'
  }
 }catch(e){
  msg.className='error'
  msg.textContent=e.message
 }finally{el('pick').disabled=el('clear').disabled=false}
}
el('pick').onclick=()=>refresh('pick')
el('clear').onclick=()=>refresh('clear')
refresh('info')

async function resumeSettings(action){
 const pick=el('resumePick'),clear=el('resumeClear'),status=el('resumeStatus')
 pick.disabled=clear.disabled=true
 try{
  const result=await contextHost('resume-'+action)
  if(!result.cancelled)status.textContent=result.filename?'Connected: '+result.filename:'No résumé selected.'
 }catch(e){status.textContent=e.message}
 finally{pick.disabled=clear.disabled=false}
}
el('resumePick').onclick=()=>resumeSettings('pick')
el('resumeClear').onclick=()=>resumeSettings('clear')
resumeSettings('info')
