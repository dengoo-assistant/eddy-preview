export function startPreloader({ isM, sceneEl, boot }: { isM: boolean; sceneEl: HTMLElement; boot: () => void }) {
  var pre=document.getElementById('pre'), pcv=document.querySelector<HTMLCanvasElement>('#preCanvas'), pctx=pcv.getContext('2d');
  var pfill=document.getElementById('pfill'), pnum=document.getElementById('pnum');
  var pw=0,ph=0,pd=Math.min(2,devicePixelRatio||1);
  function ps(){pw=pcv.width=innerWidth*pd;ph=pcv.height=innerHeight*pd;pctx.setTransform(pd,0,0,pd,0,0);}
  ps();addEventListener('resize',ps);
  var pp: { a: number; r: number; l: number; lm: boolean; w: number }[] = [];
  for(var i=0;i<(isM?200:440);i++){
    pp.push({a:Math.random()*6.2832,r:Math.pow(Math.random(),.6)*Math.min(innerWidth,innerHeight)*.62,
      l:.3+Math.random()*1.4,lm:Math.random()<.07,w:Math.random()<.1?1.2:.6});
  }
  var pAng=0,pLast=performance.now(),pRun=true,pStart=performance.now();
  function preFrame(now: number){
    if(!pRun)return;
    var dt=Math.min(.05,(now-pLast)/1000);pLast=now;
    pAng+=dt*1.9;
    var t=(now-pStart)/1000, sc=.55+.45*Math.min(1,t/2.2), op=Math.min(1,t/.5);
    pctx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=0;i<pp.length;i++){
      var p=pp[i],rr=p.r*sc,a0=p.a+pAng*(1.3-.4*Math.min(1,p.r/400));
      pctx.beginPath();
      for(var s=0;s<=12;s++){
        var th=a0+p.l*(s/12)*1.1,r=rr*(1+.08*(s/12));
        var x=innerWidth/2+Math.cos(th)*r,y=innerHeight/2+Math.sin(th)*r;
        s?pctx.lineTo(x,y):pctx.moveTo(x,y);
      }
      pctx.strokeStyle=p.lm?'rgba(201,255,61,'+(.9*op)+')':'rgba(244,243,239,'+(.15*op)+')';
      pctx.lineWidth=p.w;pctx.stroke();
    }
    requestAnimationFrame(preFrame);
  }
  requestAnimationFrame(preFrame);
  var prog=0, done=false;
  function setProg(v: number){prog=Math.min(1,v);pfill.style.transform='scaleX('+prog.toFixed(3)+')';pnum.textContent=('00'+Math.round(prog*100)).slice(-3);}
  setProg(0.02);
  var tick=setInterval(function(){ if(!done) setProg(prog + (0.92-prog)*0.12 + 0.006); },90);
  function finishPre(){
    if(done)return; done=true; clearInterval(tick); setProg(1);
    setTimeout(function(){
      pre.classList.add('done'); pRun=false;
      document.body.classList.remove('lock');
      sceneEl.classList.add('on');
      setTimeout(function(){ pre.style.display='none'; boot(); }, 620);
    }, 80);
  }
  Promise.race([
    Promise.all([document.fonts?document.fonts.ready:Promise.resolve(), new Promise(function(r){setTimeout(r,200);})]),
    new Promise(function(r){setTimeout(r,500);})
  ]).then(finishPre);
}
