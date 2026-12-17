(function(){
"use strict";
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var isM = innerWidth < 700;
var FF = /[?&]ff=1/.test(location.search);   // QA: skip the opening

/* ---------------- boot ---------------- */
var pre=document.getElementById('pre'), pfill=document.getElementById('pfill'), pnum=document.getElementById('pnum');
function setProg(v){v=Math.min(1,v);pfill.style.transform='scaleX('+v.toFixed(3)+')';pnum.textContent=('00'+Math.round(v*100)).slice(-3);}
setProg(0.02);
var pStart=performance.now(), done=false;
function finishPre(){
  if(done)return; done=true; setProg(1);
  setTimeout(function(){
    pre.classList.add('done');
    document.body.classList.remove('lock');
    setTimeout(function(){ pre.style.display='none'; }, 820);
    if(window.__eddyReady) window.__eddyReady();
  }, 300);
}
(function boot(){ var t=(performance.now()-pStart)/820; setProg(0.02+0.98*Math.min(1,t)); if(t<1) requestAnimationFrame(boot); else finishPre(); })();

/* ---------------- main scene ---------------- */
var cv=document.getElementById('cv'), cx=cv.getContext('2d');
var W=0,H=0,DPR=Math.min(1.6,devicePixelRatio||1);
function rs(){W=cv.width=innerWidth*DPR;H=cv.height=innerHeight*DPR;cx.setTransform(DPR,0,0,DPR,0,0);}
rs();addEventListener('resize',function(){rs();});

var COUNT = isM? 620 : 1600;
var ST=[];
var ZMIN=-24, ZMAX=6;
function build(){
  ST=[];
  for(var i=0;i<COUNT;i++){
    ST.push({a:Math.random()*6.2832, r:0.30+Math.pow(Math.random(),.62)*3.3,
      z:ZMIN+Math.random()*(ZMAX-ZMIN), len:.20+Math.random()*.85,
      lm:Math.random()<.06, w:.5+Math.random()*.9, spd:.75+.8/(0.7+Math.random()*3)});
  }
}
build();

var camZ=16, camX=0, camY=0, ang=0, energy=0.12, targetE=0.12, sceneOn=false;
var introT=0, introDone=false, INTRO=30, canvasFade=1, hold=false;

function drawScene(now){
  if(!sceneOn) return;
  var dt=Math.min(.05,(now-lastT)/1000); lastT=now;
  if(!introDone){
    if(reduce){ introT=INTRO; }
    else introT+=dt;
    var t=introT;
    if(t<8){ camZ=16-6*(t/8); targetE=.30+.30*(t/8); }
    else if(t<19){ var k=(t-8)/11; camZ=10-8*(k*k*(3-2*k)); targetE=.6+1.0*k; }
    else if(t<24){ var k2=(t-19)/5; camZ=2-10*(k2*k2); targetE=1.9; }
    else { introDone=true; camZ=14.5; targetE=.15; canvasFade=0; }
  } else {
    camZ += (14.5-camZ)*Math.min(1,dt*2.4);
  }
  canvasFade += (1-canvasFade)*Math.min(1,dt*2.0);
  energy += (targetE-energy)*Math.min(1,dt*(targetE>energy?3.6:2.0));
  ang += dt*(0.10+energy*2.7);
  camX=Math.sin(now*0.00013)*0.30; camY=Math.cos(now*0.00017)*0.20;

  cx.clearRect(0,0,innerWidth,innerHeight);
  var f0=H*0.9;
  for(var i=0;i<ST.length;i++){
    var p=ST[i];
    var d=camZ-p.z;
    if(d<0.28){ p.z=ZMIN+Math.random()*(ZMAX-ZMIN); d=camZ-p.z; if(d<0.28) continue; }
    if(d>34) continue;
    var f=f0/d;
    var funnel=0.42+0.58*((p.z-ZMIN)/(ZMAX-ZMIN));
    var rr=p.r*funnel;
    var a0=p.a+ang*p.spd;
    var x=Math.cos(a0)*rr-camX, y=Math.sin(a0)*rr-camY;
    var alpha=Math.min(1,(1.25-d/26))*canvasFade;
    if(alpha<=0.02) continue;
    var sweep=p.len*(0.55+energy*1.5);
    cx.strokeStyle = p.lm ? 'rgba(201,255,61,'+(alpha*0.9)+')' : 'rgba(244,243,239,'+(alpha*0.24)+')';
    cx.lineWidth = Math.max(.35, Math.min(2.2, p.w*f/420));
    cx.beginPath();
    for(var q=0;q<4;q++){
      var aa=a0+sweep*(q/3);
      var qx=W/2+(Math.cos(aa)*rr-camX)*f, qy=H/2+(Math.sin(aa)*rr-camY)*f;
      q?cx.lineTo(qx,qy):cx.moveTo(qx,qy);
    }
    cx.stroke();
  }
  requestAnimationFrame(drawScene);
}
var lastT=performance.now();

var ihint=document.getElementById('ihint');
function startScene(){
  if(sceneOn) return;
  sceneOn=true; lastT=performance.now();
  introT=INTRO; introDone=true; camZ=14.5; targetE=.15;
  requestAnimationFrame(drawScene);
}

/* ---------------- interaction: calm until hold / scroll ---------------- */
function press(){ hold=true; targetE = introDone? 1.25 : 2.2; if(!introDone){ introT=Math.max(introT, 20); } }
function release(){ hold=false; targetE = introDone? 0.14 : 0.5; }
function skipIntro(){ if(!introDone){ introT=Math.max(introT, 27.6); } }
['pointerdown','touchstart'].forEach(function(e){ addEventListener(e, function(){ skipIntro(); press(); }, {passive:true}); });
['pointerup','pointercancel','pointerleave'].forEach(function(e){ addEventListener(e, release, {passive:true}); });
addEventListener('wheel', function(){ skipIntro(); if(!hold){ targetE=Math.min(1.1, targetE+0.55); setTimeout(function(){ if(!hold&&introDone) targetE=0.14; },420); } }, {passive:true});

/* ---------------- hero entrance ---------------- */
var wm=document.getElementById('wm');
function heroIn(){
  if(heroIn.done)return; heroIn.done=true;
  try{sessionStorage.setItem('eddySeen','1');}catch(e){}
  if(ihint) ihint.classList.remove('on');
  var spans=wm.querySelectorAll('span');
  for(var i=0;i<spans.length;i++){
    (function(s,i){
      s.style.transition='transform 1.3s cubic-bezier(.16,1,.3,1) '+(i*95)+'ms, opacity .9s '+(i*95)+'ms';
      s.style.transform='translateY(120%)'; s.style.opacity='0';
      requestAnimationFrame(function(){ setTimeout(function(){ s.style.transform='none'; s.style.opacity='1'; }, 30); });
    })(spans[i],i);
  }
  var dot=wm.querySelector('.dot');
  dot.style.transition='transform 1s cubic-bezier(.16,1,.3,1) 420ms, opacity .6s 420ms'; dot.style.transform='scale(0)'; dot.style.opacity='1';
  setTimeout(function(){ dot.style.transform='none'; }, 60);
  document.querySelectorAll('.hero .tag, .hero .kick').forEach(function(el,i){
    el.style.transition='opacity 1s cubic-bezier(.16,1,.3,1) '+(300+i*160)+'ms, transform 1s cubic-bezier(.16,1,.3,1) '+(300+i*160)+'ms';
    el.style.opacity='0'; el.style.transform='translateY(20px)';
    setTimeout(function(){ el.style.opacity='1'; el.style.transform='none'; }, 80);
  });
}

/* ---------------- reveal system ---------------- */
function splitWords(el){
  var html=el.innerHTML; var out='',tmp=document.createElement('div');
  // wrap each word, keeping <em> spans intact
  var parts=html.split(/(<em>[\s\S]*?<\/em>)/g);
  parts.forEach(function(seg){
    if(!seg)return;
    if(seg.indexOf('<em>')===0){ out+=seg.replace(/^<em>([\s\S]*)<\/em>$/,function(m,txt){
        return '<span><i><em>'+txt+'</em></i></span>'; }); return; }
    seg.split(/(\s+)/).forEach(function(w){
      if(!w)return;
      if(/^\s+$/.test(w)){ out+=w; }
      else out+='<span><i>'+w+'</i></span>';
    });
  });
  tmp.innerHTML=out; el.innerHTML=tmp.innerHTML; el.classList.add('words');
}
document.querySelectorAll('h2.words').forEach(splitWords);
var io=new IntersectionObserver(function(es){
  es.forEach(function(e){
    if(e.isIntersecting){
      var el=e.target;
      if(el.classList.contains('words')){ el.classList.add('in'); }
      else { el.classList.add('in'); }
      io.unobserve(el);
    }
  });
},{threshold:.14,rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('[data-a],h2.words').forEach(function(el,i){
  if(el.classList.contains('words')){ el.style.transitionDelay='0ms'; }
  io.observe(el);
});
// stagger within groups
['.caps','.work','.proc','.why','.stackwrap','.cinfo'].forEach(function(sel){
  var g=document.querySelector(sel); if(!g)return;
  [].slice.call(g.children).forEach(function(c,i){ if(c.hasAttribute('data-a')) c.style.transitionDelay=(i*90)+'ms'; });
});
document.querySelectorAll('form .field, form .submit').forEach(function(f,i){ f.style.transitionDelay=(i*80)+'ms'; });

/* ---------------- process line + ticks ---------------- */
var proc=document.querySelector('.proc'), pline=document.getElementById('pline');
new IntersectionObserver(function(es){
  es.forEach(function(e){
    if(e.isIntersecting){
      pline.style.width='100%';
      document.querySelectorAll('.step').forEach(function(s,i){ setTimeout(function(){ s.classList.add('on'); }, 260+i*230); });
    }
  });
},{threshold:.35}).observe(proc);

/* ---------------- marquee ---------------- */
var tr=document.getElementById('tr1');
var items=['eddy','products','platforms','infrastructure','cairo','software company','interface','applied systems'];
var html=''; for(var k=0;k<3;k++){ items.forEach(function(w){ html+='<span>'+w+'<i></i></span>'; }); }
tr.innerHTML=html;
var mx=0, mlast=performance.now();
function marquee(now){
  var dt=Math.min(.05,(now-mlast)/1000); mlast=now;
  mx -= dt*(38 + energy*160);
  var w=tr.scrollWidth/3; if(w>0 && -mx>w) mx+=w;
  tr.style.transform='translateX('+mx+'px)';
  requestAnimationFrame(marquee);
}
requestAnimationFrame(marquee);

/* ---------------- rail + header + parallax ---------------- */
var rail=document.getElementById('rail');
var secs=[].slice.call(document.querySelectorAll('section.sec'));
var labels=['studio','capabilities','work','process','stack','why','contact'];
labels.forEach(function(l,i){ var b=document.createElement('b'); b.textContent=('0'+(i+1)).slice(-2)+' '+l; rail.appendChild(b); });
var railItems=[].slice.call(rail.children);
var hdr=document.getElementById('hdr');
var heroEl=document.querySelector('.hero');
var studioEl=document.getElementById('studio');
var secind=document.getElementById('secind');
var sceneEl=document.getElementById('scene');
function onScroll(){
  var y=scrollY;
  sceneEl.classList.toggle('dim', y>innerHeight*0.55);
  var pr=document.getElementById('prog');
  var max=document.body.scrollHeight-innerHeight;
  pr.style.transform='scaleX('+(max>0?Math.min(1,y/max):0)+')';
  hdr.classList.toggle('solid', y>innerHeight*0.6);
  var best=-1;
  secs.forEach(function(s,i){ if(s.getBoundingClientRect().top < innerHeight*0.45) best=i; });
  if(secind) secind.textContent = best<0 ? '00 / intro' : ('0'+(best+1)).slice(-2)+' '+labels[best];
  // hero wordmark parallax
  if(!reduce && y<innerHeight){
    var p=y/innerHeight;
    wm.style.transform='translateY('+(p*90)+'px) scale('+(1-p*0.08)+')';
    wm.style.opacity=String(Math.max(0,1-p*1.25));
  }
}
addEventListener('scroll', onScroll, {passive:true});
onScroll();


/* counters on section indices */
[].slice.call(document.querySelectorAll('.idx')).forEach(function(el){
  var target=parseInt(el.textContent,10)||0; el.textContent='00';
  new IntersectionObserver(function(es,ob){
    es.forEach(function(e){ if(!e.isIntersecting)return; ob.disconnect();
      var t0=performance.now();
      (function run(n){ var p=Math.min(1,(n-t0)/900); var v=Math.round(target*(1-Math.pow(1-p,3)));
        el.textContent=('0'+v).slice(-2); if(p<1) requestAnimationFrame(run); })(t0);
    });
  },{threshold:.4}).observe(el);
});

/* ---------------- clock ---------------- */
var clock=document.getElementById('clock');
function tickClock(){
  try{
    var d=new Date().toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    clock.textContent=d+' utc+2';
  }catch(e){ clock.textContent='utc+2'; }
}
tickClock(); setInterval(tickClock,1000);
document.getElementById('yr').textContent=new Date().getFullYear();

/* ---------------- form ---------------- */
var form=document.getElementById('form'), fnote=document.getElementById('fnote');
document.querySelectorAll('.field input, .field textarea').forEach(function(inp){
  inp.addEventListener('input',function(){ inp.parentNode.classList.toggle('filled', !!inp.value); });
});
form.addEventListener('submit',function(ev){
  ev.preventDefault();
  var n=document.getElementById('f1').value.trim(), m=document.getElementById('f2').value.trim(), b=document.getElementById('f3').value.trim();
  if(!n||!m||!b){ fnote.textContent='name, email and a line about the build'; return; }
  var brief='eddy / project brief\n\nname: '+n+'\nemail: '+m+'\n\n'+b;
  if(navigator.clipboard){ navigator.clipboard.writeText(brief).catch(function(){}); }
  fnote.textContent='brief ready, copied to your clipboard';
  targetE=1.4; setTimeout(function(){ targetE=0.14; }, 700);
});

/* ---------------- misc ---------------- */
addEventListener('visibilitychange',function(){ if(document.hidden){ sceneOn=false; } else if(!sceneOn && document.getElementById('pre').style.display==='none'){ sceneOn=true; lastT=performance.now(); requestAnimationFrame(drawScene);} });

window.__eddy={heroIn:heroIn,startScene:startScene,press:function(){hold=true;targetE=1.2;},calm:function(){hold=false;targetE=.16;}};
})();