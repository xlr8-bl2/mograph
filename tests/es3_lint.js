// ExtendScript is ES3: reject reserved words used as identifiers and ES5+/ES6 syntax that AE 2020 cannot run.
const fs=require('fs'),path=require('path');let bad=0;
const RES=['abstract','boolean','byte','char','class','const','debugger','double','enum','export','extends','final','float','goto','implements','import','int','interface','long','native','package','private','protected','public','short','static','super','synchronized','throws','transient','volatile','let','yield'];
for(const f of (process.argv.length>2?process.argv.slice(2):['TextFlow.jsx','GridForge.jsx','FastGrid.jsx'])){
  let src=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  // strip comments and string/regex-ish literals crudely
  src=src.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'').replace(/"(?:\\.|[^"\\\n])*"/g,'""').replace(/'(?:\\.|[^'\\\n])*'/g,"''");
  const raw=fs.readFileSync(path.join(__dirname,'..',f),'utf8').split('\n');
  src.split('\n').forEach((ln,i)=>{
    for(const w of RES) if(new RegExp('(^|[^\\w$.])'+w+'(?![\\w$])').test(ln)){console.log(f+':'+(i+1)+' reserved word "'+w+'": '+ln.trim().slice(0,80));bad++}
    if(/\.(match|test|replace|split)\(\/[^\/\n]*:[^\/\n]*\//.test(raw[i])){console.log(f+':'+(i+1)+' regex literal containing a colon (AE 2020 chokes on these): '+raw[i].trim().slice(0,70));bad++}
    if(/\/\/\s*[@#]/.test(raw[i])&&!/["']\s*\/\/|\/\/[^\n]*["'][^\n]*\/\//.test(raw[i].split('//')[0])){console.log(f+':'+(i+1)+' comment starting with @ or # (AE reads it as a preprocessor directive): '+raw[i].trim().slice(0,70));bad++}
    if(/=>/.test(ln)){console.log(f+':'+(i+1)+' arrow function');bad++}
    if(/`/.test(ln)){console.log(f+':'+(i+1)+' template literal');bad++}
    if(/,\s*[}\]]/.test(ln)){console.log(f+':'+(i+1)+' trailing comma: '+ln.trim().slice(0,60));bad++}
    if(/\.(indexOf|forEach|map|filter|reduce|some|every|trim)\(/.test(ln)&&!/String|text|\bs\.|name|\.name|names|Name|m\.|raw\./.test(ln)){console.log(f+':'+(i+1)+' possible ES5 array/string method: '+ln.trim().slice(0,80));bad++}
  });
}
console.log(bad?bad+' problems':'ES3 lint clean');process.exit(bad?1:0);
