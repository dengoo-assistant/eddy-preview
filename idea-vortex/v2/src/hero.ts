import { diagnostics } from "./diagnostics.js";

export function createHero({ reduce, isIntroDone }: { reduce: boolean; isIntroDone: () => boolean }) {
  var wm=document.getElementById('wm');
  var heroShown=false;
  function forceWm(){
    var sp=wm.querySelectorAll<HTMLSpanElement>('span');
    for(var i=0;i<sp.length;i++){ sp[i].style.transition='none'; sp[i].style.transform='none'; sp[i].style.opacity='1'; }
    var d=wm.querySelector<HTMLElement>('.dot');
    if(d){ d.style.transition='none'; d.style.transform='none'; d.style.opacity='1'; }
    wm.style.transform='none';
    document.querySelectorAll<HTMLElement>('.hero .tag, .hero .kick').forEach(function(el){ el.style.transition='none'; el.style.opacity='1'; el.style.transform='none'; });
  }
  var lgEl=document.querySelector<HTMLElement>('header .lg'), lgTimer: number | null = null, lgBusy=false, lgTicks=0;
  function logoTick(){
    if(reduce||!lgEl||!isIntroDone()||document.hidden||lgBusy) return;
    lgBusy=true; lgTicks++;
    lgEl.classList.remove('tick');
    void lgEl.offsetWidth;
    lgEl.classList.add('tick');
    diagnostics.__lgAt=performance.now(); diagnostics.__lgTicks=lgTicks;
    setTimeout(function(){ lgBusy=false; lgEl.classList.remove('tick'); },900);
  }
  function armLogo(){ if(lgTimer||reduce) return; lgTimer=window.setInterval(logoTick,10000); }
  function heroIn(){
    if(heroShown)return; heroShown=true;
    /* wordmark entrance: the approved page's timing, unchanged.
       per letter i: transform 1.3s cubic-bezier(.16,1,.3,1) + opacity .9s, both delayed i*95ms,
       letters rise from translateY(120%); the lime dot scales in at 420ms. */
    var spans=wm.querySelectorAll<HTMLSpanElement>('span');
    diagnostics.__wmT0=performance.now();
    for(var i=0;i<spans.length;i++){
      (function(s,i){
        s.style.transition='transform 1.3s cubic-bezier(.16,1,.3,1) '+(i*95)+'ms, opacity .9s '+(i*95)+'ms';
        s.style.transform='translateY(120%)'; s.style.opacity='0';
        requestAnimationFrame(function(){ setTimeout(function(){ s.style.transform='none'; s.style.opacity='1'; },30); });
      })(spans[i],i);
    }
    var dot=wm.querySelector<HTMLElement>('.dot');
    dot.style.transition='transform 1s cubic-bezier(.16,1,.3,1) 420ms, opacity .6s 420ms';
    dot.style.transform='scale(0)'; dot.style.opacity='1';
    setTimeout(function(){ dot.style.transform='none'; },60);
    armLogo();
    document.querySelectorAll<HTMLElement>('.hero .tag, .hero .kick').forEach(function(el,i){
      el.style.transition='opacity 1s cubic-bezier(.16,1,.3,1) '+(300+i*160)+'ms, transform 1s cubic-bezier(.16,1,.3,1) '+(300+i*160)+'ms';
      el.style.opacity='0'; el.style.transform='translateY(20px)';
      setTimeout(function(){ el.style.opacity='1'; el.style.transform='none'; },80);
    });
  }
  return { show: heroIn, force: forceWm, isShown: () => heroShown, wordmark: wm };
}
