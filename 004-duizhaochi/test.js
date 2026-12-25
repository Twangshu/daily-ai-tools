// node test.js 直接载入离线页中的算法，不需要安装第三方依赖。
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script id="engine">')[1].split('</script>')[0];
const {compare,diff,report,examples,splitText}=Function(src+'\nreturn {compare,diff,report,examples,splitText}')();
const x=compare(...examples[0]),y=compare(...examples[1]),z=compare(...examples[1],'sentence');
assert.deepEqual(x.counts,{edit:2,del:1,add:1,move:1,same:3});
assert.deepEqual(x.rows.filter(r=>r.flags.length).map(r=>r.left?.line||'new'),[2,3,'new']);
assert.equal(x.rows[1].runs.find(b=>b.kind==='+').text,'不');
assert.equal(x.rows[2].runs.find(b=>b.kind==='-').text,'8');
assert.equal(x.rows.find(r=>r.kind==='move').right.line,2);
assert.equal(x.rows.find(r=>r.kind==='del').left.value,'请从北门进入。');
const rev=compare(...[...examples[0]].reverse());
assert(rev.rows.some(r=>r.runs.some(c=>c.kind==='-'&&c.text==='不')));
assert.equal(y.counts.del,1);
assert.equal(y.warnings.length,1);
assert.deepEqual(z.counts,{edit:2,del:0,add:0,move:0,same:3});
assert.equal(z.rows[2].right.line,2);
const comma=examples[1][1].replace('。原片','，原片');
assert.equal(compare(examples[1][0],comma,'sentence').counts.del,2);
assert.deepEqual(compare(examples[1][0],comma.replace('，原片','。\n原片'),'sentence').counts,z.counts);
const log=report(z,new Set([1]),'sentence');
assert(log.includes('已复核 1 处')&&log.includes('[待复核]')&&log.includes('原片保留7天')&&log.includes('精修照片交付8张'));
assert.equal(compare('A\nB\nC','X\nA\nB\nC').counts.move,0);
assert.equal(compare('A\nB\nC','C\nA\nB').counts.move,1);
assert.equal(compare('A\r\n A \n','A').counts.del,1);
assert(compare('A\nA','A').warnings.length);
assert.equal(compare(' 记录 A ','记录 A').counts.same,1);
assert.equal(compare('第1组','第2组').counts.edit,1);
assert.equal(compare('调度安排甲。','调度安排乙。\n调度安排丙。').counts.edit,0);
assert.equal(splitText('你好！”再见！','sentence').length,2);
assert.throws(()=>compare('','内容'),/各填/);
assert.throws(()=>compare('待办\n'.repeat(241),'内容'),/240/);
assert.throws(()=>compare('字'.repeat(421),'内容'),/420/);
assert.throws(()=>compare('A'.repeat(40001),'B'),/4 万/);
assert.equal(diff('⚡🦊','⚡🐱')[1].text,'🦊');
for(const s of [x,y,z,rev,compare('🍎🍏\n张三\n张三','🍐🍏\n张四\n李四')]){
  for(const [key,col] of [['a','left'],['b','right']]){
    const valid=s.rows.filter(r=>r[col]);
    assert.deepEqual(valid.map(r=>r[col].num).sort((a,b)=>a-b),s[key].map(r=>r.num));
    for(const row of valid)
      assert.equal(row.runs.filter(r=>r.kind!==(key==='a'?'+':'-')).map(r=>r.text).join(''),row[col].value);
  }
}
console.log('通过 · 通知、交付单、方向、边界、导出、逐字还原与每段唯一覆盖');
console.log(x.counts,y.counts,z.counts);
