'use strict';
const SyncKit=(()=>{
 const fail=s=>{throw Error(s)}, limit=360000000;
 function read(s){
  const m=/^(\d{1,2}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(String(s).trim());
  if(!m)fail('请用 时:分:秒,毫秒，例如 00:00:12,300');
  return ((+m[1]*60 + +m[2])*60 + +m[3])*1000 + +m[4];
 }
 function stamp(n){
  if(!Number.isInteger(n)||n<0||n>=limit)fail('时间超出 0 至 99 小时范围');
  const d=(x,k=2)=>String(x).padStart(k,'0');
  return d(Math.floor(n/3600000))+':'+d(Math.floor(n/60000)%60)+':'+d(Math.floor(n/1000)%60)+','+d(n%1000,3);
 }
 function parse(s){
  s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if(!s||s.includes('\uFFFD')||s.includes('\0'))fail('请使用非空 UTF-8 字幕');
  const parts=s.split(/\n[ \t]*\n(?:[ \t]*\n)*/);
  if(parts.length>20000)fail('请分段处理超过两万句的字幕');
  return parts.map((part,i)=>{
   let lines=part.split('\n');
   if(/^\s*\d+\s*$/.test(lines[0]))lines.shift();
   const times=(lines.shift()||'').trim().split(/\s*-->\s*/);
   try{
    if(times.length!==2||!lines.join('').trim()||lines.some(t=>t.includes('-->')))fail('字幕块不完整，请检查空行和正文');
    const a=read(times[0]),b=read(times[1]);
    if(b<=a)fail('结束时间须晚于开始');
    return {a,b,t:lines.join('\n')};
   }catch(e){fail('第 '+(i+1)+' 块 · '+e.message)}
  });
 }
 function analyze(src,config={}){
  let {x=0,y=0,u=null,v=null,end=null}=config, scale=1;
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))fail('请输入整数毫秒');
  if(u!==null||v!==null){
    if(!Number.isSafeInteger(u)||!Number.isSafeInteger(v)||u<=x||v<=y)fail('第二个定位点必须晚于第一个');
    scale=(v-y)/(u-x);
  }
  const f=z=>Math.round(y+(z-x)*scale);
  let prev=-1, bad=0, overlap=0;
  const rows=src.map(({a,b,t},i)=>{
   const A=f(a),B=f(b), errors=[],notes=[];
   if(A<0)errors.push('早于零点');
   if(B>=limit)errors.push('超出上限');
   if(B<=A)errors.push('时长不足 1 毫秒');
   if(end!==null&&B>end)errors.push('超出视频');
   if(i&&A<f(src[i-1].a))notes.push('顺序异常');
   if(A<prev&&i){notes.push('字幕重叠');overlap++}
   prev=Math.max(prev,B);
   if(B-A<500)notes.push('不足半秒');
   if(errors.length)bad++;
   return {a:A,b:B,t,delta:A-a,errors,notes};
  });
  return {rows,scale,bad,overlap};
 }
 function write(r){
  if(r.bad||!r.rows.length)fail('有越界或无效字幕，先调整再导出');
  return r.rows.map((o,i)=>[i+1,stamp(o.a)+' --> '+stamp(o.b),o.t].join('\r\n')).join('\r\n\r\n')+'\r\n';
 }
 function csv(src,r){
  return '\uFEFF序号,原开始毫秒,新开始毫秒,新结束毫秒,移动毫秒,检查结果\r\n'+r.rows.map((o,i)=>[i+1,src[i].a,o.a,o.b,o.delta,[...o.errors,...o.notes].join(' / ')||'通过'].join(',')).join('\r\n');
 }
 return {read,stamp,parse,analyze,write,csv};
})();
if(typeof module!=='undefined')module.exports=SyncKit;
