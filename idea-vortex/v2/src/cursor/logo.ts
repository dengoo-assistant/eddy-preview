import { diagnostics } from '../diagnostics.js';

export function startCursor() {
  var m=/[?&]cursor=([a-z0-9]+)/.exec(location.search);
  var mode=m?m[1]:'lime';
  if(mode==='0'||mode==='off') return;
  if(!matchMedia('(pointer:fine)').matches && (navigator.maxTouchPoints||0)>0) return;
  var reduced=false;
  try{ reduced=matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
  if(reduced) document.documentElement.classList.add('vcur-still');
  var wrap=document.createElement('div'); wrap.id='vcur';
  if(mode==='lime') wrap.className='lime';
  var glyph=document.createElement('i');
  glyph.style.backgroundImage = `url("${new URL('../../../favicon.svg', import.meta.url).href}")`;
  var dot=document.createElement('b');
  wrap.appendChild(glyph); wrap.appendChild(dot);
  document.body.appendChild(wrap);
  var x=-100,y=-100,tx=-100,ty=-100,seen=false,native=false,link=false;
  function isNative(el: Element | null){ return !!(el&&el.closest&&el.closest('input,textarea,select,[contenteditable="true"]')); }
  function isLink(el: Element | null){ return !!(el&&el.closest&&el.closest('a,button,[role="button"],summary,label')); }
  addEventListener('pointermove',function(e){
    if(e.pointerType && e.pointerType!=='mouse' && e.pointerType!=='pen') return;
    tx=e.clientX; ty=e.clientY; if(!seen){ x=tx; y=ty; seen=true; }
    native=isNative(e.target as Element | null); link=isLink(e.target as Element | null);
    wrap.classList.toggle('link',link);
    document.documentElement.classList.toggle('vcur-native',native);
  },{passive:true});
  function leaveWindow(){
    seen=false; native=false;
    wrap.classList.remove('on');
    document.documentElement.classList.remove('vcur-on','vcur-native');
  }
  addEventListener('pointerout',function(e){ if(!e.relatedTarget) leaveWindow(); },{passive:true});
  addEventListener('blur',leaveWindow);
  addEventListener('scroll',function(){
    if(!seen) return;
    var target=document.elementFromPoint(tx,ty);
    native=isNative(target); link=isLink(target);
    wrap.classList.toggle('link',link);
    document.documentElement.classList.toggle('vcur-native',native);
  },{passive:true});
  function live(){ return seen && !native; }
  var last=performance.now();
  function tick(now: number){
    requestAnimationFrame(tick);
    var dt=Math.min(0.05,(now-last)/1000); last=now;
    if(diagnostics.__vcur===false){ leaveWindow(); return; }
    var on=live();
    wrap.classList.toggle('on',on);
    document.documentElement.classList.toggle('vcur-on',on);
    if(!on) return;
    x+=(tx-x)*Math.min(1,dt*30); y+=(ty-y)*Math.min(1,dt*30);
    var s=link?1.2:1.0;
    wrap.style.transform='translate3d('+Math.round(x-13)+'px,'+Math.round(y-13)+'px,0) scale('+s+')';
    diagnostics.__vcur={x:x,y:y,on:on,link:link,native:native,mode:mode};
  }
  requestAnimationFrame(tick);
}
