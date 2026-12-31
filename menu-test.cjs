const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs')
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
const page=new JSDOM('<input id="first"><input id="city"><input id="company" value="Existing"><input id="phone"><input type="password" id="pass">',{runScripts:'outside-only'}).window
let spins=0
page.Element.prototype.animate=function(){assert(this.isConnected); spins++}
page.Element.prototype.checkVisibility=()=>true
page.Element.prototype.getClientRects=()=>[1]
const inputs=page.document.querySelectorAll('input')
inputs.forEach((e,i)=>e.getBoundingClientRect=()=>({top:100+i*100,height:20}))
let rail,click,menu,badge
const attach=page.Element.prototype.attachShadow
page.Element.prototype.attachShadow=function(options){return rail=attach.call(this,options)}
const bg=new JSDOM('',{runScripts:'outside-only'}).window
bg.browser={
 runtime:{sendNativeMessage:async()=>({context:"Test"}),onInstalled:{addListener:f=>f()}},
 menus:{create:m=>menu=m,onClicked:{addListener:f=>click=f}},
 action:{setTitle:async()=>{},setBadgeText:async p=>badge=p.text},
 storage:{local:{get:async()=>({context:'Test'})}},
 scripting:{executeScript:async({func,args,files})=>[{result:files?page.eval(read(files[0])):page.eval('('+func+')')(...args)}]}
}
bg.fetch=async()=>{
 assert(page.tmSpinner?.isConnected)
 inputs[3].value='Typed during generation'
 return {ok:true,json:async()=>({message:{content:'{"q0":"Jane","q1":"Boston","q2":"123"}'}})}
}
bg.eval(read('live.js')+read('generate.js')+read('background.js'))
async function test(){
 assert.equal(menu.title,'TMAutoFill page')
 await click({menuItemId:menu.id},{id:1})
 assert.equal(badge,'2')
 assert.equal(spins,1)
 assert.equal(page.tmSpinner,undefined)
 assert.deepEqual([...inputs].map(e=>e.value),['Jane','Boston','Existing','Typed during generation',''])
 const buttons=rail.querySelectorAll('button')
 assert.equal(buttons.length,2)
 assert.ok(parseFloat(buttons[0].style.top)<parseFloat(buttons[1].style.top))
 buttons[0].click()
 assert.equal(inputs[0].value,'')
 inputs[1].value='Edited'
 inputs[1].dispatchEvent(new page.Event('input'))
 assert.equal(rail.querySelectorAll('button').length,0)
 assert.equal(inputs[1].value,'Edited')
 bg.browser.runtime.sendNativeMessage=async()=>{throw Error('offline')}
 await click({menuItemId:menu.id},{id:1})
 assert.equal(badge,'!')
 assert.equal(page.tmSpinner,undefined)
 bg.browser.runtime.sendNativeMessage=async()=>({})
 let opened=false
 bg.browser.runtime.openOptionsPage=async()=>{opened=true}
 await click({menuItemId:menu.id},{id:1})
 assert(opened)
 assert.equal(spins,3)
 assert.equal(page.document.querySelector('[role=status]'),null)
 console.log('Menu, markers, undo, edit protection and spinner cleanup passed')
}
test()
