using System;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

class ContextHost {
 static readonly string config = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"context.path");
 static readonly JavaScriptSerializer json = new JavaScriptSerializer();
 static object Handle(string command) {
  if(command.StartsWith("resume-")){
   try {return Resume(command);}
   catch(IOException){throw new Exception("Resume missing or busy. Check Manage context.");}
   catch(UnauthorizedAccessException){throw new Exception("Cannot open resume. Check file permissions.");}
  }
  if(command=="clear"){
   if(File.Exists(config)) File.Delete(config);
   return new {filename=""};
  }
  bool picking=command=="pick";
  string path;
  if(picking){
   using(var dialog=new OpenFileDialog {Filter="Context files|*.txt;*.md",Title="Choose TMAutoFill context"}){
    if(dialog.ShowDialog()!=DialogResult.OK) return new {cancelled=true};
    path=dialog.FileName;
   }
  } else {
   if(command!="info" && command!="read") throw new Exception("Unsupported request.");
   if(!File.Exists(config)) return new {filename=""};
   path=File.ReadAllText(config).Trim();
  }
  string ext=Path.GetExtension(path).ToLowerInvariant();
  if(ext!=".md" && ext!=".txt") throw new Exception("Choose a .txt or .md file.");
  string name=Path.GetFileName(path);
  if(command=="info") return new {filename=name};
  if(!File.Exists(path)) throw new Exception("Context file missing. Choose it again in Manage context.");
  if(new FileInfo(path).Length>36004) throw new Exception("Context exceeds 9,000 characters.");
  string text=File.ReadAllText(path,new UTF8Encoding(false,true));
  if(String.IsNullOrWhiteSpace(text) || text.Length>9000) throw new Exception("Context must contain 1 to 9,000 characters.");
  if(picking) File.WriteAllText(config,path);
  return new {filename=name, context=text};
 }
 static void Send(object message){
  byte[] bytes=Encoding.UTF8.GetBytes(json.Serialize(message));
  var output=new BinaryWriter(Console.OpenStandardOutput());
  output.Write(bytes.Length);
  output.Write(bytes);
  output.Flush();
 }
 static object Resume(string command){
  string setting=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"resume.path");
  if(command=="resume-clear"){
   if(File.Exists(setting)) File.Delete(setting);
   return new {filename=""};
  }
  string path;
  if(command=="resume-pick"){
   using(var dialog=new OpenFileDialog {Filter="Resume|*.pdf;*.doc;*.docx",Title="Choose default resume"}){
    if(dialog.ShowDialog()!=DialogResult.OK) return new {cancelled=true};
    path=dialog.FileName;
   }
  }else{
   if(command!="resume-info" && command!="resume-read") throw new Exception("Unsupported resume command.");
   if(!File.Exists(setting)) return new {filename=""};
   path=File.ReadAllText(setting);
  }
  string name=Path.GetFileName(path);
  if(command=="resume-info") return new {filename=name};
  string type;
  switch(Path.GetExtension(path).ToLowerInvariant()){
   case ".pdf": type="application/pdf"; break;
   case ".doc": type="application/msword"; break;
   case ".docx": type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"; break;
   default: throw new Exception("Choose a PDF, DOC or DOCX resume.");
  }
  using(var input=File.OpenRead(path)){
   if(input.Length==0 || input.Length>10*1024*1024) throw new Exception("Choose a nonempty resume up to 10 MB.");
   if(command=="resume-pick"){
    File.WriteAllText(setting,path);
    return new {filename=name};
   }
   // Keep each native message below Firefox's 1 MiB limit.
   byte[] buffer=new byte[384*1024];
   int count;
   while((count=input.Read(buffer,0,buffer.Length))>0)
    Send(new {chunk=Convert.ToBase64String(buffer,0,count)});
   return new {filename=name,type=type,size=input.Length};
  }
 }
 [STAThread]
 static void Main(){
  object result;
  try {
   var input=new BinaryReader(Console.OpenStandardInput());
   int size=input.ReadInt32();
   if(size<1 || size>128) return;
   result=Handle(json.Deserialize<string>(Encoding.UTF8.GetString(input.ReadBytes(size))));
  } catch(Exception e){
   result=new {error=e.GetType()==typeof(Exception)?e.Message:"Cannot read context. Check file access and encoding."};
  }
  Send(result);
 }
}
