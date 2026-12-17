import type { createHero } from './hero.js';
import { getSectionCopy } from "./i18n.js";

export function createScrollUI({ sceneEl, hero, reduce, selectSection }: { sceneEl: HTMLElement; hero: ReturnType<typeof createHero>; reduce: boolean; selectSection: (index: number) => void }) {
  var secs=Array.from(document.querySelectorAll('section.sec'));
  const { labels, intro } = getSectionCopy();
  var hdr=document.getElementById('hdr');
  var secind=document.getElementById('secind');
  var progEl=document.getElementById('prog');
  const wm = hero.wordmark;
  function onScrollUI(){
    var y=scrollY;
    sceneEl.classList.toggle('dim', y>innerHeight*0.55);
    var max=document.body.scrollHeight-innerHeight;
    progEl.style.transform='scaleX('+(max>0?Math.min(1,y/max):0)+')';
    hdr.classList.toggle('solid', y>innerHeight*0.6);
    var best=-1;
    secs.forEach(function(s,i){ if(s.getBoundingClientRect().top<innerHeight*0.45) best=i; });
    if(secind) secind.textContent = best<0 ? intro : ('0'+(best+1)).slice(-2)+' '+labels[best];
    selectSection(best);
    if(!reduce && y<innerHeight && hero.isShown()){
      var p=y/innerHeight;
      wm.style.transform='translateY('+(p*90)+'px) scale('+(1-p*0.08)+')';
      wm.style.opacity=String(Math.max(0,1-p*1.25));
    }
  }
  return onScrollUI;
}

export function startSectionCounters() {
  Array.from(document.querySelectorAll('.idx')).forEach(function(el){
    var target=parseInt(el.textContent,10)||0; el.textContent='00';
    new IntersectionObserver(function(es,ob){
      es.forEach(function(e){
        if(!e.isIntersecting)return; ob.disconnect();
        var t0=performance.now();
        (function run(n){
          var p=Math.min(1,(n-t0)/900), v=Math.round(target*(1-Math.pow(1-p,3)));
          el.textContent=('0'+v).slice(-2);
          if(p<1) requestAnimationFrame(run);
        })(t0);
      });
    },{threshold:.4}).observe(el);
  });
}

export function bindScrollInput({ skipIntro, addKick, onScrollUI }: { skipIntro: () => void; addKick: (amount: number) => void; onScrollUI: () => void }) {
  var lastY=scrollY;
  addEventListener('wheel',function(e){
    skipIntro();
    var v=Math.min(60,Math.abs(e.deltaY));
    addKick(v*0.030);
  },{passive:true});
  addEventListener('scroll',function(){
    var dy=scrollY-lastY; lastY=scrollY;
    addKick(Math.min(40,Math.abs(dy))*0.020);
    onScrollUI();
  },{passive:true});

  ['pointerdown','touchstart'].forEach(function(ev){
    addEventListener(ev,function(){ skipIntro(); addKick(0.5); },{passive:true});
  });
}
