const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../site");
const prefix="/proof-packet-reader/";
const files=fs.readdirSync(root,{recursive:true});
const known=new Set(files.filter(f=>fs.statSync(path.join(root,f)).isFile()));
const mime={".html":"text/html",".mjs":"text/javascript",".css":"text/css",
  ".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain"};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost");
  let file=u.pathname===prefix?"index.html":
    u.pathname.startsWith(prefix)?u.pathname.slice(prefix.length):"";
  const ok=known.has(file);
  if(!ok) file="404.html";
  res.writeHead(ok?200:404,{"Content-Type":mime[path.extname(file)]||"text/plain"});
  res.end(fs.readFileSync(path.join(root,file)));
});
async function fit(page,width,motion) {
  const f=await page.evaluate(()=>{
    const offenders=[...document.querySelectorAll("body *")].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.right>innerWidth+.5;
    }).slice(0,10).map(e=>({tag:e.tagName,id:e.id,
      right:Math.round(e.getBoundingClientRect().right)}));
    return {ok:document.documentElement.scrollWidth<=innerWidth,
      viewport:innerWidth,scroll:document.documentElement.scrollWidth,offenders};
  });
  assert.equal(f.ok,true,"Viewport "+width+" "+motion+" "+JSON.stringify(f));
}
async function journey(browser,url,width,motion) {
  const ctx=await browser.newContext({
    viewport:{width,height:850},hasTouch:width<=390,reducedMotion:motion
  });
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const route of ["","work.html","method.html","studio.html","privacy.html"]) {
    assert.equal((await page.goto(url+route)).status(),200);
    assert.equal(await page.locator("main h1").count(),1);
    await fit(page,width,motion);
    for(const img of await page.locator("main img").all()){
      await img.waitFor({state:"visible"});
      assert.ok(await img.evaluate(x=>x.complete&&x.naturalWidth>0));
    }
  }
  assert.equal((await page.goto(url+"bench.html")).status(),200);
  const l=id=>page.locator("#"+id);
  const text=async(id,x)=>assert.equal(await l(id).textContent(),String(x));
  const requests=[];
  page.on("request",r=>requests.push({method:r.method(),url:r.url()}));
  const payload=(name,mimeType,buffer)=>({name,mimeType,buffer});
  async function status(expected){
    await page.waitForFunction(s=>document.getElementById("status").textContent===s,expected);
  }
  async function receipt(name,bytes,lines,preview){
    await text("name",name);await text("bytes",bytes);await text("lines",lines);
    await text("preview",preview);
    assert.equal(await l("preview").locator("*").count(),0);
  }
  await receipt("No sample",0,0,"");
  assert.deepEqual(await l("file").evaluate(e=>({type:e.type,accept:e.accept,multiple:e.multiple})),
    {type:"file",accept:".txt,text/plain",multiple:false});
  const selected=Buffer.from("Alpha\r\nβ\n","utf8");
  const chosen=page.waitForEvent("filechooser");
  if(width<=390)await l("file").tap();else await l("file").click();
  await (await chosen).setFiles(payload("sample.txt","text/plain",selected));
  await status("Local text ready");await receipt("sample.txt",selected.length,3,"Alpha\r\nβ\n");
  assert.deepEqual(await l("file").evaluate(e=>[e.files.length,e.files[0].size]),[1,selected.length]);
  await l("file").setInputFiles(payload("plain.txt","text/plain",Buffer.from("<note>Text</note>")));
  await status("Local text ready");await receipt("plain.txt",17,1,"<note>Text</note>");
  await l("file").setInputFiles(payload("binary.txt","text/plain",Buffer.from([0xff])));
  await status("Invalid UTF-8 byte sequence");await receipt("No sample",0,0,"");
  await l("file").setInputFiles(payload("control.txt","text/plain",Buffer.from([0,65])));
  await status("Unsupported binary/control characters");await receipt("No sample",0,0,"");
  await l("file").setInputFiles(payload("not-text.bin","application/octet-stream",Buffer.from("abc")));
  await status("Choose a plain .txt sample");
  await l("file").setInputFiles(payload("too-large.txt","text/plain",Buffer.alloc(32769,65)));
  await status("File exceeds the 32 KiB limit");await receipt("No sample",0,0,"");
  await l("file").setInputFiles(payload("boundary.txt","text/plain",Buffer.alloc(32768,65)));
  await status("Local text ready");await text("bytes",32768);await text("lines",1);
  await fit(page,width,motion);
  await l("reset").click();await status("Choose a local sample");
  await receipt("No sample",0,0,"");assert.equal(await l("file").evaluate(e=>e.files.length),0);
  await l("sample").focus();await page.keyboard.press("End");
  await l("load").click();await status("Local text ready");
  const literal="<sample>Ink & paper</sample>";
  await receipt("literal.txt",Buffer.byteLength(literal),1,literal);
  await l("reset").click();await receipt("No sample",0,0,"");
  assert.equal((await page.goto(url+"work.html")).status(),200);
  await page.locator('a[href="bench.html?study=accent"]').click();
  await status("Local text ready");await receipt("accent.txt",Buffer.byteLength("Café\nÉpreuve"),2,
    "Café\nÉpreuve");
  assert.ok(requests.every(r=>r.method==="GET"&&r.url.startsWith(url)));
  await fit(page,width,motion);
  assert.equal((await page.goto(url+"missing")).status(),404);
  assert.equal(await page.locator("main h1").count(),1);
  await fit(page,width,motion);assert.deepEqual(errors,[]);
  await ctx.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    headless:true,args:["--no-sandbox"]});
  try{
    const url="http://127.0.0.1:"+server.address().port+prefix;
    for(const width of [320,390,768,1280])
      for(const motion of ["reduce","no-preference"])await journey(browser,url,width,motion);
    console.log("Eight hosted local packet journeys passed.");
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
