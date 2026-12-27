(function(){
'use strict';
var chs=[].slice.call(document.querySelectorAll('[data-ch]')),ids=chs.map(function(c){return c.id}),cur=-1;
var reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
function scramble(el){
  if(reduce)return; var t=el.dataset.t||(el.dataset.t=el.textContent),c='01{}[]<>/#*',i=0; clearInterval(el._i);
  el._i=setInterval(function(){el.textContent=t.split('').map(function(ch,k){return k<i||ch===' '?ch:c[Math.random()*c.length|0]}).join(''); if(i++>=t.length){clearInterval(el._i);el.textContent=t}},30);
}
function show(id){
  var i=Math.max(0,ids.indexOf(id)); cur=i;
  chs.forEach(function(c,k){c.classList.toggle('active',k===i);c.classList.toggle('before',k<i)});
  [].forEach.call(document.querySelectorAll('[data-nav]'),function(a){if(a.dataset.nav===ids[i])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  var p=function(n){return String(n).padStart(2,'0')};
  document.getElementById('count').textContent=p(i+1)+' / '+p(ids.length)+' '+chs[i].dataset.label;
  chs[i].scrollTop=0;
  var t=chs[i].querySelector('[data-scramble]'); if(t)scramble(t);
  if(ids[i]==='ask')initAsk();
  if(ids[i]==='systems')startViz();
}
function go(d){var n=Math.min(ids.length-1,Math.max(0,cur+d)); if(n!==cur)location.hash='#'+ids[n]}
addEventListener('hashchange',function(){show(location.hash.slice(1))});
addEventListener('keydown',function(e){
  var t=e.target.tagName; if(t==='INPUT'||t==='TEXTAREA'||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowRight')go(1); else if(e.key==='ArrowLeft')go(-1);
  else if(/^[1-9]$/.test(e.key)&&+e.key<=ids.length)location.hash='#'+ids[+e.key-1];
});
var lock=0;
addEventListener('wheel',function(e){
  if(Date.now()<lock||Math.abs(e.deltaY)<40||e.target.closest('.reel,.log'))return;
  var el=chs[cur],end=el.scrollTop+el.clientHeight>=el.scrollHeight-2,top=el.scrollTop<=0;
  if(e.deltaY>0&&end){go(1);lock=Date.now()+900}else if(e.deltaY<0&&top){go(-1);lock=Date.now()+900}
},{passive:true});
var tx=0,ty=0;
addEventListener('touchstart',function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;if(Math.abs(dx)>90&&Math.abs(dx)>2*Math.abs(dy)&&!e.target.closest('.reel'))go(dx<0?1:-1)},{passive:true});

/* cursor */
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  document.documentElement.classList.add('has-cursor'); var cu=document.querySelector('.cursor');
  addEventListener('mousemove',function(e){cu.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';cu.classList.toggle('big',!!e.target.closest('a,button,summary,.reel'))});
}
/* drag reel */
(function(){var r=document.getElementById('reel'),d=false,sx=0,sl=0;
  r.addEventListener('pointerdown',function(e){if(e.pointerType==='touch')return;d=true;sx=e.clientX;sl=r.scrollLeft});
  addEventListener('pointerup',function(){d=false});
  addEventListener('pointermove',function(e){if(d)r.scrollLeft=sl-(e.clientX-sx)});
  r.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){r.scrollLeft+=300;e.stopPropagation()}if(e.key==='ArrowLeft'){r.scrollLeft-=300;e.stopPropagation()}});
})();

/* GEMM viz: how many output cells each stage computes per step (illustrative) */
var N=16,cv=document.getElementById('gemm'),cx=cv.getContext('2d'),mode=0,t0=0,running=false;
var T=[function(x,y){return x*N+y},function(x,y){return Math.floor((y*N+x)/8)},function(x,y){return Math.floor(y/4)*4+Math.floor(x/4)},function(x,y){return Math.floor(y/8)*2+Math.floor(x/8)}];
var STEPS=[256,32,16,4];
function draw(ts){
  if(cur<0||ids[cur]!=='systems'){running=false;return}
  var steps=STEPS[mode],per=1900/steps,el=(ts-t0)%(1900+1100),step=Math.min(steps,Math.floor(el/per)),s=cv.width/N;
  cx.clearRect(0,0,cv.width,cv.height);
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){
    var t=T[mode](x,y); cx.fillStyle=t<step?'rgba(200,255,61,.32)':t===step&&el<1900?'#c8ff3d':'#14140f'; cx.fillRect(x*s+1,y*s+1,s-2,s-2);
  }
  requestAnimationFrame(draw);
}
function startViz(){if(running)return;running=true;t0=performance.now();requestAnimationFrame(draw)}
document.getElementById('stages').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return; mode=+b.dataset.i;t0=performance.now();
  [].forEach.call(this.children,function(x){x.setAttribute('aria-pressed',x===b)});
  document.getElementById('steps').textContent=b.dataset.steps;document.getElementById('stagecap').textContent=b.dataset.cap;
});

/* Ask: streams from /api/chat; falls back to local retrieval */
var inited=false,profile=null,history=[];
var log=document.getElementById('log'),form=document.getElementById('form'),q=document.getElementById('q'),status=document.getElementById('status'),note=document.getElementById('note');
function add(cls,text){var d=document.createElement('div');d.className='msg '+cls;d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
function chunks(P){
  var c=[P.summary];
  P.fit.forEach(function(f){c.push(f.role+': '+f.evidence)});
  P.experience.forEach(function(e){e.points.forEach(function(x){c.push(e.title+' at '+e.org+': '+x)})});
  P.projects.forEach(function(p){c.push(p.name+' ('+p.tag+'): '+p.text)});
  P.papers.forEach(function(p){c.push('Paper '+p.year+': '+p.title+'. '+p.text)});
  P.talks.forEach(function(t){c.push('Talk: '+t.title+' ('+t.where+'). '+t.text)});
  c.push(P.content.brand+': '+P.content.text+' '+P.content.reach);
  P.community.concat(P.awards).forEach(function(x){c.push(x)});
  return c;
}
function retrieve(P,query){
  var stop='tell about what work she her the and with has have does why how who are for that this'.split(' ');
  var w=(query.toLowerCase().match(/[a-z0-9+#]{3,}/g)||[]).filter(function(x){return stop.indexOf(x)<0});
  var sc=chunks(P).map(function(t){var l=t.toLowerCase();return{t:t,s:w.reduce(function(a,x){return a+(l.indexOf(x)>-1?1:0)},0)}}).filter(function(x){return x.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,3);
  if(!sc.length)return 'I could not find that in the profile. The best place to ask is LinkedIn: '+P.links.linkedin;
  return 'The live model is offline, so these are the closest facts from the profile:\n\n'+sc.map(function(x){return '- '+x.t}).join('\n');
}
function initAsk(){
  if(inited)return; inited=true;
  fetch('/data/profile.json').then(function(r){return r.json()}).then(function(p){profile=p}).catch(function(){});
  fetch('/api/chat').then(function(r){return r.json()}).then(function(s){status.dataset.state=s.live?'live':'offline';status.textContent=s.live?'live model: '+s.model:'retrieval mode';if(s.live&&s.host)note.textContent='Answers come from a language model hosted at '+s.host+'. Your question is sent there.'}).catch(function(){status.dataset.state='offline';status.textContent='retrieval mode'});
  add('a','Ask about her experience, projects, papers, talks or content. I only answer from what is on this site.');
}
document.getElementById('chips').addEventListener('click',function(e){if(e.target.tagName==='BUTTON'){q.value=e.target.textContent;form.requestSubmit()}});
form.addEventListener('submit',function(e){
  e.preventDefault(); var text=q.value.trim(); if(!text)return; q.value='';
  add('u',text); history.push({role:'user',content:text}); history=history.slice(-6);
  var out=add('a','...'),acc='';
  fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history})}).then(function(r){
    var ct=r.headers.get('content-type')||'';
    if(!r.ok||ct.indexOf('text/event-stream')<0)return r.json().then(function(j){throw j});
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='';
    (function pump(){return rd.read().then(function(s){
      if(s.done){history.push({role:'assistant',content:acc});return}
      buf+=dec.decode(s.value,{stream:true}); var lines=buf.split('\n'); buf=lines.pop();
      lines.forEach(function(l){if(l.indexOf('data: ')!==0)return;var d=l.slice(6);if(d==='[DONE]')return;
        try{var t=JSON.parse(d).choices[0].delta.content;if(t){acc+=t;out.textContent=acc;log.scrollTop=log.scrollHeight}}catch(_){}});
      return pump();
    })})();
  }).catch(function(j){
    var ans=(j&&j.answer)||(profile?retrieve(profile,text):'The assistant is unavailable. Everything it knows is on this site and in /llms-full.txt.');
    out.textContent=ans; history.push({role:'assistant',content:ans});
  });
});
show(location.hash.slice(1)||'index');
})();
