import { diagnostics } from "./diagnostics.js";
import { projectPoint } from "./vortex/projection.js";

export function startPointerDebug() {
  if(!/[?&]dbg=1/.test(location.search)) return;
  var st=document.createElement('style');
  st.textContent='#dbgcur{position:fixed;left:0;top:0;width:18px;height:18px;z-index:9998;pointer-events:none;border:1px solid rgba(201,255,61,.85);border-radius:50%}'
   +'#dbgcur::before,#dbgcur::after{content:"";position:absolute;background:rgba(201,255,61,.55)}'
   +'#dbgcur::before{left:8px;top:-7px;width:1px;height:32px}#dbgcur::after{top:8px;left:-7px;height:1px;width:32px}'
   +'#dbgmark{position:fixed;left:0;top:0;width:26px;height:26px;z-index:9999;pointer-events:none;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.55),0 0 18px rgba(201,255,61,.35)}'
   +'#dbgread{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.06em;color:#C9FF3D;background:rgba(0,0,0,.66);border:1px solid rgba(201,255,61,.35);padding:7px 11px;pointer-events:none;white-space:nowrap}';
  document.head.appendChild(st);
  var cs=document.createElement('div'); cs.id='dbgcur';
  var mk=document.createElement('div'); mk.id='dbgmark';
  var ro=document.createElement('div'); ro.id='dbgread';
  document.body.appendChild(cs); document.body.appendChild(mk); document.body.appendChild(ro);
  var cur={x:innerWidth/2,y:innerHeight/2};
  addEventListener('pointermove',function(e){ cur.x=e.clientX; cur.y=e.clientY; },{passive:true});

  (function loop(){
    requestAnimationFrame(loop);
    cs.style.transform='translate('+(cur.x-9)+'px,'+(cur.y-9)+'px)';
    var P=diagnostics.__ptrW, cam=diagnostics.__cam;
    if(!P||!cam||!diagnostics.__ptrOn){ mk.style.opacity='0'; ro.textContent='pointer off canvas'; return; }
    var sp=projectPoint(P,cam);
    if(!sp){ mk.style.opacity='0'; return; }
    var off=Math.sqrt(Math.pow(sp[0]-cur.x,2)+Math.pow(sp[1]-cur.y,2));
    mk.style.opacity='1';
    mk.style.transform='translate('+(sp[0]-13)+'px,'+(sp[1]-13)+'px)';
    ro.textContent='cursor '+Math.round(cur.x)+','+Math.round(cur.y)+'   reaction '+Math.round(sp[0])+','+Math.round(sp[1])+'   offset '+off.toFixed(1)+' px';
    diagnostics.__ptr={cursor:[cur.x,cur.y],reaction:[sp[0],sp[1]],offset:off};
  })();
}
