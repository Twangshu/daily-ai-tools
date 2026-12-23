// node --test test.cjs  (Node 18+)
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/index.html','utf8').split('<script id="engine">')[1].split('</script>')[0];
const {samples,parse,readPair,compare,filterRows,toCSV,reportSVG,sheetSVG}=vm.runInNewContext(source+'\n;({samples,parse,readPair,compare,filterRows,toCSV,reportSVG,sheetSVG})');
const eq=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
const shop=readPair(...samples[0]),duty=readPair(...samples[1]);
const report=compare(shop,['货号']);
test('行列同时重排，按列名和货号对应',()=>{
 eq(report.counts,{修改:2,新增:1,移出:1,相同:1});
 eq(report.list[0].fields,[['单价','39','399']]);
 eq(report.list[1].fields,[['库存','12','9']]);
 eq(report.list.map(x=>x.label),['001','002','005','003','004']);
 assert.equal(report.modified,2);
});
test('表头次序不影响识别，仅列出实际改动',()=>{
 const r=compare(readPair('id,x,y\nA,1,2\nB,3,4','y,id,x\n4,B,3\n2,A,1'),['id']);
 assert.equal(r.counts.相同,2);eq(filterRows(r),[]);
});
test('组合匹配消除重名，忽略更新时间后只剩一处交接',()=>{
 assert.throws(()=>compare(duty,['展位']),/第 2、3 条记录重复/);
 const a=compare(duty,['展位','时段']);assert.equal(a.modified,4);assert.equal(a.counts.修改,3);
 const b=compare(duty,['展位','时段'],['更新时间']);
 assert.equal(b.modified,1);assert.equal(b.counts.相同,2);
 const hit=filterRows(b)[0];eq(hit.values,['A01','下午']);eq(hit.fields,[['负责人','小宋','小周']]);
});
test('筛选和导出回读，新增与移出每字段一条',()=>{
 const hit=filterRows(report,'修改','单价');assert.equal(hit.length,1);
 const value=toCSV(report,hit);assert.equal(value.charCodeAt(0),0xFEFF);
 eq(parse(value).rows,[['修改','001','2','3','单价','39','399']]);
 assert.equal(parse(toCSV(report,filterRows(report))).rows.length,10);
 assert.equal(filterRows(report,'相同')[0].label,'004');
});
test('引号、换行、逗号、双引号、空尾列和制表符',()=>{
 eq(parse('\uFEFFid,x,y\r\n001,"a,""b""\r\nc",\r\n').rows,[['001','a,"b"\nc','']]);
 eq(parse('id\tv\n1\t"x\ty"').rows,[['1','x\ty']]);
 eq(parse('id,v\n\n2,3\n').rows,[['2','3']]);
});
test('错误输入有明确反馈',()=>{
 for(const [s,msg] of [['',/内容/],['a,a',/重名/],['a,',/空白/],['x,y\n2',/列数/],['x,y\n2,"x',/闭合/],['x,y\n2,z"z',/格式/]])assert.throws(()=>parse(s),msg);
 assert.throws(()=>readPair('id,x','id,y'),/不一致/);
 assert.throws(()=>compare(shop,[]),/至少/);
 assert.throws(()=>compare(readPair('id,x\n,1','id,x'),['id']),/为空/);
 assert.throws(()=>compare(readPair('id\n1','id\nA\nA'),['id']),/新表.*重复/);
});
test('文本比较保留前导零，首尾空白可选',()=>{
 const p=readPair('id,v\n001,ok','id,v\n1,ok');
 eq(compare(p,['id']).counts,{修改:0,新增:1,移出:1,相同:0});
 const s=readPair('id,v\nA, X','id,v\nA,X');
 assert.equal(compare(s,['id']).modified,1);
 assert.equal(compare(s,['id'],[],true).modified,0);
 assert.throws(()=>compare(readPair('id\nA\n A','id'),['id'],[],true),/重复/);
});
test('组合值包含分隔符仍能分开',()=>{
 const p=readPair('a,b,c\n1 / 2,3,a\n1,2 / 3,b','a,b,c\n1,2 / 3,c\n1 / 2,3,a');
 assert.equal(compare(p,['a','b']).modified,1);
});
test('安全显示和文本导出',()=>{
 const s=readPair('id,v\n10,<tag>&','id,v\n10,=1+2'),r=compare(s,['id']);
 assert.ok(sheetSVG(s,['id'],[]).includes('&lt;tag&gt;&amp;'));
 assert.ok(!reportSVG(r,r.list).includes('<tag>'));assert.ok(toCSV(r,r.list).includes("'=1+2"));
});
test('表头空数据和超过一页的筛选结果',()=>{
 const r=compare(readPair('id,v','id,v\nA,1\nB,2\nC,3\nD,4\nE,5'),['id']);
 assert.ok(reportSVG(r,r.list,1).includes('第 2 / 2 页'));
 assert.equal(parse(toCSV(r,r.list)).rows.length,5);
});
