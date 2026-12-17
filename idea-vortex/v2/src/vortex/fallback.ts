

export function createFallback(isM: boolean) {
  var oldCv=document.getElementById('cv');
  var cv2=document.createElement('canvas');
  cv2.id='cv';
  if(oldCv&&oldCv.parentNode) oldCv.parentNode.replaceChild(cv2,oldCv);
  else document.body.appendChild(cv2);
  var cx2=cv2.getContext('2d');
  var W2=0,H2=0,DPR2=Math.min(1.6,devicePixelRatio||1);
  function rs2(){W2=cv2.width=innerWidth*DPR2;H2=cv2.height=innerHeight*DPR2;cx2.setTransform(DPR2,0,0,DPR2,0,0);}
  rs2(); addEventListener('resize',rs2);
  var ST: { a: number; r: number; z: number; len: number; lm: boolean; w: number; spd: number }[] = [], COUNT=isM?600:1400, ZMIN=-24, ZMAX=6;
  for(var q=0;q<COUNT;q++){
    ST.push({a:Math.random()*6.2832,r:0.30+Math.pow(Math.random(),.62)*3.3,
      z:ZMIN+Math.random()*(ZMAX-ZMIN),len:.20+Math.random()*.85,
      lm:Math.random()<.06,w:.5+Math.random()*.9,spd:.75+.8/(0.7+Math.random()*3)});
  }
  var camZ2=14.5, ang2=0, en2=0.12;
  var FB={ draw:function(now: number, en: number){
    en2+=(en-en2)*0.06; ang2+=0.006*(0.6+en2*2.2);
    cx2.clearRect(0,0,innerWidth,innerHeight);
    var f0=H2*0.9;
    for(var i=0;i<ST.length;i++){
      var p=ST[i], d=camZ2-p.z;
      if(d<0.28){ p.z=ZMIN+Math.random()*(ZMAX-ZMIN); d=camZ2-p.z; if(d<0.28) continue; }
      if(d>34) continue;
      var f=f0/d, funnel=0.42+0.58*((p.z-ZMIN)/(ZMAX-ZMIN)), rr=p.r*funnel;
      var a0=p.a+ang2*p.spd;
      var x=Math.cos(a0)*rr, y=Math.sin(a0)*rr;
      var alpha=Math.min(1,(1.25-d/26));
      if(alpha<=0.02) continue;
      var sweep=p.len*(0.55+en2*1.5);
      cx2.strokeStyle=p.lm?'rgba(201,255,61,'+(alpha*0.9)+')':'rgba(244,243,239,'+(alpha*0.24)+')';
      cx2.lineWidth=Math.max(.35,Math.min(2.2,p.w*f/420));
      cx2.beginPath();
      for(var k=0;k<4;k++){
        var aa=a0+sweep*(k/3);
        var qx=W2/2/DPR2+(Math.cos(aa)*rr)*f, qy=H2/2/DPR2+(Math.sin(aa)*rr)*f;
        k?cx2.lineTo(qx,qy):cx2.moveTo(qx,qy);
      }
      cx2.stroke();
    }
  }};
  return FB;
}
