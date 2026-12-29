import {limit,samples,metadata,decode} from "./model.mjs";
const $=id=>document.getElementById(id);
const picker=$("file");
let version=0;
function clear(){
  $("name").textContent="No sample";
  $("bytes").textContent="0";
  $("lines").textContent="0";
  $("preview").textContent="";
}
function render(name,result){
  clear();
  if(!result.ok){
    $("status").textContent=result.reason;
    return;
  }
  $("name").textContent=name;
  $("bytes").textContent=result.bytes;
  $("lines").textContent=result.lines;
  $("preview").textContent=result.text;
  $("status").textContent="Local text ready";
}
picker.addEventListener("change",async()=>{
  const token=++version;
  clear();
  const file=picker.files[0];
  if(!file){$("status").textContent="Choose a local sample";return}
  const error=metadata(file.name,file.type,file.size);
  if(error){render("",{ok:false,reason:error});return}
  $("status").textContent="Reading local sample";
  try{
    const buffer=await file.arrayBuffer();
    if(token!==version)return;
    if(buffer.byteLength!==file.size||buffer.byteLength>limit){
      render("",{ok:false,reason:"Unexpected sample size"});return;
    }
    render(file.name,decode(new Uint8Array(buffer)));
  }catch{
    if(token===version)render("",{ok:false,reason:"Unable to read local sample"});
  }
});
function sample(i){
  version++;picker.value="";
  const s=samples[i];
  render(s.name,decode(new TextEncoder().encode(s.text)));
}
$("sample").addEventListener("change",()=>sample(Number($("sample").value)));
$("load").addEventListener("click",()=>sample(Number($("sample").value)));
$("reset").addEventListener("click",()=>{
  version++;picker.value="";$("sample").selectedIndex=0;clear();
  $("status").textContent="Choose a local sample";
});
const preset=new URL(location.href).searchParams.get("study");
const index=["folio","accent","breaks","literal"].indexOf(preset);
if(index>=0){$("sample").value=index;sample(index)}
