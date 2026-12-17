export function startSectionReveals() {
  function splitWords(el: Element){
    var html=el.innerHTML, out='', tmp=document.createElement('div');
    var parts=html.split(/(<em>[\s\S]*?<\/em>)/g);
    parts.forEach(function(seg){
      if(!seg)return;
      if(seg.indexOf('<em>')===0){
        out+=seg.replace(/^<em>([\s\S]*)<\/em>$/,function(m,txt){ return '<span><i><em>'+txt+'</em></i></span>'; });
        return;
      }
      seg.split(/(\s+)/).forEach(function(w){
        if(!w)return;
        if(/^\s+$/.test(w)) out+=w; else out+='<span><i>'+w+'</i></span>';
      });
    });
    tmp.innerHTML=out; el.innerHTML=tmp.innerHTML; el.classList.add('words');
  }
  document.querySelectorAll('h2.words').forEach(splitWords);
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  },{threshold:.14,rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('[data-a],h2.words').forEach(function(el){ io.observe(el); });
  ['.caps','.work','.proc','.why','.stackwrap','.cinfo'].forEach(function(sel){
    var g=document.querySelector(sel); if(!g)return;
    Array.from(g.children).forEach(function(c,i){ if(c.hasAttribute('data-a')) (c as HTMLElement).style.transitionDelay=(i*90)+'ms'; });
  });
  document.querySelectorAll<HTMLElement>('form .field, form .submit').forEach(function(f,i){ f.style.transitionDelay=(i*80)+'ms'; });

  var proc=document.querySelector('.proc'), pline=document.getElementById('pline');
  if(proc) new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(e.isIntersecting){
        pline.style.width='100%';
        document.querySelectorAll('.step').forEach(function(s,i){ setTimeout(function(){ s.classList.add('on'); },260+i*230); });
      }
    });
  },{threshold:.35}).observe(proc);
}
