import type { CameraPose, PointerField } from './types.js';

export const YMIN = -6.2;

export function createParticleEngine({ isM, NP }: { isM: boolean; NP: number }) {
  var HEAD=new Float32Array(NP*3), MID=new Float32Array(NP*3), TAIL=new Float32Array(NP*3);
  var AL=new Float32Array(NP), LM=new Float32Array(NP), WD=new Float32Array(NP);
  var YMAX=9.6, RMIN=0.58, RMAX=5.2;
  var LUTN=96, LUT=new Float32Array(LUTN+1);
  for(var li=0;li<=LUTN;li++){ LUT[li]=RMIN+(RMAX-RMIN)*Math.pow(li/LUTN,2.9); }
  function r0At(y: number){
    var u=(y-YMIN)/(YMAX-YMIN)*LUTN;
    if(u<0)u=0; else if(u>LUTN)u=LUTN;
    var i0=u|0; if(i0>=LUTN)i0=LUTN-1;
    var f=u-i0; return LUT[i0]+(LUT[i0+1]-LUT[i0])*f;
  }
    /* ---- particles ---- */
    var px=new Float32Array(NP),py=new Float32Array(NP),pz=new Float32Array(NP);
    var vx=new Float32Array(NP),vy=new Float32Array(NP),vz=new Float32Array(NP);
    var spd=new Float32Array(NP), lms=new Float32Array(NP), ph1=new Float32Array(NP), ph2=new Float32Array(NP);
    var lenm=new Float32Array(NP);
    var HZ0=new Float32Array(NP), HZB=new Float32Array(NP);
    var h1x=new Float32Array(NP),h1y=new Float32Array(NP),h1z=new Float32Array(NP);
    var h2x=new Float32Array(NP),h2y=new Float32Array(NP),h2z=new Float32Array(NP);
    var hAcc=1;
    function spawn(i: number, anyY: boolean){
      var u=Math.random(), y=anyY? (YMIN+u*(YMAX-YMIN)) : (YMAX-1.2-u*2.0);
      var r0=r0At(y);
      var r=r0*(0.35+Math.random()*1.05);
      var th=Math.random()*6.2832;
      px[i]=Math.cos(th)*r; pz[i]=Math.sin(th)*r; py[i]=y;
      vx[i]=0;vy[i]=0;vz[i]=0;
      spd[i]=0.55+Math.random()*0.95;
      lms[i]=Math.random()<0.17?1:0;
      ph1[i]=Math.random()*6.2832; ph2[i]=Math.random()*6.2832;
      lenm[i]=Math.random()<0.08 ? (1.00+Math.random()*0.55) : (0.40+Math.random()*0.50);
      HZ0[i]=Math.random()<0.22 ? (0.30+Math.random()*0.45) : 0.0;
      h1x[i]=px[i];h1y[i]=py[i];h1z[i]=pz[i];
      h2x[i]=px[i];h2y[i]=py[i];h2z[i]=pz[i];
    }
    for(var i=0;i<NP;i++) spawn(i,true);

    var ptrX=0,ptrY=0,ptrZ=0,ptrPow=0;
    var PRT=[1,0,0],PUP=[0,1,0],PRAD=3.4;

    function step(dt: number, T: number, en: number, lm: number, cam: CameraPose, px2: number, py2: number, pz2: number, pp: number, fld: PointerField | null, TH: number){
      ptrX=px2;ptrY=py2;ptrZ=pz2;ptrPow=pp;
      if(fld){ PRT=fld.rt; PUP=fld.up; PRAD=fld.R; }
      var OM=2.35*(1.0+en*1.9);
      var KR=3.1, VYv=1.15;
      var k=dt*6.0; if(k>1)k=1;
      var sl=0.085+0.20*en;
      var ppx=ptrX,ppy=ptrY,ppz=ptrZ,prOn=ptrPow>0.01,pr2=PRAD*PRAD;
      var wK=0.038*(TH*0.5)/Math.tan(cam.fov*Math.PI/360);
      var AB=isM?1.75:1.0;
      hAcc+=dt;
      if(hAcc>0.042){
        hAcc=0;
        for(var q=0;q<NP;q++){
          h2x[q]=h1x[q];h2y[q]=h1y[q];h2z[q]=h1z[q];
          h1x[q]=px[q];h1y[q]=py[q];h1z[q]=pz[q];
        }
      }
      var cx0=cam.cx, cy0=cam.cy, cz0=cam.cz;
      for(var i=0;i<NP;i++){
        var x=px[i],y=py[i],z=pz[i];
        var r=Math.sqrt(x*x+z*z)+1e-4, inv=1/r;
        var r0=r0At(y);
        var s2=r/(r0*1.55); if(s2>1)s2=1;
        var vt=OM*(0.55+0.45/(0.6+r*0.16))*spd[i];
        var vr=(r0-r)*KR;
        var vyy=VYv*(0.95-1.72*s2);
        var n1=Math.sin(y*1.15+T*0.85+ph1[i]);
        var n2=Math.sin(x*0.7+z*0.55-T*0.6+ph2[i]);
        var sth=z*inv, cth=x*inv;
        var s3=3.0*sth-4.0*sth*sth*sth, c3=4.0*cth*cth*cth-3.0*cth;
        var phs=y*0.95-T*0.80;
        var sp=s3*Math.cos(phs)+c3*Math.sin(phs);
        var fx=-z*inv*vt + x*inv*vr + n1*0.50 + n2*0.22;
        var fz= x*inv*vt + z*inv*vr + n2*0.50 - n1*0.22;
        var fy= vyy + n1*0.26;
        vx[i]+=(fx-vx[i])*k; vy[i]+=(fy-vy[i])*k; vz[i]+=(fz-vz[i])*k;
        x+=vx[i]*dt; y+=vy[i]*dt; z+=vz[i]*dt;
        if(prOn){
          var dx=x-ppx,dy=y-ppy,dz=z-ppz;
          var sr=dx*PRT[0]+dy*PRT[1]+dz*PRT[2];      /* how far off the cursor, across the screen */
          var su=dx*PUP[0]+dy*PUP[1]+dz*PUP[2];
          var d2=sr*sr+su*su;
          if(d2<pr2){
            var f2=1-d2/pr2; f2*=f2;
            var sq=1/(Math.sqrt(d2)+0.14);
            var push=f2*1.25*ptrPow;
            x+=(sr*PRT[0]+su*PUP[0])*sq*push;
            y+=(sr*PRT[1]+su*PUP[1])*sq*push;
            z+=(sr*PRT[2]+su*PUP[2])*sq*push;
            vx[i]*=0.88; vy[i]*=0.88; vz[i]*=0.88;
          }
        }
        if(y<YMIN-0.4 || y>YMAX+0.6 || (x*x+z*z)>1400){ spawn(i,false); x=px[i];y=py[i];z=pz[i]; }
        px[i]=x;py[i]=y;pz[i]=z;
        var ax=x-cx0, ay=y-cy0, az=z-cz0;
        var dist=Math.sqrt(ax*ax+ay*ay+az*az)+1e-3;
        var af=1.18-dist/46.0; if(af>1)af=1; else if(af<0.16)af=0.16;
        var wpx=(wK/dist)*(0.55+0.45*spd[i])*(1.0+0.30*en);
        var j=i*3;
        var lm2=lenm[i]*(1.0+0.45*en);
        HEAD[j]=x; HEAD[j+1]=y; HEAD[j+2]=z;
        MID[j]=x+(h1x[i]-x)*lm2; MID[j+1]=y+(h1y[i]-y)*lm2; MID[j+2]=z+(h1z[i]-z)*lm2;
        TAIL[j]=x+(h2x[i]-x)*lm2*1.55; TAIL[j+1]=y+(h2y[i]-y)*lm2*1.55; TAIL[j+2]=z+(h2z[i]-z)*lm2*1.55;
        var th2=1.0-(y-YMIN)/(YMAX-YMIN);
        // Preserve baseline hoisting: the first particle sees undefined, later ones use the previous arm.
        var limef=lms[i]*0.95 + (1.0-th2)*0.42 + lm*0.45 + (arm>0.72?0.22:0.0);
        if(limef>1)limef=1;
        LM[i]=limef;
        var ef=(y-YMIN)/1.9; if(ef>1)ef=1; else if(ef<0)ef=0; ef=ef*ef*(3-2*ef);
        var tf=(YMAX-y)/4.2; if(tf>1)tf=1; else if(tf<0)tf=0; tf=tf*tf*(3-2*tf);
        var rr2=(r-r0*1.25)/(r0*1.15+0.35); if(rr2<0)rr2=0; else if(rr2>1)rr2=1;
        var rf=1.0-rr2*rr2;
        var arm=sp*0.5+0.5;
        var a=1.45*AB*af*(0.20+0.16*spd[i])*(0.45+0.85*th2)*ef*tf*rf*(0.14+1.45*arm*arm*arm)*(0.80+0.40*(r0/RMAX));
        AL[i]=a;
        WD[i]=wpx<0.9?0.9:(wpx>8.5?8.5:wpx);
        HZB[i]=a*HZ0[i];
      }
    }
  return { HEAD, MID, TAIL, AL, LM, WD, HZB, step, px, py, pz };
}
