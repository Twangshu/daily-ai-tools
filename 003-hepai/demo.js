// Use only made-up examples. Execute with node demo.js for a reproducible report.
'use strict';
const st = require('./engine');
const assert = require('node:assert/strict');
const walk = [[1000,2400,'从第一盏路灯出发。'],[11000,13000,'拐过街角，有一家面包店。'],[31000,33900,'沿着河岸走到桥下。'],[41000,42900,'蓝色的小船经过了。'],[61000,63500,'在最后一盏灯下碰面。']];
const kitchen = [[1200,2600,'开始计时。'],[5200,6900,'把水倒进去。'],[9200,11100,'现在关火。']];
const parse = list => st.parse(list.map(([a,b,t],i)=>[i+1,st.stamp(a)+' --> '+st.stamp(b),t].join('\n')).join('\n\n'));
const source = parse(walk), second = parse(kitchen);
const ref = {x:1000, y:1000, u:61000, v:64000};
const corrected=st.analyze(source,ref), fixed=st.analyze(second,{y:800});
const drift=st.analyze(source,{y:3000}), early=st.analyze(second,{y:-1500});
const clip=st.analyze(second,{y:800,end:11500});
const overlap=st.analyze(parse([[1200,2600,'开始计时。'],[2400,4300,'把水倒进去。']]));
const middle=corrected.rows[2].a;
const back = r=>st.parse(st.write(r));
for(const r of [corrected,fixed])assert.deepEqual(back(r),r.rows.map(({a,b,t})=>({a,b,t})));
assert.deepEqual(corrected.rows.map(o=>o.a),[1000,11500,32500,43000,64000]);
assert.deepEqual(fixed.rows.map(o=>o.a),[2000,6000,10000]);
assert.equal(drift.rows[0].a,4000);
assert.equal(clip.bad,1);assert.equal(early.bad,1);assert.equal(overlap.overlap,1);
assert.throws(()=>st.write(early));assert.throws(()=>st.write(clip));
let reversed;
try {st.analyze(source,{...ref, v:500})} catch(e) {reversed=e.message}
assert.ok(reversed);
const report={source,drift,corrected,second,fixed,early,clip,overlap,reversed,
 reloaded:back(corrected),secondReload:back(fixed),csv:st.csv(source,corrected),
 srt:st.write(corrected),middle,nonlinear:{actual:29500,estimated:middle,residual:middle-29500}};
if(require.main===module) {
 console.log('walk / original :',source.map(x=>x.a).join(' '),'ms');
 console.log('shift +3000 ms  :',drift.rows.map(x=>x.a).join(' '),'ms');
 console.log('two points      :',corrected.rows.map(x=>x.a).join(' '),'ms');
 console.log('shift +800 ms   :',fixed.rows.map(x=>x.a).join(' '),'ms');
 console.log('round trip      : 5 + 3 cues OK');
 console.log('invalid anchors :',reversed);
 console.log('before zero / past end / overlap :',early.bad,clip.bad,overlap.overlap);
 console.log('\n'+report.srt);
}
module.exports=report;
