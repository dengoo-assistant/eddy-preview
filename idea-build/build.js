/* eddy / idea-build — the page builds itself */
(function(){
"use strict";
var root=document.documentElement;
var qs=location.search;
var QA=/[?&]stage=(\d)/.exec(qs);
var BUILT=/[?&]built=1/.test(qs);
var SHOT=/[?&]shot=1/.test(qs);
if(SHOT){var pe=document.getElementById("pre");if(pe){pe.style.display="none";}document.body.classList.remove("lock");}

/* ---------- grid ---------- */
var grid=document.getElementById('grid');
(function(){
  var cols=innerWidth<700?4:8, i, html='';
  for(i=1;i<cols;i++){ html+='<i style="left:'+(i/cols*100).toFixed(3)+'%"></i>'; }
  var rows=innerWidth<700?5:7;
  for(i=1;i<rows;i++){ html+='<b style="top:'+(i/rows*100).toFixed(3)+'%"></b>'; }
  grid.innerHTML=html+'<div class="gx"></div>';
})();

/* ---------- block overlays: skeleton + code ---------- */
var blocks=[].slice.call(document.querySelectorAll('[data-build]'));
blocks.forEach(function(el){
  el.classList.add('bx');
  var sk=document.createElement('i'); sk.className='bx-sk';
  var label=document.createElement('em'); label.textContent=el.getAttribute('data-build'); sk.appendChild(label);
  var r=el.getBoundingClientRect();
  label.textContent=el.getAttribute('data-build')+' · '+Math.round(r.width)+'×'+Math.round(r.height);
  var n=innerWidth<700?2:3;
  for(var k=1;k<=n;k++){ var b=document.createElement('b'); b.style.top=(18+k*20)+'%'; b.style.right=(k%2?12:26)+'%'; sk.appendChild(b); }
  el.appendChild(sk);
  var cd=document.createElement('i'); cd.className='bx-cd';
  var lines=(el.getAttribute('data-code')||'').split('|');
  if(innerWidth<700) lines=lines.slice(0,2);
  cd.textContent='';
  lines.forEach(function(l){ var s=document.createElement('span'); s.textContent=l; cd.appendChild(s); });
  el.appendChild(cd);
});
function typeCode(){
  blocks.forEach(function(el){
    [].slice.call(el.querySelectorAll('.bx-cd span')).forEach(function(s,i){
      setTimeout(function(){ s.classList.add('on'); }, SHOT?0:(90+i*85));
    });
  });
}

/* ---------- stage machine ---------- */
var NAMES=['grid','wireframe','code','type','colour','motion'];
var hudn=document.getElementById('hudn'), huds=document.getElementById('huds'), hudf=document.getElementById('hudf');
var hudl=[].slice.call(document.querySelectorAll('#hudl span'));
var wash=document.getElementById('wash'), skip=document.getElementById('skip');
var mapEl=document.getElementById('map');
var cur=-1, want=0, stepping=false, heroTyped=false, sceneOn=false, washed=false;

function apply(n){
  cur=n;
  root.setAttribute('data-stage',String(n));
  hudn.textContent=('0'+n).slice(-2);
  huds.textContent=NAMES[n];
  hudf.style.transform='scaleX('+(n/5).toFixed(3)+')';
  hudl.forEach(function(s,i){
    s.className=i<n?'done':(i===n?'on':'');
  });
  if(n>=2 && !heroTyped){ heroTyped=true; typeCode(); }
  if(n>=3 && window.__eddy){ window.__eddy.heroIn(); }
  if(n>=4 && !washed){ washed=true; wash.classList.remove('go'); void wash.offsetWidth; wash.classList.add('go'); }
  if(n>=5 && !sceneOn){ sceneOn=true; if(window.__eddy) window.__eddy.startScene(); mapEl.classList.add('on'); }
}
function step(){
  if(stepping) return;
  if(cur===want){ return; }
  stepping=true;
  (function go(){
    if(cur===want){ stepping=false; return; }
    apply(cur+(want>cur?1:-1));
    setTimeout(go, Math.abs(want-cur)>2?520:660);
  })();
}
function setStage(n){ want=Math.max(0,Math.min(5,n)); step(); }

/* ---------- scroll driver over the pinned build ---------- */
var bz=document.getElementById('bz');
var frozen=!!QA;
function onBuildScroll(){
  if(frozen||root.getAttribute('data-built')==='1') return;
  var span=bz.offsetHeight-innerHeight;
  var y=Math.min(1,Math.max(0,scrollY/span));
  setStage(Math.round(y*5));
  document.body.classList.toggle('past', scrollY>span-4);
}
addEventListener('scroll',onBuildScroll,{passive:true});

/* ---------- page map ---------- */
var sections=[].slice.call(document.querySelectorAll('section.sec'));
var names=['studio','capabilities','work','process','stack','why eddy','contact'];
mapEl.innerHTML=names.map(function(n,i){
  return '<div class="m"><span>'+('0'+(i+1)).slice(-2)+' '+n+'</span><i></i></div>';
}).join('');
var mapRows=[].slice.call(mapEl.children);

/* ---------- sections build in as they arrive ---------- */
function buildSection(sec, instant){
  var list=[].slice.call(sec.querySelectorAll('.bx'));
  list.forEach(function(b,i){
    var sk=b.querySelector('.bx-sk'), cd=b.querySelector('.bx-cd');
    var spans=cd?[].slice.call(cd.querySelectorAll('span')):[];
    if(instant){ b.classList.add('in','code','done'); if(sk)sk.style.opacity=0; if(cd)cd.style.opacity=0; return; }
    setTimeout(function(){ b.classList.add('in'); if(sk)sk.style.opacity=1; }, i*60);
    setTimeout(function(){ b.classList.add('code'); if(cd)cd.style.opacity=1; spans.forEach(function(s){s.style.opacity=1;}); }, 300+i*60);
    setTimeout(function(){ b.classList.add('done'); if(sk)sk.style.opacity=0; if(cd)cd.style.opacity=0; }, 900+i*60);
  });
}
var sio=new IntersectionObserver(function(es){
  es.forEach(function(e){
    if(!e.isIntersecting) return;
    var idx=sections.indexOf(e.target);
    if(mapRows[idx]) mapRows[idx].classList.add('on');
    if(!e.target.dataset.built){ e.target.dataset.built='1'; buildSection(e.target); }
    sio.unobserve(e.target);
  });
},{threshold:.12,rootMargin:'0px 0px -10% 0px'});
sections.forEach(function(s){ sio.observe(s); });

/* ---------- skip / finished page ---------- */
function finishAll(){
  root.setAttribute('data-built','1');
  apply(5);
  cur=5; want=5;
  sections.forEach(function(s){ buildSection(s,true); });
  mapRows.forEach(function(r){ r.classList.add('on'); });
  skip.classList.add('off'); document.body.classList.add('past');
}
skip.addEventListener('click',function(){
  finishAll();
  setTimeout(function(){
    var st=document.getElementById('studio');
    if(st) st.scrollIntoView({behavior:'smooth',block:'start'});
  },120);
});

/* ---------- replay ---------- */
document.getElementById('replay').addEventListener('click',function(){
  root.removeAttribute('data-built');
  sections.forEach(function(s){
    delete s.dataset.built;
    [].slice.call(s.querySelectorAll('.bx')).forEach(function(b){ b.classList.remove('in','code','done'); });
  });
  mapRows.forEach(function(r){ r.classList.remove('on'); });
  heroTyped=false; washed=false; sceneOn=false;
  [].slice.call(document.querySelectorAll('.bx-cd span')).forEach(function(s){ s.classList.remove('on'); });
  skip.classList.remove('off');
  cur=-1; want=0; stepping=false;
  scrollTo({top:0,behavior:'smooth'});
  setTimeout(function(){ apply(0); if(window.__eddy) window.__eddy.calm(); },60);
});

/* ---------- start ---------- */
function boot(){
  if(BUILT){ finishAll(); return; }
  if(QA){ apply(parseInt(QA[1],10)); cur=want=parseInt(QA[1],10); if(cur>=5) mapEl.classList.add('on'); return; }
  apply(0); cur=0; want=0;
  onBuildScroll();
}
window.__eddyReady=boot;
if(document.getElementById('pre').style.display==='none'||document.readyState==='complete') setTimeout(boot,60);
})();
