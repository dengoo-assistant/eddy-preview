import type { CameraPose, Mat4, Vec3 } from './types.js';

export function persp(out: Mat4, fovy: number, aspect: number, near: number, far: number){
  var f=1/Math.tan(fovy/2), nf=1/(near-far);
  out[0]=f/aspect;out[1]=0;out[2]=0;out[3]=0;
  out[4]=0;out[5]=f;out[6]=0;out[7]=0;
  out[8]=0;out[9]=0;out[10]=(far+near)*nf;out[11]=-1;
  out[12]=0;out[13]=0;out[14]=2*far*near*nf;out[15]=0;
  return out;
}
export function look(out: Mat4, ex: number, ey: number, ez: number, cx: number, cy: number, cz: number, ux: number, uy: number, uz: number){
  var zx=ex-cx,zy=ey-cy,zz=ez-cz,l=Math.sqrt(zx*zx+zy*zy+zz*zz)||1;
  zx/=l;zy/=l;zz/=l;
  var xx=uy*zz-uz*zy,xy=uz*zx-ux*zz,xz=ux*zy-uy*zx;
  l=Math.sqrt(xx*xx+xy*xy+xz*xz)||1;xx/=l;xy/=l;xz/=l;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  out[0]=xx;out[1]=yx;out[2]=zx;out[3]=0;
  out[4]=xy;out[5]=yy;out[6]=zy;out[7]=0;
  out[8]=xz;out[9]=yz;out[10]=zz;out[11]=0;
  out[12]=-(xx*ex+xy*ey+xz*ez);
  out[13]=-(yx*ex+yy*ey+yz*ez);
  out[14]=-(zx*ex+zy*ey+zz*ez);
  out[15]=1;
  return out;
}
export function mul(out: Mat4, a: Mat4, b: Mat4){
  for(var c=0;c<4;c++){for(var r=0;r<4;r++){
    out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  }}
  return out;
}
export function model(out: Mat4, sx: number, sy: number, rx: number, rz: number){
  var cx=Math.cos(rx),sxr=Math.sin(rx),cz=Math.cos(rz),szr=Math.sin(rz);
  out[0]=cz*sx; out[1]=szr*sx; out[2]=0; out[3]=0;
  out[4]=-szr*cx*sy; out[5]=cz*cx*sy; out[6]=sxr*sy; out[7]=0;
  out[8]=szr*sxr; out[9]=-cz*sxr; out[10]=cx; out[11]=0;
  out[12]=0;out[13]=0;out[14]=0;out[15]=1;
  return out;
}

/* project a world point with the camera the field was computed from (no frame lag) */
export function projectPoint(P: Vec3, cam: CameraPose): [number, number] | null{
  var fx=cam.lx-cam.cx, fy=cam.ly-cam.cy, fz=cam.lz-cam.cz;
  var fl=Math.sqrt(fx*fx+fy*fy+fz*fz)||1; fx/=fl; fy/=fl; fz/=fl;
  var rx=-fz, ry=0, rz=fx;
  var rl=Math.sqrt(rx*rx+rz*rz)||1; rx/=rl; rz/=rl;
  var ux=ry*fz-rz*fy, uy=rz*fx-rx*fz, uz=rx*fy-ry*fx;
  var vx=P[0]-cam.cx, vy=P[1]-cam.cy, vz=P[2]-cam.cz;
  var xv=vx*rx+vy*ry+vz*rz;
  var yv=vx*ux+vy*uy+vz*uz;
  var zv=-(vx*fx+vy*fy+vz*fz);
  if(zv>-0.001) return null;
  var f=1/Math.tan(cam.fov*Math.PI/360), asp=innerWidth/innerHeight;
  return [ (xv*f/asp/(-zv)*0.5+0.5)*innerWidth, (1-(yv*f/(-zv)*0.5+0.5))*innerHeight ];
}
