'use strict';
const $=id=>document.getElementById(id), s=SyncKit, video=$('video');
let src=[],result=null,fileName='',mode='two',url='',page=0,example=false,request=0;
const show=n=>n>=0&&n<360000000?s.stamp(n):(n/1000).toFixed(3)+' s';
const delta=n=>(n>0?'+':'')+(n/1000).toFixed(3)+' s';
const sample=[
 [1000,2400,'从第一盏路灯出发。'],[11000,13000,'拐过街角，有一家面包店。'],
 [31000,33900,'沿着河岸走到桥下。'],[41000,42900,'蓝色的小船经过了。'],
 [61000,63500,'在最后一盏灯下碰面。']
].map(([a,b,t])=>({a,b,t}));
function draw(){
 const w=540,hi=Math.max(...src.map(r=>r.b),...result.rows.map(r=>r.b)),lo=Math.min(0,...result.rows.map(r=>r.a)),x=v=>12+516*(v-lo)/(hi-lo||1);
 let out='<svg viewBox="0 0 540 156" style="display:block" role="img" aria-label="原轴与新轴对照">';
 const step=Math.max(1,Math.ceil(src.length/170));
 for(const [j,rows,color,name] of [[0,src,'#919ffb','原时间轴'],[1,result.rows,'#66e1c7','新时间轴']]){
  const y=34+j*65;
  out+='<text x="12" y="'+(y-10)+'" font-size="13" fill="'+color+'">'+name+'</text><rect x="12" y="'+y+'" width="516" height="23" rx="5" fill="#101722"/>';
  rows.forEach((r,i)=>{
    if(i%step&&i!==rows.length-1)return;
    let start=x(r.a),end=x(r.b);
    out+='<rect x="'+Math.min(start,525)+'" y="'+(y+3)+'" width="'+Math.max(3,end-start)+'" height="17" rx="2" fill="'+(r.errors?.length?'#ff8980':color)+'"/>';
    if(!j&&src.length<=32)out+='<path d="M'+start+' 57 L'+x(result.rows[i].a)+' 99" stroke="#8b9bb6" opacity=".35" stroke-dasharray="3 3"/>';
  })
 }
 $('plot').innerHTML=out+'<text x="12" y="146" fill="#99aec5" font-size="12">'+(lo/1000).toFixed(1)+' s</text><text x="528" y="146" text-anchor="end" fill="#99aec5" font-size="12">'+(hi/1000).toFixed(1)+' s</text></svg>';
}
function table(){
 const rows=result?.rows||[], indexes=[];
 rows.forEach((r,i)=>{if(!$('pick').checked||r.errors.length+r.notes.length)indexes.push(i)});
 const n=Math.ceil(indexes.length/60);page=Math.max(0,Math.min(page,n-1));
 $('pager').hidden=n<2;$('pager').style.display=n<2?'none':'flex';$('page').textContent=(page+1)+' / '+n;
 $('prev').disabled=!page;$('next').disabled=page+1>=n;
 $('body').replaceChildren();
 for(const i of indexes.slice(page*60,page*60+60)){
  const r=rows[i],tr=$('body').insertRow(),alert=[...r.errors,...r.notes].join(' · ');
  for(const v of [i+1,r.t,show(src[i].a),show(r.a),delta(r.delta),alert||'正常'])tr.insertCell().textContent=v;
  tr.lastChild.className=r.errors.length?'err':alert?'warn':'';
  if(url){tr.tabIndex=0;tr.onclick=()=>{if(Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(video.duration,r.a/1000))};
   tr.onkeydown=e=>{if(e.key==='Enter')tr.click()}}
 }
 if(!indexes.length){const c=$('body').insertRow().insertCell();c.colSpan=6;c.textContent=result?'没有需要提醒的字幕。':'请先修正上方提示。'}
 $('body').closest('.list').scrollTop=0;
}
function caption(){
 const ms=video.currentTime*1000;
 $('cap').textContent=(result?.rows||[]).filter(o=>o.a<=ms&&ms<o.b).map(o=>o.t).join('\n');
}
function update(){
 const end=url&&Number.isFinite(video.duration)?Math.round(video.duration*1000):null;
 for(const k of ['a','b'])$('set'+k).disabled=end===null;
 $('save').disabled=$('audit').disabled=true;$('msg').className='';$('report').className='';page=0;
 try{
  if(!src.length)throw Error('请导入有效的 SRT');
  if(mode==='one'&&!$('ms').value.trim())throw Error('请输入平移量');
  const cfg=mode==='one'?{y:Number($('ms').value),end}:{x:src[+$('a').value].a,u:src[+$('b').value].a,y:s.read($('ta').value),v:s.read($('tb').value),end};
  result=s.analyze(src,cfg);draw();
  const {bad,overlap,rows,scale}=result;
  $('report').textContent='首句 '+delta(rows[0].delta)+'　末句 '+delta(rows.at(-1).delta);
  $('summary').textContent='时间比例 '+(100*scale).toFixed(3)+'%　·　'+bad+' 句越界或无效　·　'+overlap+' 句重叠'+(rows.length>170?'　·　上图抽样':'');
  const notes=rows.filter(r=>r.notes.length).length;
  $('msg').textContent=bad?'存在越界或无效时长，请调整时间或改用匹配的视频。':notes?notes+' 句有提醒，可导出，建议先逐句复核。':example?'示例目标为第 1 秒和第 64 秒。可换成平移，对比末句误差。':'请核对两端和中段的实际说话位置，再导出。';
  $('msg').className=bad?'err':notes?'warn':'';$('save').disabled=!!bad;$('audit').disabled=false;
 }catch(e){result=null;$('msg').className='err';$('msg').textContent=e.message;$('plot').textContent='';$('report').textContent='暂时无法校时';$('summary').textContent=''}
 table();caption();
}
function change(m){mode=m;$('pair').hidden=m==='one';$('shift').hidden=m!=='one';for(const k of ['one','two'])$(k).classList.toggle('on',k===m);update()}
function reset(demo=false){
 $('a').value=0;$('b').value=src.length-1;$('ms').value='0';$('pick').checked=false;
 $('ta').value=show(src[0].a);$('tb').value=show(demo?64000:src.at(-1).a);
 change(src.length>1?'two':'one');
}
function load(data,name,ex=false){
 src=data;example=ex;fileName=name;
 $('title').textContent=name.length>35?name.slice(0,32)+'…':name;$('count').textContent=src.length+' 句';
 for(const k of ['a','b']){
   const sel=$(k);sel.replaceChildren();
   src.forEach((o,i)=>sel.add(new Option((i+1)+'　'+show(o.a)+'　'+o.t.slice(0,30),i)));
   sel.onchange=()=>{$('t'+k).value=show(src[+sel.value].a);update()};
   $('t'+k).oninput=update;$('set'+k).onclick=()=>{$('t'+k).value=show(Math.round(video.currentTime*1000));update()};
 }
 $('two').disabled=src.length===1;reset(ex);
}
function removeVideo(){video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url='';$('clear').hidden=$('player').hidden=true;$('videoName').textContent='未载入视频，可手动输入目标时间';update()}
$('clear').onclick=removeVideo;
$('movie').onchange=e=>{const f=e.target.files[0];if(!f)return;e.target.value='';removeVideo();url=URL.createObjectURL(f);video.src=url;$('player').hidden=$('clear').hidden=false;$('videoName').textContent=f.name;update()};
video.onloadedmetadata=update;video.ontimeupdate=caption;video.onseeked=caption;
video.onerror=()=>{if(url){removeVideo();$('videoName').textContent='浏览器无法播放此视频，请换兼容格式。'}};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const id=++request;e.target.value='';
 try{if(f.size>5*1024*1024)throw Error('文件超过 5 MB');const rows=s.parse(await f.text());if(id===request)load(rows,f.name)}
 catch(err){if(id!==request)return;$('msg').textContent='未导入，仍显示原文件。'+err.message;$('msg').className='err';$('save').disabled=$('audit').disabled=true}
};
function download(text,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:ext==='csv'?'text/csv;charset=utf-8':'application/x-subrip'}));
 a.download=fileName.replace(/\.srt$/i,'')+'-合拍.'+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
$('save').onclick=()=>{if(result&&!result.bad)download(s.write(result),'srt')};$('audit').onclick=()=>{if(result)download(s.csv(src,result),'csv')};
$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()};$('pick').onchange=()=>{page=0;table()};
$('one').onclick=()=>change('one');$('two').onclick=()=>change('two');$('ms').oninput=update;$('reset').onclick=()=>reset();
$('demo').onclick=()=>{request++;removeVideo();load(sample,'沿河散步 · 示例',true)};
load(sample,'沿河散步 · 示例',true);
