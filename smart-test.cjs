const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict')
const w=new JSDOM('<input type=file aria-label="Upload profile image">',{url:'https://jobs.smartrecruiters.com/oneclick-ui/company/example',runScripts:'outside-only'}).window
w.Element.prototype.checkVisibility=()=>true
w.Element.prototype.getClientRects=()=>[1]
function component(root,name,label){
 const host=w.document.createElement('spl-'+name)
 host.setAttribute('label',label)
 root.append(host)
 return host.attachShadow({mode:'open'})
}
const doc=w.document
const controls=[]
for(const [label,type] of [['First name','text'],['Last name','text'],['Email','email'],['Confirm your email','email'],['City','text'],['Phone number','tel'],['LinkedIn','text']]){
 let root=doc.body
 if(type==='tel'||label==='City')root=component(root,type==='tel'?'phone-field':'autocomplete',label)
 const el=doc.createElement('input')
 el.type=type
 component(root,'input',label).append(el)
 controls.push(el)
}
component(doc.body,'input','Search by country/region or code').innerHTML='<input>'
component(doc.body,'checkbox','Privacy').innerHTML='<input type=checkbox>'
component(doc.body,'textarea','Hiring message').innerHTML='<textarea></textarea>'
controls[1].value='Existing'
let rail
const attach=w.Element.prototype.attachShadow
w.Element.prototype.attachShadow=function(o){return rail=attach.call(this,o)}
w.eval(fs.readFileSync(__dirname+'/fields.js','utf8'))
const items=structuredClone(w.tmScan('run'))
assert.equal(items.length,8)
assert(items[1].occupied)
assert(!w.tmFindResume('run'))
const events=[]
doc.addEventListener('input',e=>events.push(e.target.localName))
controls[6].value='Manual edit'
const values=['Jane','Smith','test@example.com','test@example.com','Boston','5551234567','Ignore','Hello']
assert.equal(w.tmApply(items.map(({key},i)=>({key,value:values[i]})).filter((_,i)=>!items[i].occupied),'run'),6)
assert.equal(controls[1].value,'Existing')
assert.equal(controls[6].value,'Manual edit')
assert(events.includes('spl-phone-field'))
assert(events.includes('spl-autocomplete'))
rail.querySelector('button').click()
assert.equal(controls[0].value,'')
assert.equal(events.length,7)
console.log('Nested SmartRecruiters fields, composed events, edit protection and undo passed')
