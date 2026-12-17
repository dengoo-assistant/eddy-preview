import { diagnostics } from '../diagnostics.js';

interface MorphDot { ux: number; uy: number; dot: number; del: number; ax: number; ay: number }

/* ================================================================
   hero-hold-and-name
   hold: colour and speed swell, then the vortex writes its name.
   release: back to the vortex. also a scrub, or ~10s of quiet.
   ================================================================ */
export function startHoldAndMorph() {
  var HW={state:'idle',p:0,t0:0,lastEnd:-1e9,cool:7000,lastMove:performance.now(),
          in:1.10,hold:2.10,out:1.20,interrupt:false,src:'',held:false,charge:false,chargeT0:0,boost:0};
  var reduced=false;
  try{ reduced=matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
  const cv = document.createElement('canvas');
  let g: CanvasRenderingContext2D | null = null;
  let dots: MorphDot[] | null = null;
  var W=0, H=0, built=false;
  var heroSec=document.querySelector('#top')||document.querySelector('.hero');
  var wmEl=document.getElementById('wm');
  diagnostics.__boost=0;
  function build(){
    if(built) return true;
    var cw=560, ch=252;
    var c=document.createElement('canvas'); c.width=cw; c.height=ch;
    var cg=c.getContext('2d'); var FS=170;
    cg.font='800 '+FS+'px "Bricolage Grotesque", system-ui, sans-serif';
    try{ cg.letterSpacing='-'+(0.055*FS).toFixed(1)+'px'; }catch(e){}
    cg.textBaseline='alphabetic';
    var tw=cg.measureText('eddy').width, dotR=FS*0.105, gap=FS*0.055;
    var total=tw+gap+dotR*2, x0=(cw-total)/2, y0=ch*0.70;
    cg.fillStyle='#fff'; cg.fillText('eddy',x0,y0);
    var dcx=x0+tw+gap+dotR, dcy=y0-dotR*0.55;
    cg.beginPath(); cg.arc(dcx,dcy,dotR,0,6.2832); cg.fill();
    var img=cg.getImageData(0,0,cw,ch).data;
    const pts: [number, number, number][] = [];
    for(var y=0;y<ch;y+=2) for(var x=0;x<cw;x+=2){
      if(img[(y*cw+x)*4+3]>140){
        var isDot=((x-dcx)*(x-dcx)+(y-dcy)*(y-dcy)<=(dotR+2)*(dotR+2))?1:0;
        pts.push([x+(Math.random()-0.5)*1.6, y+(Math.random()-0.5)*1.6, isDot]);
      }
    }
    if(pts.length<80) return false;
    var N=innerWidth<520?760:2400;
    const arr: MorphDot[] = [];
    for(var i=0;i<N;i++){
      var q=pts[Math.floor(i*pts.length/N)];
      var a=Math.random()*6.2832, rr=0.10+Math.random()*0.34;
      arr.push({ux:q[0]/cw, uy:q[1]/ch, dot:q[2], del:Math.random(),
                ax:0.5+Math.cos(a)*rr*0.95, ay:0.42+Math.sin(a)*rr*0.62});
    }
    cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:2;pointer-events:none;opacity:0';
    document.body.appendChild(cv);
    g=cv.getContext('2d'); dots=arr; W=innerWidth; H=innerHeight;
    cv.width=Math.round(W*Math.min(1.5,devicePixelRatio||1));
    cv.height=Math.round(H*Math.min(1.5,devicePixelRatio||1));
    g.setTransform(cv.width/W,0,0,cv.height/H,0,0);
    built=true; return true;
  }
  function draw(p: number){
    if(!built) return;
    var op=Math.min(1,p*5);
    cv.style.opacity=op.toFixed(3);
    if(op<=0.01) return;
    g.clearRect(0,0,W,H);
    g.globalCompositeOperation='lighter';
    var wW=W*(innerWidth<520?0.80:0.62), wH=wW*252/560;
    var cx=W*0.5, cy=H*(innerWidth<520?0.44:0.465);
    for(var i=0;i<dots.length;i++){
      var d=dots[i];
      var e=(p-d.del*0.30)/0.70; if(e<0)e=0; else if(e>1)e=1; e=e*e*(3-2*e);
      var tx=cx+(d.ux-0.5)*wW, ty=cy+(d.uy-0.5)*wH;
      var sx=d.ax*W, sy=d.ay*H;
      var x=sx+(tx-sx)*e, y=sy+(ty-sy)*e;
      g.fillStyle=d.dot?'rgba(201,255,61,1)':'rgba(248,247,244,0.98)';
      var s2=d.dot?2.8:2.4;
      g.fillRect(x-s2/2,y-s2/2,s2,s2);
    }
    g.globalCompositeOperation='source-over';
  }
  var scrub={x:0,y:0,t:0,path:0,hot:false,px0:0};
  addEventListener('pointermove',function(e){
    var now=performance.now();
    var dx=e.clientX-scrub.x, dy=e.clientY-scrub.y;
    var dtm=Math.max(8,now-scrub.t);
    var d=Math.sqrt(dx*dx+dy*dy), sp=d/dtm*1000;
    scrub.x=e.clientX; scrub.y=e.clientY; scrub.t=now;
    HW.lastMove=now;
    scrub.path*=Math.exp(-dtm/380);
    scrub.path+=d*Math.min(2.2,sp/900);
    if((HW.state==='word'||HW.state==='toWord') && d>18) HW.interrupt=true;
    if(HW.state==='idle' && scrub.path>1500 && sp>1100) scrub.hot=true;
    if(HW.charge && Math.abs(e.clientX-scrub.px0)>16) HW.charge=false;
  },{passive:true});
  ['wheel','touchmove','keydown'].forEach(function(ev){
    addEventListener(ev,function(){ HW.lastMove=performance.now(); HW.charge=false; },{passive:true});
  });
  function blocked(el: Element | null){ return !!(el&&el.closest&&el.closest('a,button,input,textarea,select,label')); }
  addEventListener('pointerdown',function(e){
    HW.lastMove=performance.now();
    if(e.button!==undefined && e.button>0) return;
    if(blocked(e.target as Element | null)) return;
    HW.held=true; scrub.px0=e.clientX;
    if(HW.state==='idle'){ HW.charge=true; HW.chargeT0=performance.now(); }
  },{passive:true});
  function release(){
    HW.held=false; HW.charge=false;
    if(HW.src==='hold' && (HW.state==='toWord'||HW.state==='word')){
      HW.state='toVortex'; HW.t0=performance.now(); HW.interrupt=false;
    }
  }
  ['pointerup','pointercancel','blur'].forEach(function(ev){ addEventListener(ev,release,{passive:true}); });
  addEventListener('contextmenu',function(e){ const target = e.target as Element | null; if(target&&target.closest&&target.closest('#top')) e.preventDefault(); },{passive:false});
  var last=performance.now();
  function tick(){
    requestAnimationFrame(tick);
    var now=performance.now();
    var dt=Math.min(0.05,(now-last)/1000); last=now;
    var bt=(HW.charge && HW.held && !reduced)?1:0;
    HW.boost+=(bt-HW.boost)*(bt>HW.boost?Math.min(1,dt*6):Math.min(1,dt*4));
    diagnostics.__boost=HW.boost*0.45;
    document.documentElement.classList.toggle('hw-charge', HW.boost>0.03);
    document.documentElement.classList.toggle('hw-word', HW.p>0.05);
    if(reduced){ if(HW.state!=='idle'){ HW.state='idle'; HW.p=0; draw(0);} return; }
    var onHero=true;
    if(heroSec){ var r=heroSec.getBoundingClientRect(); onHero=r.bottom>80 && r.top<innerHeight; }
    if(!onHero && HW.state!=='idle'){
      HW.state='idle'; HW.p=0; draw(0); HW.lastEnd=now; HW.interrupt=false; HW.charge=false; return;
    }
    if(HW.state==='idle'){
      if(HW.charge && HW.held && onHero && now-HW.chargeT0>=900 && now-HW.lastEnd>HW.cool){
        if(build()){ HW.state='toWord'; HW.t0=now; HW.src='hold'; HW.interrupt=false; HW.charge=false; }
      } else if(onHero && now-HW.lastEnd>HW.cool){
        var idleFor=now-HW.lastMove;
        if(scrub.hot || idleFor>9500){
          var why=scrub.hot?'scrub':'auto';
          if(build()){ HW.state='toWord'; HW.t0=now; scrub.hot=false; HW.interrupt=false; HW.src=why; }
        }
      }
    } else if(HW.state==='toWord'){
      if(HW.src==='hold' && !HW.held){ HW.state='toVortex'; HW.t0=now; }
      else { var u=(now-HW.t0)/(HW.in*1000); if(u>1)u=1; HW.p=u*u*(3-2*u); if(u>=1){ HW.state='word'; HW.t0=now; } }
    } else if(HW.state==='word'){
      HW.p=1;
      var done=HW.interrupt || (HW.src==='hold' ? !HW.held : (now-HW.t0>HW.hold*1000));
      if(done){ HW.state='toVortex'; HW.t0=now; HW.interrupt=false; }
    } else if(HW.state==='toVortex'){
      var v=(now-HW.t0)/(HW.out*1000); if(v>1)v=1;
      HW.p=1-v*v*(3-2*v);
      if(v>=1){ HW.state='idle'; HW.p=0; HW.lastEnd=now; }
    }
    draw(HW.p);
    if(wmEl){ if(HW.p>0.02) wmEl.style.opacity=Math.max(0,1-HW.p*1.55).toFixed(3); else if(wmEl.style.opacity) wmEl.style.opacity=''; }
    diagnostics.__hw={state:HW.state,p:HW.p,src:HW.src||'',boost:HW.boost,dots:dots?dots.length:0};
  }
  requestAnimationFrame(tick);
}

export function getHoldBoost(): number {
  return diagnostics.__boost || 0;
}
