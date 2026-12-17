import type { Vec3 } from './vortex/types.js';
import { diagnostics } from "./diagnostics.js";

export function startNote() {
  var sec=document.getElementById('note'); if(!sec) return;
  var cv=document.querySelector<HTMLCanvasElement>('#wcv'); if(!cv) return;
  var cx=cv.getContext('2d'); if(!cx) return;

  var reduce=false; try{ reduce=matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
  var DPR=Math.min(1.5,window.devicePixelRatio||1);
  var isM=innerWidth<760;
  var COLS=isM?20:34, ROWS=isM?15:26;
  var X0=-20, X1=20, Z0=-42, Z1=4.0;
  var cam={x:0,y:3.15,z:6.1, lx:0,ly:-0.35,lz:-4.2, fov:60};
  var W=1,H=1, running=false, raf=0, t0=0;

  function size(){
    var r=sec.getBoundingClientRect();
    W=Math.max(2,Math.round(r.width)); H=Math.max(2,Math.round(r.height));
    cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
    cx.setTransform(DPR,0,0,DPR,0,0);
  }

  /* camera basis: right = fwd x worldUp, up = right x fwd  (the right way round) */
  function basis(){
    var fx=cam.lx-cam.x, fy=cam.ly-cam.y, fz=cam.lz-cam.z;
    var fl=Math.sqrt(fx*fx+fy*fy+fz*fz)||1; fx/=fl; fy/=fl; fz/=fl;
    var rx=-fz, ry=0, rz=fx, rl=Math.sqrt(rx*rx+rz*rz)||1; rx/=rl; rz/=rl;
    return {fx:fx,fy:fy,fz:fz,rx:rx,ry:ry,rz:rz,
            ux:ry*fz-rz*fy, uy:rz*fx-rx*fz, uz:rx*fy-ry*fx};
  }
  function proj(p: readonly number[], b: ReturnType<typeof basis>): Vec3 | null{
    var vx=p[0]-cam.x, vy=p[1]-cam.y, vz=p[2]-cam.z;
    var xv=vx*b.rx+vy*b.ry+vz*b.rz;
    var yv=vx*b.ux+vy*b.uy+vz*b.uz;
    var zv=-(vx*b.fx+vy*b.fy+vz*b.fz);
    if(zv>-0.05) return null;
    var f=1/Math.tan(cam.fov*Math.PI/360), asp=W/H;
    return [ (xv*f/asp/(-zv)*0.5+0.5)*W, (1-(yv*f/(-zv)*0.5+0.5))*H, zv ];
  }
  /* the pixel under the pointer, on the water plane y=0 */
  function pixelToPlane(px: number, py: number, b: ReturnType<typeof basis>): Vec3 | null{
    var ndx=(px/W)*2-1, ndy=-((py/H)*2-1);
    var f=Math.tan(cam.fov*Math.PI/360), asp=W/H;
    var dx=b.fx+b.rx*ndx*f*asp+b.ux*ndy*f;
    var dy=b.fy+b.ry*ndx*f*asp+b.uy*ndy*f;
    var dz=b.fz+b.rz*ndx*f*asp+b.uz*ndy*f;
    if(Math.abs(dy)<1e-5) return null;
    var t=(0-cam.y)/dy; if(t<=0) return null;
    return [cam.x+dx*t, 0, cam.z+dz*t];
  }

  var ptr={x:0,z:0,on:false,amp:0,tx:0,tz:0, px:0,py:0};
  function move(e: PointerEvent){
    var r=cv.getBoundingClientRect();
    ptr.px=e.clientX-r.left; ptr.py=e.clientY-r.top;
    var b=basis(), p=pixelToPlane(ptr.px,ptr.py,b);
    if(p){ ptr.tx=p[0]; ptr.tz=p[2]; ptr.on=true; }
  }
  sec.addEventListener('pointermove',move,{passive:true});
  sec.addEventListener('pointerdown',move,{passive:true});
  sec.addEventListener('pointerleave',function(){ ptr.on=false; },{passive:true});

  function wave(x: number, z: number, t: number){
    var h=0.40*Math.sin(0.42*x+0.85*t)*Math.cos(0.26*z-0.62*t)
         +0.19*Math.sin(0.60*z+1.25*t+0.33*x)
         +0.11*Math.cos(0.88*x-0.47*z+1.05*t);
    if(ptr.on){
      var dx=x-ptr.x, dz=z-ptr.z, d2=dx*dx+dz*dz;
      h+=ptr.amp*1.15*Math.exp(-d2/4.6) - ptr.amp*0.22*Math.exp(-d2/26.0);
    }
    return h;
  }

  var last=0;
  function frame(now: number){
    if(!running) return;
    raf=requestAnimationFrame(frame);
    var t=reduce?0:(now-t0)*0.001;
    var rawDt=last?Math.min(0.25,(now-last)*0.001):0.016;
    var dt=Math.min(0.05,rawDt); last=now;

    /* the swell follows the pointer with a short lag and fades when it leaves */
    var k=1-Math.exp(-rawDt*9);
    ptr.x+=(ptr.tx-ptr.x)*k; ptr.z+=(ptr.tz-ptr.z)*k;
    var target=ptr.on?1:0;
    ptr.amp+=(target-ptr.amp)*(1-Math.exp(-rawDt*(target?5.5:1.6)));

    var b=basis();
    cx.clearRect(0,0,W,H);
    cx.lineCap='round';

    var zr=Z0, zstep=(Z1-Z0)/ROWS, xstep=(X1-X0)/COLS;
    var pts=new Array(COLS+1), crests=[];
    var i,r,c;
    for(r=0;r<=ROWS;r++){
      var z=Z0+(Z1-Z0)*(1-Math.pow(1-r/ROWS,1.7));
      var ok=true;
      for(c=0;c<=COLS;c++){
        var x=X0+c*xstep;
        var p=proj([x,wave(x,z,t),z],b);
        pts[c]=p; if(!p) ok=false;
      }
      if(!ok) continue;
      var mid=pts[Math.floor((COLS+1)/2)];
      var fog=Math.max(0.05,Math.min(1,(46-mid[2])/46));
      cx.beginPath();
      cx.moveTo(pts[0][0],pts[0][1]);
      for(c=1;c<=COLS;c++) cx.lineTo(pts[c][0],pts[c][1]);
      cx.strokeStyle='rgba(244,243,239,'+(0.13*fog+0.02).toFixed(3)+')';
      cx.lineWidth=1;
      cx.stroke();
      /* the crests catch the light */
      for(c=0;c<COLS;c++){
        var h=wave(X0+c*xstep+xstep*0.5,z,t);
        if(h>0.46 && pts[c] && pts[c+1]) crests.push([pts[c],pts[c+1],fog,h]);
      }
    }
    /* depth lines, every other column */
    for(c=0;c<=COLS;c+=2){
      var x2=X0+c*xstep, started=false;
      cx.beginPath();
      for(r=0;r<=ROWS;r++){
        var zz=Z0+(Z1-Z0)*(1-Math.pow(1-r/ROWS,1.7));
        var p2=proj([x2,wave(x2,zz,t),zz],b);
        if(!p2){ started=false; continue; }
        if(!started){ cx.moveTo(p2[0],p2[1]); started=true; } else cx.lineTo(p2[0],p2[1]);
      }
      cx.strokeStyle='rgba(244,243,239,0.06)';
      cx.lineWidth=1;
      cx.stroke();
    }
    /* crest highlights */
    cx.globalCompositeOperation='lighter';
    for(i=0;i<crests.length;i++){
      var s=crests[i], a=Math.min(0.5,0.10+ (s[3]-0.42)*0.55)*s[2];
      cx.beginPath(); cx.moveTo(s[0][0],s[0][1]); cx.lineTo(s[1][0],s[1][1]);
      cx.strokeStyle='rgba(201,255,61,'+a.toFixed(3)+')';
      cx.lineWidth=1.1;
      cx.stroke();
    }
    /* the light under the pointer */
    if(ptr.amp>0.01){
      var wp=proj([ptr.x,0.02,ptr.z],b);
      if(wp){
        var rad=Math.max(90,W*0.12);
        var g=cx.createRadialGradient(wp[0],wp[1],0,wp[0],wp[1],rad);
        g.addColorStop(0,'rgba(201,255,61,'+(0.16*ptr.amp).toFixed(3)+')');
        g.addColorStop(1,'rgba(201,255,61,0)');
        cx.fillStyle=g; cx.beginPath(); cx.arc(wp[0],wp[1],rad,0,6.2832); cx.fill();
        diagnostics.__wptr={cursor:[ptr.px,ptr.py],reaction:[wp[0],wp[1]],
                       offset:Math.sqrt(Math.pow(wp[0]-ptr.px,2)+Math.pow(wp[1]-ptr.py,2))};
      }
    } else { diagnostics.__wptr=null; }
    cx.globalCompositeOperation='source-over';
  }

  function start(){ if(running) return; running=true; last=0; t0=performance.now(); raf=requestAnimationFrame(frame); }
  function stop(){ running=false; if(raf) cancelAnimationFrame(raf); raf=0; }

  size();
  addEventListener('resize',function(){ size(); },{passive:true});
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      for(var i=0;i<es.length;i++){ if(es[i].isIntersecting) start(); else stop(); }
    },{rootMargin:'120px'}).observe(sec);
  } else start();
}
