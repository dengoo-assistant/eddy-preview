import type { CameraPose, PointerField, SectionPose } from './types.js';
import { diagnostics } from "../diagnostics.js";

export const INTRO_END = 2.90;

export function createCamera(isM: boolean) {
  var INTRO=[
    {t:0.00, p:[0,9.5,15.5],   l:[0,1.8,0],   f:64, fl:0.00, m:1.00},
    {t:0.45, p:[1.5,8.0,13.0], l:[0,1.7,0],   f:66, fl:0.00, m:1.05},
    {t:1.25, p:[0.9,4.4,7.0],  l:[0,1.4,0],   f:76, fl:0.05, m:1.30},
    {t:1.65, p:[0.30,0.8,2.2], l:[0,0.3,0],   f:90, fl:0.32, m:2.30},
    {t:2.00, p:[0.08,-3.0,0.55],l:[0,4.0,0],  f:104,fl:0.95, m:2.80},
    {t:2.35, p:[0,-0.4,7.5],   l:[0,1.2,0],   f:84, fl:0.25, m:1.70},
    {t:2.90, p:[-2.2,3.2,20.5],l:[-2.2,1.30,0],f:62,fl:0.00, m:1.00}
  ];
  function smooth(a: number, b: number, x: number){ var t=(x-a)/(b-a); t=t<0?0:(t>1?1:t); return t*t*(3-2*t); }
  function lerp(a: number, b: number, t: number){ return a+(b-a)*t; }

  function introCam(t: number){
    var k=0;
    while(k<INTRO.length-2 && t>INTRO[k+1].t) k++;
    var a=INTRO[k], b=INTRO[k+1];
    var u=smooth(a.t,b.t,t);
    var cx=lerp(a.p[0],b.p[0],u), cy=lerp(a.p[1],b.p[1],u), cz=lerp(a.p[2],b.p[2],u);
    var lx=lerp(a.l[0],b.l[0],u), ly=lerp(a.l[1],b.l[1],u), lz=lerp(a.l[2],b.l[2],u);
    var fov=lerp(a.f,b.f,u), flash=lerp(a.fl,b.fl,u);
    if(isM){
      var m=lerp(a.m,b.m,u);
      cx=lx+(cx-lx)*m; cy=ly+(cy-ly)*m; cz=lz+(cz-lz)*m;
      flash*=0.55;
    }
    return {cx:cx,cy:cy,cz:cz,lx:lx,ly:ly,lz:lz,fov:fov,flash:flash};
  }

  var ptrTarget={x:0,y:0}, ptrSm={x:0,y:0}, ptrLean={x:0,y:0};
  var VX_CY=2.4;   /* the vortex's visual centre: the plane the cursor ray is cut by */
  var pointerActive=false;
  var ptrX=0,ptrY=0,ptrZ=0,ptrPow=0;

  function sectionCam(cur: SectionPose, T: number){
    var d=cur.d*(isM?0.80:1.0), e=cur.e;
    var tx=isM?0:(-2.0), ty=(isM?2.6:1.20)+0.10*d*Math.sin(T*0.21), tz=0;
    var camX2=(isM?0:-2.0)+Math.sin(T*0.23)*0.55*(d/15), camY2=ty+Math.sin(e)*d, camZ2=Math.cos(e)*d;
    camX2+=Math.sin(T*0.37)*0.10;
    return {cx:camX2, cy:camY2, cz:camZ2, lx:tx, ly:ty, lz:tz, fov:62+cur.en*5, flash:0};
  }

  function updatePointer(cam: CameraPose, dt: number, introDone: boolean, hasWebGL: boolean){
    /* the vortex turns toward the cursor: the camera orbits a few degrees around the
       look point, so the body swings toward the pointer while the point the streaks
       are pushed from stays exactly on the cursor. */
    ptrSm.x+=(ptrTarget.x-ptrSm.x)*Math.min(1,dt*18);
    ptrSm.y+=(ptrTarget.y-ptrSm.y)*Math.min(1,dt*18);
    ptrLean.x+=(ptrSm.x-ptrLean.x)*Math.min(1,dt*3.2);
    ptrLean.y+=(ptrSm.y-ptrLean.y)*Math.min(1,dt*3.2);
    if(pointerActive){
      var orbK=introDone?1:0.4;
      var az=ptrLean.x*0.085*orbK, el=-ptrLean.y*0.060*orbK;
      var ox=cam.cx-cam.lx, oy=cam.cy-cam.ly, oz=cam.cz-cam.lz;
      var ca=Math.cos(az), sa=Math.sin(az);
      var nx2=ox*ca+oz*sa, nz2=-ox*sa+oz*ca; ox=nx2; oz=nz2;
      var hor=Math.sqrt(ox*ox+oz*oz);
      if(hor>1e-4){
        var ang=Math.atan2(oy,hor)+el, len=Math.sqrt(oy*oy+hor*hor);
        oy=Math.sin(ang)*len;
        var nh=Math.cos(ang)*len;
        ox*=nh/hor; oz*=nh/hor;
      }
      cam.cx=cam.lx+ox; cam.cy=cam.ly+oy; cam.cz=cam.lz+oz;
    }

    /* pointer -> the point of the vortex that sits under the cursor (v2).
       the camera basis is right = fwd x worldUp, up = right x fwd, so the ray
       built from it passes through the cursor's pixel; the ray is cut by a
       camera-facing plane through the vortex centre, so the point that the
       streaks are pushed away from projects back onto the cursor itself. */
    var ptrPow2=0;
    var ptrField: PointerField | null = null;
    if(pointerActive && hasWebGL){
      var fwx=cam.lx-cam.cx, fwy=cam.ly-cam.cy, fwz=cam.lz-cam.cz;
      var fl=Math.sqrt(fwx*fwx+fwy*fwy+fwz*fwz)||1; fwx/=fl; fwy/=fl; fwz/=fl;
      var rtx=-fwz, rty=0, rtz=fwx;                       /* fwd x (0,1,0) */
      var rl=Math.sqrt(rtx*rtx+rtz*rtz)||1; rtx/=rl; rtz/=rl;
      var upx=rty*fwz-rtz*fwy, upy=rtz*fwx-rtx*fwz, upz=rtx*fwy-rty*fwx;
      var tf=Math.tan(cam.fov*Math.PI/360), asp=innerWidth/innerHeight;
      var ndx=ptrSm.x, ndy=ptrSm.y;
      var dx=fwx+rtx*ndx*tf*asp+upx*ndy*tf;
      var dy=fwy+rty*ndx*tf*asp+upy*ndy*tf;
      var dz=fwz+rtz*ndx*tf*asp+upz*ndy*tf;
      var den=dx*fwx+dy*fwy+dz*fwz;
      if(den>0.001){
        var tden=((0-cam.cx)*fwx+(VX_CY-cam.cy)*fwy+(0-cam.cz)*fwz)/den;
        if(tden>0.05){
          var wpx=cam.cx+dx*tden, wpy=cam.cy+dy*tden, wpz=cam.cz+dz*tden;
          ptrX+=(wpx-ptrX)*Math.min(1,dt*20);
          ptrY+=(wpy-ptrY)*Math.min(1,dt*20);
          ptrZ+=(wpz-ptrZ)*Math.min(1,dt*20);
          ptrPow2=1;
          ptrField={rt:[rtx,rty,rtz],up:[upx,upy,upz],R:Math.max(1.6,tden*tf*0.34)};
        }
      }
    }
    ptrPow+=(ptrPow2-ptrPow)*Math.min(1,dt*6);
    diagnostics.__ptrOn=ptrPow2; diagnostics.__ptrW=[ptrX,ptrY,ptrZ];
    diagnostics.__cam={cx:cam.cx,cy:cam.cy,cz:cam.cz,lx:cam.lx,ly:cam.ly,lz:cam.lz,fov:cam.fov};


    return { ptrX, ptrY, ptrZ, ptrPow, ptrField };
  }

  addEventListener('pointermove',function(e){
    ptrTarget.x=(e.clientX/innerWidth)*2-1;
    ptrTarget.y=-((e.clientY/innerHeight)*2-1);
    pointerActive=true;
  },{passive:true});
  addEventListener('pointerleave',function(){ pointerActive=false; },{passive:true});
  addEventListener('touchmove',function(e){
    if(!e.touches.length)return;
    ptrTarget.x=(e.touches[0].clientX/innerWidth)*2-1;
    ptrTarget.y=-((e.touches[0].clientY/innerHeight)*2-1);
    pointerActive=true;
  },{passive:true});
  addEventListener('touchend',function(){ pointerActive=false; },{passive:true});
  return { introCam, sectionCam, updatePointer, getPointer: () => ({ ptrX, ptrY, ptrZ, ptrPow }) };
}
