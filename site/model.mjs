export const limit=32768;
export const samples=[
  {name:"folio.txt",text:"Proof A\nProof B\n"},
  {name:"accent.txt",text:"Café\nÉpreuve"},
  {name:"breaks.txt",text:"Alpha\r\nBeta\rGamma\nDelta"},
  {name:"literal.txt",text:"<sample>Ink & paper</sample>"}
];
export function metadata(name,type,size){
  if(typeof name!=="string"||!name.toLowerCase().endsWith(".txt")||
    !["","text/plain"].includes(type))return "Choose a plain .txt sample";
  if(!Number.isInteger(size)||size<0||size>limit)return "File exceeds the 32 KiB limit";
  return "";
}
export function decode(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length>limit)
    return {ok:false,reason:"File exceeds the 32 KiB limit"};
  let text;
  try{
    // Percent-encoded bytes preserve the original byte sequence during strict UTF-8 decode.
    text=decodeURIComponent(Array.from(bytes,b=>"%"+b.toString(16).padStart(2,"0")).join(""));
  }catch{return {ok:false,reason:"Invalid UTF-8 byte sequence"}}
  if(text.charCodeAt(0)===0xfeff)text=text.slice(1);
  // Reject C0/C1 control characters except horizontal tab, CR and LF.
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(text))
    return {ok:false,reason:"Unsupported binary/control characters"};
  const lines=text.length?text.split(/\r\n|\r|\n/).length:0;
  return {ok:true,text,bytes:bytes.length,lines};
}
