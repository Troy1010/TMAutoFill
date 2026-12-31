const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs')
const w=new JSDOM('<input type=file id="coverLetter"><label for="upload">Résumé</label><input type=file id="upload" accept=".pdf">',{runScripts:'outside-only'}).window
w.Element.prototype.checkVisibility=()=>true
w.Element.prototype.getClientRects=()=>[1]
let root
const attach=w.Element.prototype.attachShadow
w.Element.prototype.attachShadow=function(options){return root=attach.call(this,options)}
// jsdom lacks DataTransfer and a writable FileList.
w.DataTransfer=class{
 files=[]
 items={add:file=>this.files.push(file)}
}
const [other,e]=w.document.querySelectorAll('input')
Object.defineProperty(e,'files',{value:[],writable:true})
w.eval(fs.readFileSync(__dirname+'/fields.js','utf8'))
w.tmScan('test')
const data={filename:'example.pdf',type:'application/pdf',size:3,chunks:['YWJj']}
assert(w.tmFindResume('test'))
e.accept='.doc'
assert.equal(w.tmAttach('test',data),0)
e.accept='.pdf'
assert.equal(w.tmAttach('stale',data),0)
assert.equal(w.tmAttach('test',data),1)
assert.equal(e.files[0].size,3)
assert.equal(other.files.length,0)
assert(!w.tmFindResume('test'))
e.files=[new w.File(['edited'],data.filename)]
root.querySelector('button').click()
assert.equal(e.files[0].size,6)
e.files=[]
other.id='cv'
assert(!w.tmFindResume('test'))
other.id='photo'
e.disabled=true
assert(!w.tmFindResume('test'))
console.log('Resume targeting, compatibility, ambiguity and replacement protection passed')
