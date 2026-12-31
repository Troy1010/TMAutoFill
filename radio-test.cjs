const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs')
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
const question='Do you currently reside in the US?'
const w=new JSDOM('<div><div>'+question+' *</div><div><label><input type=radio name=location value=1>Yes</label><label><input type=radio name=location value=0>No</label></div></div><fieldset><legend>Preferred shift</legend><label><input type=radio name=shift checked>Day</label><label><input type=radio name=shift>Night</label></fieldset>',{runScripts:'outside-only'}).window
w.Element.prototype.checkVisibility=()=>true
w.Element.prototype.getClientRects=()=>[1]
let rail
const attach=w.Element.prototype.attachShadow
w.Element.prototype.attachShadow=function(options){return rail=attach.call(this,options)}
w.eval(read('fields.js'))
const [yes,no,day]=w.document.querySelectorAll('input')
async function test(){
 const items=structuredClone(w.tmScan('page'))
 assert.equal(items.length,1)
 const [item]=items
 assert.equal(item.label,question+' *')
 assert.deepEqual(item.choices,['Yes','No'])
 assert.equal(item.occupied,false)
 if(process.argv.includes('--model')){
  w.fetch=fetch
  w.eval(read('generate.js'))
  await w.generate(items,'I currently reside in the United States.')
  assert.equal(item.answer,'Yes')
 }
 const apply=value=>w.tmApply([{key:item.key,value}],'page')
 assert.equal(apply('Unknown'),0)
 assert.equal(apply('Yes'),1)
 assert(yes.checked && day.checked)
 rail.querySelector('button').click()
 assert(!yes.checked && !no.checked)
 assert.equal(apply('No'),1)
 yes.click()
 assert(yes.checked && !rail.querySelector('button'))
 assert.equal(apply('No'),0)
 assert.equal(w.tmScan('page').length,0)
 day.checked=false
 assert.equal(w.tmScan('page')[0].label,'Preferred shift')
 console.log('Radio detection, selection, undo and edit protection passed')
}
test()
