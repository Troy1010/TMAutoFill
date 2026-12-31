const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert')
const read=n=>fs.readFileSync(__dirname+'/'+n,'utf8')
const page=new JSDOM('<input placeholder="First name"><input placeholder="City"><input placeholder="Phone"><input type=password placeholder="Password"><input placeholder="Company" value="Kept"><select aria-label="State"><option value="">Choose</option><option value="MA">Massachusetts</option></select>',{runScripts:'outside-only'}).window
page.Element.prototype.checkVisibility=()=>true
page.Element.prototype.getClientRects=()=>[1]
assert.strictEqual(structuredClone(page.eval(read('fields.js'))),null)
assert.equal(structuredClone(page.tmScan()).length,5)
const w=new JSDOM(read('popup.html'),{runScripts:'outside-only'}).window
w.browser={runtime:{sendNativeMessage:async()=>({context:"First name Jane. Lives in Boston, Massachusetts."}),getURL:()=> 'moz-extension://test/'},storage:{local:{get:async()=>({context:'First name Jane. Lives in Boston, Massachusetts.'})}},tabs:{query:async()=>[{id:1,url:'https://example.org'}]},scripting:{executeScript:async({func,args})=>func?[{result:page.eval('('+func+')')(...args)}]:[]}}
w.fetch=fetch
w.eval(read('live.js')); w.eval(read('generate.js')); w.eval(read('popup.js'))
setTimeout(async()=>{
 const go=w.document.getElementById('go')
 assert.equal(w.document.querySelectorAll('input:checked').length,4)
 await go.onclick()
 console.log(w.document.getElementById('status').textContent)
 console.log([...w.document.querySelectorAll('input[type=text]')].map(e=>e.value))
 await go.onclick()
 const values=[...page.document.querySelectorAll('input,select')].map(e=>e.value)
 console.log(values)
 assert.deepEqual(values,['Jane','Boston','','','Kept','MA'])
},50)
