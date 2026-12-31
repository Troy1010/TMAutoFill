async function contextHost(command='read'){
 let result
 try{
  result=await browser.runtime.sendNativeMessage('tm_autofill',command)
 }catch{
  throw Error('Context helper unavailable. Run Install-ContextHost.ps1 and reload TMAutoFill.')
 }
 if(result.error)throw Error(result.error)
 return result
}

function readAttachment(command){
 return new Promise((resolve,reject)=>{
  const port=browser.runtime.connectNative('tm_autofill')
  const chunks=[]
  port.onDisconnect.addListener(()=>reject(Error(port.error?.message||'Attachment transfer interrupted.')))
  port.onMessage.addListener(message=>{
   if(message.chunk){chunks.push(message.chunk);return}
   if(message.error)reject(Error(message.error))
   else resolve({...message,chunks})
   port.disconnect()
  })
  port.postMessage(command)
 })
}
