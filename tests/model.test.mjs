import assert from "node:assert/strict";
import test from "node:test";
import {limit,metadata,decode} from "../site/model.mjs";
function lineOracle(a){
  if(!a.length)return 0;
  let n=1;
  for(let i=0;i<a.length;i++){
    if(a[i]===13){n++;if(a[i+1]===10)i++}
    else if(a[i]===10)n++;
  }
  return n;
}
test("All finite line sequences of length 0–6 over four ASCII tokens",()=>{
  const alphabet=[65,10,13,9];
  let cases=0;
  function visit(a,max){
    const result=decode(new Uint8Array(a));
    assert.equal(result.ok,true);
    assert.equal(result.bytes,a.length);
    assert.equal(result.lines,lineOracle(a));
    assert.equal(result.text,String.fromCharCode(...a));
    cases++;
    if(a.length<max)for(const token of alphabet)visit([...a,token],max);
  }
  visit([],6);
  assert.equal(cases,5461);
});
test("UTF-8 sequences and size/type boundaries",()=>{
  const u=decode(new Uint8Array([0xef,0xbb,0xbf,0xc3,0xa9,0x0a,0xf0,0x9f,0x8c,0xbf]));
  assert.deepEqual(u,{ok:true,text:"é\n🌿",bytes:10,lines:2});
  for(const a of [[0xff],[0xc0,0x80],[0xe2,0x82],[0xed,0xa0,0x80],
    [0xf4,0x90,0x80,0x80],[0],[0x7f],[0xc2,0x85]]){
    assert.equal(decode(new Uint8Array(a)).ok,false);
  }
  assert.equal(decode(new Uint8Array(limit).fill(65)).bytes,limit);
  assert.equal(decode(new Uint8Array(limit+1)).ok,false);
  assert.equal(metadata("proof.TXT","",0),"");
  assert.equal(metadata("proof.txt","text/plain",limit),"");
  assert.notEqual(metadata("proof.txt","text/plain",limit+1),"");
  assert.notEqual(metadata("proof.png","image/png",1),"");
  assert.notEqual(metadata("proof.txt","application/pdf",1),"");
});
test("Every two-byte sequence against independent classification",()=>{
  const allowed=b=>b===9||b===10||b===13||(b>=32&&b<=126);
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){
    const ascii=allowed(a)&&allowed(b);
    const pair=a>=0xc2&&a<=0xdf&&b>=0x80&&b<=0xbf&&!(a===0xc2&&b<0xa0);
    const r=decode(new Uint8Array([a,b]));
    assert.equal(r.ok,ascii||pair);
    if(ascii){
      assert.equal(r.text,String.fromCharCode(a,b));
      assert.equal(r.lines,lineOracle([a,b]));
    }else if(pair){
      assert.equal(r.text,String.fromCharCode((a-0xc0)*64+b-0x80));
      assert.equal(r.lines,1);
    }
  }
});
