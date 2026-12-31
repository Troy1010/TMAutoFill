const $=id=>document.getElementById(id)
const statusText=s=>$('status').textContent=s
const origin=browser.runtime.getURL('').replace(/\/$/,'')
$('origin').textContent=origin
let tab,items=[],preview=false
async function run(func,args=[]){
 const [r]=await browser.scripting.executeScript({target:{tabId:tab.id},func,args})
 if(!r || r.error || r.result==null)throw Error('Reopen the panel on a regular form page.')
 return r.result
}
async function init(){
 ;[tab]=await browser.tabs.query({active:true,currentWindow:true})
 $('site').textContent=new URL(tab.url).hostname
 contextHost('info').then(({filename})=>{
  $('name').textContent=filename?'Live context: '+filename:'Choose a context file'
 }).catch(e=>$('name').textContent=e.message)
 await browser.scripting.executeScript({target:{tabId:tab.id},files:['fields.js']})
 items=await run(()=>globalThis.tmScan())
 draw()
}
function draw(){
 $('list').replaceChildren()
 for(const i of items){
  const row=document.createElement('label')
  i.box=document.createElement('input')
  i.box.type='checkbox'
  i.box.checked=preview?!!i.answer:!i.occupied
  row.append(i.box,' '+i.label+(i.occupied?' (replace existing)':''))
  if(preview){
   i.edit=document.createElement('input')
   i.edit.type='text'
   i.edit.value=i.answer
   i.edit.placeholder='Unknown — skipped'
   i.edit.oninput=()=>i.box.checked=!!i.edit.value.trim()
   row.append(i.edit)
  }
  $('list').append(row)
 }
 $('go').disabled=!items.length
 $('go').textContent=preview?'Apply selected':'Generate answers'
 $('toggle').textContent='Select none'
 statusText(preview?'Review and edit answers before applying.':items.length+' supported fields. Empty fields are selected.')
}
$('toggle').onclick=()=>{
 const on=!items.some(i=>i.box.checked)
 for(const i of items)i.box.checked=on&&!i.occupied&&(!preview||!!i.edit.value)
 $('toggle').textContent=on?'Select none':'Select empty'
}
$('manage').onclick=()=>browser.runtime.openOptionsPage().catch(e=>statusText(e.message))
$('go').onclick=async()=>{
 const chosen=items.filter(i=>i.box.checked)
 if(!chosen.length)return statusText('Select at least one field.')
 $('go').disabled=$('toggle').disabled=true
 try{
  if(preview){
   const rows=chosen.map(i=>({key:i.key,value:i.edit.value}))
   const count=await run(rows=>globalThis.tmApply(rows),[rows])
   statusText('Filled '+count+' of '+rows.length+'. Changed or invalid fields were skipped. Review the page.')
   $('go').hidden=$('toggle').hidden=true
   $('list').replaceChildren()
   return
  }
  const {context}=await contextHost()
  if(!context)throw Error('Click Manage context to choose a file first.')
  for(let n=0;n<chosen.length;n+=6){
   statusText('Generating group '+(1+n/6)+' of '+Math.ceil(chosen.length/6)+'… Keep this panel open.')
   await generate(chosen.slice(n,n+6),context)
  }
  items=chosen
  preview=true
  draw()
 }catch(e){statusText(e.message)}
 finally{$('go').disabled=$('toggle').disabled=false}
}
init().catch(e=>statusText('Cannot scan this page. Open a regular website and check extension permissions. '+e.message))
